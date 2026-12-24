/*
 # ------------√ ×------------
    # Reportes System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comandos .reporte, .reportechk y .reportes para reportar comandos al staff
 # ------------√ ×------------
*/

// category: info
case 'reporte': {
    const descMap = { reporte: 'ʀᴇᴘᴏʀᴛᴀʀ ᴄᴏᴍᴀɴᴅᴏ ᴄᴏɴ ғᴀʟʟᴀs', reportechk: 'ᴍᴀʀᴄᴀʀ ʀᴇᴘᴏʀᴛᴇ ᴄᴏᴍᴏ ʀᴇsᴜᴇʟᴛᴏ', reportes: 'ᴠᴇʀ ʀᴇᴘᴏʀᴛᴇs ᴘᴇɴᴅɪᴇɴᴛᴇs' };
    const I = await import('./src/sistema/info-cards.js')
    const partes = String(text || '').trim().split(/\s+/).filter(Boolean)
    if (partes.length < 2) {
        await I.react(conn, from, msg, '❌')
        const ejemplo = I.card('📮 *¿Cómo reportar?*', [
            'Escribe el comando y el problema.',
            '',
            '*Ejemplo:*',
            usedPrefix + 'reporte twitter cuando le doy al comando no me descarga el video'
        ], '> _El reporte llega al grupo del staff._')
        return I.sendCard(conn, from, ejemplo, { quoted: msg })
    }
    const comando = I.normComando(partes[0], prefixList)
    const detalle = partes.slice(1).join(' ').trim()
    if (!comando || !detalle) {
        await I.react(conn, from, msg, '❌')
        return I.sendCard(conn, from, I.card('📮 *Reporte incompleto*', ['*Ejemplo:*', usedPrefix + 'reporte twitter no descarga el video']), { quoted: msg })
    }
    await I.react(conn, from, msg, '🕓')
    try {
        const id = I.nextReporteId()
        const chatName = await I.nombreChat(conn, from, isGroup)
        const autorJid = realSender || sender
        const reporte = {
            id,
            comando,
            detalle: detalle.slice(0, 1000),
            chatId: from,
            chatName,
            esGrupo: Boolean(isGroup),
            autorJid,
            autorNombre: pushName || 'Usuario',
            fecha: Date.now(),
            estado: 'pendiente'
        }
        I.getReportes().push(reporte)
        I.saveDB()

        const staff = I.card('📮 *ɴᴜᴇᴠᴏ ʀᴇᴘᴏʀᴛᴇ* #' + id, [
            '*🧩 Comando:* ' + usedPrefix + comando,
            '*📝 Problema:* ' + reporte.detalle,
            '',
            '*👤 Reportó:* ' + reporte.autorNombre + ' (@' + I.baseOf(autorJid) + ')',
            '*📍 Origen:* ' + (isGroup ? chatName + ' (' + from + ')' : 'Chat privado (' + I.baseOf(from) + ')'),
            '*🕒 Fecha:* ' + I.fechaHora(reporte.fecha)
        ], '> _Cuando esté arreglado:_ *' + usedPrefix + 'reportechk #' + id + ' <mensaje>*\n> _o_ *' + usedPrefix + 'reportechk ' + comando + ' <mensaje>*')
        let enviadoStaff = true
        try {
            await I.sendCard(conn, I.STAFF_GROUP, staff, { mentions: [autorJid] })
        } catch (e) {
            enviadoStaff = false
            console.error('[Reporte] No se pudo enviar al grupo staff:', e?.message || e)
        }

        const conf = I.card('✅ *ʀᴇᴘᴏʀᴛᴇ ᴇɴᴠɪᴀᴅᴏ* #' + id, [
            '*🧩 Comando:* ' + usedPrefix + comando,
            '*📝 Problema:* ' + reporte.detalle,
            '*🕒 Fecha:* ' + I.fechaHora(reporte.fecha)
        ], enviadoStaff
            ? '> _Gracias, el staff revisará tu reporte y te avisará aquí cuando esté arreglado._'
            : '> ⚠️ _El reporte quedó guardado, pero no pude avisar al grupo del staff._')
        await I.sendCard(conn, from, conf, { quoted: msg })
        await I.react(conn, from, msg, enviadoStaff ? '✅' : '❌')
    } catch (e) {
        await I.react(conn, from, msg, '❌')
        reply('> *✐ Error:* ' + e.message)
    }
    break
}

