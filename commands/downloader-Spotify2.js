// category: descargas
case 'spsh': {
    const desc = 'Buscar canciones en Spotify'
    if (!text) return reply('🍁 *Ingresa el nombre de la canción o artista*\n\n> *Ejemplo:* .spsh Bad Bunny Neverita')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        const response = await axios.get(`https://api.stellarwa.xyz/search/spotify?query=${encodeURIComponent(text)}&key=key-core`, { timeout: 30000 })

        if (!response.data?.status) {
            return reply('> ✐ No se encontraron resultados')
        }

        const results = response.data.data || []
        if (results.length === 0) return reply('> ✐ No se encontraron resultados')

        let message = `┏━━━━[ \`SPOTIFY SEARCH\`\n\n`
        message += `┃ *Buscando:* ${text}\n`
        message += `┃ *Resultados:* ${Math.min(results.length, 10)}\n\n`

        for (let i = 0; i < Math.min(results.length, 10); i++) {
            const track = results[i]
            const duration = track.duration || '?'
            const trackUrl = track.url || `https://open.spotify.com/track/${track.id}`
            message += `┃ *[${i + 1}]* ${track.title}\n`
            message += `┃  *${duration}*\n`
            message += `┃  *${trackUrl}*\n\n`
        }

        message += `┃ *Responde con el número para descargar*\n`
        message += `┃ *Ejemplo:* ${usedPrefix}spdl 1\n`
        message += `┗━━━━❏`

        global.tempSpotify = {
            from,
            results,
            timestamp: Date.now()
        }

        await reply(message)
        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en spsh:', e)
        reply(`> ✐ Error: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}