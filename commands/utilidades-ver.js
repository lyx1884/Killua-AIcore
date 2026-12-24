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

    const tieneMedia = (m) => !!(m && m.mediaKey?.length && (m.directPath || m.url))

    const aBuffer = async (stream) => {
        let buffer = Buffer.from([])
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk])
        return buffer
    }

    try {
        const ctx = msg.message?.extendedTextMessage?.contextInfo
            || msg.message?.ephemeralMessage?.message?.extendedTextMessage?.contextInfo
            || null
        const quoted = ctx?.quotedMessage
        if (!quoted) return reply('👁️ *Ver una sola vez*\n\n' + uso)

        const encontrado = buscarViewOnce(quoted)
        if (!encontrado) return reply('⚠️ *Ese mensaje no es una foto, video o audio de una sola vez.*\n\n' + uso)

        const { tipo } = encontrado
        let media = encontrado.media
        const guardado = ctx?.stanzaId ? global.viewOnceMedia?.get(ctx.stanzaId) : null
        if (!tieneMedia(media) && guardado?.tipo === tipo && tieneMedia(guardado.media)) media = guardado.media

        if (!tieneMedia(media)) {
            console.error('[VER] El mensaje citado de una sola vez llegó sin mediaKey o sin URL:', ctx?.stanzaId, { mediaKey: media?.mediaKey?.length || 0, url: !!media?.url, directPath: !!media?.directPath })
            return reply('⚠️ *WhatsApp no entregó el contenido de ese mensaje de una sola vez al bot, así que no puedo abrirlo.*\n\n> _WhatsApp oculta estos mensajes a los dispositivos vinculados como WhatsApp Web._')
        }

        const mediaType = tipo.replace('Message', '')
        const contenido = { [tipo]: media }
        let buffer = null
        let ultimoError = null

        if (typeof downloadMediaMessage === 'function') {
            try {
                buffer = await downloadMediaMessage(
                    {
                        key: {
                            remoteJid: from,
                            id: ctx.stanzaId || msg.key.id,
                            ...(ctx.participant ? { participant: ctx.participant } : {})
                        },
                        message: contenido
                    },
                    'buffer',
                    {},
                    { reuploadRequest: conn.updateMediaMessage }
                )
            } catch (e) {
                ultimoError = e
                console.error('[VER] downloadMediaMessage falló:', e)
            }
        }

        if (!buffer?.length) {
            try {
                buffer = await aBuffer(await downloadContentFromMessage(media, mediaType))
            } catch (e) {
                ultimoError = e
                console.error('[VER] downloadContentFromMessage falló:', e)
            }
        }

        if (!buffer?.length) {
            if (ultimoError) console.error('[VER] No se pudo descargar el mensaje de una sola vez:', ultimoError)
            return reply('⚠️ *No pude descargar ese mensaje de una sola vez.* Puede que ya haya expirado, inténtalo de nuevo.')
        }

        const caption = media.caption ? String(media.caption) : ''
        if (tipo === 'imageMessage') {
            await conn.sendMessage(from, { image: buffer, caption }, { quoted: msg })
        } else if (tipo === 'videoMessage') {
            await conn.sendMessage(from, { video: buffer, caption, mimetype: media.mimetype || 'video/mp4' }, { quoted: msg })
        } else {
            await conn.sendMessage(from, { audio: buffer, mimetype: media.mimetype || 'audio/ogg; codecs=opus', ptt: !!media.ptt }, { quoted: msg })
        }
    } catch (e) {
        console.error('[VER]', e)
        return reply('❌ *No pude abrir ese mensaje de una sola vez.* Inténtalo de nuevo.')
    }
    break
}
