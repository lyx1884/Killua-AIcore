// category: admin
case 'setprefix': {
    const desc = 'ᴄᴀᴍʙɪᴀʀ ᴘʀᴇғɪᴊᴏ'

    if (!isOwner) {
        return reply(`*🌴 Este Comando No Esta Disponible En Mi Base De Datos*: *${command}*\n\n> _Te Recomiendo Usar *${usedPrefix}help* para ver los comandos disponibles._`)
    }

    if (!text) return reply(`🪵 *Por favor, ingresa el nuevo prefijo.*`)

    const guardarDB = async () => {
        try { if (typeof global.db?.write === 'function') await global.db.write() } catch {}
    }

    if (isGroup) {
        const nuevo = text.trim()
        if (!global.db.data.chats) global.db.data.chats = {}
        if (!global.db.data.chats[from]) global.db.data.chats[from] = {}
        const chat = global.db.data.chats[from]
        if (['reset', 'default', 'quitar', 'reiniciar', 'global'].includes(nuevo.toLowerCase())) {
            delete chat.prefix
            await guardarDB()
            const porDefecto = Array.isArray(global.prefix) ? global.prefix[0] : (global.prefix || '.')
            return reply(`✅ *Este grupo vuelve a usar el prefijo general:* *${porDefecto}*`)
        }
        const prefijoGrupo = nuevo.split(',')[0].trim()
        if (!prefijoGrupo) return reply(`🪵 *Por favor, ingresa el nuevo prefijo.*`)
        if (prefijoGrupo.length > 3) return reply('❌ *El prefijo no puede tener más de 3 caracteres*')
        chat.prefix = prefijoGrupo
        await guardarDB()
        return reply(`⚡️*_Prefijo de este grupo actualizado_*: *${prefijoGrupo}*\n> Solo cambia en este grupo. Los demás grupos y privados siguen igual.\n> Para volver al prefijo general usa *${prefijoGrupo}setprefix reset*`)
    }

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
    try {
        const { pathToFileURL } = await import('url')
        const { validatePrefixInput, writeEnvPrefix, clearEnvPrefix } = await import(pathToFileURL(join(__dirname, 'src/sistema/prefix-termux.js')).href)
        const checked = validatePrefixInput(prefixesArray.join(' '))
        if (checked.ok && !checked.reset) {
            writeEnvPrefix(checked.prefixes)
            process.env.BOT_PREFIX = checked.prefixes.join(' ')
        } else {
            clearEnvPrefix()
            delete process.env.BOT_PREFIX
        }
    } catch {}
    reply(responseMessage)
    break
}