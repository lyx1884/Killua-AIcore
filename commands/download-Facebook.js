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

            const posiblesResultados = [
                data?.resultados,
                data?.result,
                data?.data,
                data?.links,
                data?.medias
            ]

            for (const posibles of posiblesResultados) {
                if (Array.isArray(posibles)) {
                    resultados = posibles
                } else if (posibles && typeof posibles === 'object') {
                    if (posibles.url || posibles.dl) {
                        resultados = [{
                            ...posibles,
                            url: posibles.url || posibles.dl,
                            quality: posibles.quality || posibles.label || data?.quality || 'HD'
                        }]
                    } else {
                        resultados = Object.entries(posibles).flatMap(([quality, value]) => {
                            if (typeof value === 'string' && /^https?:\/\//i.test(value)) {
                                return [{ url: value, quality }]
                            }
                            if (value && typeof value === 'object') {
                                return [{
                                    ...value,
                                    url: value.url || value.dl,
                                    quality: value.quality || value.label || quality
                                }]
                            }
                            return []
                        })
                    }
                }

                if (resultados.length) break
            }

            if (resultados.length === 0 && /^https?:\/\//i.test(data?.url || data?.dl || '')) {
                resultados = [{
                    url: data.url || data.dl,
                    quality: data.quality || 'HD'
                }]
            }
        } catch (e) {
            console.log('Fallo la conexión con Sylphyy:', e.message)
        }

        if (resultados.length === 0) {
            return reply('> ✐ No se pudo obtener el video. Revisa la consola del bot para ver qué respondió la API.')
        }

        // Buscar la mejor calidad
        let mejorUrl = null
        let mejorCalidad = ''

        const prioridad = ['HD', '1080p', '720p', '1620p', '808p', 'SD', '360p', 'video']

        for (const calidadBuscada of prioridad) {
            const encontrado = resultados.find(item =>
                typeof item?.quality === 'string' && item.quality.toLowerCase().includes(calidadBuscada.toLowerCase()) &&
                typeof item.url === 'string' && /^https?:\/\//i.test(item.url)
            )
            if (encontrado) {
                mejorUrl = encontrado.url
                mejorCalidad = encontrado.quality
                break
            }
        }

        if (!mejorUrl) {
            const primerValido = resultados.find(item =>
                typeof item?.url === 'string' && /^https?:\/\//i.test(item.url)
            )
            if (primerValido) {
                mejorUrl = primerValido.url
                mejorCalidad = primerValido.quality || primerValido.label || 'Desconocida'
            }
        }

        if (!mejorUrl) {
            return reply('> ✐ No se encontraron enlaces de video válidos en la respuesta.')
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