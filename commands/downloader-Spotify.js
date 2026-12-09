// category: descargas
case 'spdl': {
    const desc = 'Descargar canción de Spotify'

    if (!args[0] || isNaN(args[0])) {
        return reply(`🍃 *Selecciona un número de la búsqueda*\n\n*Ejemplo:* ${usedPrefix}spdl 1`)
    }

    const index = parseInt(args[0]) - 1

    if (!global.tempSpotify || global.tempSpotify.from !== from || Date.now() - global.tempSpotify.timestamp > 180000) {
        return reply(`🍃 *No hay resultados activos.*\n\n*Realiza una nueva búsqueda con:* ${usedPrefix}spsh [nombre]`)
    }

    const results = global.tempSpotify.results
    if (index < 0 || index >= results.length) {
        return reply(`🍃 *Número inválido.*\n\n*Elige un número entre 1 y ${results.length}*`)
    }

    const track = results[index]
    const trackName = track.title
    const artistName = track.artist
    const trackUrl = track.url || `https://open.spotify.com/track/${track.id}`
    const trackImage = track.image

    if (!trackUrl) return reply('> ✐ No se pudo obtener el enlace de la canción')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        const downloadRes = await axios.get(`https://api.stellarwa.xyz/dl/spotify?url=${encodeURIComponent(trackUrl)}&key=key-core`, { timeout: 60000 })

        if (!downloadRes.data?.status) {
            return reply('> ✐ No se pudo descargar la canción')
        }

        const result = downloadRes.data.data
        const downloadUrl = result.mp3
        const album = result.album || 'Desconocido'
        const duration = result.duration || '?'
        const cover = result.cover || trackImage

        if (!downloadUrl) return reply('> ✐ No se pudo obtener el enlace de descarga')

                const caption = `*┏━━━━❏*
┃ \`Título\`: *${trackName}*
┃ \`Artista\`: *${artistName}*
┃ \`Álbum\`: *${result.album || 'Desconocido'}*
┃ \`Duración\`: *${result.duration || '?'}*
┃ \`Plataforma\`: *Spotify*
┃ \`Pedido por\`: @${sender.split('@')[0]}
*┗━━━━❏*`

        // Enviar imagen con caption ANTES del audio
        if (cover) {
            await conn.sendMessage(from, { 
                image: { url: cover }, 
                caption: caption,
                mentions: [sender]
            }, { quoted: msg })
        } else {
            await conn.sendMessage(from, { text: caption, mentions: [sender] }, { quoted: msg })
        }

        // Enviar audio
        const audioBuffer = await axios.get(downloadUrl, { responseType: 'arraybuffer', timeout: 60000 }).then(r => Buffer.from(r.data))

        await conn.sendMessage(from, { 
            audio: audioBuffer, 
            mimetype: 'audio/mpeg',
            fileName: `${trackName}.mp3`
        }, { quoted: msg })

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en spdl:', e)
        reply(`> ✐ Error: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}