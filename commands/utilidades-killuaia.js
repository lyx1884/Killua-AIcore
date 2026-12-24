/*
 # ------------√ ×------------
    # Killua IA Command System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comando .killuaia para ver, activar, desactivar o reiniciar la IA conversacional de Killua en el chat
 # ------------√ ×------------
*/

// category: utilidades
case 'killuaia': {
    const desc = 'ɪᴀ ᴅᴇ ᴋɪʟʟᴜᴀ ᴏɴ/ᴏғғ'
    const I = await import('./src/sistema/info-cards.js')
    const K = await import('./src/sistema/killua-ai.js')
    const chats = global.db.data.chats || (global.db.data.chats = {})
    const chat = chats[from] || (chats[from] = {})
    const activa = () => chat.killuaIA !== false
    const op = String(args[0] || '').toLowerCase()
    const p = usedPrefix || '.'

    const estado = () => {
        const lineas = [
            '*🤖 Estado:* ' + (activa() ? '🟢 Activa' : '🔴 Desactivada'),
            '',
            '*💬 Cómo hablar con Killua:*',
            '┃ Di *"Killua"* en tu mensaje',
            '┃ Responde a un mensaje de Killua',
            ...(isGroup ? ['┃ Menciona al bot con @'] : []),
            '',
            '*⚙️ Uso:*',
            '┃ ' + p + 'killuaia on » activar',
            '┃ ' + p + 'killuaia off » desactivar',
            '┃ ' + p + 'killuaia reset » borrar la memoria'
        ]
        return '*˚.⋆ֹ　 ꒰  ᴋɪʟʟᴜᴀ ɪᴀ  ꒱*\n\n' + I.card('🧠 *IA conversacional*', lineas, '> *Echo Por :* ' + (global.dev || ''))
    }

    if (!op) {
        await I.sendCard(conn, from, estado(), { quoted: msg })
        break
    }

    if (!['on', 'off', 'activar', 'desactivar', 'reset', 'reiniciar'].includes(op)) {
        await I.sendCard(conn, from, estado(), { quoted: msg })
        break
    }

    if (isGroup && !isOwner) {
        const { isUserAdmin } = await checkAdmin(conn, from, sender, altSender)
        if (!isUserAdmin) {
            await I.sendCard(conn, from, '> `Solo los administradores o el owner pueden cambiar la IA de Killua en este grupo`', { quoted: msg })
            break
        }
    }

    if (['on', 'activar'].includes(op)) {
        chat.killuaIA = true
        await I.saveDB()
        await I.sendCard(conn, from, '🟢 *IA de Killua activada en este chat.*\n> Escríbeme diciendo *"Killua"* o responde a mis mensajes.', { quoted: msg })
        break
    }
    if (['off', 'desactivar'].includes(op)) {
        chat.killuaIA = false
        await I.saveDB()
        await I.sendCard(conn, from, '🔴 *IA de Killua desactivada en este chat.*\n> Usa *' + p + 'killuaia on* para volver a activarla.', { quoted: msg })
        break
    }
    K.clearKilluaAiHistory(from)
    await I.sendCard(conn, from, '🧹 *Memoria de Killua borrada en este chat.* Empezamos de cero.', { quoted: msg })
    break
}
