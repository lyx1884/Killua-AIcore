// category: descargas
case 'fbk': {
    const desc = 'Descargar contenido de Facebook'
    if (!q) return reply('🪵 Ingresa un enlace de \`Facebook.\`')

    const isUrl = /facebook\.com/i.test(q)
    if (!isUrl) return reply('🪴 *Ingresa un enlace válido de Facebook*')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        let resultados = []

        // API Sylphyy Facebook
        try {
            const res = await axios.get(`https://sylphyy.xyz/download/facebook?url=${encodeURIComponent(q)}&api_key=${global.apikey}`, { timeout: 30000 })
            const data = res.data

            console.log('--- RESPUESTA DE SYLPHYY (FACEBOOK) ---')
            console.log(JSON.stringify(data, null, 2))

            if (Array.isArray(data?.resultados) && data.resultados.length) {
                resultados = data.resultados
            } else if (Array.isArray(data?.result) && data.result.length) {
                resultados = data.result
            } else if (Array.isArray(data?.data) && data.data.length) {
                resultados = data.data
            } else if (data?.result?.dl || data?.dl) {
                resultados = [{
                    url: data?.result?.dl || data?.dl,
                    quality: data?.result?.quality || data?.quality || 'HD'
                }]
            }
        } catch (e) {
            console.log('Fallo la conexión con Sylphyy:', e.message)
        }

        if (resultados.length === 0) {
            return reply('> ✐ No se pudo obtener el video. Verifica que el enlace sea correcto.')
        }

        // Buscar la mejor calidad
        let mejorUrl = null
        let mejorCalidad = ''

        const prioridad = ['HD', '1080p', '720p', '1620p', '808p', 'SD', '360p']

        for (const calidadBuscada of prioridad) {
            const encontrado = resultados.find(item =>
                typeof item?.quality === 'string' && item.quality.toLowerCase().includes(calidadBuscada.toLowerCase()) &&
                item.url && item.url !== '/'
            )
            if (encontrado) {
                mejorUrl = encontrado.url
                mejorCalidad = encontrado.quality
                break
            }
        }

        if (!mejorUrl) {
            const primerValido = resultados.find(item => item?.url && item.url !== '/')
            if (primerValido) {
                mejorUrl = primerValido.url
                mejorCalidad = primerValido.quality || primerValido.label || 'Desconocida'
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

        const videoBuffer = await axios.get(mejorUrl, {
            responseType: 'arraybuffer',
            timeout: 60000
        }).then(r => Buffer.from(r.data))

        await conn.sendMessage(from, { 
            video: videoBuffer, 
            caption: caption,
            mentions: [sender],
            mimetype: 'video/mp4' 
        }, { quoted: msg })

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en fbk:', e?.response?.status, e?.response?.data || e.message)
        reply(`> ✐ Error: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}