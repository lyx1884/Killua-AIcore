/*
 # ------------√ ×------------
    # Sockets System
    # Creador: Xrljosedv Solo Para Killua-Wa
 # ------------√ ×------------
*/

import { attachGroupMetadataCache } from './group-metadata-cache.js'
import {
    makeWASocket,
    useMultiFileAuthState,
    fetchLatestWaWebVersion,
    DisconnectReason,
    makeCacheableSignalKeyStore,
    jidNormalizedUser
} from '@whiskeysockets/baileys'
import P from 'pino'
import chalk from 'chalk'
import { Boom } from '@hapi/boom'
import fs from 'fs'
import { join } from 'path'
import NodeCache from 'node-cache'

const codigosActivos = new Map()
const socketsEnConexion = new Set()
const reconexionesActivas = new Map()

function normalizeBotNumber(jid) {
    if (!jid) return ''
    try {
        return jidNormalizedUser(jid).split('@')[0]
    } catch {
        return String(jid).split('@')[0].split(':')[0]
    }
}

const subbotSessions = new Map()
const subbotEvents = []
const subbotManualStops = new Set()
let subbotEventSeq = 0
const MAX_SUBBOT_SESSIONS = 50
const MAX_SUBBOT_EVENTS = 100

function describeDisconnectReason(reason) {
    switch (reason) {
        case DisconnectReason.loggedOut:
        case 401:
            return 'Sesión cerrada'
        case DisconnectReason.connectionReplaced:
            return 'Reemplazada por otra sesión'
        case DisconnectReason.restartRequired:
            return 'Reinicio requerido'
        case DisconnectReason.timedOut:
        case 408:
            return 'Conexión perdida'
        case DisconnectReason.badSession:
            return 'Sesión inválida'
        case DisconnectReason.forbidden:
            return 'Acceso denegado por WhatsApp'
        case DisconnectReason.multideviceMismatch:
            return 'Conflicto de multidispositivo'
        case DisconnectReason.unavailableService:
            return 'Servicio de WhatsApp no disponible'
        case 428:
            return 'Conexión cerrada'
        case 500:
            return 'Error interno de WhatsApp'
        default:
            return reason ? 'Desconectado (código ' + reason + ')' : 'Conexión perdida'
    }
}

function getSessionRecord(phoneNumber) {
    const id = String(phoneNumber || '').replace(/\D/g, '')
    if (!id) return null
    let rec = subbotSessions.get(id)
    if (!rec) {
        rec = { id, phoneNumber: id, name: null, status: 'connecting', connectedAt: null, disconnectedAt: null, disconnectReason: null, lastSeenAt: Date.now(), updatedAt: Date.now(), sock: null }
        subbotSessions.set(id, rec)
    }
    return rec
}

function pruneSessions() {
    if (subbotSessions.size <= MAX_SUBBOT_SESSIONS) return
    const removable = [...subbotSessions.values()].filter(r => r.status === 'disconnected').sort((a, b) => a.updatedAt - b.updatedAt)
    while (subbotSessions.size > MAX_SUBBOT_SESSIONS && removable.length) {
        subbotSessions.delete(removable.shift().id)
    }
    if (subbotSessions.size > MAX_SUBBOT_SESSIONS) {
        const rest = [...subbotSessions.values()].sort((a, b) => a.updatedAt - b.updatedAt)
        while (subbotSessions.size > MAX_SUBBOT_SESSIONS && rest.length) subbotSessions.delete(rest.shift().id)
    }
}

function pushSessionEvent(rec, type, reason) {
    subbotEventSeq++
    subbotEvents.unshift({ id: 'evt-' + subbotEventSeq, phoneNumber: rec.phoneNumber, name: rec.name, type, reason: reason || null, timestamp: Date.now() })
    if (subbotEvents.length > MAX_SUBBOT_EVENTS) subbotEvents.length = MAX_SUBBOT_EVENTS
}

