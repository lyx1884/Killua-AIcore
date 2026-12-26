// category: admin
case 'setprefix': {
    const desc = 'ᴄᴀᴍʙɪᴀʀ ᴘʀᴇғɪᴊᴏ'

    const senderIsLinkedBot = Boolean(msg?.key?.fromMe) || (typeof isSelfBot === 'function' && await isSelfBot(conn, realSender || sender))
    if (!isOwner && !senderIsLinkedBot) {
        return reply(`*🌴 Este Comando No Esta Disponible En Mi Base De Datos*: *${command}*\n\n> _Te Recomiendo Usar *${usedPrefix}help* para ver los comandos disponibles._`)
    }

    const guardarDB = async () => {
        try { if (typeof global.db?.write === 'function') await global.db.write() } catch {}
    }

    const currentGeneral = () => {
        if (conn?.isSocket) return [conn.prefix || '#']
        return Array.isArray(global.prefix) ? global.prefix : [global.prefix || '.']
    }

    const usage = (actual) => {
        const shown = Array.isArray(actual) ? actual.join(' ') : actual
        return `🪵 *Prefijo actual:* ${shown}\n\n> Para cambiarlo: *${usedPrefix}setprefix !*\n> Varios prefijos: *${usedPrefix}setprefix ! #*\n> Para volver al predeterminado: *${usedPrefix}setprefix default*`
    }

    const isReset = (value) => ['reset', 'default', 'quitar', 'reiniciar', 'global'].includes(String(value || '').trim().toLowerCase())

    if (!text || !String(text).trim()) {
        if (isGroup && !conn?.isSocket) {
            const groupPrefix = global.db?.data?.chats?.[from]?.prefix
            const actual = (typeof groupPrefix === 'string' && groupPrefix) ? groupPrefix : currentGeneral().join(' ')
            return reply(usage(actual))
        }
        return reply(usage(currentGeneral()))
    }

    if (conn?.isSocket) {
        const socketNumber = decodeJid(conn.user?.id || '').split('@')[0].split(':')[0]
        const saveSocketPrefix = (prefix) => {
            conn.prefix = prefix
            const dir = join(process.cwd(), 'Sockets-Sessions', socketNumber)
            fs.mkdirSync(dir, { recursive: true })
            fs.writeFileSync(join(dir, 'prefix.json'), JSON.stringify({ prefix }))
        }
        if (isReset(text)) {
            saveSocketPrefix('#')
            return reply(`✅ *Prefijo de este sub bot restaurado:* *#*`)
        }
        const nuevo = String(text).trim().split(/[\s,]+/).filter(Boolean)[0]
        if (!nuevo) return reply(usage(currentGeneral()))
        if (nuevo.length > 3) return reply('❌ *El prefijo no puede tener más de 3 caracteres*')
        saveSocketPrefix(nuevo)
        return reply(`⚡️*_Prefijo de este sub bot actualizado_*: *${nuevo}*\n> Solo cambia este sub bot. El bot principal no se modifica.`)
    }

    if (isGroup) {
        const nuevo = text.trim()
        if (!global.db.data.chats) global.db.data.chats = {}
        if (!global.db.data.chats[from]) global.db.data.chats[from] = {}
        const chat = global.db.data.chats[from]
        if (isReset(nuevo)) {
            delete chat.prefix
            await guardarDB()
            const porDefecto = Array.isArray(global.prefix) ? global.prefix[0] : (global.prefix || '.')
            return reply(`✅ *Este grupo vuelve a usar el prefijo general:* *${porDefecto}*`)
        }
        const prefijoGrupo = nuevo.split(/[\s,]+/).filter(Boolean)[0]
        if (!prefijoGrupo) return reply(usage(currentGeneral()))
        if (prefijoGrupo.length > 3) return reply('❌ *El prefijo no puede tener más de 3 caracteres*')
        chat.prefix = prefijoGrupo
        await guardarDB()
        return reply(`⚡️*_Prefijo de este grupo actualizado_*: *${prefijoGrupo}*\n> Solo cambia en este grupo. Los demás grupos y privados siguen igual.\n> Para volver al prefijo general usa *${prefijoGrupo}setprefix reset*`)
    }

    const configPath = join(__dirname, 'src/core.js')
    let configContent = fs.readFileSync(configPath, 'utf8')

    let prefixesArray
    let responseMessage
    const resetGeneral = isReset(text)

    if (resetGeneral) {
        prefixesArray = ['.']
        responseMessage = `✅ *Prefijo restaurado al valor por defecto:* *.*`
    } else {
        prefixesArray = String(text).split(/[\s,]+/).map(p => p.trim()).filter(p => p.length > 0)
        if (!prefixesArray.length) return reply(usage(currentGeneral()))
        if (prefixesArray.some(p => p.length > 3)) return reply('❌ *El prefijo no puede tener más de 3 caracteres*')
        if (prefixesArray.length > 1) {
            responseMessage = `⚡️*_Prefijos actualizados_*: ${prefixesArray.map(p => `\`${p}\``).join(', ')}`
        } else {
            responseMessage = `⚡️*_Prefijo actualizado_*: *${prefixesArray[0]}*`
        }
    }

    const escapedPrefixes = prefixesArray.map(p => p.replace(/'/g, "\\'"))
    const formattedPrefixes = escapedPrefixes.map(p => `'${p}'`).join(', ')
    configContent = configContent.replace(
        /global\.prefix\s*=\s*\[.*?\]/s,
        `global.prefix = [${formattedPrefixes}]`
    )

    fs.writeFileSync(configPath, configContent)
    global.prefix = prefixesArray
    try {
        const { pathToFileURL } = await import('url')
        const { validatePrefixInput, writeEnvPrefix, clearEnvPrefix } = await import(pathToFileURL(join(__dirname, 'src/sistema/prefix-termux.js')).href)
        if (resetGeneral) {
            clearEnvPrefix()
            delete process.env.BOT_PREFIX
        } else {
            const checked = validatePrefixInput(prefixesArray.join(' '))
            if (checked.ok && !checked.reset) {
                writeEnvPrefix(checked.prefixes)
                process.env.BOT_PREFIX = checked.prefixes.join(' ')
            } else {
                clearEnvPrefix()
                delete process.env.BOT_PREFIX
            }
        }
    } catch {}
    reply(responseMessage)
    break
}
