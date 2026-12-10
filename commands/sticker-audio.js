// category: utilidades
case 'sa':
case 'stickeraudio': {
    const desc = 'Crea stickers con audio'

    const baileys = await import('@whiskeysockets/baileys')
    const { downloadMediaMessage, proto, prepareWAMessageMedia, generateWAMessageFromContent } = baileys
    const stickerPkg = await import('wa-sticker-formatter')
    const { Sticker, StickerTypes } = stickerPkg
    const { execFile } = await import('child_process')
    const cryptoMod = await import('crypto')
    const pinoMod = await import('pino')
    const P = pinoMod.default || pinoMod

    const TMP_TTL_MS = 5 * 60 * 1000
    const tmpDir = join(__dirname, 'tmp')

    const limpiarTmp = () => {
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

    const borrarSeguro = (rutas = []) => {
        for (const r of rutas) {
            if (!r) continue
            try {
                if (fs.existsSync(r)) fs.unlinkSync(r)
            } catch {}
        }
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

    const convertirAudioOpus = (mediaBuffer) => {
        return new Promise((resolve, reject) => {
            if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true })
            const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
            const inPath = join(tmpDir, `in_${id}.bin`)
            const outPath = join(tmpDir, `out_${id}.ogg`)

            fs.writeFileSync(inPath, mediaBuffer)

            execFile(
                'ffmpeg',
                [
                    '-y',
                    '-i', inPath,
                    '-vn',
                    '-c:a', 'libopus',
                    '-b:a', '48k',
                    '-ar', '48000',
                    '-ac', '1',
                    '-f', 'ogg',
                    outPath
                ],
                { timeout: 25000 },
                (err) => {
                    if (err) {
                        borrarSeguro([inPath, outPath])
                        return reject(err)
                    }
                    try {
                        const outBuf = fs.readFileSync(outPath)
                        borrarSeguro([inPath, outPath])
                        resolve(outBuf)
                    } catch (readErr) {
                        borrarSeguro([inPath, outPath])
                        reject(readErr)
                    }
                }
            )
        })
    }

    limpiarTmp()

    try {
        if (!isGroup) return

        const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        const isAudio = msg.message?.audioMessage || quoted?.audioMessage
        const isImage = msg.message?.imageMessage || quoted?.imageMessage
        const isVideo = msg.message?.videoMessage || quoted?.videoMessage
        const isSticker = msg.message?.stickerMessage || quoted?.stickerMessage

        if (!isAudio && !isVideo && !isImage && !isSticker) {
            return reply(`🔊 *Responde a un video, audio o imagen con* \`stickeraudio\` / \`sa\``)
        }

        if (isVideo) {
            const duration = msg.message?.videoMessage?.seconds || quoted?.videoMessage?.seconds
            if (duration > 15) {
                return reply(`⚠️ *El video es demasiado largo. El límite para stickers es de* _15 segundos_.`)
            }
        }

        const [customPack, customAuthor] = String(q || '').split('/')
        const userPack = customPack && customPack.trim()
            ? customPack.trim()
            : (global.db.data.users[sender]?.stickerPack || global.packname)
        const userAuthor = customAuthor && customAuthor.trim()
            ? customAuthor.trim()
            : (global.db.data.users[sender]?.stickerAuthor || global.dev)

        let rawAudioBuffer = null
        let duracionSeg = 5

        if (isAudio) {
            const audioMsgObj = msg.message?.audioMessage
                ? msg
                : { message: { audioMessage: quoted.audioMessage } }
            rawAudioBuffer = await downloadMediaMessage(
                audioMsgObj,
                'buffer',
                {},
                { logger: P({ level: 'silent' }), reuploadRequest: conn.updateMediaMessage }
            )
            duracionSeg = Math.max(
                1,
                Math.min(60, Number(msg.message?.audioMessage?.seconds || quoted?.audioMessage?.seconds || 5))
            )
        }

        let stickerBuffer
        let esAnimado = false

        if (isImage || isVideo || isSticker) {
            esAnimado = Boolean(isVideo)

            const mediaMsgObj = (msg.message?.imageMessage || msg.message?.videoMessage || msg.message?.stickerMessage)
                ? msg
                : {
                    message: isImage
                        ? { imageMessage: quoted.imageMessage }
                        : isVideo
                            ? { videoMessage: quoted.videoMessage }
                            : { stickerMessage: quoted.stickerMessage }
                }

            const baseBuffer = await downloadMediaMessage(
                mediaMsgObj,
                'buffer',
                {},
                { logger: P({ level: 'silent' }), reuploadRequest: conn.updateMediaMessage }
            )

            // Si respondieron a un video y no hay audio aparte, extraemos el audio del mismo video
            if (!rawAudioBuffer && isVideo) {
                rawAudioBuffer = baseBuffer
                duracionSeg = Math.max(
                    1,
                    Math.min(15, Number(msg.message?.videoMessage?.seconds || quoted?.videoMessage?.seconds || 5))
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
            return reply(`🔊 *Responde a un video con audio o a un audio para crear el* \`Sticker con audio\``)
        }

        const opusBuffer = await convertirAudioOpus(rawAudioBuffer)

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
        limpiarTmp()
    }
    break
}
