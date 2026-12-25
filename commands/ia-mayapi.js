// category: ia
case 'deepseek':
case 'novalite':
case 'novamicro':
case 'tinyllama':
case 'chess': {
    const M = await import('./src/sistema/mayapi-ia.js')
    const spec = M.MAYAPI_COMMANDS[command]
    const prompt = args.join(' ').trim()

    if (spec.kind !== 'chess' && !prompt) {
        return reply(`*🍂 Escribe tu texto después del comando*\n\n*Ejemplo:* \`${usedPrefix + command} hola\``)
    }

    const reactPromise = conn.sendMessage(from, { react: { text: '🕔', key: msg.key } }).catch(() => {})
    try {
        const input = { prompt }
        if (spec.kind === 'chess') {
            input.sessionId = 'killua-' + String(sender).split('@')[0]
            const mv = (args[0] || '').toLowerCase()
            if (mv && mv !== 'nuevo' && mv !== 'reset') input.move = mv
            if (mv === 'nuevo' || mv === 'reset') input.sessionId = 'killua-' + String(sender).split('@')[0] + '-' + Date.now()
        }

        const result = await M.runMayApiCommand(command, input)

        if (result.type === 'text') {
            await conn.sendMessage(from, { text: `*┏━━━━❏*\n┃ \`IA\`: *${spec.label}*\n*┗━━❏*\n\n${result.text}` }, { quoted: msg })
        } else {
            const caption = `*┏━━━━❏*\n┃ \`IA\`: *${spec.label}*\n*┗━━❏*\n\n${result.text || ''}${result.fen ? '\n\n' + result.fen : ''}`
            if (result.url) {
                try {
                    const media = await M.downloadMediaBuffer(result.url, 20000)
                    await conn.sendMessage(from, { image: media.buffer, caption }, { quoted: msg })
                } catch {
                    await conn.sendMessage(from, { text: caption + '\n' + result.url }, { quoted: msg })
                }
            } else {
                await conn.sendMessage(from, { text: caption }, { quoted: msg })
            }
        }

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
    } catch (e) {
        const message = M.redactKey(e?.message || 'Error')
        await reply(`> ✐ \`Error:\` *${message}*`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    void reactPromise
    break
}
