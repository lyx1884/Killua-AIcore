// category: descargas
case 'fbk': {
    const desc = 'Descargar contenido de Facebook'
    if (!q) return reply('🪵 Ingresa un enlace de \`Facebook.\`')

    const isUrl = /facebook\.com/i.test(q)
    if (!isUrl) return reply('🪴 *Ingresa un enlace válido de Facebook*')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        let resultados = []

        // API stellarwa facebook
        try {
            const res = await axios.get(`https://api.stellarwa.xyz/dl/facebook?url=${encodeURIComponent(q)}&key=${global.apikey}`, { timeout: 15000 })
            if (res.data?.status && res.data?.resultados?.length) {
                resultados = res.data.resultados
            }
        } catch (e) {}

        // API stellarwa facebookv2
        if (resultados.length === 0) {
            try {
                const res = await axios.get(`https://api.stellarwa.xyz/dl/facebookv2?url=${encodeURIComponent(q)}&key=${global.apikey}`, { timeout: 15000 })
                if (res.data?.status && res.data?.resultados?.length) {
                    resultados = res.data.resultados
                }
            } catch (e) {}
        }

        if (resultados.length === 0) {
            return reply('> ✐ No se pudo obtener el video. Verifica que el enlace sea correcto.')
        }

        // Buscar la mejor calidad
        let mejorUrl = null
        let mejorCalidad = ''

        const prioridad = ['HD', '1080p', '720p', '1620p', '808p', 'SD', '360p']

        for (const calidadBuscada of prioridad) {
            const encontrado = resultados.find(item => item.quality && item.quality.includes(calidadBuscada) && item.url && item.url !== '/')
            if (encontrado) {
                mejorUrl = encontrado.url
                mejorCalidad = encontrado.quality
                break
            }
        }

        if (!mejorUrl) {
            const primerValido = resultados.find(item => item.url && item.url !== '/')
            if (primerValido) {
                mejorUrl = primerValido.url
                mejorCalidad = primerValido.quality || 'Desconocida'
            }
        }

        if (!mejorUrl) {
            return reply('> ✐ No se encontraron enlaces de video válidos.')
        }

        const caption = `*┏━━━━❏*
┃ \`Título\`: *Facebook Video*
┃ \`Calidad\`: *${mejorCalidad}*
┃ \`Plataforma\`: *Facebook*
┃ \`Enlace\`: *${q}*
┃ *_Pedido por_*: @${sender.split('@')[0]}
*┗━━━━❏*`

        const videoBuffer = await axios.get(mejorUrl, { responseType: 'arraybuffer' }).then(r => Buffer.from(r.data))

        await conn.sendMessage(from, { 
            video: videoBuffer, 
            caption: caption,
            mentions: [sender],
            mimetype: 'video/mp4' 
        }, { quoted: msg })

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en fbk:', e)
        reply(`> ✐ Error: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}