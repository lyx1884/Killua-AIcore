/*
 # ------------√ ×------------
    # Ver View-Once System
    # Creador: Ryuzei-Ts (Stellar Wa) · Adaptado por lyx1884 Solo Para Killua-Wa
    # Detalle: Revela fotos, videos y notas de voz de una sola vez respondiendo al mensaje
 # ------------√ ×------------
*/

// category: utilidades
case 'ver': {
    const desc = 'ᴠᴇʀ ғᴏᴛᴏs ʏ ᴠɪᴅᴇᴏs ᴅᴇ ᴜɴᴀ sᴏʟᴀ ᴠᴇᴢ'
    const p = usedPrefix || '.'
    const uso = `> \`Responde a una foto, video o audio de una sola vez con ${p}ver\``

    const viewOnceKeys = ['viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension']
    const containerKeys = ['ephemeralMessage', 'documentWithCaptionMessage', 'deviceSentMessage', 'editedMessage', 'associatedChildMessage']
    const mediaTypeMap = {
        imageMessage: 'image',
        videoMessage: 'video',
        ptvMessage: 'video',
        audioMessage: 'audio',
        stickerMessage: 'sticker',
        documentMessage: 'document'
    }

    const toBuffer = (val) => {
        if (typeof global.rvoToBuffer === 'function') return global.rvoToBuffer(val)
        if (!val) return undefined
        if (Buffer.isBuffer(val)) return val
        if (val instanceof Uint8Array) return Buffer.from(val)
        if (typeof val === 'string') {
            try { return Buffer.from(val, 'base64') } catch { return undefined }
        }
        if (val?.type === 'Buffer' && Array.isArray(val.data)) return Buffer.from(val.data)
        if (typeof val === 'object') {
            const keys = Object.keys(val)
            if (keys.length > 0 && keys.every(k => /^\d+$/.test(k))) {
                return Buffer.from(keys.sort((a, b) => Number(a) - Number(b)).map(k => Number(val[k])))
            }
        }
        return undefined
    }

    const unwrapViewOncePayload = (rawMessage) => {
        let cur = rawMessage?.__rvoRaw || rawMessage
        let isViewOnce = false
        let emptyViewOnce = false
        for (let depth = 0; cur && typeof cur === 'object' && depth < 10; depth++) {
            const voKey = Object.keys(cur).find(k => viewOnceKeys.includes(k))
            if (voKey && cur[voKey]?.message) {
                isViewOnce = true
                cur = cur[voKey].message
                continue
            }
            if (voKey) emptyViewOnce = true
            const wrapKey = Object.keys(cur).find(k => containerKeys.includes(k))
            if (wrapKey && cur[wrapKey]?.message) {
                cur = cur[wrapKey].message
                continue
            }
            break
        }
        if (!cur || typeof cur !== 'object') return { content: null, type: null, body: null, isViewOnce: isViewOnce || emptyViewOnce, hasKeys: false }
        const type = Object.keys(cur).find(k => k.endsWith('Message') && k !== 'senderKeyDistributionMessage' && k !== 'messageContextInfo') || null
        const body = type ? cur[type] : null
        if (body && typeof body === 'object' && body.viewOnce === true) isViewOnce = true
        const hasKeys = Boolean(body && typeof body === 'object' && toBuffer(body.mediaKey)?.length && (body.directPath || body.url))
        return { content: cur, type, body, isViewOnce: isViewOnce || emptyViewOnce, hasKeys }
    }

    const findDeepContextInfo = (obj, visited = new Set(), depth = 0) => {
        if (!obj || typeof obj !== 'object' || depth > 8 || visited.has(obj)) return null
        visited.add(obj)
        if (obj.contextInfo && typeof obj.contextInfo === 'object' && (obj.contextInfo.stanzaId || obj.contextInfo.quotedMessage)) {
            return obj.contextInfo
        }
        for (const k of Object.keys(obj)) {
            if (k.startsWith('$') || k === 'quoted' || k === 'conn' || k === 'sock') continue
            const val = obj[k]
            if (val && typeof val === 'object') {
                const found = findDeepContextInfo(val, visited, depth + 1)
                if (found) return found
            }
        }
        return null
    }

    const prepareMediaForDecrypt = (mediaObj) => {
        const clean = { ...mediaObj }
        const mediaKey = toBuffer(mediaObj.mediaKey)
        const fileEncSha256 = toBuffer(mediaObj.fileEncSha256)
        const fileSha256 = toBuffer(mediaObj.fileSha256)
        if (mediaKey) clean.mediaKey = mediaKey
        if (fileEncSha256) clean.fileEncSha256 = fileEncSha256
        if (fileSha256) clean.fileSha256 = fileSha256
        return clean
    }

    const attemptDownloadOnce = async (cleanNode, hkdfType, targetProtoKey, msgKey) => {
        try {
            const stream = await downloadContentFromMessage(cleanNode, hkdfType)
            const chunks = []
            for await (const chunk of stream) chunks.push(chunk)
            const buf = Buffer.concat(chunks)
            if (buf.length > 0) return buf
        } catch (e) {
            console.error('[VER] downloadContentFromMessage falló:', e?.message || e)
        }
        const syntheticMsg = {
            key: msgKey || { remoteJid: 'status@broadcast', id: 'rvo', fromMe: false },
            message: { [targetProtoKey]: cleanNode }
        }
        const buf = await downloadMediaMessage(syntheticMsg, 'buffer', {}, {
            reuploadRequest: conn?.updateMediaMessage
        })
        if (Buffer.isBuffer(buf) && buf.length > 0) return buf
        throw new Error('Buffer vacío.')
    }

    const decryptMediaBuffer = async (mediaObj, msgType, msgKey) => {
        const hkdfType = mediaTypeMap[msgType]
        if (!hkdfType) throw new Error('Tipo no soportado: ' + msgType)
        const targetProtoKey = msgType === 'ptvMessage' ? 'videoMessage' : msgType
        const cleanNode = prepareMediaForDecrypt(mediaObj)
        try {
            return await attemptDownloadOnce(cleanNode, hkdfType, targetProtoKey, msgKey)
        } catch (firstErr) {
            if (typeof conn?.updateMediaMessage === 'function' && msgKey?.id) {
                try {
                    const refreshed = await conn.updateMediaMessage({ key: msgKey, message: { [targetProtoKey]: cleanNode } })
                    const refreshedBody = refreshed?.message?.[targetProtoKey]
                    if (refreshedBody) {
                        return await attemptDownloadOnce(prepareMediaForDecrypt(refreshedBody), hkdfType, targetProtoKey, msgKey)
                    }
                } catch {}
            }
            throw firstErr
        }
    }

    try {
        global.attachViewOnceCapture?.(conn)

        const ctx = findDeepContextInfo(msg.message)
        const quoted = ctx?.quotedMessage
        if (!quoted) return reply('👁️ *Ver una sola vez*\n\n' + uso)

        const quotedParsed = unwrapViewOncePayload(quoted)
        const stanzaId = ctx?.stanzaId || ''

        const sources = []
        const seen = new Set()
        const pushSource = (label, msgObj, keyObj = null) => {
            if (!msgObj || typeof msgObj !== 'object') return
            const rawContainer = msgObj.message ? msgObj.message : msgObj
            const effectiveKey = keyObj || msgObj.key || null
            if (rawContainer?.__rvoRaw && !seen.has(rawContainer.__rvoRaw)) {
                seen.add(rawContainer.__rvoRaw)
                sources.push({ label: label + ':ProtoRaw', message: rawContainer.__rvoRaw, key: effectiveKey })
            }
            if (rawContainer && typeof rawContainer === 'object' && !seen.has(rawContainer)) {
                seen.add(rawContainer)
                sources.push({ label, message: rawContainer, key: effectiveKey })
            }
        }

        if (stanzaId) {
            const memCached = global.rvoMessageStore?.get(stanzaId)
            if (memCached) pushSource('RawUpsertStore', memCached.message, memCached.key)
        }

        const shaBuf = toBuffer(quotedParsed.body?.fileSha256)
        if (shaBuf?.length) {
            const byHash = global.rvoHashStore?.get(shaBuf.toString('hex'))
            if (byHash) pushSource('ProtoHashStore', byHash.message, byHash.key)
        }
        const thumbHash = typeof global.rvoThumbHash === 'function' ? global.rvoThumbHash(quotedParsed.body?.jpegThumbnail) : ''
        if (thumbHash) {
            const byThumb = global.rvoThumbStore?.get(thumbHash)
            if (byThumb) pushSource('ThumbHashStore', byThumb.message, byThumb.key)
        }

        const storedById = stanzaId ? global.rvoMessageStore?.get(stanzaId) : null
        const esViewOnce = quotedParsed.isViewOnce || !!storedById?.isViewOnce
        if (!esViewOnce) return reply('⚠️ *Ese mensaje no es una foto, video o audio de una sola vez.*\n\n' + uso)

        if (quotedParsed.type) {
            const recent = global.rvoRecentList || []
            for (let i = recent.length - 1; i >= 0; i--) {
                const rec = recent[i]
                if (rec.parsedType === quotedParsed.type && rec.hasKeys && rec.isViewOnce) {
                    if (!rec.key?.remoteJid || rec.key.remoteJid === from || rec.id === stanzaId) {
                        pushSource('RecentProtoBuffer', rec.message, rec.key)
                        break
                    }
                }
            }
        }

        pushSource('ContextQuoted', quoted, {
            remoteJid: from,
            id: stanzaId || msg.key.id,
            fromMe: false,
            ...(ctx?.participant ? { participant: ctx.participant } : {})
        })

        const parsed = sources
            .map(s => ({ ...s, parsed: unwrapViewOncePayload(s.message) }))
            .filter(x => x.parsed.type && x.parsed.type in mediaTypeMap && x.parsed.hasKeys)

        const ordered = [
            ...parsed.filter(x => x.parsed.isViewOnce),
            ...parsed.filter(x => !x.parsed.isViewOnce)
        ]

        if (!ordered.length) {
            console.error('[VER] Sin llaves válidas para el mensaje de una sola vez:', stanzaId, '| cita:', Object.keys(quoted).join('+'), '| tipo:', quotedParsed.type, '| guardados:', global.rvoMessageStore?.size || 0)
            return reply('⚠️ *No pude recuperar el contenido de ese mensaje de una sola vez.* Inténtalo de nuevo en unos segundos.')
        }

        let buffer = null
        let used = null
        for (const item of ordered) {
            try {
                const buf = await decryptMediaBuffer(item.parsed.body, item.parsed.type, item.key)
                if (Buffer.isBuffer(buf) && buf.length > 0) {
                    buffer = buf
                    used = item
                    break
                }
            } catch (e) {
                console.error('[VER] Falló la descarga desde', item.label, e?.message || e)
            }
        }

        if (!buffer || buffer.length === 0) throw new Error('Buffer vacío tras extracción.')

        const type = used.parsed.type
        const body = used.parsed.body || {}
        const quotedContent = quotedParsed.content
        const caption = String(
            body.caption ||
            quotedContent?.imageMessage?.caption ||
            quotedContent?.videoMessage?.caption ||
            quotedContent?.documentMessage?.caption ||
            ''
        ).trim()
        const mime = body.mimetype || (type === 'videoMessage' || type === 'ptvMessage' ? 'video/mp4' : type === 'audioMessage' ? 'audio/ogg; codecs=opus' : 'image/jpeg')

        if (type === 'audioMessage') {
            await conn.sendMessage(from, { audio: buffer, mimetype: mime, ptt: Boolean(body.ptt) }, { quoted: msg })
        } else if (type === 'videoMessage' || type === 'ptvMessage') {
            await conn.sendMessage(from, { video: buffer, mimetype: mime, caption }, { quoted: msg })
        } else if (type === 'stickerMessage') {
            await conn.sendMessage(from, { sticker: buffer }, { quoted: msg })
        } else if (type === 'documentMessage') {
            await conn.sendMessage(from, { document: buffer, mimetype: mime, fileName: body.fileName || 'archivo', caption }, { quoted: msg })
        } else {
            await conn.sendMessage(from, { image: buffer, mimetype: mime, caption }, { quoted: msg })
        }
    } catch (e) {
        console.error('[VER]', e)
        return reply('❌ *No pude abrir ese mensaje de una sola vez.* Inténtalo de nuevo.')
    }
    break
}
