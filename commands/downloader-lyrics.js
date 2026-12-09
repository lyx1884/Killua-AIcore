// category: descargas
case 'lyrics': {
    const desc = 'Buscar letras de canciones'
    if (!text) return reply('🍃 *Ingresa el nombre de la canción*')
    
    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })
    
    try {
        const response = await axios.get(`https://sylphy.xyz/search/lyrics?title=${encodeURIComponent(text)}&api_key=Killua-Wa`, { timeout: 30000 })
        
        if (!response.data?.status) {
            return reply('> ✐ No se encontraron letras')
        }
        
        const result = response.data.result || response.data.data
        
        const lyrics = result.lyrics || result.text || result.plainLyrics
        const title = result.title || result.name || 'Canción'
        const artist = result.artist || result.artists?.[0]?.name || 'Desconocido'
        
        const caption = `*┏━━━━❏*
┃ \`Canción\`: *${title}*
┃ \`Artista\`: *${artist}*
*┗━━━━❏*
> \`Letra\`: ${lyrics.substring(0, 1500)}${lyrics.length > 1500 ? '...' : ''}`
        
        await reply(caption)
        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
        
    } catch (e) {
        console.error('Error en lyrics:', e)
        reply(`> ✐ Error: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}