function markSessionConnecting(phoneNumber, sock) {
    const rec = getSessionRecord(phoneNumber)
    if (!rec) return
    if (sock) rec.sock = sock
    rec.updatedAt = Date.now()
    if (rec.status !== 'connecting') {
        rec.status = 'connecting'
        pushSessionEvent(rec, 'connecting', null)
    }
    pruneSessions()
}

function markSessionConnected(phoneNumber, sock) {
    const rec = getSessionRecord(phoneNumber)
    if (!rec) return
    const now = Date.now()
    rec.sock = sock || rec.sock
    rec.name = sock?.user?.name || sock?.user?.verifiedName || rec.name || null
    rec.status = 'connected'
    rec.connectedAt = now
    rec.lastSeenAt = now
    rec.updatedAt = now
    rec.disconnectedAt = null
    rec.disconnectReason = null
    pushSessionEvent(rec, 'connected', null)
}

function markSessionDisconnected(phoneNumber, reasonText) {
    const rec = getSessionRecord(phoneNumber)
    if (!rec) return
    const now = Date.now()
    rec.status = 'disconnected'
    rec.disconnectedAt = now
    rec.disconnectReason = reasonText
    rec.updatedAt = now
    rec.sock = null
    pushSessionEvent(rec, 'disconnected', reasonText)
}

function getSubbotSessionsSnapshot() {
    const order = { connected: 0, connecting: 1, disconnected: 2 }
    const sessions = [...subbotSessions.values()].map(r => ({
        id: r.id,
        phoneNumber: r.phoneNumber,
        name: r.name,
        status: r.status,
        connectedAt: r.connectedAt,
        disconnectedAt: r.disconnectedAt,
        disconnectReason: r.disconnectReason,
        lastSeenAt: r.lastSeenAt
    })).sort((a, b) => (order[a.status] - order[b.status]) || ((b.lastSeenAt || 0) - (a.lastSeenAt || 0)))
    const summary = { connected: 0, connecting: 0, disconnected: 0, total: sessions.length }
    for (const s of sessions) if (summary[s.status] !== undefined) summary[s.status]++
    return { summary, sessions, events: subbotEvents.map(e => ({ ...e })) }
}

async function disconnectSubbotSession(phoneNumber) {
    const id = String(phoneNumber || '').replace(/\D/g, '')
    if (!id) return { ok: false, disconnected: false, error: 'Número inválido.' }
    if (!global.conns) global.conns = []
    const rec = subbotSessions.get(id)
    const sock = global.conns.find(c => normalizeBotNumber(c?.user?.id) === id) || rec?.sock || null
    if (!sock) {
        return { ok: true, disconnected: false, phoneNumber: id }
    }
    subbotManualStops.add(id)
    if (reconexionesActivas.has(id)) {
        clearTimeout(reconexionesActivas.get(id))
        reconexionesActivas.delete(id)
    }
    try {
        if (typeof sock.end === 'function') sock.end(undefined)
        else sock.ws?.close?.()
    } catch {}
    sock.isConnected = false
    global.conns = global.conns.filter(c => c !== sock && normalizeBotNumber(c?.user?.id) !== id)
    socketsEnConexion.delete(id)
    markSessionDisconnected(id, 'Desconectado desde el panel')
    return { ok: true, disconnected: true, phoneNumber: id }
}

