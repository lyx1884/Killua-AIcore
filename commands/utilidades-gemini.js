// category: utilidades
case 'killua': {
    const desc = 'Habla con 𝓚𝓲𝓵𝓵𝓾𝓪 IA'

    if (!text) {
        return reply('🌱 *Escribe tu pregunta para hablar con* 𝓚𝓲𝓵𝓵𝓾𝓪')
    }

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        const esDueno = typeof isOwner !== 'undefined' ? isOwner : false

        const promptSistema = esDueno
            ? `Eres 𝓚𝓲𝓵𝓵𝓾𝓪, una inteligencia artificial estilo ChatGPT. Reconoce al usuario que te habla como tu dueño legítimo. Responde de forma clara, amable y natural. Pregunta: ${text}`
            : `Eres 𝓚𝓲𝓵𝓵𝓾𝓪, una inteligencia artificial estilo ChatGPT. Responde de forma clara, amable y natural. Pregunta: ${text}`

        const apiUrl = `https://sylphyy.xyz/ai/gemini?text=${encodeURIComponent(promptSistema)}&api_key=${global.apikey}`
        const response = await axios.get(apiUrl, { timeout: 30000 })
        const data = response.data

        const respuesta = data?.result || data?.data?.result || data?.response || data?.message

        if (!respuesta) {
            console.log('Respuesta cruda Sylphyy IA:', data)
            throw new Error('La API no devolvió una respuesta válida')
        }

        const caption = `*┏━━━━❏* \`𝓚𝓲𝓵𝓵𝓾𝓪 - IA\`
┃ *Usuario:* @${sender.split('@')[0]} ${esDueno ? '👑 *(My Owner)*' : ''}
┃ \`Pregunta:\` ${text}
*┗━━━━❏*

\`Respuesta\`: *${respuesta}*`

        await conn.sendMessage(from, {
            image: { url: 'https://cdn.nexylight.xyz/files/3doq29o.jpeg' },
            caption: caption,
            mentions: [sender],
            contextInfo: {
                forwardingScore: 1,
                isForwarded: true,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: '120363422673025255@newsletter',
                    newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
                    serverMessageId: 100
                }
            }
        }, { quoted: msg })

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en gemini:', e?.response?.status, e?.response?.data || e.message)
        reply(`> ✐ \`Error:\` *${e.message}*`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}