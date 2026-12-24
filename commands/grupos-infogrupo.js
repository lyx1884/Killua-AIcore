/*
 # ------------√ ×------------
    # Info Grupo System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comando .infogrupo con la información del grupo
 # ------------√ ×------------
*/

// category: grupos
case 'infogrupo': {
    const descMap = { infogrupo: 'ɪɴғᴏʀᴍᴀᴄɪóɴ ᴅᴇʟ ɢʀᴜᴘᴏ' };
    if (!isGroup) return reply('*Este comando solo funciona en* `grupos`')
    const G = await import('./src/sistema/group-tools.js')
    await G.react(conn, from, msg, '🕓')
    try {
        const meta = await conn.groupMetadata(from)
        const parts = meta.participants || []
        const admins = parts.filter(p => G.isAdminParticipant(p)).length
        const chat = global.db?.data?.chats?.[from] || {}
        const onoff = (v) => v ? '🟢 Activado' : '🔴 Desactivado'
        let creado = 'Desconocida'
        if (meta.creation) {
            try { creado = new Date(Number(meta.creation) * 1000).toLocaleDateString('es-DO', { timeZone: 'America/Santo_Domingo', day: '2-digit', month: '2-digit', year: 'numeric' }) } catch {}
        }
        const descGrupo = String(meta.desc || '').trim() || 'Sin descripción'
        let primario = 'Ninguno (todos responden)'
        if (chat.primaryBot) primario = '@' + G.baseOf(chat.primaryBot)
        const lines = [
            '*┏━━━━❏*',
            '┃ 📋 *ɪɴғᴏʀᴍᴀᴄɪóɴ ᴅᴇʟ ɢʀᴜᴘᴏ*',
            '*┗━━━━❏*',
            '',
            '*🏷️ Nombre:* ' + (meta.subject || 'Sin nombre'),
            '*👥 Miembros:* ' + parts.length,
            '*👮 Admins:* ' + admins,
            '*📅 Creado:* ' + creado,
            '*🔒 Solo admins escriben:* ' + (meta.announce ? 'Sí' : 'No'),
            '',
            '*📝 Descripción:*',
            descGrupo,
            '',
            '*⚙️ Ajustes del bot:*',
            '┃ `welcome` » ' + onoff(chat.welcome),
            '┃ `bye` » ' + onoff(chat.bye),
            '┃ `antilink` » ' + onoff(chat.antilink),
            '┃ `modoadmin` » ' + onoff(chat.modoadmin),
            '┃ `primaryBot` » ' + primario
        ]
        const mentions = chat.primaryBot ? [chat.primaryBot] : []
        await conn.sendMessage(from, { text: lines.join('\n'), mentions }, { quoted: msg })
        await G.react(conn, from, msg, '✅')
    } catch (e) {
        await G.react(conn, from, msg, '❌')
        reply('> *✐ Error:* ' + e.message)
    }
    break
}