function setupSocketEvents(sock, authFolder, phoneNumber, msg, conn, processMessageFn) {
    attachGroupMetadataCache(sock)
    const cleanNumber = phoneNumber.replace(/\D/g, '')

    sock.isSocket = true
    sock.isSubBot = true
    sock.isConnected = true
    sock.prefix = '#'
    sock.stoppedGroups = []
    sock.globalStopped = false
    sock.public = true

    const prefixPath = join(authFolder, 'prefix.json')
    if (fs.existsSync(prefixPath)) {
        try {
            const prefixData = JSON.parse(fs.readFileSync(prefixPath, 'utf-8'))
            sock.prefix = prefixData.prefix || '#'
        } catch {}
    }

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect } = update
        if (connection === 'open') {
            console.log(chalk.blue(`[ SOCKET ] Conexión exitosa: ${cleanNumber}`))
            subbotManualStops.delete(cleanNumber)
            markSessionConnected(cleanNumber, sock)
            sock.isConnected = true
            sock.uptime = Date.now()

            const sockNum = normalizeBotNumber(sock.user?.id)
            const yaExiste = global.conns.some(c => normalizeBotNumber(c.user?.id) === sockNum)
            if (!yaExiste) {
                global.conns.push(sock)
            }

            if (reconexionesActivas.has(cleanNumber)) {
                clearTimeout(reconexionesActivas.get(cleanNumber))
                reconexionesActivas.delete(cleanNumber)
            }

            if (conn) {
                try {
                    const targetJid = `${cleanNumber}@s.whatsapp.net`
                    await conn.sendMessage(targetJid, {
                        text: `📍 *Conexión Exitosa Ya Eres* \`Sockets\`\n> *Número*: wa.me/${cleanNumber}\n> _Tu Prefijo Es_: \`${sock.prefix}\``
                    })
                } catch {}
            }
            socketsEnConexion.delete(cleanNumber)
        }

        if (connection === 'close') {
            const reason = new Boom(lastDisconnect?.error)?.output?.statusCode
            console.log(chalk.yellow(`[ SOCKET ] Cerrado para ${cleanNumber}, razón: ${reason}`))

            sock.isConnected = false
            socketsEnConexion.delete(cleanNumber)
            if (subbotManualStops.has(cleanNumber)) {
                subbotManualStops.delete(cleanNumber)
                if (reconexionesActivas.has(cleanNumber)) {
                    clearTimeout(reconexionesActivas.get(cleanNumber))
                    reconexionesActivas.delete(cleanNumber)
                }
                return
            }
            markSessionDisconnected(cleanNumber, describeDisconnectReason(reason))
            const sockNum = normalizeBotNumber(sock.user?.id)
            global.conns = global.conns.filter(c => normalizeBotNumber(c.user?.id) !== sockNum)

            if (reason === DisconnectReason.loggedOut || reason === DisconnectReason.badSession || reason === 401 || reason === 403 || reason === 405) {
                console.log(chalk.red(`[ SOCKET ] Sesión inválida eliminada: ${cleanNumber}`))
                if (fs.existsSync(authFolder)) {
                    fs.rmSync(authFolder, { recursive: true, force: true })
                }
            } else {
                console.log(chalk.yellow(`[ SOCKET ] Programando reconexión para: ${cleanNumber}`))

                if (reconexionesActivas.has(cleanNumber)) {
                    clearTimeout(reconexionesActivas.get(cleanNumber))
                }

                markSessionConnecting(cleanNumber)
                const timeout = setTimeout(() => {
                    console.log(chalk.blue(`[ SOCKET ] Reintentando conexión: ${cleanNumber}`))
                    assistant_accessSocket({
                        phoneNumber: cleanNumber,
                        msg: null,
                        conn,
                        fromCommand: false,
                        processMessageFn: processMessageFn || global.processMessage
                    })
                    reconexionesActivas.delete(cleanNumber)
                }, 5000)

                reconexionesActivas.set(cleanNumber, timeout)
            }
        }
    })

    sock.ev.on('messages.upsert', async (chatUpdate) => {
        try {
            if (chatUpdate.type !== 'notify') return

            for (let message of chatUpdate.messages) {
                if (!message.message) continue
                if (message.key.remoteJid === 'status@broadcast') continue
                if (sock.globalStopped) continue

                const messageFrom = message.key.remoteJid
                if (!messageFrom) continue

                if (messageFrom.endsWith('@g.us')) {
                    if (sock.stoppedGroups && sock.stoppedGroups.includes(messageFrom)) {
                        continue
                    }
                }

                const msgId = `${message.key.remoteJid}-${message.key.id}`
                const handler = processMessageFn || global.processMessage

                if (handler) {
                    await handler(message, msgId, sock, sock.prefix)
                }
            }
        } catch (e) {
            console.error(chalk.red(`[SOCKET ERROR]`), e)
        }
    })

    sock.ev.on('group-participants.update', async (update) => {
        try {
            if (typeof global.handleGroupParticipants === 'function') {
                await global.handleGroupParticipants(sock, update)
            } else {
                console.error('[ SOCKET ] handleGroupParticipants no está disponible')
            }
        } catch (e) {
            console.error('[ SOCKET ] Error en group-participants:', e)
        }
    })
}

