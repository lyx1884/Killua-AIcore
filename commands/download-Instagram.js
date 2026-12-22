// category: descargas
case 'insta': {
  const desc = 'ᴅᴇsᴄᴀʀɢᴀʀ ɪɴsᴛᴀ'
  if (!q) return reply('Ingresa un enlace de *Instagram*')
  if (!/instagram\.com/i.test(q)) return reply('*Ingresa un enlace válido de Instagram*')

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } }).catch(() => {})

  try {
    const apiUrl = `https://sylphyy.xyz/download/instagram?url=${encodeURIComponent(q)}&api_key=${global.apikey}`
    const { data } = await axios.get(apiUrl, { timeout: 30000 })

    const dlUrl = data?.data?.dl_url || data?.result?.dl_url || data?.dl_url || data?.url

    if (!dlUrl || typeof dlUrl !== 'string' || !dlUrl.startsWith('http')) {
      console.log('Respuesta Sylphyy IG:', JSON.stringify(data).slice(0, 400))
      throw new Error('La API no devolvió un enlace de video válido')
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
    const titulo = data?.data?.title || data?.result?.title || 'Instagram Video'

    const caption = `*┏━━━━❏*
┃ \`Título\`: *${titulo.substring(0, 50)}${titulo.length > 
┃ \`Pedido por\`: *@${sender.split('@')[0]}*
*┗━━━━❏*`

    await conn.sendMessage(from, {
      video: buffer,
      caption,
      mentions: [sender],
      mimetype: 'video/mp4'
    }, { quoted: msg })

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en insta:', e?.message || e)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } }).catch(() => {})
    reply(`> ✐ Error: ${e?.message || 'Error desconocido'}`)
  }
  break
}