// category: descargas
case 'fbk': {
    const desc = 'Descargar contenido de Facebook'
    if (!q) return reply('Ingresa un enlace de *Facebook.*')

    const isUrl = /facebook\.com/i.test(q)
    if (!isUrl) return reply('*Ingresa un enlace válido de Facebook*')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        let resultados = []

        // API Sylphyy Facebook
        try {
            const res = await axios.get(`https://sylphyy.xyz/download/facebook?url=${encodeURIComponent(q)}&api_key=${global.apikey}`, { timeout: 30000 })
            const data = res.data

            console.log('--- RESPUESTA DE SYLPHYY (FACEBOOK) ---')
            console.log(JSON.stringify(data, null, 2))

            // TRUCO: Si la API devuelve un objeto con enlaces, lo convertimos a array
            const posiblesArrays = data?.resultados || data?.result || data?.data || data?.links || data?.medias;
            
            if (Array.isArray(posiblesArrays)) {
                resultados = posiblesArrays;
            } else if (typeof posiblesArrays === 'object' && posiblesArrays !== null) {
                // Si es un objeto (ej. { hd: "url", sd: "url" }), lo pasamos a array
                for (const [key, value] of Object.entries(posiblesArrays)) {
                    if (typeof value === 'string' && value.startsWith('http')) {
                        resultados.push({ url: value, quality: key });
                    } else if (typeof value === 'object' && value.url) {
                        resultados.push({ url: value.url, quality: key });
                    }
                }
            }
            
            // Si la respuesta es directamente un enlace en la raíz
            if (resultados.length === 0 && (data?.url || data?.dl)) {
                resultados = [{ url: data.url || data.dl, quality: 'HD' }]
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
                (item.quality && item.quality.toLowerCase().includes(calidadBuscada.toLowerCase())) && 
                item.url && item.url !== '/'
            )
            if (encontrado) {
                mejorUrl = encontrado.url
                mejorCalidad = encontrado.quality
                break
            }
        }

        // Si no encontramos una calidad específica, agarramos el primer enlace válido
        if (!mejorUrl) {
            const primerValido = resultados.find(item => item.url && item.url !== '/')
            if (primerValido) {
                mejorUrl = primerValido.url
                mejorCalidad = primerValido.quality || 'Desconocida'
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
┃ \`Pedido por\`: @${sender.split('@')[0]}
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