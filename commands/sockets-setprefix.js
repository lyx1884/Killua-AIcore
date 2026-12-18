// category: sockets
case 'setprefixbot': {
    const desc = 'Cambia el prefijo del sub bot'
    if (!args[0]) return reply('❌ *Debes especificar un nuevo prefijo*\nEjemplo: .setprefixbot ! o .setprefixbot ! 5599999999')
    const newPrefix = args[0]
    if (newPrefix.length > 2) return reply('❌ *El prefijo no puede tener más de 2 caracteres*')

    const resolvedSenderNumber = realSender.split('@')[0].split(':')[0]
    const botNumber = decodeJid(conn.user?.id || '').split('@')[0]

    const isBotCreator = typeof isCreator !== 'undefined' ? isCreator : isOwner

    const targetNumberArg = args[1] ? args[1].replace(/\D/g, '') : null

    if (isBotCreator) {
        if (targetNumberArg) {
            const target = (global.conns || []).find(c => c?.user?.id && decodeJid(c.user.id).split('@')[0] === targetNumberArg)
            if (!target) return reply(`❌ *No se encontró un sub bot activo con el número ${targetNumberArg}*`)
            target.prefix = newPrefix
            fs.mkdirSync(join(process.cwd(), 'Sockets-Sessions', targetNumberArg), { recursive: true })
            fs.writeFileSync(join(process.cwd(), 'Sockets-Sessions', targetNumberArg, 'prefix.json'), JSON.stringify({ prefix: newPrefix }))
            return reply(`✅ *Prefijo del sub bot ${targetNumberArg} cambiado a:* ${newPrefix}`)
        } else {
            if (!global.conns || global.conns.length === 0) return reply('❌ *No hay sub bots activos*')
            for (let c of global.conns) {
                if (!c?.user?.id) continue
                const subNum = decodeJid(c.user.id).split('@')[0]
                c.prefix = newPrefix
                fs.mkdirSync(join(process.cwd(), 'Sockets-Sessions', subNum), { recursive: true })
                fs.writeFileSync(join(process.cwd(), 'Sockets-Sessions', subNum, 'prefix.json'), JSON.stringify({ prefix: newPrefix }))
            }
            return reply(`✅ *Prefijo cambiado a todos los sub bots exitosamente*\nNuevo prefijo global: ${newPrefix}`)
        }
    }

    let targetSocket = null
    if (conn.isSocket) {
        targetSocket = conn
    } else {
        if (targetNumberArg) {
            targetSocket = (global.conns || []).find(c => c?.user?.id && decodeJid(c.user.id).split('@')[0] === targetNumberArg)
            if (!targetSocket) return reply(`❌ *No se encontró un sub bot activo con el número ${targetNumberArg}*`)
        } else {
            targetSocket = (global.conns || []).find(c => {
                if (!c?.user) return false
                const cIds = [decodeJid(c.user.id), decodeJid(c.user.lid)].filter(Boolean)
                return cIds.some(cid => senderIds.has(cid) || cid.split('@')[0] === resolvedSenderNumber)
            })
        }
    }

    if (!targetSocket) return reply('❌ *No tienes un sub bot activo*\nUsa .code para crear uno')

    const socketNumber = decodeJid(targetSocket.user.id).split('@')[0]
    const isSubOwner = (await isSelfBot(targetSocket, sender)) || socketNumber === resolvedSenderNumber || botNumber === resolvedSenderNumber

    if (!isSubOwner) return reply('❌ *Solo el dueño de este sub bot puede cambiar su prefijo.*')

    targetSocket.prefix = newPrefix
    fs.mkdirSync(join(process.cwd(), 'Sockets-Sessions', socketNumber), { recursive: true })
    fs.writeFileSync(join(process.cwd(), 'Sockets-Sessions', socketNumber, 'prefix.json'), JSON.stringify({ prefix: newPrefix }))

    reply(`✅ *Prefijo cambiado exitosamente*\nNuevo prefijo: ${newPrefix}\nSub-bot: ${socketNumber}`)
    const _v = (x) => x
    _v(desc)
    break
}