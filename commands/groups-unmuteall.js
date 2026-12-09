// category: grupo
case 'unmuteall': {
    const desc = 'Desilencia a todos los miembros del grupo'

    if (!isGroup) return reply('🕷 *Este comando solo funciona en grupos*')

    const userAdminStatus = await checkAdmin(conn, from, sender)
    const isAdmin = userAdminStatus.isUserAdmin
    const isCreatorGlobal = global.owner && global.owner.some(o => sender.includes(o[0]))

    if (!isAdmin && !isCreatorGlobal) {
        return reply('❌ *Solo los administradores del grupo o el creador pueden usar este comando*')
    }

    if (!global.db.data.mutedUsers) {
        return reply('📋 *No hay usuarios silenciados en este grupo*')
    }

    let unmutedCount = 0
    let unmutedList = []

    for (const [jid, info] of Object.entries(global.db.data.mutedUsers)) {
        if (info.groupId === from) {
            delete global.db.data.mutedUsers[jid]
            unmutedCount++
            unmutedList.push(jid)
        }
    }

    global.db.write()

    let mensaje = `*┏━━━━━━❏*
┃ \`UNMUTEALL ACTIVADO\`
┃
┃ *Desilenciados:* ${unmutedCount}
┃
`

    if (unmutedList.length > 0 && unmutedList.length <= 30) {
        mensaje += `┃ *Usuarios desilenciados:*\n`
        unmutedList.forEach(user => {
            mensaje += `┃ 🔓 @${user.split('@')[0]}\n`
        })
        mensaje += `┃\n`
    }

    mensaje += `┃ *Todos pueden enviar mensajes nuevamente*
*┗━━━━━━❏*`

    await conn.sendMessage(from, { 
        text: mensaje,
        mentions: unmutedList
    })

    await conn.sendMessage(from, { react: { text: '🔊', key: msg.key } })
    break
}