// category: descargas
case 'insta': {
    const desc = 'Descargar contenido de Instagram'
    if (!q) return reply('🌵 Ingresa un enlace de \`Instagram\`')

    const isUrl = /instagram\.com/i.test(q)
    if (!isUrl) return reply('🪵 *Ingresa un enlace válido de Instagram*')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        let mediaUrls = []
        let seenUrls = new Set()

        // API stellarwa instagram
        try {
            const stellarRes = await axios.get(`https://api.stellarwa.xyz/dl/instagram?url=${encodeURIComponent(q)}&key=${global.apikey}`, { timeout: 15000 })

            if (stellarRes.data?.status && stellarRes.data?.data && Array.isArray(stellarRes.data.data)) {
                for (const item of stellarRes.data.data) {
                    if (item.url && !seenUrls.has(item.url)) {
                        seenUrls.add(item.url)
                        mediaUrls.push({
                            url: item.url,
                            thumbnail: item.thumbnail || null
                        })
                    }
                }
            }
        } catch (e) {
            console.log('Error en stellarwa instagram:', e.message)
        }

        if (mediaUrls.length === 0) {
            return reply('> ✐ No se pudo obtener el contenido. Asegúrate de que el enlace sea público.')
        }

        for (let i = 0; i < mediaUrls.length; i++) {
            const media = mediaUrls[i]
            let mediaUrl = media.url
            const isVideo = mediaUrl.includes('.mp4')
            const isImage = mediaUrl.includes('.jpg') || mediaUrl.includes('.png') || mediaUrl.includes('.jpeg')

            const caption = `*┏━━━━❏*
┃ \`Título\`: *Post de Instagram*
┃ \`Tipo\`: *${isVideo ? 'Video/Reel' : 'Imagen'}*
┃ \`Elemento\`: *${i + 1}/${mediaUrls.length}*
┃ \`Enlace\`: *${q}*
┃ *_Pedido por_*: @${sender.split('@')[0]}
*┗━━━━❏*`

            try {
                // 🔴 Para videos: enviar directamente por URL (sin descargar buffer)
                if (isVideo) {
                    await conn.sendMessage(from, { 
                        video: { url: mediaUrl }, 
                        caption: caption,
                        mentions: [sender],
                        mimetype: 'video/mp4' 
                    }, { quoted: msg })
                } 
                else if (isImage) {
                    // Para imágenes: descargar buffer (son más livianas)
                    const mediaBuffer = await axios.get(mediaUrl, { 
                        responseType: 'arraybuffer', 
                        timeout: 30000 
                    }).then(r => Buffer.from(r.data))
                    
                    await conn.sendMessage(from, { 
                        image: mediaBuffer, 
                        caption: caption,
                        mentions: [sender]
                    }, { quoted: msg })
                }
            } catch (downloadErr) {
                console.log(`Error con media ${i + 1}:`, downloadErr.message)
                
                // 🔴 Si falla, enviar solo el enlace directo
                await conn.sendMessage(from, { 
                    text: `*📎 Media ${i + 1}*\n🔗 ${mediaUrl}` 
                }, { quoted: msg })
            }
        }

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en insta:', e)
        reply(`> ✐ Error: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}