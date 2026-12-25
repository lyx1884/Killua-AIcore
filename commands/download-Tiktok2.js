// category: descargas
case 'tiktok2': {
    const desc = 'ᴅᴇsᴄᴀʀɢᴀ ᴛɪᴋᴛᴏᴋ ᴠ2'

    if (!isGroup) return
    if (!q) return reply('Ingresa un enlace de *TikTok.*')

    const isUrl = /tiktok\.com/i.test(q)
    if (!isUrl) return reply('*Ingresa un enlace válido de TikTok*')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })
    if (!String(global.apikey || '').trim()) return reply('> ✐ `SYLPHYY_API_KEY` *no está configurada en .env*')

    try {
        const apiUrl = `https://sylphyy.xyz/download/tiktok?url=${encodeURIComponent(q)}&api_key=${global.apikey}`
        
        const response = await axios.get(apiUrl, { timeout: 30000 })
        const data = response.data

        // Imprimir la respuesta en consola por si falla
        console.log('--- RESPUESTA DE SYLPHYY (TIKTOK) ---')
        console.log(JSON.stringify(data, null, 2))

        const result = data?.result || data?.data || data
        
        // Buscador flexible del enlace del video
        const videoUrl = result?.dl 
                      || result?.video 
                      || result?.play 
                      || result?.download_url 
                      || result?.url
                      || data?.dl

        if (!videoUrl || typeof videoUrl !== 'string') {
            throw new Error('La API no devolvió un enlace de video válido')
        }

        // Buscador flexible de estadísticas
        const stats = result?.stats || result?.statistics || data?.stats || {}
        const author = result?.author || result?.user || data?.author || {}
        
        const formatNumber = (num) => {
            if (!num || isNaN(num)) return '0'
            const n = Number(num)
            if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M'
            if (n >= 1000) return (n / 1000).toFixed(1) + 'K'
            return n.toString()
        }

        // Extrayendo las estadísticas con múltiples nombres posibles
        const vistas = stats.plays || stats.views || stats.play_count || result?.play_count || 0
        const likes = stats.likes || stats.digg_count || result?.digg_count || 0
        const comentarios = stats.comments || stats.comment_count || result?.comment_count || 0
        const compartidos = stats.shares || stats.share_count || result?.share_count || 0
        const descargas = stats.downloads || stats.download_count || result?.download_count || 0

        const caption = `*┏━━━━❏*
┃ \`Título\`: *${result.title || result.desc || 'Sin título'}*
┃ \`Autor\`: *${author.nickname || 'Desconocido'} (@${author.unique_id || author.username || 'unknown'})*
┃ \`Vistas\`: *${formatNumber(vistas)}*
┃ \`Likes\`: *${formatNumber(likes)}*
┃ \`Comentarios\`: *${formatNumber(comentarios)}*
┃ \`Compartido\`: *${formatNumber(compartidos)}*
┃ \`Descargas\`: *${formatNumber(descargas)}*
┃ \`Enlace\`: *${q}*
┃ \`Pedido por:\` *@${sender.split('@')[0]}*
*┗━━━━❏*`

        const videoBuffer = await axios.get(videoUrl, { 
            responseType: 'arraybuffer',
            timeout: 60000
        }).then(r => Buffer.from(r.data))
        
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