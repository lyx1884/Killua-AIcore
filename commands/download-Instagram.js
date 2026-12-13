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

        console.log('--- RESPUESTA DE SYLPHYY (INSTAGRAM) ---')
        console.log(JSON.stringify(data, null, 2))

        let mediaUrls = []
        let seenUrls = new Set()

        // 1. Buscar los medios (videos/imágenes)
        const arrayMedios = data?.data || data?.result || data?.resultados || data?.medias

        if (Array.isArray(arrayMedios)) {
            for (const item of arrayMedios) {
                const url = typeof item === 'string' ? item : (item.url || item.dl || item.link)
                if (url && !seenUrls.has(url)) {
                    seenUrls.add(url)
                    mediaUrls.push({
                        url: url,
                        type: item?.type || (url.includes('.mp4') ? 'video' : 'image')
                    })
                }
            }
        } else if (typeof data?.url === 'string') {
            mediaUrls.push({ url: data.url, type: data.url.includes('.mp4') ? 'video' : 'image' })
        }

        if (mediaUrls.length === 0) {
            throw new Error('La API no devolvió un enlace de media válido')
        }

        // 2. Extraer datos del post y ESTADÍSTICAS
        const result = data?.result || data?.data || data
        const title = result?.title || result?.desc || result?.caption || 'Post de Instagram'
        const author = result?.author || result?.user || result?.username || 'Desconocido'
        
        // Buscador flexible de estadísticas
        const stats = result?.stats || result?.statistics || data?.stats || {}
        
        const formatNumber = (num) => {
            if (!num || isNaN(num)) return '0'
            const n = Number(num)
            if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M'
            if (n >= 1000) return (n / 1000).toFixed(1) + 'K'
            return n.toString()
        }

        const vistas = stats.plays || stats.views || stats.view_count || stats.play_count || 0
        const likes = stats.likes || stats.like_count || 0
        const comentarios = stats.comments || stats.comment_count || 0

        for (let i = 0; i < mediaUrls.length; i++) {
            const media = mediaUrls[i]
            const isVideo = media.type === 'video'
            
            // 3. Caption con diseño unificado y estadísticas
            const caption = `*┏━━━━❏*
┃ \`Título\`: *${title.substring(0, 50)}${title.length > 50 ? '...' : ''}*
┃ \`Autor\`: *${author}*
┃ \`Vistas\`: *${formatNumber(vistas)}*
┃ \`Likes\`: *${formatNumber(likes)}*
┃ \`Comentarios\`: *${formatNumber(comentarios)}*
┃ \`Tipo\`: *${isVideo ? 'Video/Reel' : 'Imagen'}*
┃ \`Elemento\`: *${i + 1}/${mediaUrls.length}*
┃ \`Enlace\`: *${q}*
┃ \`Pedido por\`: *@${sender.split('@')[0]}*
*┗━━━━❏*`

            try {
                if (isVideo) {
                    await conn.sendMessage(from, { 
                        video: { url: media.url }, 
                        caption: caption,
                        mentions: [sender],
                        mimetype: 'video/mp4' 
                    }, { quoted: msg })
                } 
                else {
                    const mediaBuffer = await axios.get(media.url, { 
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
                await conn.sendMessage(from, { 
                    text: `*Media ${i + 1}*\n${media.url}` 
                }, { quoted: msg })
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