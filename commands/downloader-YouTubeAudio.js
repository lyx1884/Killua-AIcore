// category: descargas
case 'play': {
    const desc = 'Descargar audio de YouTube'
    if (!q) return reply('🌾 *Ingresa el nombre de la canción* \`YouTube-Audio\`')

    try {
        // 🔴 IMPORT DENTRO DEL CASE (dinámico)
        const fs = (await import('fs')).default
        const path = (await import('path')).default
        const os = await import('os')
        const ffmpeg = (await import('fluent-ffmpeg')).default

        const tmpdir = os.tmpdir

        const search = await yts(q)
        const v = search.videos[0]
        if (!v) return reply('*🪴 No se encontraron resultados*')

        const videoUrl = v.url
        const formatViews = (n) => {
            if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B'
            if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
            if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
            return n.toString()
        }

        const encabezado = `*┏━━━━❏*
┃ \`Título\`: *${v.title}*
┃ \`Autor\`: *${v.author.name}*
┃ \`Duración\`: *${v.timestamp}*
┃ \`Vistas\`: *${formatViews(v.views)}*
┃ \`Enlace\`: *${videoUrl}*
*┗━━❏*`

        await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })
        await conn.sendMessage(from, { image: { url: v.thumbnail }, caption: encabezado }, { quoted: msg })

        const getAudioUrl = async () => {
            const endpoints = [
                `https://api.stellarwa.xyz/dl/ytmp3v2?url=${encodeURIComponent(videoUrl)}&key=${global.apikey}`,
                `https://api.stellarwa.xyz/dl/ytmp3?url=${encodeURIComponent(videoUrl)}&key=${global.apikey}`,
                `https://api.stellarwa.xyz/dl/youtubeplay?url=${encodeURIComponent(videoUrl)}&key=${global.apikey}`
            ]

            for (const url of endpoints) {
                try {
                    const res = await axios.get(url, { timeout: 30000 })
                    const data = res.data
                    if (data?.status === true) {
                        let audioUrl = data.dl || data.data?.dl
                        if (audioUrl && typeof audioUrl === 'string') {
                            return audioUrl
                        }
                    }
                } catch (e) {}
            }
            throw new Error('No se pudo obtener el audio')
        }

        const downloadUrl = await getAudioUrl()

        const audioResponse = await axios.get(downloadUrl, { responseType: 'arraybuffer' })
        const buffer = Buffer.from(audioResponse.data)

        const tmpFileIn = path.join(tmpdir(), `${Date.now()}.mp3`)
        // 🔴 CAMBIADO: Usar .m4a para mejor compatibilidad con iPhone
        const tmpFileOut = path.join(tmpdir(), `${Date.now()}.m4a`)

        fs.writeFileSync(tmpFileIn, buffer)

        // 🔴 CAMBIADO: Convertir a AAC/M4A para iPhone
        await new Promise((resolve, reject) => {
            ffmpeg(tmpFileIn)
                .toFormat('ipod') // Formato iPod = M4A/AAC
                .audioCodec('aac')
                .audioBitrate(128)
                .on('end', resolve)
                .on('error', reject)
                .save(tmpFileOut)
        })

        const finalAudioBuffer = fs.readFileSync(tmpFileOut)

        // 🔴 CAMBIADO: Enviar como audio normal (no ptt) con mimetype compatible con iPhone
        await conn.sendMessage(from, { 
            audio: finalAudioBuffer, 
            mimetype: 'audio/mp4',
            fileName: `${v.title}.m4a`
        }, { quoted: msg })

        fs.unlinkSync(tmpFileIn)
        fs.unlinkSync(tmpFileOut)

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en play:', e)
        reply(`> ✐ Error al procesar:\n${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}