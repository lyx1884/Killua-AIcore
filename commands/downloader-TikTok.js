// category: descargas
case 'tiktok': {
    const desc = 'Descarga videos de TikTok'

    // Función para convertir imagen + audio a video
    async function convertImageToVideo(chatId, imageUrl, audioUrl, caption, conn, quotedMsg, sender) {
        const crypto = await import('crypto')
        const fs = await import('fs')
        const path = await import('path')
        const { exec } = await import('child_process')
        const { promisify } = await import('util')
        const execPromise = promisify(exec)

        let tempImagePath, tempAudioPath, tempVideoPath;

        try {
            const fileId = crypto.randomBytes(8).toString('hex')
            const tempDir = './tmp'

            if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true })

            tempImagePath = path.join(tempDir, `img_${fileId}.jpg`)
            tempAudioPath = path.join(tempDir, `aud_${fileId}.mp3`)
            tempVideoPath = path.join(tempDir, `vid_${fileId}.mp4`)

            const imgRes = await axios.get(imageUrl, { responseType: 'arraybuffer' })
            fs.writeFileSync(tempImagePath, Buffer.from(imgRes.data))

            const audioRes = await axios.get(audioUrl, { responseType: 'arraybuffer' })
            fs.writeFileSync(tempAudioPath, Buffer.from(audioRes.data))

            try {
                await execPromise('ffmpeg -version')
            } catch {
                throw new Error('ffmpeg no está instalado')
            }

            const ffmpegCommand = `ffmpeg -y -loop 1 -i "${tempImagePath}" -i "${tempAudioPath}" ` +
                                  `-c:v libx264 -preset ultrafast -tune stillimage ` +
                                  `-pix_fmt yuv420p -c:a aac -b:a 128k -shortest -movflags +faststart ` +
                                  `-vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" "${tempVideoPath}"`

            await execPromise(ffmpegCommand, { timeout: 60000 })

            if (!fs.existsSync(tempVideoPath)) throw new Error('✐ No se pudo crear el \`video\`')

            const videoBuffer = fs.readFileSync(tempVideoPath)
            await conn.sendMessage(chatId, {
                video: videoBuffer,
                caption: caption,
                mentions: [sender],
                mimetype: 'video/mp4'
            }, { quoted: quotedMsg })

        } catch (error) {
            console.error('Error en conversión:', error)
            await conn.sendMessage(chatId, {
                image: { url: imageUrl },
                caption: caption,
                mentions: [sender]
            }, { quoted: quotedMsg })
        } finally {
            for (const file of [tempImagePath, tempAudioPath, tempVideoPath]) {
                if (file && fs.existsSync(file)) {
                    try { fs.unlinkSync(file) } catch (e) {}
                }
            }
        }
    }

    if (!isGroup) return
    if (!q) return reply('🪵 Ingresa un enlace de \`TikTok.\`')

    const isUrl = /tiktok\.com/i.test(q)
    if (!isUrl) return reply('🪵 *Ingresa un enlace válido de TikTok*')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        // Usar API de tikwm.com (original)
        const response = await axios.get(`https://www.tikwm.com/api/?url=${encodeURIComponent(q)}&hd=1`, { timeout: 30000 })

        if (!response.data?.data) {
            return reply('> ✐ No se pudo obtener el video')
        }

        const result = response.data.data
        const stats = result.stats || {}
        const author = result.author || {}

        const formatNumber = (num) => {
            if (!num) return '0'
            if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
            if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
            return num.toString()
        }

        const caption = `*┏━━━━❏*
┃ \`Título\`: *${result.title || 'Sin título'}*
┃ \`Autor\`: *${author.nickname || 'Desconocido'} (@${author.unique_id || 'unknown'})*
┃ \`Duración\`: *${result.duration || '0:00'}*
┃ \`Vistas\`: *${formatNumber(stats.play_count || stats.views)}*
┃ \`Likes\`: *${formatNumber(stats.digg_count || stats.likes)}*
┃ \`Comentarios\`: *${formatNumber(stats.comment_count || stats.comments)}*
┃ \`Compartido\`: *${formatNumber(stats.share_count || stats.shares)}*
┃ \`Enlace\`: *${q}*
┃ \`Pedido por:\` *@${sender.split('@')[0]}*
*┗━━━━❏*`

        // Verificar si es imagen con audio
        if (result.images && result.images.length === 1 && result.music) {
            await convertImageToVideo(from, result.images[0], result.music, caption, conn, msg, sender)
            return
        }

        // Video normal
        const videoUrl = result.play || result.hdplay
        if (!videoUrl) throw new Error('No se pudo obtener el video')

        const videoBuffer = await axios.get(videoUrl, { responseType: 'arraybuffer' }).then(r => Buffer.from(r.data))
        await conn.sendMessage(from, { 
            video: videoBuffer, 
            caption: caption,
            mentions: [sender],
            mimetype: 'video/mp4' 
        }, { quoted: msg })

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en tiktok:', e)
        reply(`> ✐ Error: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}