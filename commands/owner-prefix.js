// category: admin
case 'setprefix': {
    const desc = 'Cambia el prefijo del bot ( propietario )'
    
    const resolvedSender = await resolveLidToPnJid(conn, from, sender)
    const senderNumber = resolvedSender.split('@')[0]

    if (!global.owner.includes(senderNumber)) {
        return reply(`*🌴 Este Comando No Esta Disponible En Mi Base De Datos*: *${command}*\n\n> _Te Recomiendo Usar *${usedPrefix}help* para ver los comandos disponibles._`)
    }

    if (!text) return reply(`🪵 *Por favor, ingresa el nuevo prefijo.*`)

    const configPath = join(__dirname, 'src/core.js')
    let configContent = fs.readFileSync(configPath, 'utf8')

    const hasCommas = text.includes(',')

    let prefixesArray
    let responseMessage

    if (hasCommas) {
        prefixesArray = text.split(',')
            .map(p => p.trim())
            .filter(p => p.length > 0)

        const escapedPrefixes = prefixesArray.map(p => p.replace(/'/g, "\\'"))
        const formattedPrefixes = escapedPrefixes.map(p => `'${p}'`).join(', ')

        configContent = configContent.replace(
            /global\.prefix\s*=\s*\[.*?\]/s, 
            `global.prefix = [${formattedPrefixes}]`
        )

        responseMessage = `⚡️*_Prefijos actualizados_*: ${prefixesArray.map(p => `\`${p}\``).join(', ')}`
    } else {
        const singlePrefix = text.trim()
        prefixesArray = [singlePrefix]

        const escapedPrefix = singlePrefix.replace(/'/g, "\\'")

        configContent = configContent.replace(
            /global\.prefix\s*=\s*\[.*?\]/s, 
            `global.prefix = ['${escapedPrefix}']`
        )

        responseMessage = `⚡️*_Prefijo actualizado_*: *${singlePrefix}*`
    }

    fs.writeFileSync(configPath, configContent)
    global.prefix = prefixesArray
    reply(responseMessage)
    break
}