export async function handleGroupParticipants(conn, update) {
    try {
        const { id, participants, action } = update
        if (!id || !participants?.length) return

        if (typeof global.isPrimaryBotForGroup === 'function') {
            const allowed = await global.isPrimaryBotForGroup(conn, id)
            if (!allowed) return
        }

        const chat = global.db?.data?.chats?.[id] || {}
        if (action === 'add' && !chat.welcome) return
        if (action === 'remove' && !chat.bye) return

        let metadata
        try {
            metadata = await conn.groupMetadata(id)
        } catch {
            metadata = { subject: 'Grupo', participants: [] }
        }

        const groupName = metadata.subject || 'Grupo'

        const participantIds = new Set(
            (metadata.participants || []).map(p => (typeof p === 'string' ? p : p.id))
        )

        const affectedJids = []
        for (const user of participants) {
            const jid = typeof user === 'string' ? user : (user.id || user.jid || '')
            if (!jid) continue
            affectedJids.push(jid)

            if (action === 'add') {
                participantIds.add(jid)
            } else if (action === 'remove') {
                participantIds.delete(jid)
            }
        }

        if (!affectedJids.length) return

        const memberCount = participantIds.size
        const mentionsText = affectedJids.map(j => `@${j.split('@')[0]}`).join(', ')

        const prefix = conn.isSocket
            ? (conn.prefix || '.')
            : (Array.isArray(global.prefix) ? global.prefix[0] : (global.prefix || '.'))

        const now = new Date()
        const day = String(now.getDate()).padStart(2, '0')
        const month = String(now.getMonth() + 1).padStart(2, '0')
        const fecha = `${day}/${month}`

        const defaultImage = 'https://cdn.ryuzei.xyz/files/ut77qjd.jpeg'

        let ppUrl
        try {
            ppUrl = await conn.profilePictureUrl(affectedJids[0], 'image')
        } catch {
            try {
                ppUrl = await conn.profilePictureUrl(id, 'image')
            } catch {
                ppUrl = defaultImage
            }
        }

        const contextInfo = {
            forwardingScore: 1,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
                newsletterJid: '120363422673025255@newsletter',
                newsletterName: '✐ 𝐎𝐟𝐢𝐜𝐢𝐚𝐥 𝚔𝚒𝚕𝚒-𝐀𝐢 🌩️',
                serverMessageId: 100
            }
        }

        if (action === 'add') {
            const defaultPhrase = affectedJids.length > 1
                ? `*Son los miembros número ${memberCount} en el grupo. No olvides pasarte por el menú con el prefijo* \`${prefix}menu\` *para descubrir todo lo que el bot puede hacer por ti.*`
                : `*Eres el miembro número ${memberCount} en entrar al grupo. No olvides pasarte por el menú con el prefijo* \`${prefix}menu\` *para descubrir todo lo que el bot puede hacer por ti.*`

            const customPhrase = chat.sWelcome
                ? chat.sWelcome
                    .replace(/@user/gi, mentionsText)
                    .replace(/@group/gi, groupName)
                    .replace(/@count/gi, memberCount)
                : defaultPhrase

            const welcomeText = `˚.⋆ֹ　 ꒰  \`𝐁𝐈𝐄𝐍𝐕𝐄𝐍𝐈𝐃𝐎\` ꒱
> *_✐ Gracias por unirte al grupo, disfruta tu estadía._*
*ര* *Miembro N°* » \`${memberCount}\`
*ര* *Usuario${affectedJids.length > 1 ? 's' : ''}* » ${mentionsText}
*ര* *Fecha* » ${fecha}
*ര* *Grupo* » ${groupName}

> ${customPhrase}`

            await conn.sendMessage(id, {
                image: { url: ppUrl },
                caption: welcomeText,
                mentions: affectedJids,
                contextInfo
            })
        } else if (action === 'remove') {
            const defaultPhrase = `*Ahora somos ${memberCount} miembros en el grupo.*`

            const customPhrase = chat.sBye
                ? chat.sBye
                    .replace(/@user/gi, mentionsText)
                    .replace(/@group/gi, groupName)
                    .replace(/@count/gi, memberCount)
                : defaultPhrase

            const byeText = `˚.⋆ֹ　 ꒰  \`𝐃𝐄𝐒𝐏𝐄𝐃𝐈𝐃𝐀\` ꒱
> *_✐ Gracias por haber sido parte del grupo, te deseamos lo mejor._*
*ര* *Miembros* » \`${memberCount}\`
*ര* *Usuario${affectedJids.length > 1 ? 's' : ''}* » ${mentionsText}
*ര* *Fecha* » ${fecha}
*ര* *Grupo* » ${groupName}

> ${customPhrase}`

            await conn.sendMessage(id, {
                image: { url: ppUrl },
                caption: byeText,
                mentions: affectedJids,
                contextInfo
            })
        }
    } catch (err) {
        console.error('Error en handleGroupParticipants:', err)
    }
}