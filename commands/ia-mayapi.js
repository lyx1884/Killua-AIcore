// category: ia
case 'chatgpt':
case 'claude':
case 'codestral':
case 'cohere':
case 'felo':
case 'geminiflash':
case 'gemini':
case 'gpt35':
case 'grok':
case 'kimi':
case 'lamda':
case 'liner':
case 'llama':
case 'novalite':
case 'novamicro':
case 'phi4':
case 'pukamind':
case 'venice':
case 'youai':
case 'copilot':
case 'deepseek':
case 'metaai':
case 'simsimi':
case 'tinyllama':
case 'cai':
case 'polybuzz':
case 'imagen':
case 'geminivision':
case 'nanobanana':
case 'photoeditor':
case 'pixverse':
case 'qwen':
case 'sora2':
case 'veo3':
case 'txt2video':
case 'suno':
case 'sentiment':
case 'chess': {
    const descMap = {
        chatgpt: 'ᴄʜᴀᴛɢᴘᴛ ᴅᴇ ᴍᴀʏᴀᴘɪ',
        claude: 'ᴄʟᴀᴜᴅᴇ ᴏᴘᴜs',
        codestral: 'ɪᴀ ᴅᴇ ᴄóᴅɪɢᴏ',
        cohere: 'ᴄᴏʜᴇʀᴇ',
        felo: 'ʙᴜsᴄᴀʀ ᴄᴏɴ ғᴇʟᴏ',
        geminiflash: 'ɢᴇᴍɪɴɪ ғʟᴀsʜ',
        gemini: 'ɢᴇᴍɪɴɪ 3 ᴘʀᴏ',
        gpt35: 'ɢᴘᴛ 3.5',
        grok: 'ɢʀᴏᴋ 3',
        kimi: 'ᴋɪᴍɪ 2',
        lamda: 'ʟᴀᴍᴅᴀ',
        liner: 'ʟɪɴᴇʀ ᴀɪ',
        llama: 'ʟʟᴀᴍᴀ 3.3',
        novalite: 'ɴᴏᴠᴀ ʟɪᴛᴇ',
        novamicro: 'ɴᴏᴠᴀ ᴍɪᴄʀᴏ',
        phi4: 'ᴘʜɪ 4',
        pukamind: 'ᴘᴜᴋᴀᴍɪɴᴅ',
        venice: 'ᴠᴇɴɪᴄᴇ ᴀɪ',
        youai: 'ʏᴏᴜᴀɪ',
        copilot: 'ᴄᴏᴘɪʟᴏᴛ',
        deepseek: 'ᴅᴇᴇᴘsᴇᴇᴋ',
        metaai: 'ᴍᴇᴛᴀᴀɪ',
        simsimi: 'sɪᴍsɪᴍɪ',
        tinyllama: 'ᴛɪɴʏʟʟᴀᴍᴀ',
        cai: 'ᴄʜᴀʀᴀᴄᴛᴇʀ ᴀɪ',
        polybuzz: 'ᴘᴏʟʏʙᴜᴢᴢ',
        imagen: 'ɢᴇɴᴇʀᴀʀ ɪᴍᴀɢᴇɴ',
        geminivision: 'ᴅᴇsᴄʀɪʙɪʀ ɪᴍᴀɢᴇɴ',
        nanobanana: 'ᴇᴅɪᴛᴀʀ ᴄᴏɴ ɴᴀɴᴏ ʙᴀɴᴀɴᴀ',
        photoeditor: 'ᴇᴅɪᴛᴏʀ ᴅᴇ ғᴏᴛᴏs',
        pixverse: 'ᴠɪᴅᴇᴏ ᴘɪxᴠᴇʀsᴇ',
        qwen: 'ᴠɪᴅᴇᴏ ǫᴡᴇɴ',
        sora2: 'ᴠɪᴅᴇᴏ sᴏʀᴀ 2',
        veo3: 'ᴠɪᴅᴇᴏ ᴠᴇᴏ 3.1',
        txt2video: 'ᴛᴇxᴛᴏ ᴀ ᴠɪᴅᴇᴏ',
        suno: 'ᴍúsɪᴄᴀ ᴄᴏɴ sᴜɴᴏ',
        sentiment: 'ᴀɴᴀʟɪᴢᴀʀ sᴇɴᴛɪᴍɪᴇɴᴛᴏ',
        chess: 'ᴀᴊᴇᴅʀᴇᴢ ᴄᴏɴ ɪᴀ'
    }
    const desc = descMap[command] || 'ɪᴀ ᴅᴇ ᴍᴀʏᴀᴘɪ'

    const M = await import('./src/sistema/mayapi-ia.js')
    const spec = M.MAYAPI_COMMANDS[command]
    const prompt = args.join(' ').trim()
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
    const quotedImage = quoted?.imageMessage || (msg.message?.imageMessage && command !== 'chatgpt' ? msg.message.imageMessage : null)
    const urlArg = args.find(a => /^https?:\/\//i.test(a)) || ''

    const usage = () => {
        if (spec.kind === 'character') return `*🍂 Usa:* \`${usedPrefix + command} <id del personaje> <mensaje>\``
        if (spec.kind === 'polybuzz') return `*🍂 Usa:* \`${usedPrefix + command} <url del personaje> <mensaje>\``
        if (spec.kind === 'vision') return `*🍂 Responde a una imagen o pon su enlace:* \`${usedPrefix + command}\``
        if (spec.kind === 'edit') return `*🍂 Responde a una imagen y escribe el cambio:* \`${usedPrefix + command} <descripción>\``
        if (spec.kind === 'chess') return `*🍂 Usa:* \`${usedPrefix + command}\` *para empezar y* \`${usedPrefix + command} e2e4\` *para mover*`
        return `*🍂 Escribe tu texto después del comando*\n\n*Ejemplo:* \`${usedPrefix + command} hola\``
    }

    const needsImage = spec.kind === 'vision' || spec.kind === 'edit' || (command === 'chatgpt' && (quoted?.imageMessage || urlArg))
    if (spec.kind === 'character') {
        if (args.length < 2) return reply(usage())
    } else if (spec.kind === 'polybuzz') {
        if (args.length < 2 || !urlArg) return reply(usage())
    } else if (spec.kind === 'chess') {
    } else if (spec.kind === 'vision') {
        if (!quoted?.imageMessage && !urlArg) return reply(usage())
    } else if (spec.kind === 'edit') {
        if ((!quoted?.imageMessage && !urlArg) || !prompt.replace(urlArg, '').trim()) return reply(usage())
    } else if (!prompt) {
        return reply(usage())
    }

    const resolveImageUrl = async () => {
        if (urlArg) return urlArg
        const imageMessage = quoted?.imageMessage || msg.message?.imageMessage
        if (!imageMessage) return ''
        const stream = await downloadContentFromMessage(imageMessage, 'image')
        let buffer = Buffer.from([])
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk])
        return await M.uploadImageBuffer(buffer, imageMessage.mimetype || 'image/jpeg')
    }

    const reactPromise = conn.sendMessage(from, { react: { text: '🕔', key: msg.key } }).catch(() => {})
    try {
        const input = { prompt }
        if (needsImage || spec.kind === 'vision' || spec.kind === 'edit') {
            input.imageUrl = await resolveImageUrl()
            if (!input.imageUrl) throw new Error('No se encontró la imagen')
            if (urlArg) input.prompt = prompt.replace(urlArg, '').trim() || prompt
        }
        if (spec.kind === 'character') {
            input.character = args[0]
            input.message = args.slice(1).join(' ')
        }
        if (spec.kind === 'polybuzz') {
            input.url = urlArg
            input.prompt = args.filter(a => a !== urlArg).join(' ')
        }
        if (spec.kind === 'chess') {
            input.sessionId = 'killua-' + String(sender).split('@')[0]
            const mv = (args[0] || '').toLowerCase()
            if (mv && mv !== 'nuevo' && mv !== 'reset') input.move = mv
            if (mv === 'nuevo' || mv === 'reset') input.sessionId = 'killua-' + String(sender).split('@')[0] + '-' + Date.now()
        }
        if (command === 'suno' && args.includes('|')) {
            const parts = prompt.split('|')
            input.prompt = parts[0].trim()
            input.tags = parts.slice(1).join('|').trim()
        }

        const result = await M.runMayApiCommand(command, input)
        const contextInfo = {
            forwardingScore: 1,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
                newsletterJid: '120363422673025255@newsletter',
                newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
                serverMessageId: 100
            }
        }

        if (result.type === 'text') {
            await conn.sendMessage(from, { text: `*┏━━━━❏*\n┃ \`IA\`: *${spec.label}*\n*┗━━❏*\n\n${result.text}` }, { quoted: msg })
        } else if (result.type === 'chess') {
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
        } else {
            const caption = `*${spec.label}*`
            try {
                const media = await M.downloadMediaBuffer(result.url, spec.kind === 'video' || command === 'veo3' ? 180000 : 90000)
                if (result.type === 'image') {
                    await conn.sendMessage(from, { image: media.buffer, caption, contextInfo }, { quoted: msg })
                } else if (result.type === 'video') {
                    await conn.sendMessage(from, { video: media.buffer, caption, mimetype: 'video/mp4', contextInfo }, { quoted: msg })
                } else {
                    await conn.sendMessage(from, { audio: media.buffer, mimetype: media.type.includes('ogg') ? 'audio/ogg' : 'audio/mpeg', fileName: 'suno.mp3' }, { quoted: msg })
                }
            } catch {
                await conn.sendMessage(from, { text: `${caption}\n${result.url}` }, { quoted: msg })
            }
        }

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
    } catch (e) {
        const message = M.redactKey(e?.message || 'Error')
        await reply(`> ✐ \`Error:\` *${message}*`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    const _v = (x) => x
    _v(desc)
    break
}
