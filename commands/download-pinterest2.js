// category: descargas
case 'pin2': {
  const desc = 'ᴠɪᴅᴇᴏs ᴅᴇ ᴘɪɴᴛᴇʀᴇsᴛ'

  const { execFile } = await import('node:child_process')
  const { promisify } = await import('node:util')
  const fs = await import('node:fs/promises')
  const os = await import('node:os')
  const path = await import('node:path')
  const exec = promisify(execFile)

  const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
  const HOST = 'https://www.pinterest.com'

  const contextInfo = {
    forwardingScore: 1,
    isForwarded: true,
    forwardedNewsletterMessageInfo: {
      newsletterJid: '120363422673025255@newsletter',
      newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
      serverMessageId: 100
    }
  }

  function cookiesFrom(res) {
    const raw = res.headers.getSetCookie?.() || []
    return raw.map(c => c.split(';')[0]).join('; ')
  }

  function cleanText(value) {
    return String(value || '')
      .replace(/\\u002F/gi, '/')
      .replace(/\\\//g, '/')
      .replace(/&amp;/g, '&')
      .replace(/\\u003D/gi, '=')
      .replace(/\\u0026/gi, '&')
  }

  function normalizeUrl(url) {
    return cleanText(url)
      .replace(/^["']|["']$/g, '')
      .replace(/[),;]+$/g, '')
  }

  function isVideoUrl(url) {
    return /^https?:\/\//i.test(url) && /\.(?:mp4|m3u8)(?:[?#]|$)/i.test(url)
  }

  function isPinterestUrl(value) {
    try {
      const url = new URL(value)
      return /(^|\.)pinterest\.[a-z.]+$/i.test(url.hostname) || /^pin\.it$/i.test(url.hostname)
    } catch {
      return false
    }
  }

  function extractVideoUrls(text) {
    const found = new Set()
    const source = cleanText(text)
    const regex = /https?:\\?\/\\?\/[^"'\\\s<>]+/gi
    for (const match of source.matchAll(regex)) {
      const url = normalizeUrl(match[0])
      if (isVideoUrl(url)) found.add(url)
    }
    return [...found]
  }

  function inspectObject(obj, debug = {}, found = new Set(), pathName = '', depth = 0) {
    if (!obj || typeof obj !== 'object' || depth > 12) return { found, debug }
    for (const [key, value] of Object.entries(obj)) {
      const current = pathName ? `${pathName}.${key}` : key
      if (typeof value === 'string') {
        if (/video|media|story|playback|hls|stream|source/i.test(key)) debug[current] = value.slice(0, 1000)
        if (isVideoUrl(value)) found.add(normalizeUrl(value))
      } else if (value && typeof value === 'object') {
        inspectObject(value, debug, found, current, depth + 1)
      }
    }
    return { found, debug }
  }

  function parseVideoData(html, pins = []) {
    const videos = new Set()
    const debug = []
    for (const url of extractVideoUrls(html)) videos.add(url)
    for (const pin of pins) {
      const fields = {}
      const result = inspectObject(pin, fields)
      for (const url of result.found) videos.add(url)
      debug.push({ id: pin.id || null, title: pin.title || null, videoFields: fields })
    }
    return { videos: [...videos], debug }
  }

  async function resolvePinterestUrl(url) {
    const page = await fetch(url, {
      headers: { 'User-Agent': UA, 'Accept-Language': 'es-419,es;q=0.9' },
      redirect: 'follow'
    })
    if (!page.ok) throw new Error(`Pinterest HTTP ${page.status}`)
    const finalUrl = page.url
    const html = await page.text()
    const parsed = parseVideoData(html)
    if (!parsed.videos.length) throw new Error('No se encontró el video en el HTML del pin.')
    return { video: parsed.videos[0], pinUrl: finalUrl }
  }

  async function downloadVideo(url) {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'pinterest-'))
    const output = path.join(directory, 'video.mp4')
    try {
      const headers = 'Referer: https://www.pinterest.com/\r\n'
      await exec('ffmpeg', [
        '-y', '-hide_banner', '-loglevel', 'error',
        '-user_agent', UA, '-headers', headers,
        '-i', url, '-c', 'copy', '-movflags', '+faststart', output
      ], { timeout: 180000, maxBuffer: 5 * 1024 * 1024 })
      const buffer = await fs.readFile(output)
      if (buffer.length < 10000) throw new Error('El video descargado está vacío o incompleto.')
      return buffer
    } finally {
      await fs.rm(directory, { recursive: true, force: true }).catch(() => {})
    }
  }

  const raw = String(q || '').trim()

  if (!raw) {
    return conn.sendMessage(from, {
      text: `*┏━━━━❏*
┃ \`Uso\`: *${usedPrefix}pin2 <enlace pin.it o búsqueda>*
┃ \`Ejemplo\`: *${usedPrefix}pin2 https://pin.it/3l0WmdivL*
*┗━━━━❏*`,
      contextInfo
    }, { quoted: msg })
  }

  await conn.sendMessage(from, { react: { text: '🔎', key: msg.key } })

  try {
    const urlMatch = raw.match(/https?:\/\/\S+/i)

    if (urlMatch && isPinterestUrl(urlMatch[0])) {
      const result = await resolvePinterestUrl(urlMatch[0])
      const buffer = await downloadVideo(result.video)

      await conn.sendMessage(from, {
        video: buffer,
        mimetype: 'video/mp4',
        caption: `*┏━━━━❏*
┃ \`Video\`: *Pinterest*
┃ \`Enlace\`: *${result.pinUrl}*
*┗━━━━❏*`,
        contextInfo
      }, { quoted: msg })

      await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
      break
    }

    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    return reply('❌ Enlace de Pinterest no válido. Usa un enlace `pin.it` o `pinterest.com/pin/...`.')

  } catch (error) {
    console.error('PIN2 PINTEREST:', error)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    reply(`❌ Error:\n${error.message}`)
  }
  break
}