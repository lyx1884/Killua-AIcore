// category: descargas
case 'fb': {
  const desc = 'ᴅᴇsᴄᴀʀɢᴀ ᴅᴇ ғᴀᴄᴇʙᴏᴏᴋ'

  if (!q) return reply('🌾 *Ingresa un enlace de Facebook*')

  const isUrl = /facebook\.com|fb\.watch/i.test(q)
  if (!isUrl) return reply('⚠️ *Ingresa un enlace válido de Facebook*')

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })
  if (!String(global.apikey || '').trim()) return reply('> ✐ `SYLPHYY_API_KEY` *no está configurada en .env*')

  try {
    const apiUrl = `https://sylphyy.xyz/download/facebook?url=${encodeURIComponent(q)}&api_key=${global.apikey}`
    const { data } = await axios.get(apiUrl, { timeout: 30000 })

    const result = data?.data || data?.result || data
    const downloadUrl = result?.dl_url || result?.url || result?.download_url

    if (!downloadUrl || typeof downloadUrl !== 'string') {
      throw new Error('La API no devolvió un enlace de video válido')
    }

    const mediaRes = await axios.get(downloadUrl, {
      responseType: 'arraybuffer',
      timeout: 120000,
      maxContentLength: 500 * 1024 * 1024,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    })

    const buffer = Buffer.from(mediaRes.data)

    const formatSize = (bytes) => {
      if (!bytes) return '0 B'
      if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
      if (bytes >= 1024) return `${(bytes / 1024).toFixed(2)} KB`
      return `${bytes} B`
    }

    const calidad = result?.quality || result?.resolution || 'HD'
    const tamano = formatSize(buffer.length)

    const caption = `*┏━━━━❏*
┃ \`Calidad\`: *${calidad}*
┃ \`Tamaño\`: *${tamano}*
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

    await conn.sendMessage(from, {
      video: buffer,
      caption,
      mentions: [sender],
      mimetype: 'video/mp4',
      fileName: 'video.mp4',
      contextInfo
    }, { quoted: msg })

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en fb:', e?.response?.status, e?.response?.data || e.message)
    await reply(`> ✐ \`Error:\` *${e.message}*`)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
  }
  break
}