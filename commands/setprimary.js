// category: utilidades
case 'setprimary': {
    const desc = 'ʙᴏᴛ ᴘʀɪᴍᴀʀɪᴏ ᴅᴇʟ ɢʀᴜᴘᴏ'
    if (!isGroup) return reply('> `Solo funciona en grupos`')

    const admin = await checkAdmin(conn, from, sender, altSender)
    if (!isOwner && !admin.isUserAdmin) {
        return reply('> `Solo administradores pueden usar este comando`')
    }

    const ctxInfo =
        msg.message?.extendedTextMessage?.contextInfo ||
        msg.message?.imageMessage?.contextInfo ||
        msg.message?.videoMessage?.contextInfo
    const mentions = Array.isArray(ctxInfo?.mentionedJid) ? ctxInfo.mentionedJid : []
    const rawTargets = mentions.length
        ? mentions
        : (ctxInfo?.participant ? [ctxInfo.participant] : [])

    if (!rawTargets.length) {
        return reply('> `Menciona o responde al bot que quieres como primario`\n> `Ejemplo: ' + usedPrefix + 'setprimary @bot`')
    }

    const extractBase = (jid) => {
        if (!jid || typeof jid !== 'string') return ''
        const norm = decodeJid(jid)
        return String(norm || jid).split('@')[0].split(':')[0]
    }

    // Mapea cualquier identificador del bot (JID PN, LID o número base) a su JID canónico (<teléfono>@s.whatsapp.net)
    const idToBot = new Map()
    const registerBot = (idList, canonicalJid, botConn, overwrite = false) => {
        const canonical = decodeJid(canonicalJid || '')
        if (!canonical) return
        const entry = { canonical, conn: botConn || null }
        for (const raw of idList) {
            if (!raw || typeof raw !== 'string') continue
            const norm = decodeJid(raw)
            const base = extractBase(norm)
            if (norm && (overwrite || !idToBot.has(norm))) {
                idToBot.set(norm, entry)
            }
            if (base && /^\d+$/.test(base) && (overwrite || !idToBot.has(base))) {
                idToBot.set(base, entry)
            }
        }
    }

    // 1. Bots conectados en memoria (oficial + subbots)
    const allConn = [global.mainConn, ...(global.conns || [])].filter(c => c?.user)
    for (const c of allConn) {
        const pnJid = decodeJid(c.user?.id || '')
        const lidJid = decodeJid(c.user?.lid || '')
        const botIds = typeof global.getBotIdentifiers === 'function'
            ? [...await global.getBotIdentifiers(c)]
            : [pnJid, lidJid].filter(Boolean)
        const canonical = (pnJid && pnJid.endsWith('@s.whatsapp.net'))
            ? pnJid
            : (lidJid || pnJid)
        registerBot(botIds, canonical, c, true)
    }

    // 2. Sessions (bot oficial en disco, respaldo si falta algún identificador)
    try {
        const mainCredPath = join('Sessions', 'creds.json')
        if (fs.existsSync(mainCredPath)) {
            const creds = JSON.parse(fs.readFileSync(mainCredPath, 'utf-8'))
            const pnJid = decodeJid(creds?.me?.id || '')
            const lidJid = decodeJid(creds?.me?.lid || '')
            const canonical = (pnJid && pnJid.endsWith('@s.whatsapp.net'))
                ? pnJid
                : (lidJid || pnJid)
            registerBot([pnJid, lidJid].filter(Boolean), canonical, global.mainConn || null, false)
        }
    } catch {}

    // 3. Sockets-Sessions (subbots en disco)
    try {
        if (fs.existsSync('Sockets-Sessions')) {
            const subFolders = fs.readdirSync('Sockets-Sessions')
            for (const num of subFolders) {
                if (!/^\d+$/.test(num)) continue
                const credPath = join('Sockets-Sessions', num, 'creds.json')
                if (!fs.existsSync(credPath)) continue
                try {
                    const creds = JSON.parse(fs.readFileSync(credPath, 'utf-8'))
                    const pnJid = decodeJid(creds?.me?.id || '')
                    const lidJid = decodeJid(creds?.me?.lid || '')
                    const folderJid = `${num}@s.whatsapp.net`
                    const canonical = (pnJid && pnJid.endsWith('@s.whatsapp.net')) ? pnJid : folderJid
                    const matchedConn = (global.conns || []).find(c => extractBase(c?.user?.id) === extractBase(canonical)) || null
                    registerBot([pnJid, lidJid, folderJid].filter(Boolean), canonical, matchedConn, false)
                } catch {}
            }
        }
    } catch {}

    // 4. Resolver el objetivo mencionado/citado (soporta @s.whatsapp.net y @lid)
    let targetEntry = null
    for (const rawTarget of rawTargets) {
        const normTarget = decodeJid(String(rawTarget))
        const baseTarget = extractBase(normTarget)
        targetEntry = idToBot.get(normTarget) || idToBot.get(baseTarget) || null

        if (!targetEntry && normTarget.endsWith('@lid') && typeof resolveLidToPnJid === 'function') {
            try {
                const resolvedPn = await resolveLidToPnJid(conn, from, normTarget)
                if (resolvedPn) {
                    const normPn = decodeJid(resolvedPn)
                    targetEntry = idToBot.get(normPn) || idToBot.get(extractBase(normPn)) || null
                }
            } catch {}
        }

        if (targetEntry) break
    }

    if (!targetEntry) {
        return reply('> `El mencionado no es un bot conectado`')
    }

    if (!global.db.data.chats[from]) global.db.data.chats[from] = {}
    global.db.data.chats[from].primaryBot = targetEntry.canonical
    global.db.write()

    const iAmTarget = typeof global.isBotMatchingPrimary === 'function'
        ? await global.isBotMatchingPrimary(conn, targetEntry.canonical, from)
        : (extractBase(conn.user?.id) === extractBase(targetEntry.canonical))

    if (iAmTarget) {
        await reply('> `Bot configurado como primario en este grupo`\n> `Los subbots permanecerán en silencio hasta usar ' + usedPrefix + 'delprimary`')
    } else {
        // Si el bot elegido está conectado y también recibe este comando con el mismo prefijo, él responderá.
        // Si usa otro prefijo o no está conectado ahora, confirmamos desde este bot para no dejar sin respuesta.
        const targetConn = targetEntry.conn
        const targetOnline = Boolean(targetConn?.user && (targetConn === global.mainConn || targetConn.isConnected !== false))
        const targetPrefixes = targetConn && typeof global.getBotPrefixList === 'function'
            ? global.getBotPrefixList(targetConn)
            : []
        const targetHandlesSameMsg = targetOnline && targetPrefixes.some(p => p && body.startsWith(p))
        if (!targetHandlesSameMsg) {
            await reply('> `Bot configurado como primario en este grupo`\n> `Solo el bot seleccionado responderá hasta usar ' + usedPrefix + 'delprimary`')
        }
    }
    break
}
