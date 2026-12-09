// category: descargas
case 'play2': {
    const desc = 'Descargar video de YouTube'
    if (!q) return reply('🌾 *Ingresa el nombre de la canción* \`YouTube-Video\`')

    try {
        const ytIdRegex = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/
        const isUrl = q.match(ytIdRegex)
        const search = await yts(isUrl ? isUrl[0] : q)
        const v = search.videos[0]
        if (!v) return reply('> *🪴 No se encontraron resultados*')

        const videoUrl = v.url
        const videoId = v.videoId
        const formatViews = (n) => {
            if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B'
            if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
            if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
            return n.toString()
        }

        let calidad = '720'
        if (args[1]) {
            const calidades = ['144', '240', '360', '480', '720', '1080']
            if (calidades.includes(args[1])) {
                calidad = args[1]
            }
        }

        const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`

        const encabezado = `*┏━━━━❏*
┃ \`Título\`: *${v.title}*
┃ \`Autor\`: *${v.author.name}*
┃ \`Duración\`: *${v.timestamp}*
┃ \`Vistas\`: *${formatViews(v.views)}*
┃ \`Calidad\`: *${calidad}p*
┃ \`Enlace\`: *${videoUrl}*
*┗━━❏*`

        await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

        try {
            await conn.sendMessage(from, { image: { url: thumbnailUrl }, caption: encabezado }, { quoted: msg })
        } catch (thumbErr) {
            await conn.sendMessage(from, { text: encabezado }, { quoted: msg })
        }

        const getVideoUrl = async () => {
            try {
                const res = await axios.get(`https://api.stellarwa.xyz/dl/ytmp4?url=${encodeURIComponent(videoUrl)}&key=${global.apikey}`, { timeout: 30000 })
                const data = res.data
                if (data?.status === true) {
                    let videoUrl = data.dl || data.data?.dl || data.result?.downloadUrl
                    if (videoUrl && typeof videoUrl === 'string' && videoUrl.startsWith('http')) {
                        return videoUrl
                    }
                }
            } catch (e) {}

            throw new Error('No se pudo obtener el video')
        }

        const downloadUrl = await getVideoUrl()

        await conn.sendMessage(from, { 
            video: { url: downloadUrl }, 
            mimetype: 'video/mp4',
            fileName: `${v.title}.mp4`
        }, { quoted: msg })

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en play2:', e)
        reply(`> ✐ Error: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}