// category: descargas
case 'spotify': {
  if (!q) return reply('🌾 *Uso:* `.spotify <link de Spotify>`')

  const fs   = (await import('node:fs')).default
  const path = (await import('node:path')).default
  const os   = (await import('node:os')).default

  const UA_ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36'
  const HEADERS = {
    'User-Agent': UA_ANDROID,
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,audio/*;q=0.9,*/*;q=0.8',
    'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
    'Referer': 'https://duckduckgo.com/',
    'Origin': 'https://duckduckgo.com',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'cross-site',
    'Sec-Fetch-User': '?1',
    'Upgrade-Insecure-Requests': '1',
    'Cache-Control': 'no-cache',
    'Pragma': 'no-cache'
  }

  async function ddgAgent(url) {
    try {
      await axios.get('https://duckduckgo.com/', {
        headers: {
          'User-Agent': UA_ANDROID,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8'
        },
        timeout: 15000,
        validateStatus: () => true
      })
    } catch {}
    return axios.get(url, {
      headers: HEADERS,
      timeout: 60000,
      maxContentLength: 100 * 1024 * 1024,
      validateStatus: () => true
    })
  }

  try {
    await conn.sendMessage(from, { react: { text: '🔍', key: msg.key } })

    const apiRes = await ddgAgent(`https://api.stephany.shop/dl/spotify?url=${encodeURIComponent(q)}`)

    if (apiRes.status < 200 || apiRes.status >= 300) {
      throw new Error(`API Stephany fallo: HTTP ${apiRes.status}`)
    }

    const data = apiRes.data
    if (!data?.status || !data?.result?.download) {
      throw new Error('La API no devolvió un enlace válido')
    }

    const { titulo, artista, album, duracion, portada, download, cover_hd } = data.result

    const encabezado = `*┏━━━━❏*
┃ \`Título\`: *${titulo}*
┃ \`Artista\`: *${artista}*
┃ \`Álbum\`: *${album}*
┃ \`Duración\`: *${duracion}*
*┗━━❏*`

    await conn.sendMessage(from, { image: { url: portada }, caption: encabezado }, { quoted: msg })

    const audioRes = await ddgAgent(download)

    if (audioRes.status < 200 || audioRes.status >= 300) {
      throw new Error(`Descarga falló: HTTP ${audioRes.status}`)
    }

    const buf = Buffer.from(audioRes.data)

    if (buf.length > 16 * 1024 * 1024) {
      return reply('⚠️ El audio supera el límite de 16MB de WhatsApp')
    }

    await conn.sendMessage(from, {
      audio: buf,
      mimetype: 'audio/mpeg',
      fileName: `${titulo} - ${artista}.mp3`,
      ptt: false
    }, { quoted: msg })

    if (cover_hd) {
      try {
        const coverRes = await ddgAgent(cover_hd)
        if (coverRes.status >= 200 && coverRes.status < 300) {
          const coverBuf = Buffer.from(coverRes.data)
          await conn.sendMessage(from, {
            image: coverBuf,
            caption: `*${titulo}* - ${artista}`
          }, { quoted: msg })
        }
      } catch {}
    }

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en spotify:', e?.response?.status, e?.response?.data || e.message)
    await reply(`> ✐ Error al procesar:\n${e.message}`)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
  }
  break
}
