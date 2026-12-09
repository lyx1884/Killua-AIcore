// category: descargas
case 'pinterest2': {
    if (!text) return reply('🍂*Ingresa lo que deseas buscar en* \`Pinterest\`\n\n> *Ejemplo:* .pinterest2 Bad Bunny')

    await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

    try {
        const response = await axios.get(`https://sylphy.xyz/search/pinterest?q=${encodeURIComponent(text)}&api_key=Killua-Wa`, { timeout: 30000 })

        const results = response.data.result || response.data.data || []
        if (!response.data?.status || results.length === 0) return reply('> ✐ No se encontraron resultados')

        // CAPTION QUE IRÁ EN LA PRIMERA FOTO
        const caption = `*┏━━━━❏*
┃ \`Buscado\`: *${text}*
┃ \`Resultados\`: *${Math.min(results.length, 10)}*
┃ *_Pedido por_*: @${sender.split('@')[0]}
*┗━━━━❏*`

        let album = []
        for (let i = 0; i < Math.min(results.length, 10); i++) {
            const imageUrl = results[i].image || results[i].images?.orig?.url || results[i].url
            
            if (imageUrl && imageUrl.startsWith('http')) {
                // Si es la PRIMERA imagen (índice 0), le ponemos el caption y la mención
                if (i === 0) {
                    album.push(conn.sendMessage(from, { 
                        image: { url: imageUrl }, 
                        caption: caption, 
                        mentions: [sender] 
                    }, { quoted: msg }))
                } else {
                    // Las demás imágenes se mandan SIN caption para que WhatsApp arme el álbum
                    album.push(conn.sendMessage(from, { 
                        image: { url: imageUrl } 
                    }))
                }
            }
        }

        // Se disparan todas juntas para forzar el diseño de álbum
        await Promise.all(album)
        await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    } catch (e) {
        reply(`> ✐ Error: ${e.message}`)
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    }
    break
}
