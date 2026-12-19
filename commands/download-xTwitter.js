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

    const result = data?.result || data?.data || data
    const formats = result?.formats || []

    if (!Array.isArray(formats) || formats.length === 0) {
      console.log('Respuesta Sylphyy X:', data)
      throw new Error('La API no devolvió formatos de video')
    }

    let mejorFormato = formats[0]
    let mejorResolucion = 0

    for (const f of formats) {
      if (!f?.url) continue
      const res = (Number(f.width) || 0) * (Number(f.height) || 0)
      if (res > mejorResolucion) {
        mejorResolucion = res
        mejorFormato = f
      }
    }

    const mediaUrl = mejorFormato.url
    const thumbnail = result?.thumbnail || mejorFormato?.thumbnail || null
    const titulo = result?.title || 'Video de X'
    const duracion = result?.duration_string || '-'

    const contextInfo = {
      forwardingScore: 1,
      isForwarded: true,
      forwardedNewsletterMessageInfo: {
        newsletterJid: '120363422673025255@newsletter',
        newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
        serverMessageId: 100
      }
    }

    const captionInfo = `*┏━━━━❏*
┃ \`Título\`: *${titulo.substring(0, 60)}${titulo.length > 60 ? '...' : ''}*
┃ \`Duración\`: *${duracion}*
┃ \`Calidad\`: *${mejorFormato.resolution || `${mejorFormato.width}x${mejorFormato.height}`}*
┃ \`Enlace\`: *${q}*
┃ \`Pedido por\`: *@${sender.split('@')[0]}*
*┗━━━━❏*`

    if (thumbnail) {
      await conn.sendMessage(from, {
        image: { url: thumbnail },
        caption: captionInfo,
        mentions: [sender],
        contextInfo
      }, { quoted: msg })
    } else {
      await conn.sendMessage(from, { text: captionInfo, mentions: [sender], contextInfo }, { quoted: msg })
    }

    const mediaRes = await axios.get(mediaUrl, {
      responseType: 'arraybuffer',
      timeout: 60000,
      maxContentLength: 100 * 1024 * 1024,
      headers: {
        'User-Agent': mejorFormato?.http_headers?.['User-Agent'] || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': '*/*',
        'Referer': 'https://x.com/'
      }
    })

    const buffer = Buffer.from(mediaRes.data)

    if (buffer.length > 16 * 1024 * 1024) {
      return reply('⚠️ El video supera el límite de 16MB de WhatsApp')
    }

    await conn.sendMessage(from, {
      video: buffer,
      mimetype: 'video/mp4',
      fileName: `${titulo.substring(0, 30)}.mp4`,
      contextInfo
    }, { quoted: msg })

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en x:', e?.response?.status, e?.response?.data || e.message)
    await reply(`> ✐ \`Error:\` *${e.message}*`)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
  }
  break
}