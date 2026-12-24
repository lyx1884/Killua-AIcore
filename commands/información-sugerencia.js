/*
 # ------------√ ×------------
    # Sugerencias System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comando .sugerencia para enviar sugerencias al staff
 # ------------√ ×------------
*/

// category: info
case 'sugerencia': {
    const desc = 'ᴇɴᴠɪᴀʀ sᴜɢᴇʀᴇɴᴄɪᴀ ᴀʟ sᴛᴀғғ'
    const I = await import('./src/sistema/info-cards.js')
    const idea = String(text || '').trim()
    if (!idea) {
        await I.react(conn, from, msg, '❌')
        return I.sendCard(conn, from, I.card('💡 *¿Cómo enviar una sugerencia?*', [
            'Escribe tu idea después del comando.',
            '',
            '*Ejemplo:*',
            usedPrefix + 'sugerencia agregar descargas de música'
        ]), { quoted: msg })
    }
    await I.react(conn, from, msg, '🕓')
    try {
        if (!Array.isArray(global.db.data.sugerencias)) global.db.data.sugerencias = []
        const chatName = await I.nombreChat(conn, from, isGroup)
        const autorJid = realSender || sender
        const item = { id: global.db.data.sugerencias.length + 1, idea: idea.slice(0, 1000), chatId: from, chatName, esGrupo: Boolean(isGroup), autorJid, autorNombre: pushName || 'Usuario', fecha: Date.now() }
        global.db.data.sugerencias.push(item)
        I.saveDB()
        const staff = I.card('💡 *ɴᴜᴇᴠᴀ sᴜɢᴇʀᴇɴᴄɪᴀ* #' + item.id, [
            '*📝 Idea:* ' + item.idea,
            '',
            '*👤 De:* ' + item.autorNombre + ' (@' + I.baseOf(autorJid) + ')',
            '*📍 Origen:* ' + (isGroup ? chatName + ' (' + from + ')' : 'Chat privado (' + I.baseOf(from) + ')'),
            '*🕒 Fecha:* ' + I.fechaHora(item.fecha)
        ])
        let ok = true
        try { await I.sendCard(conn, I.STAFF_GROUP, staff, { mentions: [autorJid] }) } catch { ok = false }
        await I.sendCard(conn, from, I.card('✅ *sᴜɢᴇʀᴇɴᴄɪᴀ ᴇɴᴠɪᴀᴅᴀ* #' + item.id, ['*📝 Idea:* ' + item.idea], ok ? '> _Gracias por ayudar a mejorar el bot._' : '> ⚠️ _Quedó guardada, pero no pude avisar al grupo del staff._'), { quoted: msg })
        await I.react(conn, from, msg, ok ? '✅' : '❌')
    } catch (e) {
        await I.react(conn, from, msg, '❌')
        reply('> *✐ Error:* ' + e.message)
    }
    break
}
