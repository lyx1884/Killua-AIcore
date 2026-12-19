// category: utilidades
case 'gen': {
  const desc = 'Generar tarjetas con Luhn'
  if (!q) return reply('🌾 *Ingresa un BIN* (ej: `.gen 43425625048xxxxx|10|2028|xxx|10`)')

  await conn.sendMessage(from, { react: { text: '🕔', key: msg.key } })

  const partes = q.trim().split('|').map(s => s.trim())
  const binRaw = partes[0] || ''
  const mesRaw = partes[1] || ''
  const anioRaw = partes[2] || ''
  const cvvRaw = partes[3] || ''
  const cantidad = Math.min(100, Math.max(1, parseInt(partes[4] || '10', 10) || 10))

  const expandirPatron = (val, len) => {
    const limpio = val.trim().toLowerCase()
    if (!limpio || limpio === 'rnd') return 'x'.repeat(len)
    return limpio
  }

  const binLimpio = binRaw.replace(/\s+/g, '').toLowerCase()
  if (!/^[0-9x]{1,16}$/.test(binLimpio)) {
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    return reply('⚠️ *BIN inválido* (solo números y `x`, máx 16)')
  }

  const anioActual = new Date().getFullYear()
  const anioMax = anioActual + 10

  const mesPatron = expandirPatron(mesRaw, 2)
  if (!/^[0-9x]{1,2}$/.test(mesPatron)) {
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    return reply('⚠️ *Mes inválido* (1-12 o `rnd`/`xx`)')
  }

  const anioPatron = expandirPatron(anioRaw, 4)
  if (!/^[0-9x]{2,4}$/.test(anioPatron)) {
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    return reply('⚠️ *Año inválido* (`rnd`, `xxxx` o año)')
  }

  const esAmex = binLimpio.startsWith('37') || binLimpio.startsWith('34')
  const cardLen = esAmex ? 15 : 16
  const cvvLen = esAmex ? 4 : 3
  const cvvPatron = expandirPatron(cvvRaw, cvvLen)
  if (!/^[0-9x]{3,4}$/.test(cvvPatron)) {
    await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
    return reply('⚠️ *CVV inválido* (`rnd`, `xxx` o `xxxx`)')
  }

  const reemplazarX = (patron) =>
    patron.replace(/x/g, () => Math.floor(Math.random() * 10).toString())

  const luhnCheckDigit = (digitsWithoutCheck) => {
    let sum = 0
    let shouldDouble = true
    for (let i = digitsWithoutCheck.length - 1; i >= 0; i--) {
      let d = digitsWithoutCheck.charCodeAt(i) - 48
      if (shouldDouble) {
        d *= 2
        if (d > 9) d -= 9
      }
      sum += d
      shouldDouble = !shouldDouble
    }
    return (10 - (sum % 10)) % 10
  }

  const luhnIsValid = (fullNumber) => {
    let sum = 0
    let shouldDouble = false
    for (let i = fullNumber.length - 1; i >= 0; i--) {
      let d = fullNumber.charCodeAt(i) - 48
      if (shouldDouble) {
        d *= 2
        if (d > 9) d -= 9
      }
      sum += d
      shouldDouble = !shouldDouble
    }
    return sum % 10 === 0
  }

  const generarMes = () => {
    for (let i = 0; i < 30; i++) {
      const m = parseInt(reemplazarX(mesPatron.padStart(2, 'x')), 10)
      if (m >= 1 && m <= 12) return String(m).padStart(2, '0')
    }
    return String(Math.floor(Math.random() * 12) + 1).padStart(2, '0')
  }

  const generarAnio = () => {
    for (let i = 0; i < 30; i++) {
      let raw = reemplazarX(anioPatron)
      if (raw.length === 2) {
        raw = String(Math.floor(anioActual / 100) * 100 + parseInt(raw, 10))
      }
      const a = parseInt(raw, 10)
      if (a >= anioActual && a <= anioMax) return String(a)
    }
    return String(anioActual + Math.floor(Math.random() * 6))
  }

  const getBanderaPais = (countryCode) => {
    if (!countryCode || countryCode.length !== 2) return '🌐'
    return countryCode
      .toUpperCase()
      .replace(/./g, char => String.fromCodePoint(127397 + char.charCodeAt()))
  }

  const detectarBinGlobal = async (bin) => {
    const cleanBin = bin.replace(/x/g, '0').replace(/\D/g, '')
    const b6 = cleanBin.substring(0, 6)

    try {
      const { data } = await axios.get(`https://lookup.binlist.net/${b6}`, {
        timeout: 10000,
        headers: {
          'Accept-Version': '3',
          'User-Agent': 'Mozilla/5.0'
        }
      })

      if (data && (data.scheme || data.bank)) {
        return {
          marca: (data.scheme || 'UNKNOWN').toUpperCase(),
          tipo: (data.type || 'UNKNOWN').toUpperCase(),
          nivel: (data.brand || data.level || 'UNKNOWN').toUpperCase(),
          banco: data.bank?.name || 'DESCONOCIDO',
          pais: getBanderaPais(data.country?.alpha2) + (data.country?.name ? ` ${data.country.name}` : '')
        }
      }
    } catch (e) {
    }

    const b2 = cleanBin.substring(0, 2)
    const b1 = cleanBin.substring(0, 1)

    const binDB = {
      '4': { marca: 'VISA', tipo: 'CREDIT/DEBIT', nivel: 'CLASSIC/PLATINUM/INFINITE', banco: 'INTERNACIONAL', pais: '🌐' },
      '51': { marca: 'MASTERCARD', tipo: 'CREDIT/DEBIT', nivel: 'STANDARD/WORLD', banco: 'INTERNACIONAL', pais: '🌐' },
      '52': { marca: 'MASTERCARD', tipo: 'CREDIT/DEBIT', nivel: 'STANDARD/WORLD', banco: 'INTERNACIONAL', pais: '🌐' },
      '53': { marca: 'MASTERCARD', tipo: 'CREDIT/DEBIT', nivel: 'STANDARD/WORLD', banco: 'INTERNACIONAL', pais: '🌐' },
      '54': { marca: 'MASTERCARD', tipo: 'CREDIT/DEBIT', nivel: 'STANDARD/WORLD', banco: 'INTERNACIONAL', pais: '🌐' },
      '55': { marca: 'MASTERCARD', tipo: 'CREDIT/DEBIT', nivel: 'STANDARD/WORLD', banco: 'INTERNACIONAL', pais: '🌐' },
      '34': { marca: 'AMEX', tipo: 'CREDIT', nivel: 'GREEN/GOLD/PLATINUM', banco: 'AMERICAN EXPRESS', pais: '🇺🇸' },
      '37': { marca: 'AMEX', tipo: 'CREDIT', nivel: 'GREEN/GOLD/PLATINUM', banco: 'AMERICAN EXPRESS', pais: '🇺🇸' },
      '6011': { marca: 'DISCOVER', tipo: 'CREDIT', nivel: 'STANDARD', banco: 'DISCOVER BANK', pais: '🇺🇸' },
      '65': { marca: 'DISCOVER', tipo: 'CREDIT', nivel: 'STANDARD', banco: 'DISCOVER BANK', pais: '🇺🇸' },
      '3528': { marca: 'JCB', tipo: 'CREDIT', nivel: 'STANDARD', banco: 'JCB CO.', pais: '🇯🇵' },
      '3530': { marca: 'JCB', tipo: 'CREDIT', nivel: 'GOLD', banco: 'JCB CO.', pais: '🇯🇵' },
      '3566': { marca: 'JCB', tipo: 'CREDIT', nivel: 'PLATINUM', banco: 'JCB CO.', pais: '🇯🇵' },
      '62': { marca: 'UNIONPAY', tipo: 'CREDIT/DEBIT', nivel: 'STANDARD', banco: 'UNIONPAY', pais: '🇨🇳' },
      '5067': { marca: 'ELO', tipo: 'CREDIT', nivel: 'STANDARD', banco: 'ELO', pais: '🇧🇷' },
      '6363': { marca: 'ELO', tipo: 'CREDIT', nivel: 'STANDARD', banco: 'ELO', pais: '🇧🇷' },
      '2200': { marca: 'MIR', tipo: 'DEBIT', nivel: 'STANDARD', banco: 'MIR', pais: '🇷🇺' },
      '2201': { marca: 'MIR', tipo: 'CREDIT', nivel: 'GOLD', banco: 'MIR', pais: '🇷🇺' },
      '6703': { marca: 'BANCONTACT', tipo: 'DEBIT', nivel: 'STANDARD', banco: 'BANCONTACT', pais: '🇧🇪' },
      '2000': { marca: 'INTERPAYMENT', tipo: 'CREDIT', nivel: 'STANDARD', banco: 'INTERPAYMENT', pais: '🇷🇺' },
      '5062': { marca: 'CARNET', tipo: 'DEBIT', nivel: 'STANDARD', banco: 'CARNET', pais: '🇲🇽' },
      '434256': { marca: 'VISA', tipo: 'DEBIT', nivel: 'CLASSIC', banco: 'WELLS FARGO BANK, N.A.', pais: '🇺🇸' },
      '414720': { marca: 'VISA', tipo: 'CREDIT', nivel: 'PLATINUM', banco: 'JPMORGAN CHASE BANK, N.A.', pais: '🇺🇸' },
      '455673': { marca: 'VISA', tipo: 'CREDIT', nivel: 'GOLD', banco: 'BANCO NACIONAL DE MÉXICO', pais: '🇲🇽' }
    }

    if (binDB[b6]) return binDB[b6]
    if (binDB[b2]) return binDB[b2]
    if (binDB[b1]) return binDB[b1]

    return { marca: 'UNKNOWN', tipo: 'UNKNOWN', nivel: 'UNKNOWN', banco: 'DESCONOCIDO', pais: '🌐' }
  }

  const binBase = binLimpio.replace(/x/g, '0').substring(0, 6)
  const info = await detectarBinGlobal(binBase)

  const resultados = []
  for (let i = 0; i < cantidad; i++) {
    let prefix = reemplazarX(binLimpio).slice(0, cardLen - 1)
    while (prefix.length < cardLen - 1) {
      prefix += Math.floor(Math.random() * 10).toString()
    }
    const check = luhnCheckDigit(prefix)
    const tarjeta = prefix + String(check)
    if (!luhnIsValid(tarjeta)) continue

    const mes = generarMes()
    const anio = generarAnio()
    const cvv = reemplazarX(cvvPatron)

    resultados.push(`${tarjeta}|${mes}|${anio}|${cvv}`)
  }

  const binDisplay = binLimpio.replace(/x/g, '').substring(0, 6) || 'UNKNOWN'
  
  let bloques = ''
  resultados.forEach((card, index) => {
    bloques += `*[BIN-${index + 1}]*\n\`${card}\`\n\n`
  })

  const output = `𝓚𝓲𝓵𝓵𝓾𝓪 | *CHK-GEN*

*𝗘𝘅𝘁𝗿𝗮*: \`${q}\`

${bloques.trim()}

\`💳 BIN\`: *${binDisplay}*
\`👨🏻‍💻 INFORMACION\`: *${info.marca}* | *${info.tipo}* | *${info.nivel}*
\`🏦 BANCO-DEL BIN\`: *${info.banco}* | *${info.pais}*

> BY ZZAWX [UNDER_HITS]`

  await conn.sendMessage(from, {
    image: { url: 'https://cdn.nexylight.xyz/files/sq8pum.jpeg' },
    caption: output,
    contextInfo: {
      forwardingScore: 1,
      isForwarded: true,
      forwardedNewsletterMessageInfo: {
        newsletterJid: '120363422673025255@newsletter',
        newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
        serverMessageId: 100
      }
    }
  }, { quoted: msg })

  await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
  break
}
// BY ZZAWX [UNDER_HITS]