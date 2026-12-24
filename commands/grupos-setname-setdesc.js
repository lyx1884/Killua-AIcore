/*
 # ------------√ ×------------
    # Set Name / Set Desc System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comandos .setname y .setdesc para cambiar el nombre y la descripción del grupo
 # ------------√ ×------------
*/

// category: grupos
case 'setname': {
    const descMap = { setname: 'ᴄᴀᴍʙɪᴀʀ ɴᴏᴍʙʀᴇ ᴅᴇʟ ɢʀᴜᴘᴏ', setdesc: 'ᴄᴀᴍʙɪᴀʀ ᴅᴇsᴄʀɪᴘᴄɪóɴ ᴅᴇʟ ɢʀᴜᴘᴏ' };
    if (!isGroup) return reply('*Este comando solo funciona en* `grupos`')
    const G = await import('./src/sistema/group-tools.js')
    const { isUserAdmin, isBotAdmin } = await checkAdmin(conn, from, sender, altSender)
    if (!isUserAdmin && !isOwner) {
        await G.react(conn, from, msg, '❌')
        return reply('> Solo `administradores` pueden cambiar el nombre del grupo')
    }
    if (!isBotAdmin) {
        await G.react(conn, from, msg, '❌')
        return reply('> Necesito ser `admin` para cambiar el nombre del grupo')
    }
    const nombre = String(text || '').trim()
    if (!nombre) {
        await G.react(conn, from, msg, '❌')
        return reply('*Escribe el nuevo nombre del grupo*\n\n*Ejemplo:* `' + usedPrefix + 'setname Nuevo nombre`')
    }
    if (nombre.length > 100) {
        await G.react(conn, from, msg, '❌')
        return reply('> `El nombre es demasiado largo (máximo 100 caracteres).`')
    }
    await G.react(conn, from, msg, '🕓')
    try {
        await conn.groupUpdateSubject(from, nombre)
        await reply('✅ *Nombre del grupo actualizado:* ' + nombre)
        await G.react(conn, from, msg, '✅')
    } catch (e) {
        await G.react(conn, from, msg, '❌')
        reply('> *✐ Error:* ' + e.message)
    }
    break
}

case 'setdesc': {
    if (!isGroup) return reply('*Este comando solo funciona en* `grupos`')
    const G = await import('./src/sistema/group-tools.js')
    const { isUserAdmin, isBotAdmin } = await checkAdmin(conn, from, sender, altSender)
    if (!isUserAdmin && !isOwner) {
        await G.react(conn, from, msg, '❌')
        return reply('> Solo `administradores` pueden cambiar la descripción del grupo')
    }
    if (!isBotAdmin) {
        await G.react(conn, from, msg, '❌')
        return reply('> Necesito ser `admin` para cambiar la descripción del grupo')
    }
    const descripcion = String(text || '').trim()
    if (!descripcion) {
        await G.react(conn, from, msg, '❌')
        return reply('*Escribe la nueva descripción del grupo*\n\n*Ejemplo:* `' + usedPrefix + 'setdesc Bienvenidos al grupo`')
    }
    if (descripcion.length > 2048) {
        await G.react(conn, from, msg, '❌')
        return reply('> `La descripción es demasiado larga (máximo 2048 caracteres).`')
    }
    await G.react(conn, from, msg, '🕓')
    try {
        await conn.groupUpdateDescription(from, descripcion)
        await reply('✅ *Descripción del grupo actualizada.*')
        await G.react(conn, from, msg, '✅')
    } catch (e) {
        await G.react(conn, from, msg, '❌')
        reply('> *✐ Error:* ' + e.message)
    }
    break
}
