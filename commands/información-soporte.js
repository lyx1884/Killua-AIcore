// category: info
case 'soporte': {
    const desc = 'ᴀʏᴜᴅᴀ ʏ sᴏᴘᴏʀᴛᴇ ᴅᴇʟ ʙᴏᴛ'
    const I = await import('./src/sistema/info-cards.js')
    const owners = (Array.isArray(global.owner) ? global.owner : [global.owner]).map(o => Array.isArray(o) ? o[0] : o).filter(Boolean).map(o => String(o).replace(/\D/g, ''))
    const lineas = [
        '*📮 Reportar un comando que falla:*',
        usedPrefix + 'reporte <comando> <problema>',
        '',
        '*💡 Enviar una sugerencia:*',
        usedPrefix + 'sugerencia <idea>',
        '',
        '*📜 Ver comandos:* ' + usedPrefix + 'menu',
        '*📊 Estado del bot:* ' + usedPrefix + 'estado',
        ''
    ]
    if (owners.length) {
        lineas.push('*👑 Contacto del owner:*')
        owners.slice(0, 3).forEach(o => lineas.push('wa.me/' + o))
        lineas.push('')
    }
    lineas.push('*📢 Canal oficial:* ' + I.CANAL_NOMBRE)
    await I.sendCard(conn, from, I.card('🛟 *sᴏᴘᴏʀᴛᴇ ᴅᴇʟ ʙᴏᴛ*', lineas, '> *Echo Por :* ' + (global.dev || '')), { quoted: msg })
    await I.react(conn, from, msg, '✅')
    break
}
