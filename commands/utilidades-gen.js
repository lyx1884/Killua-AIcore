// category: utilidades
case 'gen': {
  const desc = 'Generar tarjetas con Luhn'
  if (!q) return reply('🌾 *Ingresa un BIN* (ej: `.gen 43425625048xxxxx|10|2028|xxx|10`)')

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
    return reply('⚠️ *BIN inválido* (solo números y `x`, máx 16)')
  }

  const anioActual = new Date().getFullYear()
  const anioMax = anioActual + 10

  const mesPatron = expandirPatron(mesRaw, 2)
  if (!/^[0-9x]{1,2}$/.test(mesPatron)) return reply('⚠️ *Mes inválido* (1-12 o `rnd`/`xx`)')

  const anioPatron = expandirPatron(anioRaw, 4)
  if (!/^[0-9x]{2,4}$/.test(anioPatron)) return reply('⚠️ *Año inválido* (`rnd`, `xxxx` o año)')

  const esAmex = binLimpio.startsWith('37') || binLimpio.startsWith('34')
  const cardLen = esAmex ? 15 : 16
  const cvvLen = esAmex ? 4 : 3
  const cvvPatron = expandirPatron(cvvRaw, cvvLen)
  if (!/^[0-9x]{3,4}$/.test(cvvPatron)) return reply('⚠️ *CVV inválido* (`rnd`, `xxx` o `xxxx`)')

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

  await reply(resultados.join('\n'))
  break
}

// BY ZZAWX [UNDER_HITS]