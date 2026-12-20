// category: descargas
case 'fb': {
  const desc = 'ᴅᴇsᴄᴀʀɢᴀ ᴅᴇ ғᴀᴄᴇʙᴏᴏᴋ'

  if (!q) return reply('🌾 *Ingresa un enlace de* \`Facebook\`')

  const isUrl = /facebook\.com|fb\.watch/i.test(q)
  if (!isUrl) return reply('⚠️ *Ingresa un enlace válido de Facebook*')

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  try {
    const apiUrl = `https://sylphyy.xyz/download/facebook?url=${encodeURIComponent(q)}&api_key=${global.apikey}`
    const { data } = await axios.get(apiUrl, { timeout: 30000 })

    const result = data?.data || data?.result || data
    const downloadUrl = result?.dl_url || result?.url || result?.download_url

    if (!downloadUrl || typeof downloadUrl !== 'string') {
      throw new Error('La API no devolvió un enlace de video válido')
    }

    const tituloRaw = result?.title || 'Video de Facebook'
    const tituloLimpio = tituloRaw.replace(/^[\d.,]+[KMB]?\s*views\s*·\s*[\d.,]+[KMB]?\s*reactions\s*\|\s*/i, '').trim()

    const ext = (downloadUrl.split('?')[0].split('.').pop() || 'mp4').toUpperCase()
    const calidad = result?.quality || result?.resolution || 'HD'
    const tamano = result?.filesize ? `${(result.filesize / 1024 / 1024).toFixed(1)} MB` : 'Desconocido'

    const caption = `*┏━━━━❏*
┃ \`Título\`: *${tituloLimpio.substring(0, 60)}${tituloLimpio.length > 60 ? '...' : ''}*
┃ \`Calidad\`: *${calidad}*
┃ \`Formato\`: *${ext}*
┃ \`Tamaño\`: *${tamano}*
┃ \`Enlace\`: *${q.split('?')[0]}*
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

    const mediaRes = await axios.get(downloadUrl, {
      responseType: 'arraybuffer',
      timeout: 60000,
      maxContentLength: 100 * 1024 * 1024,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    })

    const buffer = Buffer.from(mediaRes.data)

    if (buffer.length > 16 * 1024 * 1024) {
      return reply('⚠️ El video supera el límite de 16MB de WhatsApp')
    }

    await conn.sendMessage(from, {
      video: buffer,
      caption,
      mentions: [sender],
      mimetype: 'video/mp4',
      fileName: `${tituloLimpio.substring(0, 30)}.mp4`,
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