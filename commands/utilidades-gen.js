// category: utilidades
case '.gen': {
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
  const cvvLen = esAmex ? 4 : 3
  const cvvPatron = expandirPatron(cvvRaw, cvvLen)
  if (!/^[0-9x]{3,4}$/.test(cvvPatron)) return reply('⚠️ *CVV inválido* (`rnd`, `xxx` o `xxxx`)')

  const reemplazarX = (patron) =>
    patron.replace(/x/g, () => Math.floor(Math.random() * 10).toString())

  const calcularDigitoLuhn = (parcial) => {
    let suma = 0
    let alternar = false
    for (let i = parcial.length - 1; i >= 0; i--) {
      let digito = parseInt(parcial.charAt(i), 10)
      if (alternar) {
        digito *= 2
        if (digito > 9) digito -= 9
      }
      suma += digito
      alternar = !alternar
    }
    return (10 - (suma % 10)) % 10
  }

  const generarConLuhn = (prefijo) => {
    let base = prefijo
    while (base.length < 15) base += Math.floor(Math.random() * 10).toString()
    if (base.length > 15) base = base.substring(0, 15)
    return base + calcularDigitoLuhn(base).toString()
  }

  const generarMes = () => {
    for (let i = 0; i < 20; i++) {
      const m = parseInt(reemplazarX(mesPatron.padStart(2, 'x')), 10)
      if (m >= 1 && m <= 12) return String(m).padStart(2, '0')
    }
    return String(Math.floor(Math.random() * 12) + 1).padStart(2, '0')
  }

  const generarAnio = () => {
    for (let i = 0; i < 20; i++) {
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
    let binCompleto = reemplazarX(binLimpio)
    while (binCompleto.length < 16) binCompleto += Math.floor(Math.random() * 10).toString()

    const tarjeta = generarConLuhn(binCompleto)
    const mes = generarMes()
    const anio = generarAnio()
    const cvv = reemplazarX(cvvPatron)

    resultados.push(`${tarjeta}|${mes}|${anio}|${cvv}`)
  }

  await reply(resultados.join('\n'))
  break
}


// BY ZZAWX [UNDER_HITS]