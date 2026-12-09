// category: utilidades
case 'gpt':
case 'chatgpt': {
    const desc = 'Pregúntale algo a la IA (ChatGPT)'

    if (!text) {
        return reply(`*🌱 Escribe tu pregunta o Habla Con* \`Chatgpt\``)
    }

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        const response = await axios.get(`https://api.brayanofc.shop/ai/chatgpt?text=${encodeURIComponent(text)}&key=${global.apikey}`, { timeout: 30000 })

        if (response.data?.status && response.data?.result) {
            const respuesta = response.data.result

            const encabezado = `┏━━━━[ \`CHATGPT-IA\`
┃ *Pergunta*: ${text}
*┗━━❏*
> \`Respuesta-IA\`: *${respuesta}*`

            await conn.sendMessage(from, { text: encabezado }, { quoted: msg })
            await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
        } else {
            throw new Error('No se pudo obtener respuesta')
        }

    } catch (e) {
        console.error('Error en gpt:', e)
        reply(`> ✐ \`Error:\` *${e.message}*`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}