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

    const wrappers = ['ephemeralMessage', 'viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension', 'documentWithCaptionMessage', 'associatedChildMessage']
    const viewOnceWrappers = ['viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension']

    const buscarViewOnce = (raw) => {
        let cur = raw
        let dentroDeViewOnce = false
        for (let i = 0; i < 8 && cur && typeof cur === 'object'; i++) {
            for (const tipo of ['imageMessage', 'videoMessage', 'audioMessage']) {
                if (cur[tipo]) {
                    const media = cur[tipo]
                    if (dentroDeViewOnce || media.viewOnce === true) return { tipo, media }
                    return null
                }
            }
            const w = wrappers.find(k => cur[k]?.message)
            if (!w) return null
            if (viewOnceWrappers.includes(w)) dentroDeViewOnce = true
            cur = cur[w].message
        }
        return null
    }

    try {
        const ctx = msg.message?.extendedTextMessage?.contextInfo
            || msg.message?.ephemeralMessage?.message?.extendedTextMessage?.contextInfo
            || null
        const quoted = ctx?.quotedMessage
        if (!quoted) return reply('👁️ *Ver una sola vez*\n\n' + uso)

        const encontrado = buscarViewOnce(quoted)
        if (!encontrado) return reply('⚠️ *Ese mensaje no es una foto, video o audio de una sola vez.*\n\n' + uso)

        const { tipo, media } = encontrado
        const mediaType = tipo.replace('Message', '')
        const stream = await downloadContentFromMessage(media, mediaType)
        let buffer = Buffer.from([])
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk])
        if (!buffer.length) return reply('⚠️ *No pude descargar ese mensaje. Puede que ya haya expirado.*')

        const caption = media.caption ? String(media.caption) : ''
        if (tipo === 'imageMessage') {
            await conn.sendMessage(from, { image: buffer, caption }, { quoted: msg })
        } else if (tipo === 'videoMessage') {
            await conn.sendMessage(from, { video: buffer, caption, mimetype: media.mimetype || 'video/mp4' }, { quoted: msg })
        } else {
            await conn.sendMessage(from, { audio: buffer, mimetype: media.mimetype || 'audio/ogg; codecs=opus', ptt: !!media.ptt }, { quoted: msg })
        }
    } catch (e) {
        console.error('[ver] Error:', e?.message || e)
        return reply('❌ *No pude abrir ese mensaje de una sola vez.* Inténtalo de nuevo.')
    }
    break
}
