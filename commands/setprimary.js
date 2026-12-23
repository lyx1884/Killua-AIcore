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

    console.log('[setprimary] === DEBUG ===')
    console.log('[setprimary] from:', from)
    console.log('[setprimary] mentions:', mentions)
    console.log('[setprimary] myId:', conn.user?.id, '| myLid:', conn.user?.lid)

    if (!mentions.length) {
        return reply('> `Menciona al bot que quieres como primario`\n> `Ejemplo: /setprimary @bot`')
    }

    const botNums = new Set()
    const addNum = (jid, source) => {
        if (!jid) return
        const base = String(jid).split('@')[0].split(':')[0]
        if (base && /^\d+$/.test(base)) {
            botNums.add(base)
            console.log(`[setprimary] + ${base} (${source})`)
        }
    }

    // 1. Conectados
    const allConn = [global.mainConn, ...(global.conns || [])].filter(Boolean)
    console.log('[setprimary] conectados:', allConn.length)
    for (const c of allConn) {
        addNum(c.user?.id, 'conn.id')
        addNum(c.user?.lid, 'conn.lid')
    }

    // 2. Sockets-Sessions
    try {
        if (fs.existsSync('Sockets-Sessions')) {
            const subFolders = fs.readdirSync('Sockets-Sessions')
            console.log('[setprimary] Sockets-Sessions carpetas:', subFolders)
            for (const num of subFolders) {
                if (!/^\d+$/.test(num)) continue
                const credPath = join('Sockets-Sessions', num, 'creds.json')
                if (!fs.existsSync(credPath)) continue
                try {
                    const creds = JSON.parse(fs.readFileSync(credPath, 'utf-8'))
                    addNum(creds?.me?.id, `sub:${num}.id`)
                    addNum(creds?.me?.lid, `sub:${num}.lid`)
                    addNum(`${num}@s.whatsapp.net`, `sub:${num}.folder`)
                } catch {}
            }
        }
    } catch {}

    // 3. Sessions (main bot)
    try {
        const mainCredPath = join('Sessions', 'creds.json')
        if (fs.existsSync(mainCredPath)) {
            const creds = JSON.parse(fs.readFileSync(mainCredPath, 'utf-8'))
            addNum(creds?.me?.id, 'main.id')
            addNum(creds?.me?.lid, 'main.lid')
        }
    } catch {}

    console.log('[setprimary] botNums:', [...botNums])

    let targetNum = null
    for (const m of mentions) {
        const base = String(m).split('@')[0].split(':')[0]
        console.log(`[setprimary] mention ${m} → base=${base} → en set? ${botNums.has(base)}`)
        if (botNums.has(base)) {
            targetNum = base
            break
        }
    }

    if (!targetNum) {
        console.log('[setprimary] ❌ no target')
        return reply('> `El mencionado no es un bot conectado`')
    }

    const targetNorm = `${targetNum}@s.whatsapp.net`

    if (!global.db.data.chats[from]) global.db.data.chats[from] = {}
    global.db.data.chats[from].primaryBot = targetNorm
    global.db.write()

    console.log('[setprimary] ✅ guardado primaryBot =', targetNorm)

    const myId = String(conn.user?.id || '').split('@')[0].split(':')[0]
    const myLid = String(conn.user?.lid || '').split('@')[0].split(':')[0]

    console.log('[setprimary] myId:', myId, '| myLid:', myLid, '| target:', targetNum)
    console.log('[setprimary] respondo?', myId === targetNum || myLid === targetNum)

    if (myId === targetNum || myLid === targetNum) {
        await reply('> `Bot configurado como primario en este grupo`')
    }
    break
}