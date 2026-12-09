import { jidDecode } from '@whiskeysockets/baileys'

const groupMetadataCache = new Map()
const lidCache = new Map()
const metadataTTL = 5 * 60 * 1000 // 5 minutos

// ============================================
// DECODIFICAR JID
// ============================================
export function decodeJid(jid) {
    if (!jid) return jid
    if (/:\d+@/gi.test(jid)) {
        const decode = jidDecode(jid) || {}
        return (decode.user && decode.server && decode.user + '@' + decode.server) || jid
    }
    return jid
}

// ============================================
// NORMALIZAR NÚMERO A JID
// ============================================
function normalizeToJid(phone) {
    if (!phone) return null
    const base = typeof phone === 'number' ? phone.toString() : phone.replace(/\D/g, '')
    return base ? `${base}@s.whatsapp.net` : null
}

// ============================================
// RESOLVER LID A JID REAL
// ============================================
export async function resolveLidToRealJid(lid, client, groupChatId) {
    const input = lid?.toString().trim()
    if (!input || !input.includes('@lid')) return decodeJid(input)
    
    // Verificar caché
    if (lidCache.has(input)) return lidCache.get(input)
    
    // Si no es grupo, devolver input decodificado
    if (!groupChatId?.endsWith('@g.us')) return decodeJid(input)

    // Obtener metadatos del grupo (con caché)
    let cached = groupMetadataCache.get(groupChatId)
    if (!cached || (Date.now() - cached.timestamp > metadataTTL)) {
        try {
            const metadata = await client.groupMetadata(groupChatId)
            cached = { metadata, timestamp: Date.now() }
            groupMetadataCache.set(groupChatId, cached)
        } catch {
            return decodeJid(input)
        }
    }

    // Buscar participante por id o lid
    const participant = cached.metadata.participants.find(p => 
        p.id === input || p.lid === input
    )
    
    if (participant) {
        // Obtener el JID real
        let realJid = participant.id
        
        // Si tiene formato con :, limpiarlo
        if (realJid.includes(':')) {
            realJid = realJid.split(':')[0] + '@s.whatsapp.net'
        }
        
        // Intentar obtener por número de teléfono si está disponible
        if (participant.phoneNumber) {
            const phoneJid = normalizeToJid(participant.phoneNumber)
            if (phoneJid) realJid = phoneJid
        }
        
        lidCache.set(input, realJid)
        return realJid
    }
    
    return decodeJid(input)
}

// ============================================
// PROCESAR MENSAJE (smsg)
// ============================================
export async function smsg(conn, m) {
    if (!m) return m
    
    // Procesar key del mensaje
    if (m.key) {
        m.id = m.key.id
        m.chat = decodeJid(m.key.remoteJid)
        m.fromMe = m.key.fromMe
        m.isGroup = m.chat.endsWith('@g.us')
        
        // Obtener sender
        const participant = m.key.participant || m.key.remoteJid
        m.sender = decodeJid(m.fromMe ? conn.user.id : participant)

        // Resolver LID si es necesario
        if (m.sender.includes('@lid') && m.isGroup) {
            m.sender = await resolveLidToRealJid(m.sender, conn, m.chat)
        }
    }

    // Procesar contenido del mensaje
    if (m.message) {
        m.mtype = Object.keys(m.message)[0]
        
        // Manejar viewOnceMessage
        if (m.mtype === 'viewOnceMessageV2') {
            const viewOnceContent = m.message[m.mtype].message
            m.mtype = Object.keys(viewOnceContent)[0]
            m.msg = viewOnceContent[m.mtype]
        } else {
            m.msg = m.message[m.mtype]
        }
        
        // Extraer body del mensaje
        m.body = m.message.conversation || 
                 m.msg?.caption || 
                 m.msg?.text || 
                 (m.mtype === 'listResponseMessage' && m.msg?.singleSelectReply?.selectedRowId) ||
                 (m.mtype === 'templateButtonReplyMessage' && m.msg?.selectedId) ||
                 (m.mtype === 'buttonsResponseMessage' && m.msg?.selectedButtonId) ||
                 m.text || 
                 ''
        
        // Obtener menciones
        m.mentionedJid = m.msg?.contextInfo?.mentionedJid || []

        // Procesar mensaje citado
        if (m.msg?.contextInfo?.quotedMessage) {
            m.quoted = m.msg.contextInfo.quotedMessage
            const quotedType = Object.keys(m.quoted)[0]
            m.quoted = m.quoted[quotedType]
            m.quoted.sender = decodeJid(m.msg.contextInfo.participant)
            
            // Resolver LID del mensaje citado
            if (m.quoted.sender.includes('@lid') && m.isGroup) {
                m.quoted.sender = await resolveLidToRealJid(m.quoted.sender, conn, m.chat)
            }
        }
    }
    
    // Función reply
    m.reply = (text, options = {}) => conn.sendMessage(m.chat, { text }, { quoted: m, ...options })
    
    return m
}