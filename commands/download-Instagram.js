// category: descargas
case 'insta': {
  const desc = 'ᴅᴇsᴄᴀʀɢᴀʀ ɪɴsᴛᴀ'
  if (!q) return reply('Ingresa un enlace de *Instagram*')
  if (!/instagram\.com/i.test(q)) return reply('*Ingresa un enlace válido de Instagram*')

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } }).catch(() => {})

  const contextInfo = {
    forwardingScore: 1,
    isForwarded: true,
    forwardedNewsletterMessageInfo: {
      newsletterJid: '120363422673025255@newsletter',
      newsletterName: '✐ 𝐎𝐟𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
      serverMessageId: 100
    }
  }

  try {
    const resFaa = await axios.get(`https://api-faa.my.id/faa/igdl?url=${encodeURIComponent(q)}`, {
      timeout: 30000,
      validateStatus: () => true
    })

    const d = resFaa.data

    console.log('API-FAA RESPONSE:', JSON.stringify(d, null, 2).slice(0, 2000))

    const buscarUrl = (obj) => {
      if (!obj) return null
      if (typeof obj === 'string' && /^https?:\/\//.test(obj) && /\.(mp4|m3u8|webm|mov)/i.test(obj)) return obj
      if (typeof obj === 'string' && /^https?:\/\//.test(obj)) return obj
      if (Array.isArray(obj)) {
        for (const i of obj) {
          const r = buscarUrl(i)
          if (r) return r
        }
        return null
      }
      if (typeof obj === 'object') {
        const keys = ['url', 'video', 'videoUrl', 'video_url', 'download_url', 'downloadUrl', 'src', 'link', 'hd', 'sd', 'media', 'download']
        for (const k of keys) {
          if (obj[k] && typeof obj[k] === 'string' && /^https?:\/\//.test(obj[k])) return obj[k]
          if (obj[k] && typeof obj[k] === 'object') {
            const r = buscarUrl(obj[k])
            if (r) return r
          }
        }
        for (const k of Object.keys(obj)) {
          const r = buscarUrl(obj[k])
          if (r) return r
        }
      }
      return null
    }

    const dlUrl = buscarUrl(d)

    if (!dlUrl) {
      throw new Error('La API no devolvió un enlace de video válido')
    }

    const titulo = d?.result?.[0]?.caption
      || d?.result?.caption
      || d?.caption
      || d?.title
      || 'Instagram Video'

    const mediaRes = await axios.get(dlUrl, {
      responseType: 'arraybuffer',
      timeout: 60000,
      maxContentLength: 500 * 1024 * 1024,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://www.instagram.com/'
      }
    })

    const buffer = Buffer.from(mediaRes.data)
    const tituloCorto = titulo.length > 50 ? titulo.substring(0, 50) + '...' : titulo

    const caption = `*┏━━━━❏*
┃ \`Título\`: *${tituloCorto}*
┃ \`Pedido por\`: *@${sender.split('@')[0]}*
*┗━━━━❏*`

    await conn.sendMessage(from, {
      video: buffer,
      caption,
      mentions: [sender],
      mimetype: 'video/mp4',
      contextInfo
    }, { quoted: msg })

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en insta:', e?.message || e)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } }).catch(() => {})
    reply(`> ✐ Error: ${e?.message || 'Error desconocido'}`)
  }
  break
}