case 'reportechk': {
    const I = await import('./src/sistema/info-cards.js')
    if (!isOwner) {
        await I.react(conn, from, msg, '❌')
        return reply('*🌴 Este Comando No Esta Disponible En Mi Base De Datos*: *' + command + '*\n\n> _Te Recomiendo Usar *' + usedPrefix + 'menu* para ver los comandos disponibles._')
    }
    let partes = String(text || '').trim().split(/\s+/).filter(Boolean)
    if (partes.length && partes[0].toLowerCase() === 'comando') partes.shift()
    if (!partes.length) {
        await I.react(conn, from, msg, '❌')
        return I.sendCard(conn, from, I.card('🛠️ *¿Cómo cerrar un reporte?*', [
            '*' + usedPrefix + 'reportechk #1 Ya quedó arreglado*',
            '*' + usedPrefix + 'reportechk twitter de vuelta en línea*',
            '*' + usedPrefix + 'reportechk comando twitter ya funciona*'
        ]), { quoted: msg })
    }
    const clave = partes[0]
    const mensaje = partes.slice(1).join(' ').trim() || 'El comando fue arreglado, ya pueden volver a usarlo sin problema.'
    const lista = I.getReportes()
    const pendientes = lista.filter(r => r.estado !== 'resuelto')
    let objetivo = []
    const idMatch = clave.match(/^#?(\d+)$/)
    if (idMatch) {
        const id = Number(idMatch[1])
        objetivo = pendientes.filter(r => Number(r.id) === id)
    } else {
        const nombre = I.normComando(clave, prefixList)
        objetivo = pendientes.filter(r => I.normComando(r.comando, prefixList) === nombre)
    }
    if (!objetivo.length) {
        await I.react(conn, from, msg, '❌')
        return I.sendCard(conn, from, I.card('🔎 *sɪɴ ʀᴇᴘᴏʀᴛᴇs*', [
            'No encontré reportes pendientes para *' + clave + '*.',
            '',
            '> _Mira los pendientes con_ *' + usedPrefix + 'reportes*'
        ]), { quoted: msg })
    }
    await I.react(conn, from, msg, '🕓')
    const avisados = []
    const fallidos = []
    const quien = pushName || 'Staff'
    for (const r of objetivo) {
        r.estado = 'resuelto'
        r.resueltoPor = realSender || sender
        r.resueltoEn = Date.now()
        r.respuesta = mensaje
        const card = I.card('✅ *ʀᴇᴘᴏʀᴛᴇ ʀᴇsᴜᴇʟᴛᴏ* #' + r.id, [
            '*🧩 Comando:* ' + usedPrefix + r.comando,
            '*💬 Mensaje:* ' + mensaje,
            '',
            '*👤 Reportado por:* @' + I.baseOf(r.autorJid),
            '*🛠️ Revisado por:* ' + quien,
            '*🕒 Fecha:* ' + I.fechaHora(r.resueltoEn)
        ], '> _Gracias por avisar. Ya puedes volver a usar_ *' + usedPrefix + r.comando + '*')
        try {
            await I.sendCard(conn, r.chatId, card, { mentions: [r.autorJid] })
            avisados.push(r)
        } catch (e) {
            fallidos.push(r)
        }
    }
    I.saveDB()
    const nombreChat = (r) => (r.esGrupo ? (r.chatName || 'Grupo') : 'Chat privado') + ' (#' + r.id + ')'
    const lineas = ['*📮 Reportes resueltos:* ' + objetivo.length]
    if (avisados.length) {
        lineas.push('', '*✅ Avisados:*')
        avisados.forEach(r => lineas.push('┃ ' + nombreChat(r)))
    }
    if (fallidos.length) {
        lineas.push('', '*⚠️ No se pudo avisar:*')
        fallidos.forEach(r => lineas.push('┃ ' + nombreChat(r)))
    }
    await I.sendCard(conn, from, I.card('🛠️ *ʀᴇᴘᴏʀᴛᴇs ᴀᴄᴛᴜᴀʟɪᴢᴀᴅᴏs*', lineas), { quoted: msg })
    await I.react(conn, from, msg, fallidos.length ? '❌' : '✅')
    break
}

case 'reportes': {
    const I = await import('./src/sistema/info-cards.js')
    if (!isOwner) {
        await I.react(conn, from, msg, '❌')
        return reply('*🌴 Este Comando No Esta Disponible En Mi Base De Datos*: *' + command + '*\n\n> _Te Recomiendo Usar *' + usedPrefix + 'menu* para ver los comandos disponibles._')
    }
    const lista = I.getReportes()
    const pend = lista.filter(r => r.estado !== 'resuelto')
    const res = lista.length - pend.length
    const lineas = ['*⏳ Pendientes:* ' + pend.length + '   *✅ Resueltos:* ' + res]
    if (!pend.length) lineas.push('', 'No hay reportes pendientes.')
    for (const r of pend.slice(0, 30)) {
        const detalle = String(r.detalle || '')
        lineas.push('')
        lineas.push('*#' + r.id + '* · ' + usedPrefix + r.comando)
        lineas.push('📍 ' + (r.esGrupo ? (r.chatName || 'Grupo') : 'Chat privado') + ' · 👤 ' + (r.autorNombre || I.baseOf(r.autorJid)))
        lineas.push('📝 ' + (detalle.length > 80 ? detalle.slice(0, 80) + '…' : detalle))
        lineas.push('🕒 ' + I.fechaHora(r.fecha))
    }
    if (pend.length > 30) lineas.push('', '... y ' + (pend.length - 30) + ' más')
    await I.sendCard(conn, from, I.card('📋 *ʀᴇᴘᴏʀᴛᴇs*', lineas, '> _Cerrar:_ *' + usedPrefix + 'reportechk #ID <mensaje>*'), { quoted: msg })
    await I.react(conn, from, msg, '✅')
    break
}
