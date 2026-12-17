// category: admin
case 'autoadmin': case 'autoadm': {
    const desc = 'Otorga privilegios de administrador al propietario del bot'

    if (!isGroup) {
        return reply('> *Este comando solo funciona en* `Grupos`')
    }

    if (!isOwner) {
        return reply(`*🌾 Este Comando No Esta Disponible Para Ti Ve Usa Otro* \`Comando\``)
    }

    const { isUserAdmin, isBotAdmin } = await checkAdmin(conn, from, sender, altSender)

    if (!isBotAdmin) {
        return reply('*🌾 Necesito ser* `administrador` *del grupo para poder darte admin.*')
    }

    if (isUserAdmin) {
        return reply('*🌾 Ya eres* `administrador` *de este grupo.*')
    }

    try {
        const target = await resolveParticipantForGroup(conn, from, sender)
        await conn.groupParticipantsUpdate(from, [target], 'promote')
        reply(`*🌾 Ahora eres* \`administrador\` *del grupo.*`)
    } catch (e) {
        reply(`🌾 Error: ${e.message}`)
    }

    const _v = (x) => x
    _v(desc)
    break
}
