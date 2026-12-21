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
  const MAX_INTENTOS = 180
  const MAX_SMS_PERMITIDOS = 5

  const RE_CTX_ANTES = /(?:code|c[oó]digo|otp|pin|verification|verify|token|contrase[ñn]a)[^\d]{0,30}(\d{4,8})/i
  const RE_CTX_DESPUES = /(\d{4,8})[^\d]{0,30}(?:is your|es tu|verification|code|c[oó]digo)/i
  const RE_GUION = /\b(\d{3})[-\s](\d{3})\b/
  const RE_ANY = /\b(\d{4,8})\b/

  const BASE = 'https://receive-sms-free.cc'
  const JINA = 'https://r.jina.ai/'
  const JINA_KEY = ''
  const MIN_MS_ENTRE_PETICIONES = 3200
  const MAX_BUZONES_POR_BUSQUEDA = 6
  const DEBUG = true
  const IMG = 'https://cdn.nexylight.xyz/files/sq8pum.jpeg'

  const PAISES = {
    us: '/Free-USA-Phone-Number/',
    ca: '/Free-Canada-Phone-Number/',
    nl: '/Free-Netherlands-Phone-Number/',
    uk: '/Free-UK-Phone-Number/',
    gb: '/Free-UK-Phone-Number/',
    be: '/Free-Belgium-Phone-Number/',
    fi: '/Free-Finland-Phone-Number/',
    si: '/Free-Slovenia-Phone-Number/',
    se: '/Free-Sweden-Phone-Number/',
    vn: '/Free-Vietnam-Phone-Number/',
    fr: '/Free-France-Phone-Number/',
    de: '/Free-Germany-Phone-Number/',
    at: '/Free-Austria-Phone-Number/',
    pl: '/Free-Poland-Phone-Number/',
    cn: '/Free-China-Phone-Number/',
    ph: '/Free-Philippines-Phone-Number/',
    es: '/Free-Spain-Phone-Number/',
    ro: '/Free-Romania-Phone-Number/',
    ch: '/Free-Switzerland-Phone-Number/',
    ua: '/Free-Ukraine-Phone-Number/',
    hr: '/Free-Croatia-Phone-Number/',
    mx: '/Free-Mexico-Phone-Number/',
    ru: '/Free-Russia-Phone-Number/',
    pt: '/Free-Portugal-Phone-Number/',
    hk: '/Free-HongKong-Phone-Number/',
    ee: '/Free-Estonia-Phone-Number/',
    mm: '/Free-Myanmar-Phone-Number/',
    it: '/Free-Italy-Phone-Number/',
    dk: '/Free-Denmark-Phone-Number/',
    lv: '/Free-Latvia-Phone-Number/',
    il: '/Free-Israel-Phone-Number/',
    kz: '/Free-Kazakhstan-Phone-Number/',
    in: '/Free-India-Phone-Number/',
    cz: '/Free-CzechRepublic-Phone-Number/',
    za: '/Free-SouthAfrica-Phone-Number/',
    mo: '/Free-Macao-Phone-Number/',
    id: '/Free-Indonesia-Phone-Number/',
    jp: '/Free-Japan-Phone-Number/',
    kr: '/Free-Korea-Phone-Number/',
    rs: '/Free-Serbia-Phone-Number/',
    ng: '/Free-Nigeria-Phone-Number/',
    au: '/Free-Australia-Phone-Number/',
    my: '/Free-Malaysia-Phone-Number/',
    no: '/Free-Norway-Phone-Number/',
    nz: '/Free-NewZealand-Phone-Number/',
    th: '/Free-Thailand-Phone-Number/',
    ie: '/Free-Ireland-Phone-Number/',
    md: '/Free-Moldova-Phone-Number/',
    ma: '/Free-Morocco-Phone-Number/',
    tl: '/Free-TimorLeste-Phone-Number/'
  }

  const PREFIJOS_PAIS = {
    mx: '52', us: '1', ca: '1', nl: '31', uk: '44', gb: '44', be: '32',
    fi: '358', si: '386', se: '46', vn: '84', fr: '33', de: '49', at: '43',
    pl: '48', cn: '86', ph: '63', es: '34', ro: '40', ch: '41', ua: '380',
    hr: '385', ru: '7', pt: '351', hk: '852', ee: '372', mm: '95', it: '39',
    dk: '45', lv: '371', il: '972', kz: '7', in: '91', cz: '420', za: '27',
    mo: '853', id: '62', jp: '81', kr: '82', rs: '381', ng: '234', au: '61',
    my: '60', no: '47', nz: '64', th: '66', ie: '353', md: '373', ma: '212',
    tl: '670'
  }

  const PREFIJOS = {
    '1': 'USA / Canadá', '7': 'Rusia / Kazajistán', '20': 'Egipto', '27': 'Sudáfrica',
    '30': 'Grecia', '31': 'Países Bajos', '32': 'Bélgica', '33': 'Francia', '34': 'España',
    '36': 'Hungría', '39': 'Italia', '40': 'Rumania', '41': 'Suiza', '43': 'Austria',
    '44': 'Reino Unido', '45': 'Dinamarca', '46': 'Suecia', '47': 'Noruega', '48': 'Polonia',
    '49': 'Alemania', '51': 'Perú', '52': 'México', '53': 'Cuba', '54': 'Argentina',
    '55': 'Brasil', '56': 'Chile', '57': 'Colombia', '58': 'Venezuela', '60': 'Malasia',
    '61': 'Australia', '62': 'Indonesia', '63': 'Filipinas', '64': 'Nueva Zelanda',
    '65': 'Singapur', '66': 'Tailandia', '81': 'Japón', '82': 'Corea del Sur', '84': 'Vietnam',
    '86': 'China', '90': 'Turquía', '91': 'India', '92': 'Pakistán', '95': 'Myanmar',
    '98': 'Irán', '212': 'Marruecos', '234': 'Nigeria', '351': 'Portugal', '352': 'Luxemburgo',
    '353': 'Irlanda', '358': 'Finlandia', '370': 'Lituania', '371': 'Letonia', '372': 'Estonia',
    '380': 'Ucrania', '381': 'Serbia', '385': 'Croacia', '386': 'Eslovenia', '420': 'República Checa',
    '670': 'Timor Oriental', '852': 'Hong Kong', '853': 'Macao', '886': 'Taiwán', '972': 'Israel'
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
  if (!global.otpUltimaPeticion) global.otpUltimaPeticion = 0

  const SESIONES = global.otpSesiones
  const VETADOS = global.otpVetados

  const dormir = ms => new Promise(r => setTimeout(r, ms))
  const log = (...a) => { if (DEBUG) console.log('[otp]', ...a) }

  const contextInfo = {
    forwardingScore: 1,
    isForwarded: true,
    forwardedNewsletterMessageInfo: {
      newsletterJid: '120363422673025255@newsletter',
      newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
      serverMessageId: 100
    }
  }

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
      .replace(/&#39;/g, "'").replace(/&#x27;/g, "'")
      .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ').trim()
  }

  function extraerCodigo(texto) {
    const t = String(texto || '')
    let m = t.match(RE_CTX_ANTES)
    if (m) return m[1]
    m = t.match(RE_CTX_DESPUES)
    if (m) return m[1]
    m = t.match(RE_GUION)
    if (m) return m[1] + m[2]
    m = t.match(RE_ANY)
    return m ? m[1] : null
  }

  function parsearNumeros(html, pathEsperado) {
    const texto = String(html)
    const vacio = /class="empty-box"/.test(texto)
    const items = []
    const vistos = new Set()

    for (const c of texto.split('<a class="nr"').slice(1)) {
      const href = (c.match(/href="([^"]+)"/) || [])[1]
      if (!href) continue
      if (pathEsperado && !href.startsWith(pathEsperado)) continue

      const numero = (href.match(/\/(\d+)\/?$/) || [])[1]
      if (!numero || vistos.has(numero)) continue
      vistos.add(numero)

      const enmascarado = limpiar((c.match(/<bdi[^>]*>([\s\S]*?)<\/bdi>/) || [])[1] || '')
      const added = (c.match(/<time[^>]*datetime="([^"]+)"/) || [])[1] || null
      items.push({ numero, href, enmascarado, added })
    }

    if (!items.length && !vacio) {
      const re = /https:\/\/receive-sms-free\.cc(\/Free-[A-Za-z0-9_-]+-Phone-Number\/\d+\/)/g
      for (const m of texto.matchAll(re)) {
        const href = m[1]
        if (pathEsperado && !href.startsWith(pathEsperado)) continue
        const numero = (href.match(/\/(\d+)\/?$/) || [])[1]
        if (!numero || vistos.has(numero)) continue
        vistos.add(numero)
        items.push({ numero, href, enmascarado: '', added: null })
      }
    }

    return { vacio, items }
  }

  function parsearBuzonHtml(html) {
    const bloques = String(html).split(/<li class="msg"/).slice(1)
    const msgs = []
    let bloqueados = 0

    for (const c of bloques) {
      if (/m-lock/.test(c)) { bloqueados++; continue }

      const remitente = limpiar((c.match(/<div class="msg-h"><b>([\s\S]*?)<\/b>/) || [])[1] || '')
      const fecha = (c.match(/<time[^>]*datetime="([^"]+)"/) || [])[1] || null
      const cuerpo = (c.match(/<p dir="auto">([\s\S]*?)<\/p>/) || [])[1] || ''

      msgs.push({ remitente, fecha, texto: limpiar(cuerpo) })
    }

    return { total: bloques.length, bloqueados, visibles: msgs.length, msgs }
  }

  async function leerBuzon(href) {
    const html = await jina(BASE + href, { html: true })
    return parsearBuzonHtml(html)
  }

  function rutasUnicas() {
    return [...new Set(Object.values(PAISES))]
  }

  function listarPaises() {
    const vistos = new Set()
    const filas = []
    for (const [code, path] of Object.entries(PAISES)) {
      if (vistos.has(path)) continue
      vistos.add(path)
      const nombre = path.replace(/\/Free-|-Phone-Number\//g, '')
      filas.push(`${code} ${nombre}`)
    }
    const lineas = []
    for (let i = 0; i < filas.length; i += 2) {
      lineas.push(filas.slice(i, i + 2).join(' · '))
    }
    return lineas.join('\n')
  }

  function resolverPais(arg) {
    if (!arg) return null
    const a = String(arg).toLowerCase().replace(/[^a-z]/g, '')
    if (!a) return null
    if (PAISES[a]) return PAISES[a]
    for (const path of rutasUnicas()) {
      const nombre = path.replace(/\/Free-|-Phone-Number\//g, '').toLowerCase()
      if (nombre === a || nombre.startsWith(a)) return path
    }
    return null
  }

  async function buscarEnPais(path, codigoPais = null, maxBuzones = MAX_BUZONES_POR_BUSQUEDA) {
    const html = await jina(BASE + path, { html: true })
    const { vacio, items } = parsearNumeros(html, path)

    if (vacio || !items.length) {
      const err = new Error('SIN_NUMEROS')
      err.codigo = 'SIN_NUMEROS'
      throw err
    }

    const prefijoEsperado = codigoPais ? (PREFIJOS_PAIS[codigoPais] || null) : null

    const orden = items
      .filter(x => !VETADOS.has(x.numero))
      .filter(x => !prefijoEsperado || x.numero.startsWith(prefijoEsperado))
      .sort((a, b) => new Date(b.added || 0) - new Date(a.added || 0))

    let mejor = null
    let abiertos = 0

    for (const cand of orden) {
      if (abiertos >= maxBuzones) break
      abiertos++

      let b
      try { b = await leerBuzon(cand.href) }
      catch (e) { log('buzón falló', cand.href, e.message); continue }

      const item = { country: path, ...cand, ...b }

      if (b.total === 0) { log('buzón vacío real:', cand.numero); return item }

      if (b.visibles === 0) {
        log('buzón restringido, vetado:', cand.numero)
        VETADOS.add(cand.numero)
        continue
      }

      if (b.visibles > MAX_SMS_PERMITIDOS) {
        log(`buzón con ${b.visibles} SMS (quemado), vetado:`, cand.numero)
        VETADOS.add(cand.numero)
        continue
      }

      if (!mejor || b.visibles < mejor.visibles) mejor = item
    }

    return mejor
  }

  async function buscarAleatorio() {
    const rutas = rutasUnicas()
    const inicio = Math.floor(Math.random() * rutas.length)
    const orden = [...rutas.slice(inicio), ...rutas.slice(0, inicio)]

    for (const path of orden.slice(0, 8)) {
      try {
        const r = await buscarEnPais(path, null, 3)
        if (r) return r
      } catch (e) { log('país falló', path, e.message) }
    }
    return null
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
  const arg0 = String(args[0] || '').toLowerCase()

  await conn.sendMessage(from, { react: { text: '⏳', key: msg.key } })

  if (arg0 === 'stop') {
    const activa = SESIONES.get(from)
    if (!activa) {
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
      return reply('No hay escucha activa.')
    }
    activa.activo = false
    SESIONES.delete(from)
    VETADOS.add(activa.numero)
    await conn.sendMessage(from, { react: { text: '🛑', key: msg.key } })
    return conn.sendMessage(from, {
      image: { url: IMG },
      caption: `*┏━━━━❏* \`OTP - STOP\`
┃ \`Estado\`: *Cortado*
┃ \`Vetado\`: *+${activa.numero}*
*┗━━━━❏*`,
      contextInfo
    }, { quoted: msg })
  }

  const previa = SESIONES.get(from)
  if (previa) {
    previa.activo = false
    SESIONES.delete(from)
    VETADOS.add(previa.numero)
  }

  if (!arg0) {
    await conn.sendMessage(from, { react: { text: '📋', key: msg.key } })
    return conn.sendMessage(from, {
      image: { url: IMG },
      caption: `*┏━━━━❏* \`OTP - PAISES\`
┃ \`Disponibles\`: *${rutasUnicas().length}*
┃ \`Uso\`: *${usedPrefix}otp <código>*
*┗━━━━❏*

*┏━━━━❏* \`LISTA\`
${listarPaises()}
*┗━━━━❏*

*┏━━━━❏* \`EJEMPLOS\`
┃ \`Individual\`: *${usedPrefix}otp fr*
┃ \`Aleatorio\`: *${usedPrefix}otp any*
┃ \`Cualquier SMS\`: *${usedPrefix}otp uk all*
┃ \`Argentina\`: *No está en la web*
*┗━━━━❏*`,
      contextInfo
    }, { quoted: msg })
  }

  const soloWhatsApp = String(args[1] || '').toLowerCase() !== 'all'

  let elegido = null
  let sinNumeros = false

  if (arg0 === 'any') {
    elegido = await buscarAleatorio()
  } else {
    const path = resolverPais(arg0)
    if (!path) {
      await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
      const nota = /^ar(g)?$/.test(arg0) ? '\n\nArgentina no está en la web.' : ''
      return conn.sendMessage(from, {
        image: { url: IMG },
        caption: `*┏━━━━❏* \`OTP - ERROR\`
┃ \`País\`: *No reconocido (${arg0})*
*┗━━━━❏*${nota}

${listarPaises()}`,
        contextInfo
      }, { quoted: msg })
    }
    try { elegido = await buscarEnPais(path, arg0.replace(/[^a-z]/g, '')) }
    catch (e) {
      if (e.codigo === 'SIN_NUMEROS') sinNumeros = true
      log('búsqueda falló:', e.message)
    }
  }

  if (sinNumeros) {
    await conn.sendMessage(from, { react: { text: '🚫', key: msg.key } })
    return conn.sendMessage(from, {
      image: { url: IMG },
      caption: `*┏━━━━❏* \`OTP - VACÍO\`
┃ \`País\`: *${arg0.toUpperCase()}*
┃ \`Estado\`: *Sin números online*
*┗━━━━❏*

> Prueba otro país o \`.otp any\`.`,
      contextInfo
    }, { quoted: msg })
  }

  if (!elegido) {
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    return conn.sendMessage(from, {
      image: { url: IMG },
      caption: `*┏━━━━❏* \`OTP - ERROR\`
┃ \`País\`: *${arg0}*
┃ \`Estado\`: *Sin buzón usable*
*┗━━━━❏*

> Prueba otro país o \`.otp any\`.`,
      contextInfo
    }, { quoted: msg })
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

  const pais = detectarPaisPorNumero(elegido.numero)
  const aviso = elegido.total === 0
    ? 'Buzón vacío: nadie ha pedido SMS aún.'
    : `Buzón con ${elegido.visibles} SMS legibles.`

  await conn.sendMessage(from, { react: { text: '📩', key: msg.key } })

  await conn.sendMessage(from, {
    image: { url: IMG },
    caption: `*┏━━━━❏* \`OTP - NÚMERO\`
┃ \`Número\`: *+${elegido.numero}*
┃ \`País\`: *${pais}*
┃ \`Último SMS\`: *${elegido.added ? 'hace ' + edadLegible(Date.now() - new Date(elegido.added).getTime()) : 'sin datos'}*
┃ \`Estado\`: *${soloWhatsApp ? 'Solo WhatsApp' : 'Cualquier SMS'}*
*┗━━━━❏*

> ${aviso}
> Ponlo en WhatsApp ya. ${soloWhatsApp ? 'Solo te aviso de códigos de WhatsApp.' : 'Te aviso de cualquier SMS con código.'}`,
    contextInfo
  }, { quoted: msg })

  while (sesion.activo && sesion.intentos < MAX_INTENTOS) {
    await dormir(INTERVALO)
    if (!sesion.activo) break

    sesion.intentos++

    let b
    try { b = await leerBuzon(sesion.href) }
    catch { continue }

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
      .map(m => ({ m, codigo: extraerCodigo(m.texto) }))
      .filter(x => x.codigo)

    if (!conCodigo.length) continue

    const { m, codigo } = conCodigo[0]
    sesion.activo = false
    SESIONES.delete(from)

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
    return conn.sendMessage(from, {
      image: { url: IMG },
      caption: `*┏━━━━❏* \`OTP - CÓDIGO\`
┃ \`Código\`: *${codigo}*
┃ \`De\`: *${m.remitente || 'desconocido'}*
*┗━━━━❏*

> ${m.texto}`,
      contextInfo
    }, { quoted: msg })
  }

  if (!sesion.activo) return

  SESIONES.delete(from)
  VETADOS.add(elegido.numero)
  await conn.sendMessage(from, { react: { text: '⌛', key: msg.key } })
  await conn.sendMessage(from, {
    image: { url: IMG },
    caption: `*┏━━━━❏* \`OTP - TIMEOUT\`
┃ \`Número\`: *+${elegido.numero}*
┃ \`Estado\`: *Sin código*
*┗━━━━❏*

> No llegó el código. Pide otro con \`.otp\`.`,
    contextInfo
  }, { quoted: msg })
  break
}

// BY Duarte [OTP System] - Adaptado por Devi (Killua-Wa)