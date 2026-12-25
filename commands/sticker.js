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
        let stickerBuffer
        try {
            const { Sticker, StickerTypes } = await import('wa-sticker-formatter')
            const sticker = new Sticker(buffer, {
                pack: userPack,
                author: userAuthor,
                type: StickerTypes.FULL,
                categories: ['🤩', '🎉'],
                quality: stQuality,
                background: 'transparent'
            })
            stickerBuffer = await sticker.toBuffer()
        } catch {
            const { mkdtemp, writeFile, readFile, rm, mkdir } = await import('fs/promises')
            const { join } = await import('path')
            const { tmpdir } = await import('os')
            const { execFile } = await import('child_process')
            const { promisify } = await import('util')
            const ejecutar = promisify(execFile)
            await mkdir(tmpdir(), { recursive: true })
            const dir = await mkdtemp(join(tmpdir(), 'sticker-'))
            try {
                const input = join(dir, 'entrada')
                const output = join(dir, 'sticker.webp')
                await writeFile(input, buffer)
                await ejecutar('ffmpeg', [
                    '-nostdin', '-y', '-v', 'error',
                    '-i', input,
                    '-an',
                    '-vf', 'scale=512:512:force_original_aspect_ratio=decrease:flags=bicubic,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=black@0,setsar=1',
                    ...(isVideo ? ['-t', '15', '-loop', '0', '-vsync', '0'] : ['-frames:v', '1']),
                    '-c:v', 'libwebp',
                    '-lossless', '0',
                    '-q:v', String(stQuality),
                    output
                ], { timeout: 120000 })
                stickerBuffer = await readFile(output)
            } finally {
                await rm(dir, { recursive: true, force: true }).catch(() => {})
            }
        }
        await conn.sendMessage(from, { sticker: stickerBuffer }, { quoted: msg })

    } catch (e) {
        reply(`🪵 Error: ${e.message}`)
    }
    break
}