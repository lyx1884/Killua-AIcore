// category: utilidades
case 'ss':
case 'ssweb': {
    const desc = 'Captura de pantalla de una página web'
    if (!q) return reply('*🍄 Ingresa la URL de la página ej: .ss* \`google.com\`')

    try {
        let url = q.startsWith('http') ? q : `https://${q}`

        let device = 'pc'
        if (args[0] && ['pc', 'mobile', 'tablet'].includes(args[0])) {
            device = args[0]
        }

        await conn.sendMessage(from, { react: { text: '📸', key: msg.key } })

        const ssUrl = `https://api.brayanofc.shop/tools/ssweb?url=${encodeURIComponent(url)}&device=${device}&key=${global.apikey}`

        await conn.sendMessage(from, { 
            image: { url: ssUrl }, 
            caption: `*┏━━━━❏*
┃ \`Sitio\`: *${url}*
┃ \`Dispositivo\`: *${device}*
*┗━━❏*`
        }, { quoted: msg })

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

        const _v = (x) => x
        _v(desc)

    } catch (e) {
        console.error('Error en ssweb:', e)
        reply(`> ✐ Error: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}