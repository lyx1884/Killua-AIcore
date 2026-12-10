// category: utilidades
case 's': {
    const desc = 'Crea stickers (imagen, video, sticker o con audio)'

    // 🔴 LIMPIAR ARCHIVOS TEMPORALES ANTIGUOS
    try {
        const tmpDir = join(__dirname, 'tmp')
        if (fs.existsSync(tmpDir)) {
            const files = fs.readdirSync(tmpDir)
            let deleted = 0
            for (const file of files) {
                const filePath = join(tmpDir, file)
                // Borrar archivos con más de 5 minutos
                if (Date.now() - fs.statSync(filePath).mtimeMs > 300000) {
                    fs.unlinkSync(filePath)
                    deleted++
                }
            }
            if (deleted > 0) console.log(chalk.yellow(`🧹 Limpiados ${deleted} archivos temporales`))
        }
    } catch (e) {}

    const parchearProtoAudioStickerLocal = () => {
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

    const convertirAudioOpus = async (audioBuffer) => {
        const tmpDir = join(__dirname, 'tmp')
        if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true })
        const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
        const inPath = join(tmpDir, `in_${id}.bin`)
        const outPath = join(tmpDir, `out_${id}.ogg`)

        fs.writeFileSync(inPath, audioBuffer)

        const { execFile } = await import('child_process')
        await new Promise((resolve, reject) => {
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
                (err) => (err ? reject(err) : resolve())
            )
        })

        const outBuffer = fs.readFileSync(outPath)
        try { fs.unlinkSync(inPath) } catch {}
        try { fs.unlinkSync(outPath) } catch {}
        return outBuffer
    }

    try {
        if (!isGroup) return

        const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
        const isImage = msg.message?.imageMessage || quoted?.imageMessage
        const isVideo = msg.message?.videoMessage || quoted?.videoMessage
        const isSticker = msg.message?.stickerMessage || quoted?.stickerMessage
        const isAudio = msg.message?.audioMessage || quoted?.audioMessage

        if (!isImage && !isVideo && !isSticker && !isAudio) {
            return reply(`🍄 *Debes responder a una imagen, video, sticker o audio para hacerlo* \`Sticker\``)
        }

        if (isVideo) {
            const duration = msg.message?.videoMessage?.seconds || quoted?.videoMessage?.seconds
            if (duration > 15) {
                return reply(`⚠️ *El video es demasiado largo. El límite para stickers es de* _15 segundos_.`)
            }
        }

        let [customPack, customAuthor] = (q || '').split('/')
        const userPack = customPack ? customPack.trim() : (global.db.data.users[sender]?.stickerPack || global.packname)
        const userAuthor = customAuthor ? customAuthor.trim() : (global.db.data.users[sender]?.stickerAuthor || global.dev)

        // Si viene audio (citado o directo), armamos el sticker con audio
        if (isAudio) {
            const audioMsgObj = msg.message?.audioMessage ? msg : { message: { audioMessage: quoted.audioMessage } }
            const rawAudioBuffer = await downloadMediaMessage(
                audioMsgObj,
                'buffer',
                {},
                { logger: P({ level: 'silent' }), reuploadRequest: conn.updateMediaMessage }
            )

            let mediaParaStickerBuffer = null
            let esAnimado = Boolean(isVideo)

            if (isImage || isVideo || isSticker) {
                const mediaMsgObj = (msg.message?.imageMessage || msg.message?.videoMessage || msg.message?.stickerMessage)
                    ? msg
                    : { message: isImage ? { imageMessage: quoted.imageMessage } : isVideo ? { videoMessage: quoted.videoMessage } : { stickerMessage: quoted.stickerMessage } }

                const baseBuffer = await downloadMediaMessage(
                    mediaMsgObj,
                    'buffer',
                    {},
                    { logger: P({ level: 'silent' }), reuploadRequest: conn.updateMediaMessage }
                )

                const stQuality = isVideo ? 20 : 50
                const sticker = new Sticker(baseBuffer, {
                    pack: userPack,
                    author: userAuthor,
                    type: StickerTypes.FULL,
                    categories: ['🤩', '🎉'],
                    quality: stQuality,
                    background: 'transparent'
                })
                mediaParaStickerBuffer = await sticker.toBuffer()
            } else {
                // Solo audio: generamos un sticker base limpio con el pack y autor del usuario
                const canvasPng = Buffer.from(
                    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
                    'base64'
                )
                const sticker = new Sticker(canvasPng, {
                    pack: userPack,
                    author: userAuthor,
                    type: StickerTypes.FULL,
                    categories: ['🔊'],
                    quality: 50,
                    background: 'transparent'
                })
                mediaParaStickerBuffer = await sticker.toBuffer()
            }

            const opusBuffer = await convertirAudioOpus(rawAudioBuffer)
            const duracionSeg = Math.max(1, Math.min(60, Number(msg.message?.audioMessage?.seconds || quoted?.audioMessage?.seconds || 5)))

            parchearProtoAudioStickerLocal()

            const { prepareWAMessageMedia, generateWAMessageFromContent } = await import('@whiskeysockets/baileys')
            const cryptoMod = await import('crypto')

            const [stickerMedia, audioMedia] = await Promise.all([
                prepareWAMessageMedia(
                    { sticker: mediaParaStickerBuffer },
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
            break
        }

        // Flujo normal de sticker (imagen, video o sticker)
        const messageToDownload = quoted ? { message: quoted } : msg
        const buffer = await downloadMediaMessage(
            messageToDownload,
            'buffer',
            {},
            { logger: P({ level: 'silent' }), reuploadRequest: conn.updateMediaMessage }
        )

        const stQuality = isVideo ? 20 : 50
        const sticker = new Sticker(buffer, {
            pack: userPack,
            author: userAuthor,
            type: StickerTypes.FULL,
            categories: ['🤩', '🎉'],
            quality: stQuality,
            background: 'transparent'
        })

        const stickerBuffer = await sticker.toBuffer()
        await conn.sendMessage(from, { sticker: stickerBuffer }, { quoted: msg })

    } catch (e) {
        reply(`🪵 Error: ${e.message}`)
    }
    break