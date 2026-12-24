/*
 # ------------√ ×------------
    # Estado System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comando .estado con el estado del bot y del servidor
 # ------------√ ×------------
*/

// category: info
case 'estado': {
    const desc = 'ᴇsᴛᴀᴅᴏ ᴅᴇʟ ʙᴏᴛ ʏ sᴇʀᴠɪᴅᴏʀ'
    const I = await import('./src/sistema/info-cards.js')
    const os = await import('os')
    const fsx = await import('fs')
    await I.react(conn, from, msg, '🕓')
    try {
        const inicio = Date.now()
        const up = process.uptime()
        const d = Math.floor(up / 86400), h = Math.floor((up % 86400) / 3600), m = Math.floor((up % 3600) / 60), s = Math.floor(up % 60)
        const mem = process.memoryUsage()
        const mb = (b) => (b / 1024 / 1024).toFixed(1) + ' MB'
        const gb = (b) => (b / 1024 / 1024 / 1024).toFixed(2) + ' GB'
        const total = os.totalmem(), libre = os.freemem()
        const cpus = os.cpus() || []
        const botKey = decodeJid(conn.user?.id || '')
        const soloOwner = Boolean(global.db?.data?.settings?.[botKey]?.onlyowner)
        let comandos = 0
        try {
            const dir = join(__dirname, 'commands')
            for (const f of fsx.readdirSync(dir, { recursive: true })) {
                if (!String(f).endsWith('.js')) continue
                const content = fsx.readFileSync(join(dir, String(f)), 'utf8')
                comandos += [...content.matchAll(/case\s+['"]([^'"]+)['"]\s*:/g)].length
            }
        } catch {}
        const chats = global.db?.data?.chats || {}
        const grupos = Object.keys(chats).filter(k => k.endsWith('@g.us')).length
        const usuarios = Object.keys(global.db?.data?.users || {}).length
        const subbots = (global.conns || []).filter(c => c?.user).length
        const reportes = Array.isArray(global.db?.data?.reportes) ? global.db.data.reportes : []
        const pend = reportes.filter(r => r.estado !== 'resuelto').length
        const res = reportes.length - pend
        const latencia = Date.now() - inicio + Math.max(0, Date.now() - (Number(msg.messageTimestamp) * 1000 || Date.now()))
        const lineas = [
            '*🤖 Bot:* ' + (global.botName || 'Killua-AI'),
            '*🏷️ Versión:* ' + (global.vs || 'Beta'),
            '*🔐 Modo:* ' + (soloOwner ? 'Solo dueño' : 'Público'),
            '',
            '*⏱️ Activo:* ' + d + 'd ' + h + 'h ' + m + 'm ' + s + 's',
            '*⚡ Respuesta:* ' + latencia + ' ms',
            '',
            '*🧠 Memoria del bot:* ' + mb(mem.rss) + ' (heap ' + mb(mem.heapUsed) + ')',
            '*💾 RAM:* ' + gb(total - libre) + ' / ' + gb(total),
            '*🖥️ CPU:* ' + (cpus[0]?.model?.trim() || 'Desconocido') + ' (' + cpus.length + ' núcleos)',
            '*💻 Sistema:* ' + os.platform() + ' ' + os.release() + ' (' + os.arch() + ')',
            '*🟢 Node.js:* ' + process.version,
            '',
            '*📜 Comandos:* ' + comandos,
            '*👥 Grupos registrados:* ' + grupos,
            '*👤 Usuarios registrados:* ' + usuarios,
            '*🌱 Subbots conectados:* ' + subbots,
            '*📮 Reportes:* ' + pend + ' pendientes · ' + res + ' resueltos'
        ]
        const text = '*˚.⋆ֹ　 ꒰  𝐄𝐒𝐓𝐀𝐃𝐎 𝐃𝐄𝐋 𝐁𝐎𝐓 ꒱*\n\n' + I.card('📊 *Estado actual*', lineas, '> *Echo Por :* ' + (global.dev || ''))
        await I.sendCard(conn, from, text, { quoted: msg })
        await I.react(conn, from, msg, '✅')
    } catch (e) {
        await I.react(conn, from, msg, '❌')
        reply('> *✐ Error:* ' + e.message)
    }
    break
}
