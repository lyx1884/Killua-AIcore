// category: utilidades
case 'ia':
case 'killua': {
    const desc = 'ᴄᴏɴᴠᴇʀsᴀ ᴄᴏɴ ɪᴀ'

    if (!args[0]) {
        return reply(`*🍂 Escribe tu pregunta*\n\n*Ejemplo:*\n\`.ia ¿Como Hacer un pastel?)
    }

    const query = args.join(' ')
    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        const { data } = await axios.get('https://api.stephany.shop/ai/gemini', {
            params: { q: query },
            timeout: 60000
        })

        if (!data.status || !data.result?.response) {
            throw new Error('La API no devolvió una respuesta válida')
        }

        const respuesta = data.result.response

        const encabezado = `*┏━━━━❏*
┃ \`Pregunta\`: *${query}*
┃ \`IA\`: Gemini
*┗━━❏*

${respuesta}`

        await conn.sendMessage(from, {
            text: encabezado
        }, { quoted: msg })

        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        console.error('Error en ia:', e)
        reply(`> ✐ \`Error:\` *${e.message}*`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}