async function assistant_accessSocket(options) {
    let { phoneNumber, msg, conn, fromCommand = true, processMessageFn } = options
    const id = phoneNumber.replace(/\D/g, '')

    if (socketsEnConexion.has(id)) return null
    socketsEnConexion.add(id)
    subbotManualStops.delete(id)
    markSessionConnecting(id)

    let formattedNumber = id
    const authFolder = join(process.cwd(), 'Sockets-Sessions', id)
    if (!fs.existsSync(authFolder)) fs.mkdirSync(authFolder, { recursive: true })

    try {
        let version
        try {
            const waVer = await fetchLatestWaWebVersion()
            if (waVer?.version) version = waVer.version
        } catch {}

        const { state, saveCreds } = await useMultiFileAuthState(authFolder)
        const logger = P({ level: 'silent' })
        const msgRetryCounterCache = new NodeCache({ stdTTL: 0, checkperiod: 0 })
        const userDevicesCache = new NodeCache({ stdTTL: 0, checkperiod: 0 })

        const sock = makeWASocket({
            logger,
            auth: {
                creds: state.creds,
                keys: makeCacheableSignalKeyStore(state.keys, logger)
            },
            browser: ['Ubuntu', 'Chrome', '121.0.6167.160'],
            ...(version ? { version } : {}),
            msgRetryCounterCache,
            userDevicesCache,
            syncFullHistory: false,
            shouldSyncHistoryMessage: () => false,
            markOnlineOnConnect: true,
            generateHighQualityLinkPreview: true,
            connectTimeoutMs: 60000,
            keepAliveIntervalMs: 10000,
            defaultQueryTimeoutMs: 0,
            shouldIgnoreJid: () => false,
            patchMessageBeforeSending: (message) => message,
            emitOwnEvents: true,
            getMessage: async () => undefined
        })

        sock.ev.on('creds.update', saveCreds)
        markSessionConnecting(id, sock)

        if (!sock.authState.creds.registered && fromCommand) {
            return new Promise(async (resolve) => {
                let codeSent = false
                let timeoutId = setTimeout(() => {
                    if (!codeSent) {
                        socketsEnConexion.delete(id)
                        resolve(null)
                    }
                }, 60000)

                setTimeout(async () => {
                    if (codeSent) return
                    try {
                        let code = await sock.requestPairingCode(formattedNumber)
                        if (code) {
                            codeSent = true
                            clearTimeout(timeoutId)
                            setupSocketEvents(sock, authFolder, phoneNumber, msg, conn, processMessageFn)
                            resolve(code?.match(/.{1,4}/g)?.join('-') || code)
                        } else {
                            socketsEnConexion.delete(id)
                            resolve(null)
                        }
                    } catch {
                        socketsEnConexion.delete(id)
                        resolve(null)
                    }
                }, 3000)
            })
        } else {
            setupSocketEvents(sock, authFolder, phoneNumber, msg, conn, processMessageFn)
            socketsEnConexion.delete(id)
            return 'Conectado'
        }
    } catch {
        socketsEnConexion.delete(id)
        return null
    }
}

