// category: descargas
case 'x':
case 'twitter': {
  const desc = 'ᴅᴇsᴄᴀʀɢᴀ ᴅᴇ x'

  if (!q) return reply('🌾 *Ingresa un enlace de X (Twitter)*')

  const isUrl = /(?:https?:\/\/)?(?:www\.)?(?:twitter\.com|x\.com)\/.+/i.test(q)
  if (!isUrl) return reply('⚠️ *Ingresa un enlace válido de X (Twitter)*')

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  try {
    const apiUrl = `https://sylphyy.xyz/download/x?url=${encodeURIComponent(q)}&api_key=${global.apikey}`
    const { data } = await axios.get(apiUrl, { timeout: 30000 })

    console.log('Respuesta Sylphyy X:', data)

    const result = data?.result || data?.data || data
    const mediaUrl = result?.dl_url
                   || result?.url
                   || result?.video
                   || result?.media
                   || data?.url
                   || data?.dl

    if (!mediaUrl || typeof mediaUrl !== 'string') {
      throw new Error('La API no devolvió un enlace válido')
    }

    const titulo = result?.title || result?.desc || 'Video de X'
    const autor = result?.author || result?.user || result?.username || 'Desconocido'

    const caption = `*┏━━━━❏*
┃ \`Título\`: *${titulo.substring(0, 50)}${titulo.length > 50 ? '...' : ''}*
┃ \`Autor\`: *${autor}*
┃ \`Enlace\`: *${q}*
┃ \`Pedido por\`: *@${sender.split('@')[0]}*
*┗━━━━❏*`

    const contextInfo = {
      forwardingScore: 1,
      isForwarded: true,
      forwardedNewsletterMessageInfo: {
        newsletterJid: '120363422673025255@newsletter',
        newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
        serverMessageId: 100
      }
    }

    const mediaRes = await axios.get(mediaUrl, {
      responseType: 'arraybuffer',
      timeout: 60000,
      maxContentLength: 100 * 1024 * 1024,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    })

    const buffer = Buffer.from(mediaRes.data)
    const contentType = (mediaRes.headers['content-type'] || '').toLowerCase()

    if (contentType.includes('video') || /\.(mp4|webm|mov)$/i.test(mediaUrl)) {
      await conn.sendMessage(from, {
        video: buffer,
        caption,
        mentions: [sender],
        mimetype: 'video/mp4',
        contextInfo
      }, { quoted: msg })
    } else if (contentType.includes('image') || /\.(jpg|jpeg|png|webp)$/i.test(mediaUrl)) {
      await conn.sendMessage(from, {
        image: buffer,
        caption,
        mentions: [sender],
        contextInfo
      }, { quoted: msg })
    } else {
      await conn.sendMessage(from, {
        text: `${caption}\n\n🔗 *Descarga directa:* ${mediaUrl}`,
        mentions: [sender],
        contextInfo
      }, { quoted: msg })
    }

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en x:', e?.response?.status, e?.response?.data || e.message)
    await reply(`> ✐ \`Error:\` *${e.message}*`)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
  }
  break
}