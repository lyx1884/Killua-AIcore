/*
 # ------------√ ×------------
    # Top Activos System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comando .topactivos con el ranking de miembros más activos del grupo
 # ------------√ ×------------
*/

// category: grupos
case 'topactivos': {
    const descMap = { topactivos: 'ᴛᴏᴘ ᴍɪᴇᴍʙʀᴏs ᴀᴄᴛɪᴠᴏs' };
    if (!isGroup) return reply('*Este comando solo funciona en* `grupos`')
    const G = await import('./src/sistema/group-tools.js')
    const A = await import('./src/sistema/group-activity.js')
    await G.react(conn, from, msg, '🕓')
    try {
        const meta = await conn.groupMetadata(from)
        const list = (await G.classifyParticipants(conn, from, meta.participants)).filter(x => !x.bot && x.count > 0)
        list.sort((a, b) => b.count - a.count || b.lastSeen - a.lastSeen)
        const top = list.slice(0, 10)
        const medals = ['🥇', '🥈', '🥉']
        const lines = ['*┏━━━━❏*', '┃ 🏆 *ᴛᴏᴘ ᴍɪᴇᴍʙʀᴏs ᴀᴄᴛɪᴠᴏs*', '┃ `Grupo:` ' + (meta.subject || 'Grupo'), '*┗━━━━❏*', '']
        if (!top.length) lines.push('Todavía no hay mensajes registrados en este grupo.')
        else top.forEach((x, i) => lines.push((medals[i] || (i + 1) + '.') + ' @' + x.label + ' » *' + x.count + '* mensaje' + (x.count === 1 ? '' : 's')))
        lines.push('', '> _La actividad se cuenta ' + A.formatSince(A.activitySince(from)) + '._')
        await conn.sendMessage(from, { text: lines.join('\n'), mentions: top.map(x => x.mention).filter(Boolean) }, { quoted: msg })
        await G.react(conn, from, msg, '✅')
    } catch (e) {
        await G.react(conn, from, msg, '❌')
        reply('> *✐ Error:* ' + e.message)
    }
    break
}
