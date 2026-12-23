case 'setprimary': {
    if (!isGroup) return reply('> `Solo funciona en grupos`')

    const admin = await checkAdmin(conn, from, sender, altSender)
    if (!isOwner && !admin.isUserAdmin) {
        return reply('> `Solo administradores pueden usar este comando`')
    }

    const ctxInfo =
        msg.message?.extendedTextMessage?.contextInfo ||
        msg.message?.imageMessage?.contextInfo ||
        msg.message?.videoMessage?.contextInfo
    const mentions = ctxInfo?.mentionedJid || []

    if (!mentions.length) {
        return reply('> `Menciona al bot que quieres como primario`\n> `Ejemplo: /setprimary @bot`')
    }

    // Recolectar números base de todos los bots conocidos
    const botNums = new Set()
    const addNum = (jid) => {
        if (!jid) return
        const base = String(jid).split('@')[0].split(':')[0]
        if (base && /^\d+$/.test(base)) botNums.add(base)
    }

    // 1. Bots conectados ahora
    const allConn = [global.mainConn, ...(global.conns || [])].filter(Boolean)
    for (const c of allConn) {
        addNum(c.user?.id)
        addNum(c.user?.lid)
    }

    // 2. Sockets-Sessions (subbots)
    try {
        if (fs.existsSync('Sockets-Sessions')) {
            const subFolders = fs.readdirSync('Sockets-Sessions')
            for (const num of subFolders) {
                if (!/^\d+$/.test(num)) continue
                const credPath = join('Sockets-Sessions', num, 'creds.json')
                if (!fs.existsSync(credPath)) continue
                try {
                    const creds = JSON.parse(fs.readFileSync(credPath, 'utf-8'))
                    addNum(creds?.me?.id)
                    addNum(creds?.me?.lid)
                    addNum(`${num}@s.whatsapp.net`)
                } catch {}
            }
        }
    } catch {}

    // 3. Sessions (main bot)
    try {
        const mainCredPath = join('Sessions', 'creds.json')
        if (fs.existsSync(mainCredPath)) {
            const creds = JSON.parse(fs.readFileSync(mainCredPath, 'utf-8'))
            addNum(creds?.me?.id)
            addNum(creds?.me?.lid)
        }
    } catch {}

    // Buscar mención que coincida por número base
    let targetNum = null
    for (const m of mentions) {
        const base = String(m).split('@')[0].split(':')[0]
        if (botNums.has(base)) {
            targetNum = base
            break
        }
    }

    if (!targetNum) {
        return reply('> `El mencionado no es un bot conectado`')
    }

    const targetNorm = `${targetNum}@s.whatsapp.net`

    if (!global.db.data.chats[from]) global.db.data.chats[from] = {}
    global.db.data.chats[from].primaryBot = targetNorm
    global.db.write()

    const myId = String(conn.user?.id || '').split('@')[0].split(':')[0]
    const myLid = String(conn.user?.lid || '').split('@')[0].split(':')[0]

    if (myId === targetNum || myLid === targetNum) {
        await reply('> `Bot configurado como primario en este grupo`')
    }
    break
}