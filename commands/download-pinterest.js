// category: descargas
case 'pinterest':
case 'pin': {
    const desc = 'Buscar y descargar imágenes de Pinterest'
    if (!q) return reply('🪵 Ingresa lo que deseas buscar en Pinterest')

    try {
        Promise.all([
            conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })
        ])

        const res = await axios.get(`https://api.stephany.shop/search/pinterest?q=${encodeURIComponent(q)}&limit=10`)
        const results = res.data?.result || []

        if (!results.length) return reply('✐ No se encontraron resultados')

        const r = results[Math.floor(Math.random() * results.length)]

        const encabezado = `*┏━━━━❏*
┃ \`Título\`: *${r.title || 'Pinterest Image'}*
┃ \`Tablero\`: *${r.tablero || 'Pinterest'}*
┃ \`Enlace\`: *${r.pin_url}*
*┗━━❏*`

        await conn.sendMessage(from, {
            image: { url: r.image_large_url },
            caption: encabezado
        }, { quoted: msg })

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        reply(`✐ Error: ${e.message}`)
    }
    break
}
