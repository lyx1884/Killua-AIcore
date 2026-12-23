// category: descargas
case 'x':
case 'twitter': {
  const desc = 'ᴅᴇsᴄᴀʀɢᴀ ᴅᴇ x'

  if (!q) return reply('🌾 *Ingresa un enlace de X (Twitter) o @usuario*')

  const BEARER = 'AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA'
  const UA = 'Mozilla/5.0 (Linux; Android 11; moto g(9) play Build/RPXS31.Q2-58-17-7-3; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/159.0.8154.107 Mobile Safari/537.36'
  const API = 'https://api.x.com/graphql'

  const X_AUTH_TOKEN = 'd7cc8361b1518362f018340c3ca41a1506e12888'
  const X_CT0 = '7a393716b7cf80431b5b3b61e0feccbb22edc2dc5bbc8dad537fb096f1ba7be87e87b2b6555c56b9e40f947661fd1a45512ae8ee14d0e915ee25b759e523de01e11b6b708278bdde64826dfcd7613037'

  const Q_QUERY = {
    tweet: 'lW6kMcF1yNjv8SMFeku-3A/TweetResultByRestId',
    detail: '0Uh3omiEfDFVx74wth0byw/TweetDetail',
    user: 'gFItwaarqCVk6mXBeVywRA/UserByScreenName'
  }

  const PV_BASE = {
    '__relay_internal__pv__xclientsfeaturesappviewerisloggedinrelayprovider': false,
    '__relay_internal__pv__replydownvoteenabledrelayprovider': false,
    '__relay_internal__pv__xclientsfeaturestweetcomponentspostctapostctafetchenabledrelayprovider': false,
    '__relay_internal__pv__xclientsfeaturestweetcomponentsgrokanalyzepostrelayprovider': true,
    '__relay_internal__pv__xclientsfeaturestranslationgroktranslatedpostenabledrelayprovider': true,
    '__relay_internal__pv__xclientsfeaturestranslationnoteautotranslationenabledrelayprovider': true,
    '__relay_internal__pv__brandpartnerlabelenabledrelayprovider': false,
    '__relay_internal__pv__brandpartnerreviewenabledrelayprovider': false,
    '__relay_internal__pv__xclientsfeaturestweetcomponentsmediavideochaptersfetchenabledrelayprovider': false,
    '__relay_internal__pv__brandpartnertaggingenabledrelayprovider': false,
    '__relay_internal__pv__composerv2enabledrelayprovider': false,
    '__relay_internal__pv__xclientsfeaturestweetliveeventpostcontextliveeventpostcontextenabledrelayprovider': true,
    '__relay_internal__pv__xclientsfeaturestweetsportspostcontextenabledrelayprovider': true
  }

  const PV_DETAIL = {
    ...PV_BASE,
    '__relay_internal__pv__xclientsfeaturestweetcomponentssupplementaryframeenabledrelayprovider': false,
    '__relay_internal__pv__timelineuserbioautotranslationrelayprovider': true
  }

  let GUEST_TOKEN = ''
  let lastGuestRefresh = 0

  const sleep = ms => new Promise(r => setTimeout(r, ms))

  const refreshGuestToken = async () => {
    if (GUEST_TOKEN && Date.now() - lastGuestRefresh < 60000) return GUEST_TOKEN
    try {
      const res = await fetch('https://api.x.com/1.1/guest/activate.json', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${BEARER}`,
          'content-type': 'application/json',
          'user-agent': UA
        }
      })
      const data = await res.json()
      if (data?.guest_token) {
        GUEST_TOKEN = data.guest_token
        lastGuestRefresh = Date.now()
      }
    } catch {}
    return GUEST_TOKEN
  }

  const gql = async (path, vars, retries = 2) => {
    const url = `${API}/${path}?variables=${encodeURIComponent(JSON.stringify(vars))}`
    let last
    for (let i = 0; i <= retries; i++) {
      const c = new AbortController()
      const t = setTimeout(() => c.abort(), 20000)
      try {
        const headers = {
          authorization: `Bearer ${BEARER}`,
          'x-twitter-active-user': 'yes',
          'x-twitter-client-language': 'es',
          'content-type': 'application/json',
          accept: '*/*',
          origin: 'https://x.com',
          referer: 'https://x.com/',
          'user-agent': UA
        }

        if (X_AUTH_TOKEN && X_CT0 && X_CT0 !== 'AQUI_VA_EL_VALOR_DE_ct0') {
          headers['cookie'] = `auth_token=${X_AUTH_TOKEN}; ct0=${X_CT0}`
          headers['x-csrf-token'] = X_CT0
        } else {
          const token = await refreshGuestToken()
          headers['x-guest-token'] = token
        }

        const r = await fetch(url, { headers, signal: c.signal })
        if (r.status === 429 || r.status >= 500) {
          last = new Error(`HTTP ${r.status}`)
          if (i < retries) await sleep(1500 * (i + 1))
          continue
        }
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return await r.json()
      } catch (e) {
        last = e
        if (e.name === 'AbortError' || e instanceof TypeError) {
          if (i < retries) await sleep(1200 * (i + 1))
          continue
        }
        throw e
      } finally {
        clearTimeout(t)
      }
    }
    throw last || new Error('Error HTTP')
  }

  const unwrap = r => (r && r.__typename === 'TweetWithVisibilityResults' ? r.tweet : r) || null

  const getTweet = async id => {
    try {
      const j = await gql(Q_QUERY.tweet, { restId: String(id), withFocalTweet: true, ...PV_BASE })
      const r = unwrap(j?.data?.tweet_result_by_rest_id?.result)
      if (r?.rest_id) return r
    } catch {}
    const j = await gql(Q_QUERY.detail, {
      controllerData: null, cursor: null, focalTweetId: String(id), rankingMode: null,
      referrer: null, ruxContext: null, withFocalTweet: true, withRuxInjections: false, ...PV_DETAIL
    })
    return unwrap(j?.data?.tweet_result_by_rest_id?.result)
  }

  const getUser = async name => {
    const j = await gql(Q_QUERY.user, {
      screenName: String(name).replace(/^@/, ''), withIdentity: true,
      '__relay_internal__pv__xclientsfeaturesappviewercansendmoneyrelayprovider': false,
      '__relay_internal__pv__xclientsfeaturesappviewerisloggedinrelayprovider': false
    })
    return j?.data?.user_result_by_screen_name?.result || null
  }

  const parseTarget = input => {
    const s = String(input || '').trim()
    const id = s.match(/status\/(\d+)/) || s.match(/^(\d{6,})$/)
    if (id) return { type: 'tweet', value: id[1] }
    const u = s.match(/(?:x|twitter)\.com\/@?([A-Za-z0-9_]+)/i)
    if (u) return { type: 'user', value: u[1] }
    const h = s.replace(/^@/, '').match(/^[A-Za-z0-9_]{1,15}$/)
    if (h) return { type: 'user', value: h[0] }
    return null
  }

  const pickMedia = m => {
    if (!m) return null
    if (m.type === 'photo' && m.media_url_https) return { kind: 'image', url: `${m.media_url_https}?name=large` }
    const v = (m.video_info?.variants || [])
      .filter(x => x.content_type === 'video/mp4' && x.bitrate)
      .sort((a, b) => b.bitrate - a.bitrate)[0]
    return v ? { kind: 'video', url: v.url } : null
  }

  const collectMedia = t => {
    const own = (t.media_entities2 || []).map(pickMedia).filter(Boolean)
    if (own.length) return own
    const qq = unwrap(t.quoted_tweet_results?.result)
    return (qq?.media_entities2 || []).map(pickMedia).filter(Boolean)
  }

  const fmt = n => (n == null ? null : Number(n).toLocaleString('es-ES'))
  const fecha = ms => (ms ? new Date(ms).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' }) : null)
  const clean = s => (s || '').replace(/https:\/\/t\.co\/\S+/g, '').trim()

  const contextInfo = {
    forwardingScore: 1,
    isForwarded: true,
    forwardedNewsletterMessageInfo: {
      newsletterJid: '120363422673025255@newsletter',
      newsletterName: '✐ 𝐎𝐟𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
      serverMessageId: 100
    }
  }

  const target = parseTarget(q)

  if (!target) {
    return reply(`🌾 *Uso:*\n> \`.x <enlace o id>\`\n> \`.x @usuario\``)
  }

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  try {
    if (target.type === 'user') {
      const u = await getUser(target.value)
      if (!u?.rest_id) throw new Error(`No se encontró @${target.value}`)

      const L = []
      const add = (k, v) => { if (v != null && v !== '') L.push(`┃ \`${k}\`: *${v}*`) }

      L.push(`*┏━━━━❏*`)
      L.push(`┃ \`Perfil\`: *X (Twitter)*`)
      add('Nombre', u.core?.name)
      add('Usuario', u.core?.screen_name ? `@${u.core.screen_name}` : null)
      add('ID', u.rest_id)
      add('Creado', fecha(u.core?.created_at_ms))
      add('Verificado', u.verification?.is_blue_verified ? 'Sí' : 'No')
      add('Privada', u.privacy?.protected ? 'Sí' : 'No')
      add('Seguidores', fmt(u.relationship_counts?.followers))
      add('Siguiendo', fmt(u.relationship_counts?.following))
      add('Tweets', fmt(u.tweet_counts?.tweets))
      add('Con media', fmt(u.tweet_counts?.media_tweets))
      L.push(`┃ \`Pedido por\`: *@${sender.split('@')[0]}*`)
      L.push(`*┗━━━━❏*`)
      const bio = u.profile_bio?.description
      if (bio) L.push('', `> 📝 *Bio:* ${bio}`)
      const link = u.profile_bio?.entities?.url?.urls?.[0]?.expanded_url
      if (link) L.push(`> 🔗 *Enlace:* ${link}`)
      const b = u.legacy_extended_profile?.birthdate
      if (b?.year) L.push(`> 🎂 *Nacimiento:* ${b.day}/${b.month}/${b.year}`)

      const caption = L.join('\n')
      const avatar = u.avatar?.image_url
      if (avatar) {
        await conn.sendMessage(from, { image: { url: avatar }, caption, mentions: [sender], contextInfo }, { quoted: msg })
      } else {
        await conn.sendMessage(from, { text: caption, mentions: [sender], contextInfo }, { quoted: msg })
      }
      await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
      break
    }

    const t = await getTweet(target.value)
    if (!t?.rest_id) throw new Error(`No se encontró el post ${target.value}`)

    const u = t.core?.user_results?.result || {}
    const c = t.counts || {}
    const L = []
    const add = (k, v) => { if (v != null && v !== '') L.push(`┃ \`${k}\`: *${v}*`) }

    L.push(`*┏━━━━❏*`)
    L.push(`┃ \`Autor\`: *${u.core?.name || '?'}*`)
    add('Usuario', u.core?.screen_name ? `@${u.core.screen_name}` : null)
    add('Fecha', fecha(t.details?.created_at_ms))
    add('Texto', clean(t.details?.full_text) || null)
    const qq = unwrap(t.quoted_tweet_results?.result)
    if (qq?.details?.full_text) {
      const qu = qq.core?.user_results?.result?.core?.screen_name
      add('Cita', `@${qu || '?'}: ${clean(qq.details.full_text)}`)
    }
    add('Vistas', fmt(t.views?.count))
    add('Likes', fmt(c.favorite_count))
    add('RT', fmt(c.retweet_count))
    add('Respuestas', fmt(c.reply_count))
    add('Bookmarks', fmt(c.bookmark_count))
    add('Seguidores', fmt(u.relationship_counts?.followers))
    add('Verificado', u.verification?.is_blue_verified ? 'Sí' : 'No')
    L.push(`┃ \`Pedido por\`: *@${sender.split('@')[0]}*`)
    L.push(`*┗━━━━❏*`)

    const caption = L.join('\n')
    const media = collectMedia(t).slice(0, 4)

    if (!media.length) {
      await conn.sendMessage(from, { text: caption, mentions: [sender], contextInfo }, { quoted: msg })
    } else {
      let first = true
      for (const m of media) {
        const payload = m.kind === 'image'
          ? { image: { url: m.url }, caption: first ? caption : '', mentions: first ? [sender] : [], contextInfo }
          : { video: { url: m.url }, caption: first ? caption : '', mentions: first ? [sender] : [], mimetype: 'video/mp4', contextInfo }
        try {
          await conn.sendMessage(from, payload, { quoted: msg })
          first = false
        } catch {}
      }
      if (first) {
        await conn.sendMessage(from, { text: caption, mentions: [sender], contextInfo }, { quoted: msg })
      }
    }

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

  } catch (e) {
    console.error('Error en x:', e?.message || e)
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    reply(`> ✐ \`Error:\` *${e?.message || 'No se pudo obtener el contenido'}*`)
  }
  break
}