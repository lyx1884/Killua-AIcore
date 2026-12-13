// category: descargas
case 'lyrics': {
    const desc = 'Buscar letras de canciones'
    if (!q) return reply('Ingresa el nombre de la canción o artista')
    
    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })
    
    try {
        // 🔴 Corregido el dominio (doble "y") y usando global.apikey
        const apiUrl = `https://sylphyy.xyz/search/lyrics?title=${encodeURIComponent(q)}&api_key=${global.apikey}`
        
        const response = await axios.get(apiUrl, { timeout: 30000 })
        const data = response.data
        
        // Imprimir por si la API cambia la estructura
        console.log('--- RESPUESTA DE SYLPHYY (LYRICS) ---')
        console.log(JSON.stringify(data, null, 2))

        if (data?.status === false || data?.error) {
            return reply('> ✐ No se encontraron letras para esta canción')
        }
        
        const result = data?.result || data?.data || data
        
        // Buscador flexible de los datos
        const lyrics = result?.lyrics || result?.text || result?.plainLyrics || ''
        const title = result?.title || result?.name || result?.trackName || 'Canción desconocida'
        const artist = result?.artist || result?.artists?.[0]?.name || result?.artistName || 'Desconocido'
        
        if (!lyrics) {
            return reply('> ✐ La API no devolvió la letra de la canción')
        }
        
        const caption = `*┏━━━━❏*
┃ \`Canción\`: *${title}*
┃ \`Artista\`: *${artist}*
*┗━━━━❏*
> \`Letra\`: ${lyrics.substring(0, 1500)}${lyrics.length > 1500 ? '...' : ''}`
        
        await reply(caption)
        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
        
    } catch (e) {
        console.error('Error en lyrics:', e?.response?.status, e?.response?.data || e.message)
        reply(`> ✐ Error al buscar la letra: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}