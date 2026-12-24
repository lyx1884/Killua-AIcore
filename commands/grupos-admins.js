/*
 # ------------√ ×------------
    # Admins System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comando .admins que muestra la lista de administradores del grupo
 # ------------√ ×------------
*/

// category: grupos
case 'admins': {
    const descMap = { admins: 'ᴠᴇʀ ᴀᴅᴍɪɴs ᴅᴇʟ ɢʀᴜᴘᴏ' };
    if (!isGroup) return reply('*Este comando solo funciona en* `grupos`')
    const G = await import('./src/sistema/group-tools.js')
    await G.react(conn, from, msg, '🕓')
    try {
        const meta = await conn.groupMetadata(from)
        const admins = (meta.participants || []).filter(p => G.isAdminParticipant(p))
        admins.sort((a, b) => (b.admin === 'superadmin') - (a.admin === 'superadmin'))
        const lines = ['*┏━━━━❏*', '┃ 👮 *ᴀᴅᴍɪɴs ᴅᴇʟ ɢʀᴜᴘᴏ*', '┃ `Grupo:` ' + (meta.subject || 'Grupo'), '┃ `Total:` ' + admins.length, '*┗━━━━❏*', '']
        const mentions = []
        for (const p of admins) {
            const jid = G.mentionJid(p)
            mentions.push(jid)
            lines.push((p.admin === 'superadmin' ? '👑' : '⭐') + ' @' + G.baseOf(jid) + (p.admin === 'superadmin' ? ' (creador)' : ''))
        }
        if (!admins.length) lines.push('No se encontraron administradores.')
        await conn.sendMessage(from, { text: lines.join('\n'), mentions }, { quoted: msg })
        await G.react(conn, from, msg, '✅')
    } catch (e) {
        await G.react(conn, from, msg, '❌')
        reply('> *✐ Error:* ' + e.message)
    }
    break
}
