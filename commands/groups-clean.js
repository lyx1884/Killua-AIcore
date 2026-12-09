// category: grupos
case 'clean': {
    const desc = 'Elimina miembros inactivos'

    // Función checkAdmin local
    const checkAdmin = async (conn, groupId, userId) => {
        try {
            const groupMetadata = await conn.groupMetadata(groupId)
            const participant = groupMetadata.participants.find(p => p.id === userId)
            return {
                isUserAdmin: participant?.admin === 'admin' || participant?.admin === 'superadmin',
                isBotAdmin: groupMetadata.participants.find(p => p.id === conn.user.id)?.admin !== null
            }
        } catch {
            return { isUserAdmin: false, isBotAdmin: false }
        }
    }

    if (!isGroup) return reply('✳️ *Este comando solo funciona en* \`grupos\`')

    const { isUserAdmin, isBotAdmin } = await checkAdmin(conn, from, sender)
    if (!isUserAdmin) return reply('> 👑 Solo \`administradores\` pueden usar este comando')
    if (!isBotAdmin) return reply('*⚠️ Necesito ser admin para usar este comando*')

    await conn.sendMessage(from, { react: { text: '🔍', key: msg.key } })
    await reply('⏳ *Buscando miembros inactivos...*')

    const metadata = await conn.groupMetadata(from)
    const participants = metadata.participants

    let eliminados = 0
    const dosDias = 2 * 24 * 60 * 60 * 1000 // 2 días en milisegundos
    const ahora = Date.now()

    for (const p of participants) {
        if (p.admin !== null) continue

        try {
            // Verificar última interacción (esto requiere que tengas un registro)
            let inactivo = true
            
            if (global.db.data?.users?.[p.id]?.lastSeen) {
                const ultimaVez = global.db.data.users[p.id].lastSeen
                if (ahora - ultimaVez < dosDias) {
                    inactivo = false
                }
            }

            if (inactivo) {
                await conn.sendMessage(from, { react: { text: '⏳', key: msg.key } })
                await conn.groupParticipantsUpdate(from, [p.id], 'remove')
                eliminados++
                await new Promise(resolve => setTimeout(resolve, 1000))
            }
        } catch (e) {}
    }

    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })
    await reply(`> ✅ *${eliminados} miembros inactivos eliminados*`)
    break
}