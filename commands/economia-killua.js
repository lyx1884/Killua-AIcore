/*
 # ------------√ ×------------
    # Comandos de Economía Killua
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Comandos del sistema de economía 𝓚𝓲𝓵𝓵𝓾𝓪 con Zeni, perfiles, tienda, apuestas y duelos
 # ------------√ ×------------
*/

// category: economia
case 'registrar':
case 'perfil':
case 'balance':
case 'work':
case 'daily':
case 'weekly':
case 'crime':
case 'minar':
case 'pescar':
case 'cazar':
case 'depositar':
case 'retirar':
case 'transferir':
case 'robar':
case 'coinflip':
case 'slots':
case 'dados':
case 'ruleta':
case 'duelo':
case 'aceptar':
case 'rechazar':
case 'ppt':
case 'tienda':
case 'comprar':
case 'inventario':
case 'usar':
case 'top':
case 'godmode': {
    const descMap = {
        registrar: 'ʀᴇɢɪsᴛʀᴀʀ ᴘᴇʀꜰɪʟ',
        perfil: 'ᴠᴇʀ ᴘᴇʀꜰɪʟ',
        balance: 'ᴠᴇʀ ᴢᴇɴɪ',
        work: 'ᴛʀᴀʙᴀᴊᴀʀ ᴘᴏʀ ᴢᴇɴɪ',
        daily: 'ʀᴇᴄᴏᴍᴘᴇɴsᴀ ᴅɪᴀʀɪᴀ',
        weekly: 'ʀᴇᴄᴏᴍᴘᴇɴsᴀ sᴇᴍᴀɴᴀʟ',
        crime: 'ɢᴏʟᴘᴇ ᴀʀʀɪᴇsɢᴀᴅᴏ',
        minar: 'ᴍɪɴᴀʀ ᴄʀɪsᴛᴀʟᴇs ɴᴇɴ',
        pescar: 'ᴘᴇsᴄᴀʀ ᴇɴ ᴇʟ ʟᴀɢᴏ',
        cazar: 'ᴄᴀᴢᴀʀ ʙᴇsᴛɪᴀs',
        depositar: 'ᴅᴇᴘᴏsɪᴛᴀʀ ᴇɴ ʙᴀɴᴄᴏ',
        retirar: 'ʀᴇᴛɪʀᴀʀ ᴅᴇʟ ʙᴀɴᴄᴏ',
        transferir: 'ᴇɴᴠɪᴀʀ ᴢᴇɴɪ',
        robar: 'ʀᴏʙᴀʀ ᴄᴀʀᴛᴇʀᴀ',
        coinflip: 'ᴄᴀʀᴀ ᴏ ᴄʀᴜᴢ',
        slots: 'ᴛʀᴀɢᴀᴍᴏɴᴇᴅᴀs',
        dados: 'ᴅᴀᴅᴏs ᴄᴏɴᴛʀᴀ ᴇʟ ʙᴏᴛ',
        ruleta: 'ʀᴜʟᴇᴛᴀ ᴅᴇ ᴄᴏʟᴏʀᴇs',
        duelo: 'ʀᴇᴛᴀʀ ᴀ ᴅᴜᴇʟᴏ',
        aceptar: 'ᴀᴄᴇᴘᴛᴀʀ ᴅᴜᴇʟᴏ',
        rechazar: 'ʀᴇᴄʜᴀᴢᴀʀ ᴅᴜᴇʟᴏ',
        ppt: 'ᴘɪᴇᴅʀᴀ ᴘᴀᴘᴇʟ ᴛɪᴊᴇʀᴀ',
        tienda: 'ᴛɪᴇɴᴅᴀ ᴋɪʟʟᴜᴀ',
        comprar: 'ᴄᴏᴍᴘʀᴀʀ ᴏʙᴊᴇᴛᴏ',
        inventario: 'ᴠᴇʀ ɪɴᴠᴇɴᴛᴀʀɪᴏ',
        usar: 'ᴜsᴀʀ ᴏʙᴊᴇᴛᴏ',
        top: 'ʀᴀɴᴋɪɴɢ ᴅᴇ ᴢᴇɴɪ',
        godmode: 'ᴍᴏᴅᴏ ᴅɪᴏs (ᴏᴡɴᴇʀ)'
    };

    const E = await import('./src/sistema/economia.js')
    const canonicalSender = await E.resolveCanonicalJid(conn, from, realSender || sender, altSender)
    const senderKey = E.findUserKey(canonicalSender, senderIds)
    const selfMention = E.mentionOf(senderKey)

    const isTargetBot = async (jid) => {
        try {
            if (typeof isSelfBot === 'function' && await isSelfBot(conn, jid)) return true
        } catch {}
        const botBase = E.baseOf(conn?.user?.id)
        const botLidBase = E.baseOf(conn?.user?.lid)
        const tBase = E.baseOf(jid)
        return Boolean(tBase && (tBase === botBase || tBase === botLidBase))
    }

    if (command === 'registrar') {
        const chosenName = text.trim() || pushName || 'Usuario'
        const res = E.registerProfile(senderKey, chosenName)
        if (res.already) {
            const msgText = E.box('Perfil Existente', [
                '👤 *Usuario:* ' + selfMention.tag,
                '🏷️ *Nombre:* ' + res.eco.name,
                '🏅 *Rango:* ' + E.rankForLevel(res.eco.level) + ' (Nv. ' + res.eco.level + ')',
                '⚡ *Cartera:* ' + E.formatZeni(res.eco.wallet)
            ], 'Ya estás registrado en la economía de 𝓚𝓲𝓵𝓵𝓾𝓪.')
            await E.sendEco(conn, from, msg, msgText, [selfMention.jid])
            break
        }
        const msgText = E.box('Registro Completado', [
            '👤 *Usuario:* ' + selfMention.tag,
            '🏷️ *Nombre:* ' + res.eco.name,
            '🏅 *Rango:* ' + E.rankForLevel(res.eco.level) + ' (Nv. 1)',
            '⚡ *Bono:* +' + E.formatZeni(E.WELCOME_BONUS)
        ], 'Usa `' + usedPrefix + 'perfil` o `' + usedPrefix + 'work` para empezar.')
        await E.sendEco(conn, from, msg, msgText, [selfMention.jid])
        break
    }

    if (command === 'godmode') {
        if (!isOwner) {
            await E.sendEco(conn, from, msg, E.box('Acceso Denegado', [
                '🔒 Este comando es exclusivo del *Owner* de 𝓚𝓲𝓵𝓵𝓾𝓪.'
            ]))
            break
        }
        const rawTarget = await E.extractTargetJid(conn, from, msg, args, true)
        const targetKey = rawTarget ? E.findUserKey(rawTarget) : senderKey
        const targetMention = E.mentionOf(targetKey)
        const ecoGod = E.applyGodmode(targetKey, targetKey === senderKey ? (pushName || 'Owner') : 'Leyenda')
        const msgText = E.box('Modo Dios Activado ⚡', [
            '👤 *Usuario:* ' + targetMention.tag,
            '👑 *Rango:* ' + E.rankForLevel(ecoGod.level) + ' (Nv. ' + ecoGod.level + ')',
            '⚡ *Cartera:* ' + E.formatZeni(ecoGod.wallet),
            '🏦 *Banco:* ' + E.formatZeni(ecoGod.bank),
            '🎒 *Objetos:* Todos desbloqueados + buffs activos'
        ], 'Poder máximo de 𝓚𝓲𝓵𝓵𝓾𝓪 concedido.')
        await E.sendEco(conn, from, msg, msgText, [targetMention.jid])
        break
    }

    const eco = E.getEco(senderKey)
    if (!eco) {
        await E.sendEco(conn, from, msg, E.buildNotRegisteredText(usedPrefix, true))
        break
    }

    if (command === 'perfil') {
        const rawTarget = await E.extractTargetJid(conn, from, msg, args, true)
        const targetKey = rawTarget ? E.findUserKey(rawTarget) : senderKey
        const targetEco = targetKey === senderKey ? eco : E.getEco(targetKey)
        const tm = E.mentionOf(targetKey)
        if (!targetEco) {
            await E.sendEco(conn, from, msg, E.buildNotRegisteredText(usedPrefix, false, tm.tag), [tm.jid])
            break
        }
        const needed = E.xpNeededFor(targetEco.level)
        const xpLine = targetEco.level >= E.MAX_LEVEL
            ? 'MAX (' + E.xpBar(1, 1) + ')'
            : targetEco.xp + '/' + needed + ' (' + E.xpBar(targetEco.xp, needed) + ')'
        const buffs = E.activeBuffsList(targetEco)
        const lines = [
            '👤 *Usuario:* ' + tm.tag,
            '🏷️ *Nombre:* ' + targetEco.name,
            '🏅 *Rango:* ' + E.rankForLevel(targetEco.level),
            '⭐ *Nivel:* ' + targetEco.level + ' | *XP:* ' + xpLine,
            '',
            '⚡ *Cartera:* ' + E.formatZeni(targetEco.wallet),
            '🏦 *Banco:* ' + E.formatZeni(targetEco.bank),
            '💎 *Total:* ' + E.formatZeni(targetEco.wallet + targetEco.bank),
            '',
            '🎒 *Inventario:* ' + E.itemCount(targetEco) + ' objeto(s)',
            '⚔️ *Victorias / Derrotas:* ' + targetEco.wins + 'W / ' + targetEco.losses + 'L',
            '🔥 *Racha diaria:* ' + targetEco.streak + ' día(s)',
            '📅 *Registro:* ' + E.formatDate(targetEco.registeredAt)
        ]
        if (buffs.length) lines.push('✨ *Buffs:* ' + buffs.join(' · '))
        await E.sendEco(conn, from, msg, E.box('Perfil 𝓚𝓲𝓵𝓵𝓾𝓪', lines), [tm.jid])
        break
    }

    if (command === 'balance') {
        const rawTarget = await E.extractTargetJid(conn, from, msg, args, true)
        const targetKey = rawTarget ? E.findUserKey(rawTarget) : senderKey
        const targetEco = targetKey === senderKey ? eco : E.getEco(targetKey)
        const tm = E.mentionOf(targetKey)
        if (!targetEco) {
            await E.sendEco(conn, from, msg, E.buildNotRegisteredText(usedPrefix, false, tm.tag), [tm.jid])
            break
        }
        const total = targetEco.wallet + targetEco.bank
        const msgText = E.box('Balance de Zeni', [
            '👤 *Usuario:* ' + tm.tag,
            '⚡ *Cartera:* ' + E.formatZeni(targetEco.wallet),
            '🏦 *Banco:* ' + E.formatZeni(targetEco.bank),
            '💎 *Total:* ' + E.formatZeni(total)
        ])
        await E.sendEco(conn, from, msg, msgText, [tm.jid])
        break
    }

    if (command === 'work' || command === 'minar' || command === 'pescar' || command === 'cazar') {
        const wait = E.checkCooldown(eco, command)
        if (wait > 0) {
            await E.sendEco(conn, from, msg, E.box('Enfriamiento', [
                '⏳ ' + selfMention.tag + ', espera *' + E.formatDuration(wait) + '* para usar `' + usedPrefix + command + '` otra vez.'
            ]), [selfMention.jid])
            break
        }
        E.setCooldown(eco, command)
        let title = 'Misión Completada'
        let detail = ''
        let roll
        if (command === 'work') {
            roll = E.rollWork(eco)
            title = 'Trabajo 𝓚𝓲𝓵𝓵𝓾𝓪'
            detail = '⚡ ' + roll.mission
        } else if (command === 'minar') {
            roll = E.rollMine(eco)
            title = 'Minería Nen'
            detail = '⛏️ Encontraste *' + roll.find + '*'
        } else if (command === 'pescar') {
            roll = E.rollFish(eco)
            title = 'Pesca del Lago'
            detail = '🎣 Atrapaste *' + roll.find + '*'
        } else {
            roll = E.rollHunt(eco)
            title = 'Cacería Zoldyck'
            detail = '🏹 Cazaste *' + roll.find + '*'
        }
        eco.wallet += roll.reward
        const xpRes = E.addXp(eco, roll.xp)
        E.syncCoin(senderKey)
        E.saveDb()
        const lines = [
            '👤 *Usuario:* ' + selfMention.tag,
            detail,
            '💰 *Ganancia:* +' + E.formatZeni(roll.reward) + (roll.bonus > 0 ? ' (incluye bono +' + E.formatZeni(roll.bonus) + ')' : ''),
            '⭐ *XP:* +' + xpRes.gained + (xpRes.mult > 1 ? ' (x2)' : ''),
            '⚡ *Cartera:* ' + E.formatZeni(eco.wallet)
        ]
        if (xpRes.leveledUp) lines.push('🎉 *¡Subiste al nivel ' + xpRes.newLevel + '!* (' + E.rankForLevel(xpRes.newLevel) + ')')
        await E.sendEco(conn, from, msg, E.box(title, lines), [selfMention.jid])
        break
    }

    if (command === 'daily') {
        const wait = E.checkCooldown(eco, 'daily')
        if (wait > 0) {
            await E.sendEco(conn, from, msg, E.box('Recompensa Diaria', [
                '⏳ ' + selfMention.tag + ', ya reclamaste tu recompensa diaria.',
                '🕒 Vuelve en *' + E.formatDuration(wait) + '*.'
            ]), [selfMention.jid])
            break
        }
        const now = Date.now()
        const prev = Number(eco.lastDailyAt) || 0
        eco.streak = prev && (now - prev) <= 48 * 60 * 60 * 1000 ? eco.streak + 1 : 1
        eco.lastDailyAt = now
        E.setCooldown(eco, 'daily')
        const reward = 800 + Math.min(eco.streak - 1, 14) * 100
        eco.wallet += reward
        const xpRes = E.addXp(eco, 100)
        E.syncCoin(senderKey)
        E.saveDb()
        const lines = [
            '👤 *Usuario:* ' + selfMention.tag,
            '🎁 *Recompensa:* +' + E.formatZeni(reward),
            '🔥 *Racha:* ' + eco.streak + ' día(s)',
            '⭐ *XP:* +' + xpRes.gained + (xpRes.mult > 1 ? ' (x2)' : ''),
            '⚡ *Cartera:* ' + E.formatZeni(eco.wallet)
        ]
        if (xpRes.leveledUp) lines.push('🎉 *¡Subiste al nivel ' + xpRes.newLevel + '!* (' + E.rankForLevel(xpRes.newLevel) + ')')
        await E.sendEco(conn, from, msg, E.box('Recompensa Diaria', lines), [selfMention.jid])
        break
    }

    if (command === 'weekly') {
        const wait = E.checkCooldown(eco, 'weekly')
        if (wait > 0) {
            await E.sendEco(conn, from, msg, E.box('Recompensa Semanal', [
                '⏳ ' + selfMention.tag + ', ya reclamaste tu recompensa semanal.',
                '🕒 Vuelve en *' + E.formatDuration(wait) + '*.'
            ]), [selfMention.jid])
            break
        }
        E.setCooldown(eco, 'weekly')
        const reward = 5000
        eco.wallet += reward
        const xpRes = E.addXp(eco, 400)
        E.syncCoin(senderKey)
        E.saveDb()
        const lines = [
            '👤 *Usuario:* ' + selfMention.tag,
            '🏆 *Recompensa:* +' + E.formatZeni(reward),
            '⭐ *XP:* +' + xpRes.gained + (xpRes.mult > 1 ? ' (x2)' : ''),
            '⚡ *Cartera:* ' + E.formatZeni(eco.wallet)
        ]
        if (xpRes.leveledUp) lines.push('🎉 *¡Subiste al nivel ' + xpRes.newLevel + '!* (' + E.rankForLevel(xpRes.newLevel) + ')')
        await E.sendEco(conn, from, msg, E.box('Recompensa Semanal', lines), [selfMention.jid])
        break
    }

    if (command === 'crime') {
        const wait = E.checkCooldown(eco, 'crime')
        if (wait > 0) {
            await E.sendEco(conn, from, msg, E.box('Enfriamiento', [
                '⏳ ' + selfMention.tag + ', espera *' + E.formatDuration(wait) + '* antes de otro golpe.'
            ]), [selfMention.jid])
            break
        }
        E.setCooldown(eco, 'crime')
        const res = E.rollCrime(eco)
        if (res.win) {
            eco.wallet += res.amount
            eco.wins += 1
        } else {
            eco.wallet = Math.max(0, eco.wallet - res.amount)
            eco.losses += 1
        }
        const xpRes = E.addXp(eco, res.xp)
        E.syncCoin(senderKey)
        E.saveDb()
        const lines = [
            '👤 *Usuario:* ' + selfMention.tag,
            (res.win ? '🕶️ ' : '🚨 ') + res.text,
            (res.win ? '💰 *Botín:* +' : '💸 *Multa:* -') + E.formatZeni(res.amount),
            '⭐ *XP:* +' + xpRes.gained,
            '⚡ *Cartera:* ' + E.formatZeni(eco.wallet)
        ]
        if (xpRes.leveledUp) lines.push('🎉 *¡Subiste al nivel ' + xpRes.newLevel + '!* (' + E.rankForLevel(xpRes.newLevel) + ')')
        await E.sendEco(conn, from, msg, E.box(res.win ? 'Golpe Exitoso' : 'Golpe Fallido', lines), [selfMention.jid])
        break
    }

    if (command === 'depositar') {
        const amount = E.parseAmount(args[0], eco.wallet)
        if (!amount) {
            await E.sendEco(conn, from, msg, E.box('Uso Incorrecto', [
                '📌 Uso: `' + usedPrefix + 'depositar <cantidad | all>`',
                '⚡ *Disponible en cartera:* ' + E.formatZeni(eco.wallet)
            ]))
            break
        }
        if (amount > eco.wallet) {
            await E.sendEco(conn, from, msg, E.box('Saldo Insuficiente', [
                '❌ No tienes *' + E.formatZeni(amount) + '* en tu cartera.',
                '⚡ *Cartera actual:* ' + E.formatZeni(eco.wallet)
            ]))
            break
        }
        eco.wallet -= amount
        eco.bank += amount
        E.syncCoin(senderKey)
        E.saveDb()
        await E.sendEco(conn, from, msg, E.box('Depósito Realizado', [
            '👤 *Usuario:* ' + selfMention.tag,
            '🏦 *Depositado:* ' + E.formatZeni(amount),
            '⚡ *Cartera:* ' + E.formatZeni(eco.wallet),
            '🏦 *Banco:* ' + E.formatZeni(eco.bank)
        ]), [selfMention.jid])
        break
    }

    if (command === 'retirar') {
        const amount = E.parseAmount(args[0], eco.bank)
        if (!amount) {
            await E.sendEco(conn, from, msg, E.box('Uso Incorrecto', [
                '📌 Uso: `' + usedPrefix + 'retirar <cantidad | all>`',
                '🏦 *Disponible en banco:* ' + E.formatZeni(eco.bank)
            ]))
            break
        }
        if (amount > eco.bank) {
            await E.sendEco(conn, from, msg, E.box('Saldo Insuficiente', [
                '❌ No tienes *' + E.formatZeni(amount) + '* en tu banco.',
                '🏦 *Banco actual:* ' + E.formatZeni(eco.bank)
            ]))
            break
        }
        eco.bank -= amount
        eco.wallet += amount
        E.syncCoin(senderKey)
        E.saveDb()
        await E.sendEco(conn, from, msg, E.box('Retiro Realizado', [
            '👤 *Usuario:* ' + selfMention.tag,
            '⚡ *Retirado:* ' + E.formatZeni(amount),
            '⚡ *Cartera:* ' + E.formatZeni(eco.wallet),
            '🏦 *Banco:* ' + E.formatZeni(eco.bank)
        ]), [selfMention.jid])
        break
    }

    if (command === 'transferir') {
        const rawTarget = await E.extractTargetJid(conn, from, msg, args, false)
        const targetKey = rawTarget ? E.findUserKey(rawTarget) : ''
        const amountStr = E.getAmountArg(args)
        const amount = E.parseAmount(amountStr, eco.wallet)
        if (!targetKey || !amount) {
            await E.sendEco(conn, from, msg, E.box('Uso Incorrecto', [
                '📌 Uso: `' + usedPrefix + 'transferir @usuario <cantidad>`',
                '💡 También puedes responder al mensaje del usuario con `' + usedPrefix + 'transferir <cantidad>`.'
            ]))
            break
        }
        if (targetKey === senderKey || await isTargetBot(targetKey)) {
            await E.sendEco(conn, from, msg, E.box('Transferencia Inválida', [
                '❌ No puedes transferir Zeni a ti mismo ni al bot.'
            ]))
            break
        }
        const targetEco = E.getEco(targetKey)
        const tm = E.mentionOf(targetKey)
        if (!targetEco) {
            await E.sendEco(conn, from, msg, E.buildNotRegisteredText(usedPrefix, false, tm.tag), [tm.jid])
            break
        }
        if (amount > eco.wallet) {
            await E.sendEco(conn, from, msg, E.box('Saldo Insuficiente', [
                '❌ No tienes *' + E.formatZeni(amount) + '* en tu cartera.',
                '⚡ *Cartera actual:* ' + E.formatZeni(eco.wallet)
            ]))
            break
        }
        eco.wallet -= amount
        targetEco.wallet += amount
        E.syncCoin(senderKey)
        E.syncCoin(targetKey)
        E.saveDb()
        await E.sendEco(conn, from, msg, E.box('Transferencia Exitosa', [
            '📤 *De:* ' + selfMention.tag,
            '📥 *Para:* ' + tm.tag,
            '⚡ *Monto:* ' + E.formatZeni(amount),
            '💳 *Tu cartera:* ' + E.formatZeni(eco.wallet)
        ]), [selfMention.jid, tm.jid])
        break
    }

    if (command === 'robar') {
        const wait = E.checkCooldown(eco, 'robar')
        if (wait > 0) {
            await E.sendEco(conn, from, msg, E.box('Enfriamiento', [
                '⏳ ' + selfMention.tag + ', espera *' + E.formatDuration(wait) + '* para intentar otro robo.'
            ]), [selfMention.jid])
            break
        }
        const rawTarget = await E.extractTargetJid(conn, from, msg, args, true)
        const targetKey = rawTarget ? E.findUserKey(rawTarget) : ''
        if (!targetKey) {
            await E.sendEco(conn, from, msg, E.box('Uso Incorrecto', [
                '📌 Uso: `' + usedPrefix + 'robar @usuario` o responde a su mensaje.'
            ]))
            break
        }
        if (targetKey === senderKey || await isTargetBot(targetKey)) {
            await E.sendEco(conn, from, msg, E.box('Robo Inválido', [
                '❌ No puedes robarte a ti mismo ni al bot.'
            ]))
            break
        }
        const targetEco = E.getEco(targetKey)
        const tm = E.mentionOf(targetKey)
        if (!targetEco) {
            await E.sendEco(conn, from, msg, E.buildNotRegisteredText(usedPrefix, false, tm.tag), [tm.jid])
            break
        }
        if ((targetEco.buffs?.shieldUntil || 0) > Date.now()) {
            await E.sendEco(conn, from, msg, E.box('Escudo Zoldyck Activo', [
                '🛡️ ' + tm.tag + ' está protegido por un *Escudo Zoldyck*.',
                '❌ Tu intento de robo fue bloqueado.'
            ]), [tm.jid])
            break
        }
        if (targetEco.wallet < 100) {
            await E.sendEco(conn, from, msg, E.box('Cartera Vacía', [
                '💨 ' + tm.tag + ' tiene menos de *100 Zeni* en su cartera.',
                '🏦 El dinero guardado en el banco no se puede robar.'
            ]), [tm.jid])
            break
        }
        E.setCooldown(eco, 'robar')
        const chance = (eco.buffs?.luckUntil || 0) > Date.now() ? 0.55 : 0.45
        if (Math.random() < chance) {
            const stolen = Math.max(50, Math.min(5000, Math.floor(targetEco.wallet * (E.randInt(15, 35) / 100))))
            targetEco.wallet = Math.max(0, targetEco.wallet - stolen)
            eco.wallet += stolen
            eco.wins += 1
            E.addXp(eco, 35)
            E.syncCoin(senderKey)
            E.syncCoin(targetKey)
            E.saveDb()
            await E.sendEco(conn, from, msg, E.box('Robo Exitoso', [
                '🕶️ *Ladrón:* ' + selfMention.tag,
                '🎯 *Víctima:* ' + tm.tag,
                '⚡ *Robado:* ' + E.formatZeni(stolen),
                '💳 *Tu cartera:* ' + E.formatZeni(eco.wallet)
            ]), [selfMention.jid, tm.jid])
        } else {
            const fine = Math.min(eco.wallet, Math.max(50, Math.floor(eco.wallet * (E.randInt(10, 25) / 100))))
            eco.wallet = Math.max(0, eco.wallet - fine)
            targetEco.wallet += fine
            eco.losses += 1
            E.syncCoin(senderKey)
            E.syncCoin(targetKey)
            E.saveDb()
            await E.sendEco(conn, from, msg, E.box('Robo Fallido', [
                '🚨 ' + selfMention.tag + ' fue atrapado intentando robar a ' + tm.tag + '.',
                '💸 *Multa pagada:* ' + E.formatZeni(fine),
                '💳 *Tu cartera:* ' + E.formatZeni(eco.wallet)
            ]), [selfMention.jid, tm.jid])
        }
        break
    }

    if (command === 'coinflip') {
        const a0 = String(args[0] || '').toLowerCase()
        const a1 = String(args[1] || '').toLowerCase()
        let side = ''
        let rawAmt = ''
        if (a0 === 'cara' || a0 === 'cruz') { side = a0; rawAmt = a1 }
        else if (a1 === 'cara' || a1 === 'cruz') { side = a1; rawAmt = a0 }
        const bet = E.parseAmount(rawAmt, eco.wallet)
        if (!side || !bet) {
            await E.sendEco(conn, from, msg, E.box('Uso Incorrecto', [
                '📌 Uso: `' + usedPrefix + 'coinflip <cantidad> <cara|cruz>`',
                '💡 Ejemplo: `' + usedPrefix + 'coinflip 200 cara`'
            ]))
            break
        }
        if (bet > eco.wallet) {
            await E.sendEco(conn, from, msg, E.box('Saldo Insuficiente', [
                '❌ No tienes *' + E.formatZeni(bet) + '* en tu cartera.'
            ]))
            break
        }
        const winChance = (eco.buffs?.luckUntil || 0) > Date.now() ? 0.56 : 0.5
        const won = Math.random() < winChance
        const landed = won ? side : (side === 'cara' ? 'cruz' : 'cara')
        if (won) {
            eco.wallet += bet
            eco.wins += 1
            E.addXp(eco, 20)
        } else {
            eco.wallet -= bet
            eco.losses += 1
        }
        E.syncCoin(senderKey)
        E.saveDb()
        await E.sendEco(conn, from, msg, E.box('Moneda 𝓚𝓲𝓵𝓵𝓾𝓪', [
            '👤 *Jugador:* ' + selfMention.tag,
            '🪙 *Salió:* *' + landed.toUpperCase() + '*',
            won ? '🎉 *Ganaste:* +' + E.formatZeni(bet) : '💀 *Perdiste:* -' + E.formatZeni(bet),
            '⚡ *Cartera:* ' + E.formatZeni(eco.wallet)
        ]), [selfMention.jid])
        break
    }

    if (command === 'slots') {
        const bet = E.parseAmount(args[0], eco.wallet)
        if (!bet) {
            await E.sendEco(conn, from, msg, E.box('Uso Incorrecto', [
                '📌 Uso: `' + usedPrefix + 'slots <cantidad>`'
            ]))
            break
        }
        if (bet > eco.wallet) {
            await E.sendEco(conn, from, msg, E.box('Saldo Insuficiente', [
                '❌ No tienes *' + E.formatZeni(bet) + '* en tu cartera.'
            ]))
            break
        }
        const res = E.rollSlots(eco, bet)
        eco.wallet = eco.wallet - bet + res.payout
        if (res.profit > 0) {
            eco.wins += 1
            E.addXp(eco, 25)
        } else {
            eco.losses += 1
        }
        E.syncCoin(senderKey)
        E.saveDb()
        await E.sendEco(conn, from, msg, E.box('Tragamonedas 𝓚𝓲𝓵𝓵𝓾𝓪', [
            '👤 *Jugador:* ' + selfMention.tag,
            '🎰 [ ' + res.reels.join(' │ ') + ' ]',
            res.profit > 0
                ? '🎉 *Premio (x' + res.multiplier + '):* +' + E.formatZeni(res.profit)
                : '💀 *Perdiste:* -' + E.formatZeni(bet),
            '⚡ *Cartera:* ' + E.formatZeni(eco.wallet)
        ]), [selfMention.jid])
        break
    }

    if (command === 'dados') {
        const bet = E.parseAmount(args[0], eco.wallet)
        if (!bet) {
            await E.sendEco(conn, from, msg, E.box('Uso Incorrecto', [
                '📌 Uso: `' + usedPrefix + 'dados <cantidad>`'
            ]))
            break
        }
        if (bet > eco.wallet) {
            await E.sendEco(conn, from, msg, E.box('Saldo Insuficiente', [
                '❌ No tienes *' + E.formatZeni(bet) + '* en tu cartera.'
            ]))
            break
        }
        const lucky = (eco.buffs?.luckUntil || 0) > Date.now()
        let p1 = E.randInt(1, 6)
        let p2 = E.randInt(1, 6)
        if (lucky && p1 === 1) p1 = E.randInt(2, 6)
        const b1 = E.randInt(1, 6)
        const b2 = E.randInt(1, 6)
        const pTotal = p1 + p2
        const bTotal = b1 + b2
        let outcome = '🤝 *Empate:* recuperas tu apuesta.'
        if (pTotal > bTotal) {
            eco.wallet += bet
            eco.wins += 1
            E.addXp(eco, 20)
            outcome = '🎉 *Ganaste:* +' + E.formatZeni(bet)
        } else if (pTotal < bTotal) {
            eco.wallet -= bet
            eco.losses += 1
            outcome = '💀 *Perdiste:* -' + E.formatZeni(bet)
        }
        E.syncCoin(senderKey)
        E.saveDb()
        await E.sendEco(conn, from, msg, E.box('Dados 𝓚𝓲𝓵𝓵𝓾𝓪', [
            '👤 *Jugador:* ' + selfMention.tag,
            '🎲 *Tus dados:* ' + p1 + ' + ' + p2 + ' = *' + pTotal + '*',
            '🤖 *𝓚𝓲𝓵𝓵𝓾𝓪:* ' + b1 + ' + ' + b2 + ' = *' + bTotal + '*',
            outcome,
            '⚡ *Cartera:* ' + E.formatZeni(eco.wallet)
        ]), [selfMention.jid])
        break
    }

    if (command === 'ruleta') {
        const a0 = String(args[0] || '').toLowerCase()
        const a1 = String(args[1] || '').toLowerCase()
        const colors = ['rojo', 'negro', 'verde']
        let color = ''
        let rawAmt = ''
        if (colors.includes(a0)) { color = a0; rawAmt = a1 }
        else if (colors.includes(a1)) { color = a1; rawAmt = a0 }
        const bet = E.parseAmount(rawAmt, eco.wallet)
        if (!color || !bet) {
            await E.sendEco(conn, from, msg, E.box('Uso Incorrecto', [
                '📌 Uso: `' + usedPrefix + 'ruleta <cantidad> <rojo|negro|verde>`',
                '💡 Rojo/Negro paga x2 · Verde paga x8'
            ]))
            break
        }
        if (bet > eco.wallet) {
            await E.sendEco(conn, from, msg, E.box('Saldo Insuficiente', [
                '❌ No tienes *' + E.formatZeni(bet) + '* en tu cartera.'
            ]))
            break
        }
        const n = E.randInt(0, 36)
        const landed = n === 0 ? 'verde' : (n % 2 === 0 ? 'negro' : 'rojo')
        const emoji = landed === 'verde' ? '🟢' : (landed === 'rojo' ? '🔴' : '⚫')
        const won = landed === color
        const mult = color === 'verde' ? 8 : 2
        if (won) {
            const profit = bet * (mult - 1)
            eco.wallet += profit
            eco.wins += 1
            E.addXp(eco, 30)
            E.syncCoin(senderKey)
            E.saveDb()
            await E.sendEco(conn, from, msg, E.box('Ruleta 𝓚𝓲𝓵𝓵𝓾𝓪', [
                '👤 *Jugador:* ' + selfMention.tag,
                '🎡 *Resultado:* ' + emoji + ' *' + landed.toUpperCase() + '* (' + n + ')',
                '🎉 *Ganaste (x' + mult + '):* +' + E.formatZeni(profit),
                '⚡ *Cartera:* ' + E.formatZeni(eco.wallet)
            ]), [selfMention.jid])
        } else {
            eco.wallet -= bet
            eco.losses += 1
            E.syncCoin(senderKey)
            E.saveDb()
            await E.sendEco(conn, from, msg, E.box('Ruleta 𝓚𝓲𝓵𝓵𝓾𝓪', [
                '👤 *Jugador:* ' + selfMention.tag,
                '🎡 *Resultado:* ' + emoji + ' *' + landed.toUpperCase() + '* (' + n + ')',
                '💀 *Perdiste:* -' + E.formatZeni(bet),
                '⚡ *Cartera:* ' + E.formatZeni(eco.wallet)
            ]), [selfMention.jid])
        }
        break
    }

    if (command === 'ppt') {
        const a0 = String(args[0] || '').toLowerCase()
        const a1 = String(args[1] || '').toLowerCase()
        const valid = ['piedra', 'papel', 'tijera']
        let choice = ''
        let rawAmt = ''
        if (valid.includes(a0)) { choice = a0; rawAmt = a1 }
        else if (valid.includes(a1)) { choice = a1; rawAmt = a0 }
        const bet = E.parseAmount(rawAmt, eco.wallet)
        if (!choice || !bet) {
            await E.sendEco(conn, from, msg, E.box('Uso Incorrecto', [
                '📌 Uso: `' + usedPrefix + 'ppt <cantidad> <piedra|papel|tijera>`'
            ]))
            break
        }
        if (bet > eco.wallet) {
            await E.sendEco(conn, from, msg, E.box('Saldo Insuficiente', [
                '❌ No tienes *' + E.formatZeni(bet) + '* en tu cartera.'
            ]))
            break
        }
        const icons = { piedra: '🪨', papel: '📄', tijera: '✂️' }
        const botChoice = E.pickRandom(valid)
        const beats = { piedra: 'tijera', papel: 'piedra', tijera: 'papel' }
        let outcome = '🤝 *Empate:* recuperas tu apuesta.'
        if (choice !== botChoice) {
            if (beats[choice] === botChoice) {
                eco.wallet += bet
                eco.wins += 1
                E.addXp(eco, 20)
                outcome = '🎉 *Ganaste:* +' + E.formatZeni(bet)
            } else {
                eco.wallet -= bet
                eco.losses += 1
                outcome = '💀 *Perdiste:* -' + E.formatZeni(bet)
            }
        }
        E.syncCoin(senderKey)
        E.saveDb()
        await E.sendEco(conn, from, msg, E.box('Piedra, Papel o Tijera', [
            '👤 *Jugador:* ' + selfMention.tag,
            '🧑 *Elegiste:* ' + icons[choice] + ' ' + choice,
            '🤖 *𝓚𝓲𝓵𝓵𝓾𝓪:* ' + icons[botChoice] + ' ' + botChoice,
            outcome,
            '⚡ *Cartera:* ' + E.formatZeni(eco.wallet)
        ]), [selfMention.jid])
        break
    }

    if (command === 'duelo') {
        const rawTarget = await E.extractTargetJid(conn, from, msg, args, false)
        const targetKey = rawTarget ? E.findUserKey(rawTarget) : ''
        const amountStr = E.getAmountArg(args)
        const bet = E.parseAmount(amountStr, eco.wallet)
        if (!targetKey || !bet) {
            await E.sendEco(conn, from, msg, E.box('Uso Incorrecto', [
                '📌 Uso: `' + usedPrefix + 'duelo @usuario <cantidad>`',
                '💡 El rival acepta con `' + usedPrefix + 'aceptar` o rechaza con `' + usedPrefix + 'rechazar`.'
            ]))
            break
        }
        if (targetKey === senderKey || await isTargetBot(targetKey)) {
            await E.sendEco(conn, from, msg, E.box('Duelo Inválido', [
                '❌ No puedes retarte a ti mismo ni al bot.'
            ]))
            break
        }
        const targetEco = E.getEco(targetKey)
        const tm = E.mentionOf(targetKey)
        if (!targetEco) {
            await E.sendEco(conn, from, msg, E.buildNotRegisteredText(usedPrefix, false, tm.tag), [tm.jid])
            break
        }
        if (bet > eco.wallet) {
            await E.sendEco(conn, from, msg, E.box('Saldo Insuficiente', [
                '❌ No tienes *' + E.formatZeni(bet) + '* en tu cartera para apostar.'
            ]))
            break
        }
        if (bet > targetEco.wallet) {
            await E.sendEco(conn, from, msg, E.box('Rival Sin Saldo', [
                '❌ ' + tm.tag + ' no tiene *' + E.formatZeni(bet) + '* en su cartera.'
            ]), [tm.jid])
            break
        }
        E.createDuel(from, senderKey, targetKey, bet)
        await E.sendEco(conn, from, msg, E.box('Desafío de Duelo ⚔️', [
            '⚡ *Retador:* ' + selfMention.tag,
            '🎯 *Rival:* ' + tm.tag,
            '💰 *Apuesta:* ' + E.formatZeni(bet),
            '⏳ *Expira en:* 3 minutos'
        ], tm.tag + ' usa `' + usedPrefix + 'aceptar` o `' + usedPrefix + 'rechazar`.'), [selfMention.jid, tm.jid])
        break
    }

    if (command === 'aceptar') {
        const duel = E.getPendingDuel(from, senderKey)
        if (!duel) {
            await E.sendEco(conn, from, msg, E.box('Sin Duelos Pendientes', [
                '⚠️ ' + selfMention.tag + ', no tienes ningún duelo pendiente en este chat.'
            ]), [selfMention.jid])
            break
        }
        E.deletePendingDuel(from, senderKey)
        const challengerEco = E.getEco(duel.challenger)
        const cm = E.mentionOf(duel.challenger)
        if (!challengerEco || challengerEco.wallet < duel.bet || eco.wallet < duel.bet) {
            await E.sendEco(conn, from, msg, E.box('Duelo Cancelado', [
                '❌ Uno de los jugadores ya no tiene *' + E.formatZeni(duel.bet) + '* en su cartera.'
            ]), [cm.jid, selfMention.jid])
            break
        }
        const pChallenger = E.randInt(1, 100) + Math.min(15, Math.floor(challengerEco.level / 7)) + (E.hasItem(challengerEco, 'yoyo') ? 8 : 0)
        const pTarget = E.randInt(1, 100) + Math.min(15, Math.floor(eco.level / 7)) + (E.hasItem(eco, 'yoyo') ? 8 : 0)
        const challengerWins = pChallenger >= pTarget
        const winnerKey = challengerWins ? duel.challenger : senderKey
        const loserKey = challengerWins ? senderKey : duel.challenger
        const winnerEco = challengerWins ? challengerEco : eco
        const loserEco = challengerWins ? eco : challengerEco
        const wm = E.mentionOf(winnerKey)
        const lm = E.mentionOf(loserKey)
        loserEco.wallet = Math.max(0, loserEco.wallet - duel.bet)
        winnerEco.wallet += duel.bet
        winnerEco.wins += 1
        loserEco.losses += 1
        E.addXp(winnerEco, 60)
        E.addXp(loserEco, 20)
        E.syncCoin(winnerKey)
        E.syncCoin(loserKey)
        E.saveDb()
        await E.sendEco(conn, from, msg, E.box('Resultado del Duelo ⚔️', [
            '⚡ ' + cm.tag + ' (' + pChallenger + ' pts) vs ' + selfMention.tag + ' (' + pTarget + ' pts)',
            '🏆 *Ganador:* ' + wm.tag,
            '💀 *Derrotado:* ' + lm.tag,
            '💰 *Botín:* +' + E.formatZeni(duel.bet)
        ]), [cm.jid, selfMention.jid])
        break
    }

    if (command === 'rechazar') {
        const duel = E.getPendingDuel(from, senderKey)
        if (!duel) {
            await E.sendEco(conn, from, msg, E.box('Sin Duelos Pendientes', [
                '⚠️ ' + selfMention.tag + ', no tienes ningún duelo pendiente para rechazar.'
            ]), [selfMention.jid])
            break
        }
        E.deletePendingDuel(from, senderKey)
        const cm = E.mentionOf(duel.challenger)
        await E.sendEco(conn, from, msg, E.box('Duelo Rechazado', [
            '🚫 ' + selfMention.tag + ' rechazó el duelo de ' + cm.tag + '.'
        ]), [selfMention.jid, cm.jid])
        break
    }

    if (command === 'tienda') {
        const lines = []
        for (const item of E.SHOP_ITEMS) {
            const tag = item.type === 'permanent' ? 'Permanente' : 'Consumible'
            lines.push('*' + item.id + '.* ' + item.emoji + ' *' + item.name + '* (`' + item.slug + '`) — *' + E.formatZeni(item.price) + '*')
            lines.push('   ↳ ' + item.desc + ' _(' + tag + ')_')
        }
        await E.sendEco(conn, from, msg, E.box('Tienda 𝓚𝓲𝓵𝓵𝓾𝓪', lines, 'Compra con `' + usedPrefix + 'comprar <id o nombre> [cantidad]`'))
        break
    }

    if (command === 'comprar') {
        if (!args.length) {
            await E.sendEco(conn, from, msg, E.box('Uso Incorrecto', [
                '📌 Uso: `' + usedPrefix + 'comprar <id o nombre> [cantidad]`',
                '🛒 Mira los objetos con `' + usedPrefix + 'tienda`.'
            ]))
            break
        }
        let qty = 1
        const queryParts = [...args]
        if (queryParts.length >= 2 && /^\d+$/.test(queryParts[queryParts.length - 1])) {
            const parsedQty = Number(queryParts.pop())
            if (!Number.isSafeInteger(parsedQty) || parsedQty < 1 || parsedQty > 50) {
                await E.sendEco(conn, from, msg, E.box('Cantidad Inválida', [
                    '❌ La cantidad debe estar entre *1* y *50*.'
                ]))
                break
            }
            qty = parsedQty
        }
        const item = E.findShopItem(queryParts.join(' '))
        if (!item) {
            await E.sendEco(conn, from, msg, E.box('Objeto No Encontrado', [
                '❌ Ese objeto no existe en la tienda.',
                '🛒 Usa `' + usedPrefix + 'tienda` para ver el catálogo.'
            ]))
            break
        }
        if (item.type === 'permanent') {
            if (E.hasItem(eco, item.slug)) {
                await E.sendEco(conn, from, msg, E.box('Ya Lo Tienes', [
                    '✅ Ya posees ' + item.emoji + ' *' + item.name + '*.'
                ]))
                break
            }
            qty = 1
        }
        const totalCost = item.price * qty
        if (totalCost > eco.wallet) {
            await E.sendEco(conn, from, msg, E.box('Saldo Insuficiente', [
                '❌ Necesitas *' + E.formatZeni(totalCost) + '* en tu cartera.',
                '⚡ *Cartera actual:* ' + E.formatZeni(eco.wallet)
            ]))
            break
        }
        eco.wallet -= totalCost
        eco.inventory[item.slug] = (Number(eco.inventory[item.slug]) || 0) + qty
        E.syncCoin(senderKey)
        E.saveDb()
        await E.sendEco(conn, from, msg, E.box('Compra Exitosa', [
            '👤 *Comprador:* ' + selfMention.tag,
            '🛒 *Objeto:* ' + item.emoji + ' *' + item.name + '* x' + qty,
            '💸 *Pagado:* ' + E.formatZeni(totalCost),
            '⚡ *Cartera:* ' + E.formatZeni(eco.wallet)
        ], item.type === 'consumable' ? 'Actívalo con `' + usedPrefix + 'usar ' + item.slug + '`' : 'Bono permanente activado.'), [selfMention.jid])
        break
    }

    if (command === 'inventario') {
        const rawTarget = await E.extractTargetJid(conn, from, msg, args, true)
        const targetKey = rawTarget ? E.findUserKey(rawTarget) : senderKey
        const targetEco = targetKey === senderKey ? eco : E.getEco(targetKey)
        const tm = E.mentionOf(targetKey)
        if (!targetEco) {
            await E.sendEco(conn, from, msg, E.buildNotRegisteredText(usedPrefix, false, tm.tag), [tm.jid])
            break
        }
        const lines = ['👤 *Usuario:* ' + tm.tag, '']
        let any = false
        for (const item of E.SHOP_ITEMS) {
            const count = Number(targetEco.inventory?.[item.slug]) || 0
            if (count > 0) {
                any = true
                lines.push(item.emoji + ' *' + item.name + '* (`' + item.slug + '`) × *' + count + '*')
            }
        }
        if (!any) lines.push('🎒 Inventario vacío. Visita `' + usedPrefix + 'tienda`.')
        const buffs = E.activeBuffsList(targetEco)
        if (buffs.length) {
            lines.push('')
            lines.push('✨ *Buffs activos:* ' + buffs.join(' · '))
        }
        await E.sendEco(conn, from, msg, E.box('Inventario 𝓚𝓲𝓵𝓵𝓾𝓪', lines), [tm.jid])
        break
    }

    if (command === 'usar') {
        const item = E.findShopItem(text)
        if (!item) {
            await E.sendEco(conn, from, msg, E.box('Uso Incorrecto', [
                '📌 Uso: `' + usedPrefix + 'usar <objeto>`',
                '💡 Consumibles: `escudo`, `suerte`, `xp`, `caja`.'
            ]))
            break
        }
        if (item.type !== 'consumable') {
            await E.sendEco(conn, from, msg, E.box('Objeto Permanente', [
                '⚡ ' + item.emoji + ' *' + item.name + '* ya funciona de forma pasiva mientras esté en tu inventario.'
            ]))
            break
        }
        const count = Number(eco.inventory?.[item.slug]) || 0
        if (count < 1) {
            await E.sendEco(conn, from, msg, E.box('Sin Existencias', [
                '❌ No tienes ' + item.emoji + ' *' + item.name + '* en tu inventario.',
                '🛒 Cómpralo en `' + usedPrefix + 'tienda`.'
            ]))
            break
        }
        eco.inventory[item.slug] = count - 1
        if (eco.inventory[item.slug] <= 0) delete eco.inventory[item.slug]
        const now = Date.now()
        const lines = ['👤 *Usuario:* ' + selfMention.tag]
        if (item.slug === 'escudo') {
            eco.buffs.shieldUntil = Math.max(now, Number(eco.buffs.shieldUntil) || 0) + 24 * 60 * 60 * 1000
            lines.push('🛡️ *Escudo Zoldyck* activado por *24 horas*.')
        } else if (item.slug === 'suerte') {
            eco.buffs.luckUntil = Math.max(now, Number(eco.buffs.luckUntil) || 0) + 30 * 60 * 1000
            lines.push('🍀 *Amuleto de Suerte* activado por *30 minutos*.')
        } else if (item.slug === 'xp') {
            eco.buffs.xpUntil = Math.max(now, Number(eco.buffs.xpUntil) || 0) + 60 * 60 * 1000
            lines.push('⚡ *Multiplicador XP x2* activado por *1 hora*.')
        } else if (item.slug === 'caja') {
            const roll = Math.random()
            if (roll < 0.55) {
                const prize = E.randInt(1200, 4500)
                eco.wallet += prize
                lines.push('🎁 Abriste la *Caja Misteriosa* y ganaste *+' + E.formatZeni(prize) + '*!')
            } else if (roll < 0.85) {
                const xpRes = E.addXp(eco, E.randInt(220, 450))
                lines.push('🎁 Abriste la *Caja Misteriosa* y ganaste *+' + xpRes.gained + ' XP*!')
                if (xpRes.leveledUp) lines.push('🎉 *¡Subiste al nivel ' + xpRes.newLevel + '!*')
            } else {
                const bonusItem = E.pickRandom(['escudo', 'suerte', 'xp'])
                const meta = E.SHOP_ITEMS.find(x => x.slug === bonusItem)
                eco.inventory[bonusItem] = (Number(eco.inventory[bonusItem]) || 0) + 1
                lines.push('🎁 Abriste la *Caja Misteriosa* y obtuviste ' + meta.emoji + ' *' + meta.name + '*!')
            }
        }
        E.syncCoin(senderKey)
        E.saveDb()
        await E.sendEco(conn, from, msg, E.box('Objeto Usado', lines), [selfMention.jid])
        break
    }

    if (command === 'top') {
        const list = E.getLeaderboard(10)
        const medals = ['🥇', '🥈', '🥉']
        const mentions = []
        const lines = []
        if (!list.length) {
            lines.push('Todavía no hay usuarios registrados.')
        } else {
            list.forEach((row, idx) => {
                const m = E.mentionOf(row.jid)
                mentions.push(m.jid)
                const prefix = medals[idx] || (idx + 1) + '.'
                lines.push(prefix + ' ' + m.tag + ' — *' + E.formatZeni(row.total) + '* | Nv. ' + row.level + ' ' + row.rank)
            })
        }
        await E.sendEco(conn, from, msg, E.box('Top 𝓚𝓲𝓵𝓵𝓾𝓪', lines), mentions)
        break
    }

    break
}
