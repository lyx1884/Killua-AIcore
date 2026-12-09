// category: grupos
case 'demote': {
    const desc = 'Quitar administrador a un miembro'

    const checkAdmin = async (conn, groupId, userId) => {
        try {
            const groupMetadata = await conn.groupMetadata(groupId)
            const participant = groupMetadata.participants.find(p => p.id === userId)
            return {
                isUserAdmin: participant?.admin === 'admin' || participant?.admin === 'superadmin',
                isBotAdmin: groupMetadata.participants.find(p => p.id === conn.user.id)?.admin !== null
            }
        } catch {
            return { isUserAdmin: false, isBotAdmin: false }
        }
    }

    if (!isGroup) return reply('> 🪵 Este comando solo funciona en `Grupos`')

    const { isUserAdmin, isBotAdmin } = await checkAdmin(conn, from, sender)
    if (!isUserAdmin) return reply('> 👑 Solo `administradores` pueden usar este comando')
    if (!isBotAdmin) return reply('> ⚠️ Necesito ser `admin` para quitar rangos')

    let usersToDemote = []
    if (msg.message?.extendedTextMessage?.contextInfo?.mentionedJid) {
        usersToDemote = msg.message.extendedTextMessage.contextInfo.mentionedJid
    } else if (msg.message?.extendedTextMessage?.contextInfo?.participant) {
        usersToDemote = [msg.message.extendedTextMessage.contextInfo.participant]
    } else if (args.length > 0) {
        usersToDemote = [args[0].replace('@', '') + '@s.whatsapp.net']
    }

    if (usersToDemote.length === 0) {
        return reply('📉 *Menciona*, `responde` o `ingresa` el número para degradar')
    }

    try {
        for (let user of usersToDemote) {
            if (user.includes(conn.user.id.split(':')[0])) continue
            await conn.groupParticipantsUpdate(from, [user], 'demote')
        }
        await reply(`> ✅ *${usersToDemote.length} usuario(s) degradado(s)*`)
    } catch (e) {
        reply(`> ✐ Error: ${e.message}`)
    }
    break
}
