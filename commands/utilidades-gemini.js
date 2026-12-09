// category: utilidades
case 'gemini': {
    const desc = 'Pregúntale algo a la IA Gemini'

    if (!text) {
        return reply(`*🌱 Escribe tu pregunta o habla con* \`Gemini\``)
    }

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        const response = await axios.get(`https://api.brayanofc.shop/ai/gemini?text=${encodeURIComponent(text)}&key=${global.apikey}`, { timeout: 30000 })

        if (response.data?.status && response.data?.result) {
            const respuesta = response.data.result
            
            const encabezado = `*┏━━━━[ \`GEMINI-IA\`
┃ *Pregunta*: ${text}
*┗━━❏*
> \`Respuesta\`: *${respuesta}*`

            await conn.sendMessage(from, { text: encabezado }, { quoted: msg })
            await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
        } else {
            throw new Error('No se pudo obtener respuesta')
        }

    } catch (e) {
        console.error('Error en gemini:', e)
        reply(`> ✐ \`Error:\` *${e.message}*`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}