async function reconectarSockets(conn, processMessageFn) {
    const socketsDir = './Sockets-Sessions'
    if (fs.existsSync(socketsDir)) {
        const carpetas = fs.readdirSync(socketsDir)
        console.log(chalk.green(`\n[ SUB-BOTS ] Encontrados ${carpetas.length} sub-bots para reconectar.`))
        for (const carpeta of carpetas) {
            const credsPath = join(socketsDir, carpeta, 'creds.json')
            if (fs.existsSync(credsPath)) {
                console.log(chalk.cyan(`[ SUB-BOTS ] Iniciando reconexión para: ${carpeta}`))
                setTimeout(() => {
                    assistant_accessSocket({
                        phoneNumber: carpeta,
                        msg: null,
                        conn,
                        fromCommand: false,
                        processMessageFn
                    })
                }, 3000 * carpetas.indexOf(carpeta))
            }
        }
    } else {
        fs.mkdirSync(socketsDir, { recursive: true })
    }
}

const startSocket = async (msg, conn, phoneNumber, processMessageFn) => {
    const from = msg?.key?.remoteJid || conn.user.id
    const cleanNumber = phoneNumber.replace(/\D/g, '')

    if (!global.conns) global.conns = []

    global.conns = global.conns.filter(c => c && c.user)

    if (global.conns.length >= 15) {
        return await conn.sendMessage(from, { text: '*🍃 No hay espacios para registrar un* `Sockets.`' }, { quoted: msg })
    }

    if (global.conns.some(c => normalizeBotNumber(c.user?.id) === cleanNumber)) {
        return await conn.sendMessage(from, { text: `> 🌱 *Ya existe un* \`socket\` *para el número* ${cleanNumber}` }, { quoted: msg })
    }

    if (codigosActivos.has(cleanNumber)) {
        const codigoInfo = codigosActivos.get(cleanNumber)
        if (codigoInfo.expira > Date.now()) {
            return await conn.sendMessage(from, { text: `*📡 Código activo:* ${codigoInfo.codigo}` }, { quoted: msg })
        } else {
            codigosActivos.delete(cleanNumber)
        }
    }

    const instruccion = `*┏━━❏* \`𝐒𝐄𝐑-𝐒𝐔𝐁𝐁𝐎𝐓𝐒\`
┃
┃ *Activa Tu* \`SUB-BOTS\`:
┃
┃ \`1.\` _Ajustes / Configuración_
┃ \`2.\` _Dispositivos vinculados_
┃ \`3.\` _Vincular un dispositivo_
┃ \`4.\` _Vincular con número_
┃ \`5.\` _Pega el código generado_
┃
┃ \`Nota:\` *El código expira 30seg*
*┗━━❏*`

    await conn.sendMessage(from, { text: instruccion }, { quoted: msg })

    let code = await assistant_accessSocket({
        phoneNumber: cleanNumber,
        msg,
        conn,
        fromCommand: true,
        processMessageFn: processMessageFn || global.processMessage
    })

    if (code && code !== 'Conectado') {
        codigosActivos.set(cleanNumber, {
            codigo: code,
            expira: Date.now() + 300000
        })
        await conn.sendMessage(from, { text: code }, { quoted: msg })
    }
    return code
}

function setSocketPrefix(phoneNumber, newPrefix) {
    const clean = phoneNumber.replace(/\D/g, '')
    if (!global.conns) global.conns = []
    const socket = global.conns.find(c => normalizeBotNumber(c?.user?.id) === clean)
    if (socket) socket.prefix = newPrefix
    const dir = join(process.cwd(), 'Sockets-Sessions', clean)
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(join(dir, 'prefix.json'), JSON.stringify({ prefix: newPrefix }))
    return true
}

function getSocketByNumber(phoneNumber) {
    const clean = phoneNumber.replace(/\D/g, '')
    if (!global.conns) global.conns = []
    return global.conns.find(c => normalizeBotNumber(c?.user?.id) === clean) || null
}

export {
    startSocket,
    reconectarSockets,
    assistant_accessSocket,
    codigosActivos,
    setSocketPrefix,
    getSocketByNumber,
    getSubbotSessionsSnapshot,
    disconnectSubbotSession
}