// category: utilidades
case 'sa':
case 'stickeraudio': {
    const desc = 'Crea stickers con audio'

    const baileys = await import('@whiskeysockets/baileys')
    const {
        downloadMediaMessage,
        normalizeMessageContent,
        proto,
        prepareWAMessageMedia,
        generateWAMessageFromContent
    } = baileys
    const stickerPkg = await import('wa-sticker-formatter')
    const { Sticker, StickerTypes } = stickerPkg
    const { spawn } = await import('child_process')
    const cryptoMod = await import('crypto')
    const pinoMod = await import('pino')
    const P = pinoMod.default || pinoMod

    const MAX_DURACION_SEG = 11
    const TMP_TTL_MS = 5 * 60 * 1000
    const tmpDir = join(__dirname, 'tmp')
    const archivosCreados = []

    const asegurarTmp = () => {
        if (!fs.existsSync(tmpDir)) {
            fs.mkdirSync(tmpDir, { recursive: true })
        }
    }

    const limpiarTmpAntiguos = () => {
        try {
            if (!fs.existsSync(tmpDir)) return
            const files = fs.readdirSync(tmpDir)
            let deleted = 0
            for (const file of files) {
                const filePath = join(tmpDir, file)
                try {
                    if (Date.now() - fs.statSync(filePath).mtimeMs > TMP_TTL_MS) {
                        fs.unlinkSync(filePath)
                        deleted++
                    }
                } catch {}
            }
            if (deleted > 0 && typeof chalk !== 'undefined') {
                console.log(chalk.yellow(`🧹 Limpiados ${deleted} archivos temporales`))
            }
        } catch {}
    }

    const limpiarArchivosTurno = () => {
        while (archivosCreados.length > 0) {
            const ruta = archivosCreados.pop()
            try {
                if (ruta && fs.existsSync(ruta)) fs.unlinkSync(ruta)
            } catch {}
        }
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
        const Message = proto?.Message
        const StickerMessage = proto?.Message?.StickerMessage
        const AudioMessage = proto?.Message?.AudioMessage
        if (!Message || !StickerMessage || !AudioMessage) return

        if (!StickerMessage.__audioStickerPatchedV4) {
            const origStkEncode = StickerMessage.encode.bind(StickerMessage)
            const origStkFrom = StickerMessage.fromObject.bind(StickerMessage)
            const origStkTo = StickerMessage.toObject.bind(StickerMessage)

            let nativoAudio = false
            try {
                const probe = origStkEncode({ audioMessage: { mimetype: 'audio/ogg; codecs=opus' } }).finish()
                nativoAudio = Boolean(probe && probe.length > 0)
            } catch {}

            if (!nativoAudio) {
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
            }

            StickerMessage.__audioStickerPatchedV4 = true
        }

        if (!Message.__audioStickerPatchedV4) {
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

            Message.__audioStickerPatchedV4 = true
        }
    }

    const extraerAudioOpusBuffer = (inputPath, duracion = MAX_DURACION_SEG) => {
        return new Promise((resolve, reject) => {
            const proc = spawn('ffmpeg', [
                '-hide_banner',
                '-loglevel', 'error',
                '-i', inputPath,
                '-vn',
                '-t', String(duracion),
                '-c:a', 'libopus',
                '-application', 'voip',
                '-b:a', '48k',
                '-vbr', 'on',
                '-ac', '1',
                '-ar', '48000',
                '-map_metadata', '-1',
                '-avoid_negative_ts', 'make_zero',
                '-f', 'ogg',
                'pipe:1'
            ], { stdio: ['ignore', 'pipe', 'pipe'] })

            const chunks = []
            const errChunks = []
            let terminado = false

            const timer = setTimeout(() => {
                if (!terminado) {
                    try { proc.kill('SIGKILL') } catch {}
                    reject(new Error('ffmpeg timeout al extraer audio'))
                }
            }, 25000)

            proc.stdout.on('data', (d) => chunks.push(d))
            proc.stderr.on('data', (d) => errChunks.push(d))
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
        })
    }

    asegurarTmp()
    limpiarTmpAntiguos()

    try {
        if (!isGroup) return

        const mainMsg = desempaquetarMensaje(msg.message) || {}
        const ctxInfo = mainMsg?.extendedTextMessage?.contextInfo
            || mainMsg?.imageMessage?.contextInfo
            || mainMsg?.videoMessage?.contextInfo
            || mainMsg?.audioMessage?.contextInfo
            || mainMsg?.stickerMessage?.contextInfo
            || mainMsg?.documentMessage?.contextInfo
            || {}

        const quotedRaw = ctxInfo?.quotedMessage
        const quoted = desempaquetarMensaje(quotedRaw)

        const audioData = mainMsg?.audioMessage || quoted?.audioMessage || null
        const imageData = mainMsg?.imageMessage || quoted?.imageMessage || null
        const videoData = mainMsg?.videoMessage || quoted?.videoMessage || null
        const stickerData = mainMsg?.stickerMessage || quoted?.stickerMessage || null

        const isAudio = Boolean(audioData)
        const isImage = Boolean(imageData)
        const isVideo = Boolean(videoData)
        const isSticker = Boolean(stickerData)

        if (!isAudio && !isVideo && !isImage && !isSticker) {
            return reply(`🔊 *Responde a un video con audio o a un audio con* \`${usedPrefix}sa\``)
        }

        if (isVideo) {
            const duration = Number(videoData?.seconds || 0)
            if (duration > 15) {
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
                : { key: { remoteJid: from, id: ctxInfo?.stanzaId || msg.key.id, participant: ctxInfo?.participant }, message: { audioMessage: audioData } }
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
                quality: isVideo ? 20 : 50,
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
                quality: 50,
                background: 'transparent'
            })
            stickerBuffer = await sticker.toBuffer()
        }

        if (!rawAudioBuffer) {
            return reply(`🔊 *Responde a un video que tenga audio o a un audio para crear el* \`Sticker con audio\``)
        }

        const idTmp = `${Date.now()}_${cryptoMod.randomBytes(3).toString('hex')}`
        const inPath = join(tmpDir, `sa_in_${idTmp}.bin`)
        archivosCreados.push(inPath)
        fs.writeFileSync(inPath, rawAudioBuffer)

        const opusBuffer = await extraerAudioOpusBuffer(inPath, duracionSeg)

        parchearProtoAudioSticker()

        const [stickerMedia, audioMedia] = await Promise.all([
            prepareWAMessageMedia(
                { sticker: stickerBuffer },
                { upload: conn.waUploadToServer }
            ),
            prepareWAMessageMedia(
                { audio: opusBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true },
                { upload: conn.waUploadToServer, mediaTypeOverride: 'ptt' }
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
    } catch (e) {
        reply(`🪵 Error: ${e.message}`)
    } finally {
        limpiarArchivosTurno()
        limpiarTmpAntiguos()
    }
    break
}
