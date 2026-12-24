/*
 # ------------√ ×------------
    # Reglas System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comandos .reglas y .setreglas para ver y cambiar las reglas del grupo
 # ------------√ ×------------
*/

// category: grupos
case 'reglas': {
    const descMap = { reglas: 'ᴠᴇʀ ʀᴇɢʟᴀs ᴅᴇʟ ɢʀᴜᴘᴏ', setreglas: 'ᴄᴀᴍʙɪᴀʀ ʀᴇɢʟᴀs ᴅᴇʟ ɢʀᴜᴘᴏ' };
    if (!isGroup) return reply('*Este comando solo funciona en* `grupos`')
    const G = await import('./src/sistema/group-tools.js')
    const reglas = String(global.db?.data?.chats?.[from]?.reglas || '').trim()
    if (!reglas) {
        await G.react(conn, from, msg, '✅')
        return reply('📜 *Este grupo todavía no tiene reglas.*\n> _Un administrador puede agregarlas con_ `' + usedPrefix + 'setreglas <texto>`')
    }
    let nombre = 'Grupo'
    try { nombre = (await conn.groupMetadata(from))?.subject || nombre } catch {}
    await conn.sendMessage(from, { text: '*┏━━━━❏*\n┃ 📜 *ʀᴇɢʟᴀs ᴅᴇ ' + nombre + '*\n*┗━━━━❏*\n\n' + reglas }, { quoted: msg })
    await G.react(conn, from, msg, '✅')
    break
}

case 'setreglas': {
    if (!isGroup) return reply('*Este comando solo funciona en* `grupos`')
    const G = await import('./src/sistema/group-tools.js')
    const { isUserAdmin } = await checkAdmin(conn, from, sender, altSender)
    if (!isUserAdmin && !isOwner) {
        await G.react(conn, from, msg, '❌')
        return reply('> Solo `administradores` pueden cambiar las reglas del grupo')
    }
    if (!global.db.data.chats[from]) global.db.data.chats[from] = {}
    const input = String(text || '').trim()
    if (!input) {
        await G.react(conn, from, msg, '❌')
        return reply('📜 *Escribe las reglas del grupo*\n\n*Ejemplo:*\n`' + usedPrefix + 'setreglas 1. Respeto\n2. No spam`\n\n> Para borrarlas: `' + usedPrefix + 'setreglas borrar`')
    }
    if (['borrar', 'eliminar', 'reset', 'clear'].includes(input.toLowerCase())) {
        delete global.db.data.chats[from].reglas
        await global.db.write()
        await G.react(conn, from, msg, '✅')
        return reply('🗑️ *Reglas del grupo eliminadas.*')
    }
    if (input.length > 3000) {
        await G.react(conn, from, msg, '❌')
        return reply('> `Las reglas son demasiado largas (máximo 3000 caracteres).`')
    }
    global.db.data.chats[from].reglas = input
    await global.db.write()
    await G.react(conn, from, msg, '✅')
    return reply('✅ *Reglas del grupo guardadas.*\n> _Míralas con_ `' + usedPrefix + 'reglas`')
    break
}
