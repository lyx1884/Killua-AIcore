/*
 # ------------√ ×------------
    # Estadisticas System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comando .estadisticas con las estadísticas generales del bot
 # ------------√ ×------------
*/

// category: info
case 'estadisticas': {
    const desc = 'ᴇsᴛᴀᴅɪ́sᴛɪᴄᴀs ᴅᴇ ᴜsᴏ'
    const I = await import('./src/sistema/info-cards.js')
    const fsx = await import('fs')
    await I.react(conn, from, msg, '🕓')
    try {
        const porCategoria = {}
        try {
            const dir = join(__dirname, 'commands')
            for (const f of fsx.readdirSync(dir, { recursive: true })) {
                if (!String(f).endsWith('.js')) continue
                const content = fsx.readFileSync(join(dir, String(f)), 'utf8')
                const cm = content.match(/\/\/\s*category\s*:\s*(.+)/i)
                let cat = cm ? cm[1].toLowerCase().trim() : 'general'
                if (cat === 'grupo') cat = 'grupos'
                porCategoria[cat] = (porCategoria[cat] || 0) + [...content.matchAll(/case\s+['"]([^'"]+)['"]\s*:/g)].length
            }
        } catch {}
        const users = Object.entries(global.db?.data?.users || {})
        const topUsers = users
            .map(([jid, u]) => ({ jid, n: Number(u?.totalCommands) || 0, name: u?.name || '' }))
            .filter(u => u.n > 0)
            .sort((a, b) => b.n - a.n)
            .slice(0, 5)
        const totalCmds = users.reduce((s, [, u]) => s + (Number(u?.totalCommands) || 0), 0)
        const chats = Object.keys(global.db?.data?.chats || {})
        const reportes = Array.isArray(global.db?.data?.reportes) ? global.db.data.reportes : []
        const sugerencias = Array.isArray(global.db?.data?.sugerencias) ? global.db.data.sugerencias.length : 0
        const lineas = ['*📜 Comandos por categoría:*']
        for (const [cat, n] of Object.entries(porCategoria).sort((a, b) => b.n - a.n)) lineas.push('┃ ' + cat + ': ' + n)
        lineas.push('')
        lineas.push('*👥 Usuarios:* ' + users.length)
        lineas.push('*🏘️ Chats registrados:* ' + chats.length + ' (' + chats.filter(c => c.endsWith('@g.us')).length + ' grupos)')
        lineas.push('*⚙️ Comandos usados:* ' + totalCmds)
        if (topUsers.length) {
            lineas.push('', '*🏆 Top usuarios:*')
            topUsers.forEach((u, i) => lineas.push((i + 1) + '. @' + I.baseOf(u.jid) + ' » ' + u.n))
        }
        lineas.push('')
        lineas.push('*📮 Reportes:* ' + reportes.filter(r => r.estado !== 'resuelto').length + ' pendientes · ' + reportes.filter(r => r.estado === 'resuelto').length + ' resueltos')
        lineas.push('*💡 Sugerencias:* ' + sugerencias)
        await I.sendCard(conn, from, I.card('📈 *ᴇsᴛᴀᴅɪ́sᴛɪᴄᴀs ᴅᴇʟ ʙᴏᴛ*', lineas, '> *Echo Por :* ' + (global.dev || '')), { mentions: topUsers.map(u => u.jid), quoted: msg })
        await I.react(conn, from, msg, '✅')
    } catch (e) {
        await I.react(conn, from, msg, '❌')
        reply('> *✐ Error:* ' + e.message)
    }
    break
}
