/*
 # ------------√ ×------------
    # Conectar Mini-Bot System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comando .conectarminibot para vincular el WhatsApp personal del owner al mini-bot
 # ------------√ ×------------
*/

// category: admin
case 'conectarminibot': {
    const descMap = { conectarminibot: 'ᴠɪɴᴄᴜʟᴀʀ ᴍɪɴɪ-ʙᴏᴛ' };
    if (!isOwner) {
        return reply(`*🌴 Este Comando No Esta Disponible En Mi Base De Datos*: *${command}*\n\n> _Te Recomiendo Usar *${usedPrefix}help* para ver los comandos disponibles._`)
    }
    const reactMb = async (emoji) => {
        try { await conn.sendMessage(from, { react: { text: emoji, key: msg.key } }) } catch {}
    }
    if (isGroup) {
        await reactMb('❌')
        return reply('> `Por seguridad usa este comando en privado conmigo, así el código de vinculación no queda visible en el grupo.`')
    }

    await reactMb('🕓')
    try {
        const session = await import('./src/sistema/minibot-session.js')
        let phone = String(args.join('')).replace(/\D/g, '')
        if (!phone) {
            const n = String(realSender || sender || '')
            if (n.endsWith('@s.whatsapp.net')) phone = n.split('@')[0].replace(/\D/g, '')
            else if (n.endsWith('@lid')) {
                try {
                    const pn = await resolveLidToPnJid(conn, from, n, altSender)
                    if (pn && String(pn).endsWith('@s.whatsapp.net')) phone = String(pn).split('@')[0].replace(/\D/g, '')
                } catch {}
            }
        }
        if (!phone) {
            const owners = (Array.isArray(global.owner) ? global.owner : [global.owner]).map(o => Array.isArray(o) ? o[0] : o).filter(Boolean)
            phone = String(owners[0] || '').replace(/\D/g, '')
        }

        const res = await session.startPersonalPairing({ phone, notifyConn: conn, notifyJid: from })
        await reactMb(res.ok === false ? '❌' : '✅')
        if (res.message) return reply(res.message)
        return reply('🔗 Generando código de vinculación para *' + phone + '*...')
    } catch (e) {
        console.error('Error en conectarminibot:', e)
        await reactMb('❌')
        return reply('❌ No pude iniciar la vinculación del mini-bot: ' + (e?.message || e))
    }
    break
}
