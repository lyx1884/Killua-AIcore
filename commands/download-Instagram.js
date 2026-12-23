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
    let dlUrl = null
    let titulo = 'Instagram Video'

    // 1. API Sylphyy
    try {
      const apiUrl = `https://sylphyy.xyz/download/instagram?url=${encodeURIComponent(q)}&api_key=${global.apikey}`
      const { data } = await axios.get(apiUrl, { timeout: 30000 })
      dlUrl = data?.data?.dl_url || data?.result?.dl_url || data?.dl_url || data?.url
      titulo = data?.data?.title || data?.result?.title || titulo
    } catch (e) {
      console.log('Sylphyy IG falló:', e.message)
    }

    // 2. API Fallback (api-faa)
    if (!dlUrl || typeof dlUrl !== 'string' || !dlUrl.startsWith('http')) {
      try {
        const resFaa = await axios.get(`https://api-faa.my.id/faa/igdl?url=${encodeURIComponent(q)}`, { timeout: 30000 })
        const d = resFaa.data
        dlUrl = d?.result?.[0]?.url
             || d?.result?.url
             || d?.data?.[0]?.url
             || d?.data?.url
             || d?.url
             || d?.result?.download_url
             || d?.result?.[0]?.download_url
             || d?.result?.video
        if (d?.result?.[0]?.caption || d?.result?.caption || d?.caption) {
          titulo = d?.result?.[0]?.caption || d?.result?.caption || d?.caption
        }
      } catch (e) {
        console.log('api-faa IG falló:', e.message)
      }
    }

    if (!dlUrl || typeof dlUrl !== 'string' || !dlUrl.startsWith('http')) {
      throw new Error('Ninguna API devolvió un enlace de video válido')
    }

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