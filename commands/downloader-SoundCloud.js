// category: descargas
case 'songdl':
case 'soundcloud': {
    const desc = 'Descargar música de SoundCloud'

    if (!text) {
        return reply(`*🍁 Ingresa el nombre de la canción* \`SoundCloud\``)
    }

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        const response = await axios.get(`https://api.stellarwa.xyz/dl/soundcloudplay?query=${encodeURIComponent(text)}&key=${global.apikey}`, { timeout: 30000 })

        if (response.data?.status && response.data?.result) {
            const result = response.data.result

            let coverUrl = 'https://i.imgur.com/3X7KjB2.png'

            try {
                const ytSearch = await yts(result.title)
                if (ytSearch.videos.length > 0) {
                    coverUrl = ytSearch.videos[0].thumbnail
                }
            } catch (e) {}

            const encabezado = `*┏━━━━❏*
┃ \`Título\`: *${result.title}*
┃ \`Duración\`: *${result.duration}*
┃ \`Plataforma\`: *SoundCloud*
*┗━━❏*`

            await conn.sendMessage(from, { 
                image: { url: coverUrl }, 
                caption: encabezado 
            }, { quoted: msg })

            await conn.sendMessage(from, { 
                audio: { url: result.url }, 
                mimetype: 'audio/mpeg',
                fileName: `${result.title}.mp3`
            }, { quoted: msg })

            await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

        } else {
            throw new Error('No se pudo obtener la canción')
        }

    } catch (e) {
        console.error('Error en songdl:', e)
        reply(`> ✐ \`Error:\` *${e.message}*`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}