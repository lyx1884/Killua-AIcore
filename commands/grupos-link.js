/*
 # ------------√ ×------------
    # Link Grupo System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comandos .linkgrupo y .revoke para obtener o restablecer el enlace del grupo
 # ------------√ ×------------
*/

// category: grupos
case 'linkgrupo': {
    const descMap = { linkgrupo: 'ʟɪɴᴋ ᴅᴇʟ ɢʀᴜᴘᴏ', revoke: 'ʀᴇɪɴɪᴄɪᴀʀ ʟɪɴᴋ ᴅᴇʟ ɢʀᴜᴘᴏ' };
    if (!isGroup) return reply('*Este comando solo funciona en* `grupos`')
    const G = await import('./src/sistema/group-tools.js')
    const { isUserAdmin, isBotAdmin } = await checkAdmin(conn, from, sender, altSender)
    if (!isUserAdmin && !isOwner) {
        await G.react(conn, from, msg, '❌')
        return reply('> Solo `administradores` pueden ver el link del grupo')
    }
    if (!isBotAdmin) {
        await G.react(conn, from, msg, '❌')
        return reply('> Necesito ser `admin` para obtener el link del grupo')
    }
    await G.react(conn, from, msg, '🕓')
    try {
        const code = await conn.groupInviteCode(from)
        if (!code) throw new Error('WhatsApp no devolvió el link')
        let nombre = 'Grupo'
        try { nombre = (await conn.groupMetadata(from))?.subject || nombre } catch {}
        await conn.sendMessage(from, { text: '*┏━━━━❏*\n┃ 🔗 *ʟɪɴᴋ ᴅᴇʟ ɢʀᴜᴘᴏ*\n┃ `Grupo:` ' + nombre + '\n*┗━━━━❏*\n\nhttps://chat.whatsapp.com/' + code }, { quoted: msg })
        await G.react(conn, from, msg, '✅')
    } catch (e) {
        await G.react(conn, from, msg, '❌')
        reply('> *✐ Error:* ' + e.message)
    }
    break
}

case 'revoke': {
    const descMap = { revoke: 'ʀᴇɪɴɪᴄɪᴀʀ ʟɪɴᴋ ᴅᴇʟ ɢʀᴜᴘᴏ' };
    if (!isGroup) return reply('*Este comando solo funciona en* `grupos`')
    const G = await import('./src/sistema/group-tools.js')
    const { isUserAdmin, isBotAdmin } = await checkAdmin(conn, from, sender, altSender)
    if (!isUserAdmin && !isOwner) {
        await G.react(conn, from, msg, '❌')
        return reply('> Solo `administradores` pueden reiniciar el link del grupo')
    }
    if (!isBotAdmin) {
        await G.react(conn, from, msg, '❌')
        return reply('> Necesito ser `admin` para reiniciar el link del grupo')
    }
    await G.react(conn, from, msg, '🕓')
    try {
        const code = await conn.groupRevokeInvite(from)
        const nuevo = typeof code === 'string' && code ? '\n\n*Nuevo link:*\nhttps://chat.whatsapp.com/' + code : ''
        await reply('♻️ *Link del grupo reiniciado.* El link anterior ya no funciona.' + nuevo)
        await G.react(conn, from, msg, '✅')
    } catch (e) {
        await G.react(conn, from, msg, '❌')
        reply('> *✐ Error:* ' + e.message)
    }
    break
}
