// category: grupo
case 'muteall': {
    const desc = 'Menciona a todos y silencia a los no administradores'

    if (!isGroup) return reply('🕷 *Este comando solo funciona en grupos*')

    const userAdminStatus = await checkAdmin(conn, from, sender)
    const isAdmin = userAdminStatus.isUserAdmin
    const isCreatorGlobal = global.owner && global.owner.some(o => sender.includes(o[0]))

    if (!isAdmin && !isCreatorGlobal) {
        return reply('❌ *Solo los administradores del grupo o el creador pueden usar este comando*')
    }

    await conn.sendMessage(from, { react: { text: '📥', key: msg.key } })

    const metadata = await conn.groupMetadata(from)
    const participants = metadata.participants

    if (!participants || participants.length === 0) {
        return reply('❌ *No se pudo obtener la lista de participantes.*')
    }

    let mutedCount = 0
    let adminCount = 0
    let adminList = []
    let allMentions = []

    for (const participant of participants) {
        const participantId = participant.id
        const isParticipantAdmin = participant.admin === 'admin' || participant.admin === 'superadmin'
        const isBotItself = participantId === conn.user.id

        allMentions.push(participantId)

        if (isParticipantAdmin || isBotItself) {
            adminCount++
            if (isParticipantAdmin) {
                adminList.push(participantId.split('@')[0])
            }
            continue
        }

        if (!global.db.data.mutedUsers) global.db.data.mutedUsers = {}
        
        if (!global.db.data.mutedUsers[participantId]) {
            global.db.data.mutedUsers[participantId] = {
                groupId: from,
                mutedAt: Date.now(),
                mutedBy: sender
            }
            mutedCount++
        } else if (global.db.data.mutedUsers[participantId].groupId !== from) {
            global.db.data.mutedUsers[participantId] = {
                groupId: from,
                mutedAt: Date.now(),
                mutedBy: sender
            }
            mutedCount++
        }
    }

    global.db.write()

    // 🔴 CONSTRUIR MENSAJE CON MENCIONES (como tagall)
    let mensaje = `*┏━━━━━━❏*
┃ \`MUTEALL ACTIVADO\`
┃
┃ *Total miembros:* ${participants.length}
┃ *Silenciados:* ${mutedCount}
┃ *Administradores:* ${adminCount}
┃
`

    if (adminList.length > 0 && adminList.length <= 10) {
        mensaje += `┃ *Admins (no silenciados):*\n`
        adminList.forEach(admin => {
            mensaje += `┃ 👑 @${admin}\n`
        })
        mensaje += `┃\n`
    }

    mensaje += `┃ *Mensaje:* ${text || 'Silencio total activado'}
┃
`

    // Agregar menciones de todos los miembros
    for (const participant of participants) {
        const participantId = participant.id
        const isParticipantAdmin = participant.admin === 'admin' || participant.admin === 'superadmin'
        const isBotItself = participantId === conn.user.id
        
        if (isParticipantAdmin) {
            mensaje += `┃ 👑 @${participantId.split('@')[0]}\n`
        } else if (!isBotItself) {
            mensaje += `┃ 🔇 @${participantId.split('@')[0]}\n`
        }
    }

    mensaje += `*┗━━━━━━❏*`

    // Enviar mensaje con todas las menciones
    await conn.sendMessage(from, { 
        text: mensaje,
        mentions: allMentions
    })

    await conn.sendMessage(from, { react: { text: '🔇', key: msg.key } })
    break
}