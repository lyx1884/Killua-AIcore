// category: descargas
case 'insta': {
    const desc = 'Descargar contenido de Instagram'
    if (!q) return reply('Ingresa un enlace de *Instagram*')

    const isUrl = /instagram\.com/i.test(q)
    if (!isUrl) return reply('*Ingresa un enlace válido de Instagram*')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        // API Sylphyy Instagram
        const apiUrl = `https://sylphyy.xyz/download/instagram?url=${encodeURIComponent(q)}&api_key=${global.apikey}`
        const res = await axios.get(apiUrl, { timeout: 30000 })
        const data = res.data

        let mediaUrls = []
        let seenUrls = new Set()

        // Buscador flexible de enlaces
        const arrayMedios = data?.data || data?.result || data?.resultados || data?.medias

        if (Array.isArray(arrayMedios)) {
            for (const item of arrayMedios) {
                const url = typeof item === 'string' ? item : (item.url || item.dl || item.link)
                if (url && !seenUrls.has(url)) {
                    seenUrls.add(url)
                    mediaUrls.push(url)
                }
            }
        } else if (typeof data?.url === 'string') {
            mediaUrls.push(data.url)
        } else if (typeof data?.result === 'string') {
            mediaUrls.push(data.result)
        }

        if (mediaUrls.length === 0) {
            throw new Error('La API no devolvió un enlace válido')
        }

        // Extraer datos si la API los da (Título y Autor)
        const result = data?.result || data?.data || data
        const title = result?.title || result?.desc || result?.caption || 'Post de Instagram'
        const author = result?.author || result?.user || result?.username || 'Desconocido'

        for (let i = 0; i < mediaUrls.length; i++) {
            const mediaUrl = mediaUrls[i]
            
            const caption = `*┏━━━━❏*
┃ \`Título\`: *${title.substring(0, 50)}${title.length > 50 ? '...' : ''}*
┃ \`Autor\`: *${author}*
┃ \`Tipo\`: *Video*
┃ \`Elemento\`: *${i + 1}/${mediaUrls.length}*
┃ \`Enlace\`: *${q}*
┃ \`Pedido por\`: *@${sender.split('@')[0]}*
*┗━━━━❏*`

            try {
                // Enviar directamente por URL como video
                await conn.sendMessage(from, { 
                    video: { url: mediaUrl }, 
                    caption: caption,
                    mentions: [sender],
                    mimetype: 'video/mp4' 
                }, { quoted: msg })
                
            } catch (downloadErr) {
                // Si falla la URL directa, descargar y forzar el envío
                try {
                    const mediaBuffer = await axios.get(mediaUrl, { 
                        responseType: 'arraybuffer', 
                        timeout: 30000 
                    }).then(r => Buffer.from(r.data))

                    await conn.sendMessage(from, { 
                        video: mediaBuffer, 
                        caption: caption,
                        mentions: [sender],
                        mimetype: 'video/mp4' 
                    }, { quoted: msg })
                } catch (err) {
                    await conn.sendMessage(from, { text: `*Media ${i + 1}*\n${mediaUrl}` }, { quoted: msg })
                }
            }
        }

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en insta:', e?.response?.status, e?.response?.data || e.message)
        reply(`> ✐ Error: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}