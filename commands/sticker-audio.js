// category: utilidades
case 'sa':
case 'stickeraudio': {
    const desc = 'Crea stickers con audio'

    try { await conn.sendMessage(from, { react: { text: '🕑', key: msg.key } }) } catch {}

    const baileys = await import('@whiskeysockets/baileys')
    const {
        downloadMediaMessage,
        normalizeMessageContent
    } = baileys
    const stickerPkg = await import('wa-sticker-formatter')
    const { Sticker, StickerTypes } = stickerPkg
    const { spawn } = await import('child_process')
    const pinoMod = await import('pino')
    const P = pinoMod.default || pinoMod

    const MAX_DURACION_SEG = 11

    const reaccionar = async (emoji) => {
        try { await conn.sendMessage(from, { react: { text: emoji, key: msg.key } }) } catch {}
    }

    const desempaquetarMensaje = (rawMsg) => {
        if (!rawMsg || typeof rawMsg !== 'object') return null
        let cur = normalizeMessageContent(rawMsg) || rawMsg
        const wrappers = [
            'ephemeralMessage',
            'viewOnceMessage',
            'viewOnceMessageV2',
            'viewOnceMessageV2Extension',
            'documentWithCaptionMessage',
            'associatedChildMessage'
        ]
        for (let i = 0; i < 4; i++) {
            let unwrapped = false
            for (const w of wrappers) {
                if (cur?.[w]?.message) {
                    cur = normalizeMessageContent(cur[w].message) || cur[w].message
                    unwrapped = true
                    break
                }
            }
            if (!unwrapped) break
        }
        return cur
    }

    const extraerAudioOpusMemoria = (inputBuffer, duracion = MAX_DURACION_SEG) => {
        return new Promise((resolve, reject) => {
            const proc = spawn('ffmpeg', [
                '-hide_banner',
                '-loglevel', 'error',
                '-i', 'pipe:0',
                '-vn',
                '-t', String(duracion),
                '-c:a', 'libopus',
                '-application', 'voip',
                '-b:a', '48k',
                '-ac', '1',
                '-ar', '48000',
                '-map_metadata', '-1',
                '-avoid_negative_ts', 'make_zero',
                '-f', 'ogg',
                'pipe:1'
            ], { stdio: ['pipe', 'pipe', 'pipe'] })

            const chunks = []
            const errChunks = []
            let terminado = false

            const timer = setTimeout(() => {
                if (!terminado) {
                    try { proc.kill('SIGKILL') } catch {}
                    reject(new Error('ffmpeg timeout al extraer audio'))
                }
            }, 15000)

            proc.stdout.on('data', (d) => chunks.push(d))
            proc.stderr.on('data', (d) => errChunks.push(d))
            proc.stdin.on('error', () => {})
            proc.on('error', (e) => {
                terminado = true
                clearTimeout(timer)
                reject(e.code === 'ENOENT' ? new Error('ffmpeg no instalado') : e)
            })
            proc.on('close', (code) => {
                terminado = true
                clearTimeout(timer)
                if (code !== 0) {
                    const errTxt = Buffer.concat(errChunks).toString('utf-8').slice(0, 250)
                    return reject(new Error(`el video/archivo no tiene audio válido (${errTxt})`))
                }
                const outBuf = Buffer.concat(chunks)
                if (outBuf.length < 200) {
                    return reject(new Error('el video no tiene pista de audio'))
                }
                resolve(outBuf)
            })

            try {
                proc.stdin.write(inputBuffer)
                proc.stdin.end()
            } catch (writeErr) {
                terminado = true
                clearTimeout(timer)
                reject(writeErr)
            }
        })
    }

    try {
        if (!isGroup) {
            await reaccionar('✖️')
            return reply(`🔊 *Responde a un video con audio o a un audio con* \`${usedPrefix}sa\``)
        }

        const mainMsg = desempaquetarMensaje(msg.message) || {}
        const ctxInfo = mainMsg?.extendedTextMessage?.contextInfo
            || mainMsg?.imageMessage?.contextInfo
            || mainMsg?.videoMessage?.contextInfo
            || mainMsg?.audioMessage?.contextInfo
            || mainMsg?.stickerMessage?.contextInfo
            || mainMsg?.documentMessage?.contextInfo
            || {}

        const quoted = desempaquetarMensaje(ctxInfo?.quotedMessage)

        const audioData = mainMsg?.audioMessage || quoted?.audioMessage || null
        const imageData = mainMsg?.imageMessage || quoted?.imageMessage || null
        const videoData = mainMsg?.videoMessage || quoted?.videoMessage || null
        const stickerData = mainMsg?.stickerMessage || quoted?.stickerMessage || null

        const isAudio = Boolean(audioData)
        const isImage = Boolean(imageData)
        const isVideo = Boolean(videoData)
        const isSticker = Boolean(stickerData)

        if (!isAudio && !isVideo && !isImage && !isSticker) {
            await reaccionar('✖️')
            return reply(`🔊 *Responde a un video con audio o a un audio con* \`${usedPrefix}sa\``)
        }

        if (isVideo) {
            const duration = Number(videoData?.seconds || 0)
            if (duration > 15) {
                await reaccionar('✖️')
                return reply(`⚠️ *El video es demasiado largo. El límite para stickers es de* _15 segundos_.`)
            }
        }

        const targetUser = global.db?.data?.users?.[realSender] || global.db?.data?.users?.[sender]
        const [customPack, customAuthor] = String(q || '').split('/')
        const userPack = customPack && customPack.trim()
            ? customPack.trim()
            : (targetUser?.stickerPack || global.packname)
        const userAuthor = customAuthor && customAuthor.trim()
            ? customAuthor.trim()
            : (targetUser?.stickerAuthor || global.dev)

        const dlOpts = {
            logger: P({ level: 'silent' }),
            reuploadRequest: conn.updateMediaMessage
        }

        let rawAudioBuffer = null
        let duracionSeg = 5

        if (isAudio) {
            const audioMsgObj = mainMsg?.audioMessage
                ? { key: msg.key, message: { audioMessage: audioData } }
                : {
                    key: {
                        remoteJid: from,
                        id: ctxInfo?.stanzaId || msg.key.id,
                        ...(ctxInfo?.participant ? { participant: ctxInfo.participant } : {})
                    },
                    message: { audioMessage: audioData }
                }
            rawAudioBuffer = await downloadMediaMessage(audioMsgObj, 'buffer', {}, dlOpts)
            duracionSeg = Math.max(
                1,
                Math.min(MAX_DURACION_SEG, Number(audioData?.seconds || 5))
            )
        }

        let stickerBuffer
        let esAnimado = false

        if (isImage || isVideo || isSticker) {
            esAnimado = Boolean(isVideo)

            const fromMain = Boolean(mainMsg?.imageMessage || mainMsg?.videoMessage || mainMsg?.stickerMessage)
            const mediaPayload = isImage
                ? { imageMessage: imageData }
                : isVideo
                    ? { videoMessage: videoData }
                    : { stickerMessage: stickerData }

            const mediaMsgObj = fromMain
                ? { key: msg.key, message: mediaPayload }
                : {
                    key: {
                        remoteJid: from,
                        id: ctxInfo?.stanzaId || msg.key.id,
                        ...(ctxInfo?.participant ? { participant: ctxInfo.participant } : {})
                    },
                    message: mediaPayload
                }

            const baseBuffer = await downloadMediaMessage(mediaMsgObj, 'buffer', {}, dlOpts)

            if (!rawAudioBuffer && isVideo) {
                rawAudioBuffer = baseBuffer
                duracionSeg = Math.max(
                    1,
                    Math.min(MAX_DURACION_SEG, Number(videoData?.seconds || 5))
                )
            }

            const sticker = new Sticker(baseBuffer, {
                pack: userPack,
                author: userAuthor,
                type: StickerTypes.FULL,
                categories: ['🔊'],
                quality: isVideo ? 15 : 40,
                background: 'transparent'
            })
            stickerBuffer = await sticker.toBuffer()
        } else {
            const pixelPng = Buffer.from(
                'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
                'base64'
            )
            const sticker = new Sticker(pixelPng, {
                pack: userPack,
                author: userAuthor,
                type: StickerTypes.FULL,
                categories: ['🔊'],
                quality: 40,
                background: 'transparent'
            })
            stickerBuffer = await sticker.toBuffer()
        }

        if (!rawAudioBuffer) {
            await reaccionar('✖️')
            return reply(`🔊 *Responde a un video que tenga audio o a un audio para crear el* \`Sticker con audio\``)
        }

        const opusBuffer = await extraerAudioOpusMemoria(rawAudioBuffer, duracionSeg)

        await conn.sendMessage(
            from,
            {
                sticker: stickerBuffer,
                sound: opusBuffer,
                isAnimated: esAnimado
            },
            { quoted: msg }
        )

        await reaccionar('✔️')
    } catch (e) {
        await reaccionar('✖️')
        reply(`🪵 Error: ${e.message}`)
    }
    break
}