export async function handleGroupParticipants(conn, update) {
    try {
        const { id, participants, action } = update
        if (!id || !participants?.length) return

        const chat = global.db?.data?.chats?.[id] || {}
        if (action === 'add' && chat.welcome === false) return
        if (action === 'remove' && chat.bye === false) return

        let metadata
        try {
            metadata = await conn.groupMetadata(id)
        } catch {
            metadata = { subject: 'Grupo', participants: [] }
        }

        const groupName = metadata.subject || 'Grupo'
        const memberCount = metadata.participants?.length || 1

        const prefix = conn.isSocket
            ? (conn.prefix || '.')
            : (Array.isArray(global.prefix) ? global.prefix[0] : (global.prefix || '.'))

        const now = new Date()
        const day = String(now.getDate()).padStart(2, '0')
        const month = String(now.getMonth() + 1).padStart(2, '0')
        const fecha = `${day}/${month}`

        const defaultImage = 'https://cdn.ryuzei.xyz/files/ut77qjd.jpeg'

        for (const user of participants) {
            const jid = typeof user === 'string' ? user : (user.id || user.jid || '')
            if (!jid) continue

            const userNumber = jid.split('@')[0]

            let ppUrl
            try {
                ppUrl = await conn.profilePictureUrl(jid, 'image')
            } catch {
                try {
                    ppUrl = await conn.profilePictureUrl(id, 'image')
                } catch {
                    ppUrl = defaultImage
                }
            }

            if (action === 'add') {
                const welcomeText = `˚.⋆ֹ　 ꒰ 🎉 \`𝐁𝐈𝐄𝐍𝐕𝐄𝐍𝐈𝐃𝐎\` ꒱
> *_✐ Gracias por unirte al grupo, disfruta tu estadía._*
*ര 🎉* *Miembro N°* » \`${memberCount}\`
*ര 🎉* *Usuario* » @${userNumber}
*ര 🎉* *Fecha* » ${fecha}
*ര 🎉* *Grupo* » ${groupName}

> *Eres el miembro número ${memberCount} en entrar al grupo. No olvides pasarte por el menú con el prefijo* \`${prefix}menu\` *para descubrir todo lo que el bot puede hacer por ti.*`

                await conn.sendMessage(id, {
                    image: { url: ppUrl },
                    caption: welcomeText,
                    mentions: [jid]
                })
            } else if (action === 'remove') {
                const byeText = `˚.⋆ֹ　 ꒰ 👋 \`𝐃𝐄𝐒𝐏𝐄𝐃𝐈𝐃𝐀\` ꒱
> *_✐ Gracias por haber sido parte del grupo, te deseamos lo mejor._*
*ര 👋* *Miembros* » \`${memberCount}\`
*ര 👋* *Usuario* » @${userNumber}
*ര 👋* *Fecha* » ${fecha}
*ര 👋* *Grupo* » ${groupName}

> *Ahora somos ${memberCount} miembros en el grupo.*`

                await conn.sendMessage(id, {
                    image: { url: ppUrl },
                    caption: byeText,
                    mentions: [jid]
                })
            }
        }
    } catch (err) {
        console.error('Error en handleGroupParticipants:', err)
    }
}
