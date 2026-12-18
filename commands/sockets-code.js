// category: sockets
case 'code': {
    const desc = 'Hazte Sub-Bot De Killua-Wa'

    if (!args[0]) {
        return reply(`*Debes escribir tu número después del comando* 
            \`Ejemplo\`:*.code +1xxxxxxxxxx*`)
    }

    let targetNumber = args[0].replace(/\D/g, '')

    if (targetNumber.length < 10) {
        return reply(`> ⚠️ \`Número inválido.\`\n\n*El número debe tener al menos 10 dígitos*`)
    }

    let user = sender
    let now = Date.now()
    let cooldownTime = 90 * 1000

    if (!global.socketCooldown) global.socketCooldown = {}
    if (global.socketCooldown[user] && now < global.socketCooldown[user]) {
        let remaining = global.socketCooldown[user] - now
        let seconds = Math.floor((remaining / 1000) % 60)
        let minutes = Math.floor((remaining / (1000 * 60)) % 60)
        return reply(`🌱 *Para Volver A Pedir* \`Code\` *debes Esperar* \`${minutes} minuto ${seconds} segundos\` *para volver a intentar.*`)
    }

    const socketsPath = join(process.cwd(), 'Sockets-Sessions')
    const socketsCount = fs.existsSync(socketsPath)
        ? fs.readdirSync(socketsPath).filter((dir) => {
            const credsPath = join(socketsPath, dir, 'creds.json')
            return fs.existsSync(credsPath)
        }).length
        : 0

    if (socketsCount >= 15) {
        return reply('🪵 *No hay* \`espacios\` *disponibles para registrar un* \`Socket\`.')
    }

    global.socketCooldown[user] = now + cooldownTime

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        // 🔴 CAMBIO: Se añadió global.processMessage
        await startSocket(msg, conn, targetNumber, global.processMessage)
        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
    } catch (e) {
        console.error('Error:', e)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }

    const _v = (x) => x
    _v(desc)
    break
}
