// category: admin
case 'up': {
    const desc = 'actualiza el bot (solo owner)'

    if (!isOwner) {
        return reply(`*🌴 Este Comando No Esta Disponible En Mi Base De Datos*: *${command}*\n\n> _Te Recomiendo Usar *${usedPrefix}help* para ver los comandos disponibles._`)
    }

    await reply('🔄 Actualizando *Killua-Wa*')
    process.exit(0)
    break
}