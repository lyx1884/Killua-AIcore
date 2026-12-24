/*
 # ------------√ ×------------
    # Fantasmas System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comando .fantasmas que muestra los miembros inactivos del grupo
 # ------------√ ×------------
*/

// category: grupos
case 'fantasmas': {
    const descMap = { fantasmas: 'ᴠᴇʀ ᴍɪᴇᴍʙʀᴏs ғᴀɴᴛᴀsᴍᴀs' };
    if (!isGroup) return reply('*Este comando solo funciona en* `grupos`')
    const G = await import('./src/sistema/group-tools.js')
    const A = await import('./src/sistema/group-activity.js')
    await G.react(conn, from, msg, '🕓')
    try {
        const meta = await conn.groupMetadata(from)
        const list = await G.classifyParticipants(conn, from, meta.participants)
        const ghosts = list.filter(x => !x.bot && x.count === 0)
        const mentions = ghosts.map(x => x.mention).filter(Boolean)
        const lines = [
            '*┏━━━━❏*',
            '┃ 👻 *ᴍɪᴇᴍʙʀᴏs ғᴀɴᴛᴀsᴍᴀs*',
            '┃ `Grupo:` ' + (meta.subject || 'Grupo'),
            '┃ `Miembros:` ' + list.length,
            '┃ `Fantasmas:` ' + ghosts.length,
            '*┗━━━━❏*',
            ''
        ]
        if (!ghosts.length) lines.push('✅ Todos los miembros han escrito al menos una vez.')
        else ghosts.forEach((x, i) => lines.push((i + 1) + '. @' + x.label + (x.admin ? ' (admin)' : '')))
        lines.push('', '> _La actividad se cuenta ' + A.formatSince(A.activitySince(from)) + '._')
        await conn.sendMessage(from, { text: lines.join('\n'), mentions }, { quoted: msg })
        await G.react(conn, from, msg, '✅')
    } catch (e) {
        await G.react(conn, from, msg, '❌')
        reply('> *✐ Error:* ' + e.message)
    }
    break
}
