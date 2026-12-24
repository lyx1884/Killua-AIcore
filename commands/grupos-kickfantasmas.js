/*
 # ------------√ ×------------
    # Kick Fantasmas System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comando .kickfantasmas que elimina a los miembros inactivos del grupo
 # ------------√ ×------------
*/

// category: grupos
case 'kickfantasmas': {
    const desc = 'ᴇxᴘᴜʟsᴀʀ ғᴀɴᴛᴀsᴍᴀs'
    if (!isGroup) return reply('*Este comando solo funciona en* `grupos`')
    const G = await import('./src/sistema/group-tools.js')
    const A = await import('./src/sistema/group-activity.js')
    const { isUserAdmin, isBotAdmin } = await checkAdmin(conn, from, sender, altSender)
    if (!isUserAdmin && !isOwner) {
        await G.react(conn, from, msg, '❌')
        return reply('> Solo `administradores` pueden usar este comando')
    }
    if (!isBotAdmin) {
        await G.react(conn, from, msg, '❌')
        return reply('> Necesito ser `admin` para expulsar miembros')
    }
    const desde = A.activitySince(from)
    if (!desde) {
        await G.react(conn, from, msg, '❌')
        return reply('👻 *Todavía no hay registro de actividad en este grupo.*\n> _Espera a que los miembros escriban y revisa antes con_ `' + usedPrefix + 'fantasmas`')
    }
    const confirmar = ['confirmar', 'si', 'sí', 'ok'].includes(String(args[0] || '').toLowerCase())
    await G.react(conn, from, msg, '🕓')
    try {
        const meta = await conn.groupMetadata(from)
        const list = await G.classifyParticipants(conn, from, meta.participants)
        const ghosts = list.filter(x => !x.bot && !x.admin && !x.owner && x.count === 0)
        if (!ghosts.length) {
            await G.react(conn, from, msg, '✅')
            return reply('✅ *No hay miembros fantasma para expulsar.*\n> _No se toca a admins, al owner ni al bot._')
        }
        if (!confirmar) {
            const lines = ['👻 *Miembros fantasma detectados:* ' + ghosts.length, '']
            ghosts.slice(0, 50).forEach((x, i) => lines.push((i + 1) + '. @' + x.label))
            if (ghosts.length > 50) lines.push('... y ' + (ghosts.length - 50) + ' más')
            lines.push('', '> _Actividad contada ' + A.formatSince(desde) + '._')
            lines.push('> ⚠️ Para expulsarlos usa: `' + usedPrefix + 'kickfantasmas confirmar`')
            lines.push('> _Nunca se expulsa a admins, al owner ni al bot._')
            await conn.sendMessage(from, { text: lines.join('\n'), mentions: ghosts.slice(0, 50).map(x => x.mention) }, { quoted: msg })
            await G.react(conn, from, msg, '✅')
            return
        }
        const limite = 30
        const lote = ghosts.slice(0, limite)
        let expulsados = 0, fallidos = 0
        for (const x of lote) {
            try {
                const target = await resolveParticipantForGroup(conn, from, x.p.id || x.mention)
                const res = await conn.groupParticipantsUpdate(from, [target], 'remove')
                const fallo = Array.isArray(res) && res.length > 0 && res.every(r => r?.status && String(r.status) !== '200')
                if (fallo) fallidos++
                else expulsados++
            } catch { fallidos++ }
            await G.sleep(1200)
        }
        const lines = ['*┏━━━━❏*', '┃ 👻 *ʟɪᴍᴘɪᴇᴢᴀ ᴅᴇ ғᴀɴᴛᴀsᴍᴀs*', '┃ `Expulsados:` ' + expulsados]
        if (fallidos) lines.push('┃ `No expulsados:` ' + fallidos)
        if (ghosts.length > lote.length) lines.push('┃ `Pendientes:` ' + (ghosts.length - lote.length) + ' (usa el comando otra vez)')
        lines.push('*┗━━━━❏*')
        await reply(lines.join('\n'))
        await G.react(conn, from, msg, '✅')
    } catch (e) {
        await G.react(conn, from, msg, '❌')
        reply('> *✐ Error:* ' + e.message)
    }
    break
}
