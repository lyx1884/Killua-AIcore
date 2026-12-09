// category: descargas
case 'tiktok2': {
    const desc = 'Descarga videos de TikTok-V2'

    if (!isGroup) return
    if (!q) return reply('🪵 Ingresa un enlace de \`TikTok.\`')

    const isUrl = /tiktok\.com/i.test(q)
    if (!isUrl) return reply('🪵 *Ingresa un enlace válido de TikTok*')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        const response = await axios.get(`https://api.brayanofc.shop/dl/tiktok?url=${encodeURIComponent(q)}&key=${global.apikey}`, { timeout: 30000 })
        
        if (!response.data?.status) {
            return reply('> ✐ No se pudo obtener el video')
        }

        const result = response.data.data || response.data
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
┃ \`Vistas\`: *${formatNumber(stats.plays || stats.views)}*
┃ \`Likes\`: *${formatNumber(stats.likes)}*
┃ \`Comentarios\`: *${formatNumber(stats.comments)}*
┃ \`Compartido\`: *${formatNumber(stats.shares)}*
┃ \`Descargas\`: *${formatNumber(stats.downloads)}*
┃ \`Enlace\`: *${q}*
┃ \`Pedido por:\` *@${sender.split('@')[0]}*
*┗━━━━❏*`

        const videoUrl = result.dl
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
        console.error('Error en tiktok2:', e)
        reply(`> ✐ Error: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}