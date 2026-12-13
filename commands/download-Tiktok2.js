// category: descargas
case 'tiktok2': {
    const desc = 'Descarga videos de TikTok-V2'

    if (!isGroup) return
    if (!q) return reply('Ingresa un enlace de \`TikTok.\`')

    const isUrl = /tiktok\.com/i.test(q)
    if (!isUrl) return reply('*Ingresa un enlace válido de TikTok*')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        // 🔴 API de Sylphyy usando global.apikey
        const apiUrl = `https://sylphyy.xyz/search/tiktok?url=${encodeURIComponent(q)}&api_key=${global.apikey}`
        
        const response = await axios.get(apiUrl, { timeout: 30000 })
        const data = response.data

        // Verificamos si la respuesta fue exitosa
        if (data?.status === false || data?.error) {
            console.log('Error de API TikTok:', data)
            return reply('> ✐ No se pudo obtener el video (Error de API)')
        }

        // Intentamos extraer los datos desde varias rutas posibles (por si cambia el JSON)
        const result = data?.result || data?.data || data
        
        // Buscamos el enlace del video de forma flexible
        const videoUrl = result?.dl 
                      || result?.video 
                      || result?.play 
                      || result?.download_url 
                      || result?.url
                      || data?.dl

        if (!videoUrl || typeof videoUrl !== 'string') {
            console.log('JSON inesperado de Sylphyy (TikTok):', JSON.stringify(data, null, 2))
            throw new Error('La API no devolvió un enlace de video válido')
        }

        // Extraemos los datos para el texto
        const stats = result?.stats || result?.statistics || {}
        const author = result?.author || result?.user || {}
        
        const formatNumber = (num) => {
            if (!num) return '0'
            const n = Number(num)
            if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M'
            if (n >= 1000) return (n / 1000).toFixed(1) + 'K'
            return n.toString()
        }

        const caption = `*┏━━━━❏*
┃ \`Título\`: *${result.title || 'Sin título'}*
┃ \`Autor\`: *${author.nickname || 'Desconocido'} (@${author.unique_id || author.username || 'unknown'})*
┃ \`Vistas\`: *${formatNumber(stats.plays || stats.views || stats.play_count)}*
┃ \`Likes\`: *${formatNumber(stats.likes || stats.digg_count)}*
┃ \`Comentarios\`: *${formatNumber(stats.comments || stats.comment_count)}*
┃ \`Compartido\`: *${formatNumber(stats.shares || stats.share_count)}*
┃ \`Descargas\`: *${formatNumber(stats.downloads || stats.download_count)}*
┃ \`Enlace\`: *${q}*
┃ \`Pedido por:\` *@${sender.split('@')[0]}*
*┗━━━━❏*`

        // Descargamos el video en memoria
        const videoBuffer = await axios.get(videoUrl, { 
            responseType: 'arraybuffer',
            timeout: 60000
        }).then(r => Buffer.from(r.data))
        
        // Enviamos el video
        await conn.sendMessage(from, { 
            video: videoBuffer, 
            caption: caption,
            mentions: [sender],
            mimetype: 'video/mp4' 
        }, { quoted: msg })

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en tiktok2:', e?.response?.status, e?.response?.data || e.message)
        reply(`> ✐ Error: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}