// category: utilidades
case 's': {
    const desc = 'ᴄʀᴇᴀʀ sᴛɪᴄᴋᴇʀ'
    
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

    try {
        if (!isGroup) return
        const ctxInfo = msg.message?.extendedTextMessage?.contextInfo
        const quoted = ctxInfo?.quotedMessage
        const isImage = msg.message?.imageMessage || quoted?.imageMessage
        const isVideo = msg.message?.videoMessage || quoted?.videoMessage
        const isSticker = msg.message?.stickerMessage || quoted?.stickerMessage

        if (!isImage && !isVideo && !isSticker) {
            return reply(`🍄 *Debes responder a una imagen para hacerlo* \`Sticker\``)
        }

        if (isVideo) {
            const duration = msg.message?.videoMessage?.seconds || quoted?.videoMessage?.seconds
            if (duration > 15) {
                return reply(`⚠️ *El video es demasiado largo. El límite para stickers es de* _15 segundos_.`)
            }
        }

        const messageToDownload = quoted
            ? {
                key: {
                    remoteJid: from,
                    id: ctxInfo?.stanzaId || msg.key.id,
                    ...(ctxInfo?.participant ? { participant: ctxInfo.participant } : {})
                },
                message: quoted
            }
            : msg
        const buffer = await downloadMediaMessage(
            messageToDownload,
            'buffer',
            {},
            { logger: P({ level: 'silent' }), reuploadRequest: conn.updateMediaMessage }
        )

        let [customPack, customAuthor] = q.split('/') 

        const targetUser = global.db.data.users[realSender] || global.db.data.users[sender]
        const userPack = customPack ? customPack.trim() : (targetUser?.stickerPack || global.packname)
        const userAuthor = customAuthor ? customAuthor.trim() : (targetUser?.stickerAuthor || global.dev)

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
}