// category: grupos
case 'tag': {
    const desc = 'Menciona a todos los miembros del grupo'

    if (!isGroup) return reply('> 🪵 Este comando solo funciona en \`Grupos\`')

    const { isUserAdmin } = await checkAdmin(conn, from, sender)
    if (!isUserAdmin) {
        return reply('> 👑 *Solo \`administradores\` pueden usar este comando*')
    }

    const groupMetadata = await conn.groupMetadata(from)
    const participants = groupMetadata.participants
    
    let mensaje = text ? text : '🗣 Hola qué hacen?'
    let mentions = participants.map(p => p.id)
    
    await conn.sendMessage(from, {
        text: mensaje,
        mentions: mentions
    }, { quoted: msg })
    
    const _v = (x) => x
    _v(desc)
    break
}