// category: descargas
case 'play2': {
    const desc = 'Descargar video de YouTube'
    if (!q) return reply('🌾 *Ingresa el nombre de la canción* `YouTube-Video`')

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

        const contextInfo = {
            forwardingScore: 1,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
                newsletterJid: '120363422673025255@newsletter',
                newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
                serverMessageId: 100
            }
        }

        await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

        try {
            await conn.sendMessage(from, { 
                image: { url: thumbnailUrl }, 
                caption: encabezado,
                contextInfo
            }, { quoted: msg })
        } catch (thumbErr) {
            await conn.sendMessage(from, { text: encabezado, contextInfo }, { quoted: msg })
        }

        const getVideoUrl = async () => {
            const endpoints = [
                `https://sylphyy.xyz/download/ytmp4?url=${encodeURIComponent(videoUrl)}&api_key=${global.apikey}`,
                `https://sylphyy.xyz/download/v2/ytmp4?url=${encodeURIComponent(videoUrl)}&api_key=${global.apikey}`
            ]

            for (const apiUrl of endpoints) {
                try {
                    const { data } = await axios.get(apiUrl, { timeout: 30000 })

                    const candidate = data?.result?.dl_url
                                   || data?.dl
                                   || data?.data?.dl
                                   || data?.result?.downloadUrl
                                   || data?.url

                    if (candidate && typeof candidate === 'string' && candidate.startsWith('http')) {
                        return candidate
                    }
                } catch (e) {
                    console.log(`Fallo en endpoint ${apiUrl}:`, e.message)
                }
            }

            throw new Error('No se pudo obtener el video de ninguna API')
        }

        const downloadUrl = await getVideoUrl()

        await conn.sendMessage(from, {
            video: { url: downloadUrl },
            mimetype: 'video/mp4',
            fileName: `${v.title}.mp4`,
            contextInfo
        }, { quoted: msg })

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en play2:', e)
        reply(`> ✐ Error: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}