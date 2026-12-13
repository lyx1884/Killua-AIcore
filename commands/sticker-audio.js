// category: utilidades
case 'sa':
case 'stickeraudio': {
    const desc = 'Crea stickers con audio'

    try { await conn.sendMessage(from, { react: { text: '🕑', key: msg.key } }) } catch {}

    const baileys = await import('@whiskeysockets/baileys')
    const {
        downloadMediaMessage,
        normalizeMessageContent,
        proto,
        prepareWAMessageMedia,
        generateWAMessageFromContent
    } = baileys
    const { spawn } = await import('child_process')
    const cryptoMod = await import('crypto')
    const pinoMod = await import('pino')
    const P = pinoMod.default || pinoMod

    global.__audioStickerPatched = global.__audioStickerPatched || false

    const MAX_DURACION_SEG = 10
    const MIN_DURACION_SEG = 6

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

    const parchearProtoAudioSticker = () => {
        if (global.__audioStickerPatched) return
        const Message = proto?.Message
        const StickerMessage = proto?.Message?.StickerMessage
        const AudioMessage = proto?.Message?.AudioMessage
        if (!Message || !StickerMessage || !AudioMessage) return

        if (!StickerMessage.__audioStickerPatchedV5) {
            const origStkEncode = StickerMessage.encode.bind(StickerMessage)
            const origStkFrom = StickerMessage.fromObject.bind(StickerMessage)
            const origStkTo = StickerMessage.toObject.bind(StickerMessage)

            StickerMessage.fromObject = function (object) {
                const m = origStkFrom(object)
                if (object && typeof object === 'object') {
                    if (object.__field24 != null) m.__field24 = Number(object.__field24)
                    if (object.emojis != null) m.emojis = String(object.emojis)
                    if (object.audioMessage != null) {
                        m.audioMessage = AudioMessage.fromObject(object.audioMessage)
                    }
                }
                return m
            }

            StickerMessage.toObject = function (message, options) {
                const obj = origStkTo(message, options)
                if (message && typeof message === 'object') {
                    if (message.__field24 != null) obj.__field24 = message.__field24
                    if (message.emojis != null) obj.emojis = message.emojis
                    if (message.audioMessage != null) {
                        obj.audioMessage = AudioMessage.toObject(message.audioMessage, options)
                    }
                }
                return obj
            }

            StickerMessage.encode = function (message, writer) {
                writer = origStkEncode(message, writer)
                if (message && typeof message === 'object') {
                    if (message.__field24 != null) {
                        writer.uint32(192).uint32(Number(message.__field24))
                    }
                    if (message.emojis != null) {
                        writer.uint32(202).string(String(message.emojis))
                    }
                    if (message.audioMessage != null) {
                        AudioMessage.encode(message.audioMessage, writer.uint32(210).fork()).ldelim()
                    }
                }
                return writer
            }

            StickerMessage.__audioStickerPatchedV5 = true
        }

        if (!Message.__audioStickerPatchedV5) {
            const origMsgEncode = Message.encode.bind(Message)
            const origMsgFrom = Message.fromObject.bind(Message)
            const origMsgTo = Message.toObject.bind(Message)

            Message.fromObject = function (object) {
                const m = origMsgFrom(object)
                if (object && typeof object === 'object' && object.audioStickerMessage != null) {
                    const inner = object.audioStickerMessage.message || object.audioStickerMessage
                    m.audioStickerMessage = {
                        message: Message.fromObject(inner)
                    }
                }
                return m
            }

            Message.toObject = function (message, options) {
                const obj = origMsgTo(message, options)
                if (message && typeof message === 'object' && message.audioStickerMessage != null) {
                    const inner = message.audioStickerMessage.message || message.audioStickerMessage
                    obj.audioStickerMessage = {
                        message: Message.toObject(inner, options)
                    }
                }
                return obj
            }

            Message.encode = function (message, writer) {
                writer = origMsgEncode(message, writer)
                if (message && typeof message === 'object' && message.audioStickerMessage != null) {
                    const inner = message.audioStickerMessage.message || message.audioStickerMessage
                    const w134 = writer.uint32(1074).fork()
                    Message.encode(inner, w134.uint32(10).fork()).ldelim()
                    w134.ldelim()
                }
                return writer
            }

            Message.__audioStickerPatchedV5 = true
        }

        global.__audioStickerPatched = true
    }

    const convertirStickerVideoRapido = (inputBuffer) => {
        return new Promise((resolve, reject) => {
            const proc = spawn('ffmpeg', [
                '-hide_banner',
                '-loglevel', 'error',
                '-i', 'pipe:0',
                '-t', String(MAX_DURACION_SEG),
                '-vf', 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512,format=rgba',
                '-c:v', 'libwebp',
                '-quality', '75',
                '-compression_level', '4',
                '-loop', '0',
                '-an',
                '-f', 'webp',
                'pipe:1'
            ], { stdio: ['pipe', 'pipe', 'pipe'] })

            const chunks = []
            const errChunks = []
            let terminado = false

            const timer = setTimeout(() => {
                if (!terminado) {
                    try { proc.kill('SIGKILL') } catch {}
                    reject(new Error('ffmpeg timeout sticker'))
                }
            }, 25000)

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
                    return reject(new Error(`sticker inválido: ${errTxt}`))
                }
                const outBuf = Buffer.concat(chunks)
                if (outBuf.length < 200) {
                    return reject(new Error('sticker vacío'))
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

    const convertirStickerImagenRapido = (inputBuffer) => {
        return new Promise((resolve, reject) => {
            const proc = spawn('ffmpeg', [
                '-hide_banner',
                '-loglevel', 'error',
                '-i', 'pipe:0',
                '-vf', 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512,format=rgba',
                '-c:v', 'libwebp',
                '-quality', '80',
                '-compression_level', '4',
                '-f', 'webp',
                'pipe:1'
            ], { stdio: ['pipe', 'pipe', 'pipe'] })

            const chunks = []
            const errChunks = []
            let terminado = false

            const timer = setTimeout(() => {
                if (!terminado) {
                    try { proc.kill('SIGKILL') } catch {}
                    reject(new Error('ffmpeg timeout sticker'))
                }
            }, 10000)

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
                    return reject(new Error(`sticker inválido: ${errTxt}`))
                }
                const outBuf = Buffer.concat(chunks)
                if (outBuf.length < 200) {
                    return reject(new Error('sticker vacío'))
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
                    reject(new Error('ffmpeg timeout audio'))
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
                    return reject(new Error(`audio inválido: ${errTxt}`))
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

    const agregarExifSoundSticker = (webpBuffer, audioBuffer) => {
        const crypto = cryptoMod
        const soundSha = crypto.createHash('sha256').update(audioBuffer).digest('base64')
        const exifPayload = JSON.stringify({
            'sticker-pack-name': 'Killua',
            'sticker-pack-publisher': global.dev || 'EvoCore',
            'emojis': ['🔊'],
            'sound-sha256': soundSha
        })
        const exifData = Buffer.from(exifPayload, 'utf-8')
        const exifLength = exifData.length
        const header = Buffer.from([
            0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
            (exifLength >> 0) & 0xff,
            (exifLength >> 8) & 0xff,
            (exifLength >> 16) & 0xff,
            (exifLength >> 24) & 0xff
        ])
        return Buffer.concat([webpBuffer, header, exifData])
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
            if (duration < MIN_DURACION_SEG) {
                await reaccionar('✖️')
                return reply(`⚠️ *El video es demasiado corto. Debe durar entre* _${MIN_DURACION_SEG} y ${MAX_DURACION_SEG} segundos_.`)
            }
            if (duration > MAX_DURACION_SEG + 2) {
                await reaccionar('✖️')
                return reply(`⚠️ *El video es demasiado largo. Debe durar entre* _${MIN_DURACION_SEG} y ${MAX_DURACION_SEG} segundos_.`)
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
        let duracionSeg = MAX_DURACION_SEG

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
                Math.min(MAX_DURACION_SEG, Number(audioData?.seconds || MAX_DURACION_SEG))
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
                    MIN_DURACION_SEG,
                    Math.min(MAX_DURACION_SEG, Number(videoData?.seconds || MAX_DURACION_SEG))
                )
            }

            if (isVideo) {
                stickerBuffer = await convertirStickerVideoRapido(baseBuffer)
            } else if (isImage) {
                stickerBuffer = await convertirStickerImagenRapido(baseBuffer)
            } else {
                stickerBuffer = baseBuffer
            }
        } else {
            const pixelPng = Buffer.from(
                'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
                'base64'
            )
            stickerBuffer = await convertirStickerImagenRapido(pixelPng)
        }

        if (!rawAudioBuffer) {
            await reaccionar('✖️')
            return reply(`🔊 *Responde a un video que tenga audio o a un audio para crear el* \`Sticker con audio\``)
        }

        const opusBuffer = await extraerAudioOpusMemoria(rawAudioBuffer, duracionSeg)
        const stickerConExif = agregarExifSoundSticker(stickerBuffer, opusBuffer)

        parchearProtoAudioSticker()

        const [stickerMedia, audioMedia] = await Promise.all([
            prepareWAMessageMedia(
                { sticker: stickerConExif },
                { upload: conn.waUploadToServer }
            ),
            prepareWAMessageMedia(
                { audio: opusBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: false },
                { upload: conn.waUploadToServer, mediaTypeOverride: 'audio' }
            )
        ])

        const am = audioMedia.audioMessage
        const audioObj = {
            url: am.url,
            mimetype: 'audio/ogg; codecs=opus',
            fileSha256: am.fileSha256,
            fileLength: am.fileLength,
            seconds: duracionSeg,
            mediaKey: am.mediaKey,
            fileEncSha256: am.fileEncSha256,
            directPath: am.directPath,
            mediaKeyTimestamp: am.mediaKeyTimestamp
        }

        const stickerMsgObj = {
            ...stickerMedia.stickerMessage,
            mimetype: 'image/webp',
            width: 512,
            height: 512,
            isAnimated: esAnimado,
            stickerSentTs: Date.now(),
            isAvatar: false,
            isAiSticker: false,
            isLottie: false,
            __field24: 0,
            emojis: '🔊',
            audioMessage: audioObj
        }

        const waMsg = generateWAMessageFromContent(
            from,
            {
                messageContextInfo: {
                    messageSecret: cryptoMod.randomBytes(32)
                },
                audioStickerMessage: {
                    message: {
                        stickerMessage: stickerMsgObj
                    }
                }
            },
            { userJid: conn.user?.id }
        )

        await conn.relayMessage(from, waMsg.message, {
            messageId: waMsg.key.id
        })

        await reaccionar('✔️')
    } catch (e) {
        await reaccionar('✖️')
        reply(`🪵 Error: ${e.message}`)
    }
    break
}