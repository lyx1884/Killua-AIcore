/*
 # ------------√ ×------------
    # OTP System
    # Creador: Duarte
    # Adaptado por: Devi (Killua-Wa)
 # ------------√ ×------------
*/

// category: admin
case 'otp': {
  const desc = 'ɴᴜᴍᴇʀᴏ ʏ ᴄᴏᴅɪɢᴏ ᴏᴛᴘ'

  if (!isOwner) return reply('🌾 *Este comando es solo para el creador.*')

  const INTERVALO = 10000
  const MAX_INTENTOS = 40
  const RE_CODIGO = /\b\d{3}[-\s]?\d{3}\b|\b\d{4,8}\b/

  const BASE = 'https://receive-sms-free.cc'
  const JINA = 'https://r.jina.ai/'
  const JINA_KEY = ''
  const MIN_MS_ENTRE_PETICIONES = 3200
  const MAX_PAISES_POR_BUSQUEDA = 12
  const MAX_BUZONES_POR_BUSQUEDA = 10
  const DEBUG = true

  const PAISES_FALLBACK = [
    '/Free-USA-Phone-Number/', '/Free-Canada-Phone-Number/', '/Free-Netherlands-Phone-Number/',
    '/Free-UK-Phone-Number/', '/Free-Belgium-Phone-Number/', '/Free-Finland-Phone-Number/',
    '/Free-Slovenia-Phone-Number/', '/Free-Sweden-Phone-Number/', '/Free-Vietnam-Phone-Number/',
    '/Free-France-Phone-Number/', '/Free-Germany-Phone-Number/', '/Free-Austria-Phone-Number/',
    '/Free-Poland-Phone-Number/', '/Free-China-Phone-Number/', '/Free-Philippines-Phone-Number/',
    '/Free-Spain-Phone-Number/', '/Free-Romania-Phone-Number/', '/Free-Switzerland-Phone-Number/',
    '/Free-Ukraine-Phone-Number/', '/Free-Croatia-Phone-Number/', '/Free-Mexico-Phone-Number/',
    '/Free-Russia-Phone-Number/', '/Free-Portugal-Phone-Number/', '/Free-HongKong-Phone-Number/',
    '/Free-Estonia-Phone-Number/', '/Free-Myanmar-Phone-Number/', '/Free-Italy-Phone-Number/',
    '/Free-Denmark-Phone-Number/', '/Free-Latvia-Phone-Number/', '/Free-Israel-Phone-Number/',
    '/Free-Kazakhstan-Phone-Number/', '/Free-India-Phone-Number/', '/Free-CzechRepublic-Phone-Number/',
    '/Free-SouthAfrica-Phone-Number/', '/Free-Macao-Phone-Number/', '/Free-Indonesia-Phone-Number/',
    '/Free-Japan-Phone-Number/', '/Free-Korea-Phone-Number/', '/Free-Serbia-Phone-Number/',
    '/Free-Nigeria-Phone-Number/', '/Free-Australia-Phone-Number/', '/Free-Malaysia-Phone-Number/',
    '/Free-Norway-Phone-Number/', '/Free-NewZealand-Phone-Number/', '/Free-Thailand-Phone-Number/',
    '/Free-Ireland-Phone-Number/', '/Free-Moldova-Phone-Number/', '/Free-Morocco-Phone-Number/',
    '/Free-TimorLeste-Phone-Number/'
  ]

  const PREFIJOS = {
    '1': 'USA / Canadá',
    '7': 'Rusia / Kazajistán',
    '20': 'Egipto',
    '27': 'Sudáfrica',
    '30': 'Grecia',
    '31': 'Países Bajos',
    '32': 'Bélgica',
    '33': 'Francia',
    '34': 'España',
    '36': 'Hungría',
    '39': 'Italia',
    '40': 'Rumania',
    '41': 'Suiza',
    '43': 'Austria',
    '44': 'Reino Unido',
    '45': 'Dinamarca',
    '46': 'Suecia',
    '47': 'Noruega',
    '48': 'Polonia',
    '49': 'Alemania',
    '51': 'Perú',
    '52': 'México',
    '53': 'Cuba',
    '54': 'Argentina',
    '55': 'Brasil',
    '56': 'Chile',
    '57': 'Colombia',
    '58': 'Venezuela',
    '60': 'Malasia',
    '61': 'Australia',
    '62': 'Indonesia',
    '63': 'Filipinas',
    '64': 'Nueva Zelanda',
    '65': 'Singapur',
    '66': 'Tailandia',
    '81': 'Japón',
    '82': 'Corea del Sur',
    '84': 'Vietnam',
    '86': 'China',
    '90': 'Turquía',
    '91': 'India',
    '92': 'Pakistán',
    '95': 'Myanmar',
    '98': 'Irán',
    '212': 'Marruecos',
    '234': 'Nigeria',
    '351': 'Portugal',
    '352': 'Luxemburgo',
    '353': 'Irlanda',
    '358': 'Finlandia',
    '370': 'Lituania',
    '371': 'Letonia',
    '372': 'Estonia',
    '380': 'Ucrania',
    '381': 'Serbia',
    '385': 'Croacia',
    '386': 'Eslovenia',
    '420': 'República Checa',
    '670': 'Timor Oriental',
    '852': 'Hong Kong',
    '853': 'Macao',
    '886': 'Taiwán',
    '972': 'Israel'
  }

  function detectarPaisPorNumero(numero) {
    const limpio = String(numero).replace(/\D/g, '')
    for (const len of [3, 2, 1]) {
      const pref = limpio.slice(0, len)
      if (PREFIJOS[pref]) return PREFIJOS[pref]
    }
    return 'Desconocido'
  }

  if (!global.otpSesiones) global.otpSesiones = new Map()
  if (!global.otpVetados) global.otpVetados = new Set()
  if (!global.otpPaisesCache) global.otpPaisesCache = null
  if (!global.otpUltimaPeticion) global.otpUltimaPeticion = 0

  const SESIONES = global.otpSesiones
  const VETADOS = global.otpVetados
  let paisesCache = global.otpPaisesCache

  const dormir = ms => new Promise(r => setTimeout(r, ms))
  const log = (...a) => { if (DEBUG) console.log('[otp]', ...a) }

  async function turnoJina() {
    const espera = Math.max(0, global.otpUltimaPeticion + MIN_MS_ENTRE_PETICIONES - Date.now())
    if (espera) await dormir(espera)
    global.otpUltimaPeticion = Date.now()
  }

  async function fetchConTimeout(url, opciones, ms = 45000) {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), ms)
    try { return await fetch(url, { ...opciones, signal: ctrl.signal }) }
    finally { clearTimeout(t) }
  }

  async function jina(url, { html = false, intentos = 3 } = {}) {
    let ultimo
    for (let i = 0; i < intentos; i++) {
      await turnoJina()
      try {
        const headers = { 'Accept': html ? 'text/html' : 'text/plain' }
        if (html) headers['x-respond-with'] = 'html'
        if (JINA_KEY) headers['Authorization'] = `Bearer ${JINA_KEY}`

        const res = await fetchConTimeout(JINA + url, { headers })
        const raw = res.headers.get('x-ratelimit-remaining')
        const restante = raw === null ? null : Number(raw)

        if (res.status === 429 || restante === 0) {
          log('rate limit de jina, esperando 60s')
          await dormir(60000)
          continue
        }
        if (!res.ok) throw new Error(`jina ${res.status}`)

        const texto = await res.text()
        if (!texto || texto.length < 200) throw new Error('respuesta vacía de jina')
        return texto
      } catch (e) {
        ultimo = e
        await dormir(2000 * (i + 1))
      }
    }
    throw ultimo
  }

  function limpiar(s) {
    return String(s || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
      .replace(/&#39;/g, "'").replace(/&quot;/g, '"')
      .replace(/\s+/g, ' ').trim()
  }

  function parsearNumeros(html) {
    const items = []
    for (const c of String(html).split('<a class="nr"').slice(1)) {
      const href = (c.match(/href="([^"]+)"/) || [])[1]
      const numero = href && (href.match(/\/(\d+)\/?$/) || [])[1]
      if (!numero) continue
      const enmascarado = limpiar((c.match(/<bdi[^>]*>([\s\S]*?)<\/bdi>/) || [])[1] || '')
      const added = (c.match(/<time[^>]*datetime="([^"]+)"/) || [])[1] || null
      items.push({ numero, href, enmascarado, added })
    }
    return items
  }

  function parsearBuzonHtml(html) {
    const bloques = String(html).split(/<li class="msg"/).slice(1)
    const msgs = []
    let bloqueados = 0

    for (const c of bloques) {
      if (/m-lock/.test(c)) { bloqueados++; continue }

      const remitente = limpiar((c.match(/<div class="msg-h"><b><a[^>]*>([\s\S]*?)<\/a>/) || [])[1] || '')
      const fecha = (c.match(/<time[^>]*datetime="([^"]+)"/) || [])[1] || null
      const codigos = [...c.matchAll(/data-clipboard-text="([^"]+)"/g)].map(x => x[1])

      let cuerpo = (c.match(/<p dir="auto">([\s\S]*)/) || [])[1] || ''
      cuerpo = cuerpo.split(/<div class="google-anno/)[0].split('</p>')[0]

      msgs.push({ remitente, fecha, texto: limpiar(cuerpo), codigos })
    }

    return { total: bloques.length, bloqueados, visibles: msgs.length, msgs }
  }

  async function leerBuzon(href) {
    const html = await jina(BASE + href, { html: true })
    return parsearBuzonHtml(html)
  }

  async function obtenerPaises() {
    if (paisesCache) return paisesCache
    try {
      const md = await jina(BASE + '/regions/')
      const set = new Set()
      for (const m of md.matchAll(/https:\/\/receive-sms-free\.cc\/(Free-[A-Za-z0-9_-]+-Phone-Number\/)/g)) {
        set.add('/' + m[1])
      }
      if (set.size >= 10) {
        paisesCache = [...set]
        global.otpPaisesCache = paisesCache
        return paisesCache
      }
    } catch (e) { log('regions falló:', e.message) }
    paisesCache = PAISES_FALLBACK
    global.otpPaisesCache = paisesCache
    return paisesCache
  }

  async function buscarNumero(filtroPais = null) {
    let paises = await obtenerPaises()
    if (filtroPais) {
      const f = paises.filter(p => p.toLowerCase().includes(filtroPais))
      if (f.length) paises = f
    }

    const inicio = Math.floor(Math.random() * paises.length)
    const orden = [...paises.slice(inicio), ...paises.slice(0, inicio)]

    let mejor = null
    let buzoneados = 0

    for (const pais of orden.slice(0, MAX_PAISES_POR_BUSQUEDA)) {
      if (buzoneados >= MAX_BUZONES_POR_BUSQUEDA) break

      let lista
      try {
        lista = parsearNumeros(await jina(BASE + pais, { html: true }))
      } catch (e) {
        log('lista falló', pais, e.message)
        continue
      }
      if (!lista.length) continue

      const cands = lista
        .filter(x => !VETADOS.has(x.numero))
        .sort((a, b) => new Date(b.added || 0) - new Date(a.added || 0))
        .slice(0, 3)

      for (const cand of cands) {
        if (buzoneados >= MAX_BUZONES_POR_BUSQUEDA) break
        buzoneados++

        let b
        try {
          b = await leerBuzon(cand.href)
        } catch (e) {
          log('buzón falló', cand.href, e.message)
          continue
        }

        const item = { country: pais, ...cand, ...b }

        if (b.total === 0) { log('buzón vacío real en', pais, cand.numero); return item }

        if (b.visibles === 0) {
          log('buzón restringido a miembros, vetado:', cand.numero)
          VETADOS.add(cand.numero)
          continue
        }

        if (!mejor || b.visibles < mejor.visibles) mejor = item
      }
    }

    if (mejor) return mejor
    throw new Error('No se pudo leer ningún buzón (revisa el límite de r.jina.ai)')
  }

  function edadLegible(ms) {
    const min = Math.round(ms / 60000)
    if (min < 60) return `${min} min`
    if (min < 1440) return `${Math.round(min / 60)} h`
    return `${Math.round(min / 1440)} d`
  }

  function esWhatsApp(m) {
    return /whatsapp/i.test(m.remitente) || /whatsapp/i.test(m.texto)
  }

  const args = (q || '').trim().split(/\s+/)
  const previa = SESIONES.get(from)

  if (String(args[0] || '').toLowerCase() === 'stop') {
    if (!previa) return reply('No hay escucha activa.')
    previa.activo = false
    SESIONES.delete(from)
    VETADOS.add(previa.numero)
    await conn.sendMessage(from, { react: { text: '🛑', key: msg.key } })
    return reply(`Cortado. Vetado: +${previa.numero}`)
  }

  if (previa) {
    previa.activo = false
    SESIONES.delete(from)
    VETADOS.add(previa.numero)
  }

  const arg0 = String(args[0] || '').toLowerCase()
  const soloWhatsApp = arg0 !== 'any'
  const filtroPais = (arg0 && arg0 !== 'any') ? arg0 : null

  await conn.sendMessage(from, { react: { text: '⏳', key: msg.key } })

  let elegido
  try {
    elegido = await buscarNumero(filtroPais)
  } catch (e) {
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    return reply(`🌾 ${e.message}. Prueba .otp otra vez en un rato.`)
  }

  const sesion = {
    numero: elegido.numero,
    country: elegido.country,
    href: elegido.href,
    vistos: new Set((elegido.msgs || []).map(m => `${m.remitente}|${m.texto.slice(0, 60)}`)),
    activo: true,
    intentos: 0
  }
  SESIONES.set(from, sesion)

  // 🔴 País real detectado por prefijo del número
  const pais = detectarPaisPorNumero(elegido.numero)

  const aviso = elegido.total === 0
    ? 'Buzón vacío: nadie ha pedido SMS aún.'
    : `Buzón con ${elegido.visibles} SMS legibles (el más limpio disponible).`

  await conn.sendMessage(from, { react: { text: '📩', key: msg.key } })

  await conn.sendMessage(from, {
    text: `*┏━━━━❏*
┃ \`Número\`: *+${elegido.numero}*
┃ \`País\`: *${pais}*
┃ \`Último SMS\`: *${elegido.added ? 'hace ' + edadLegible(Date.now() - new Date(elegido.added).getTime()) : 'sin datos'}*
*┗━━━━❏*

> ${aviso}
> ${soloWhatsApp ? 'Solo te aviso de códigos de WhatsApp.' : 'Te aviso de cualquier SMS con código.'}`
  }, { quoted: msg })

  while (sesion.activo && sesion.intentos < MAX_INTENTOS) {
    await dormir(INTERVALO)
    if (!sesion.activo) break

    sesion.intentos++

    let b
    try {
      b = await leerBuzon(sesion.href)
    } catch {
      continue
    }

    const nuevos = []
    for (const m of b.msgs) {
      const id = `${m.remitente}|${m.texto.slice(0, 60)}`
      if (sesion.vistos.has(id)) continue
      sesion.vistos.add(id)
      nuevos.push({ ...m, id })
    }
    if (!nuevos.length) continue

    const filtrados = soloWhatsApp ? nuevos.filter(esWhatsApp) : nuevos
    const conCodigo = filtrados
      .map(m => ({ m, codigo: m.codigos[0] || (m.texto.match(RE_CODIGO) || [])[0] }))
      .filter(x => x.codigo)

    if (!conCodigo.length) continue

    const { m, codigo } = conCodigo[0]
    sesion.activo = false
    SESIONES.delete(from)

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
    return conn.sendMessage(from, {
      text: `*┏━━━━❏*
┃ \`Código\`: *${codigo}*
┃ \`De\`: *${m.remitente || 'desconocido'}*
*┗━━━━❏*

> ${m.texto}`
    }, { quoted: msg })
  }

  if (!sesion.activo) return

  SESIONES.delete(from)
  VETADOS.add(elegido.numero)
  await conn.sendMessage(from, { react: { text: '⌛', key: msg.key } })
  await reply(`No llegó el código a +${elegido.numero}.\n\nPide otro con .otp.`)
  break
}

// BY Duarte [OTP System] - Adaptado por Devi (Killua-Wa)