/*
 # ------------√ ×------------
    # Core System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Núcleo principal, carga de comandos, sesiones y eventos de Killua-AIcore
 # ------------√ ×------------
*/

import { ensureTempDir } from './src/sistema/preparar-entorno.js'

import {
    makeWASocket,
    useMultiFileAuthState,
    fetchLatestWaWebVersion,
    DisconnectReason,
    makeCacheableSignalKeyStore,
    downloadMediaMessage,
    downloadContentFromMessage,
    prepareWAMessageMedia,
    generateWAMessageFromContent,
    proto,
    Browsers,
    jidNormalizedUser
} from '@whiskeysockets/baileys'
import P from 'pino'
import './src/core.js'
import chalk from 'chalk'
import { Boom } from '@hapi/boom'
import fs, { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, watch, rmSync } from 'fs'
import { menuContent } from './src/sistema/menu.js'
import { recordGroupActivity } from './src/sistema/group-activity.js'
import { getMenuVideo } from './MediaCore/media-menu.js'
import { attachGroupMetadataCache } from './src/sistema/group-metadata-cache.js'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import os from 'os'
import axios from 'axios'
import * as cheerio from 'cheerio'
import { exec } from 'child_process'
import { promisify } from 'util'
import yts from 'yt-search'
import printLog from './src/sistema/consola.js'
import { handleGroupParticipants } from './src/sistema/events.js'
import { isBlockedByMiniBotMode } from './src/sistema/mini-wa.js'
import { autoStartPersonalSession } from './src/sistema/mini-wa.js'
import { handleKilluaAiMessage } from './src/sistema/killua-ai.js'
global.handleGroupParticipants = handleGroupParticipants
import readline from 'readline'
import qrcode from 'qrcode'
import NodeCache from 'node-cache'
import * as crypto from 'crypto'

import {
    startSocket,
    reconectarSockets,
    codigosActivos
} from './src/sistema/subcore.js'

let messageCache = new Map()
const fastCache = new Map()
const searchCache = new Map()

global.mainConn = null
global.plugins = {}
global.conns = global.conns || []
const msgRetryCounterCache = new NodeCache({ stdTTL: 0, checkperiod: 0 })
const userDevicesCache = new NodeCache({ stdTTL: 0, checkperiod: 0 })
const groupCache = new NodeCache({ stdTTL: 600, checkperiod: 60 })

const groupMetadataCache = new Map()
const lidCache = new Map()
const metadataTTL = 5000
const reintentos = {}
let presenceInterval = null

global.startSocket = startSocket
global.codigosActivos = codigosActivos

const decodeJid = (jid) => {
    if (!jid || typeof jid !== 'string') return jid
    try {
        const normalized = jidNormalizedUser(jid)
        if (normalized) return normalized
    } catch {}
    if (/:\d+@/gi.test(jid)) {
        let decode = jid.match(/:(\d+)@/gi) || []
        return jid.replace(decode[0], '@')
    }
    return jid
}

async function getGroupMetadataCached(conn, groupId) {
    let cached = groupMetadataCache.get(groupId)
    if (cached && (Date.now() - cached.timestamp < metadataTTL)) {
        return cached.metadata
    }
    const meta = await conn.groupMetadata(groupId)
    groupMetadataCache.set(groupId, { metadata: meta, timestamp: Date.now() })
    groupCache.set(groupId, meta)
    return meta
}

async function getUserIdentifiers(conn, candidateJid, altJid) {
    const ids = new Set()
    const addJid = (j) => {
        if (!j || typeof j !== 'string') return
        const norm = decodeJid(j)
        if (norm) ids.add(norm)
    }
    addJid(candidateJid)
    addJid(altJid)

    const snapshot = [...ids]
    for (const j of snapshot) {
        try {
            if (j.endsWith('@lid')) {
                const pn = await conn?.signalRepository?.lidMapping?.getPNForLID(j)
                if (pn) addJid(pn)
            } else if (j.endsWith('@s.whatsapp.net')) {
                const lid = await conn?.signalRepository?.lidMapping?.getLIDForPN(j)
                if (lid) addJid(lid)
            }
        } catch {}
    }
    return ids
}

async function getBotIdentifiers(conn) {
    const ids = new Set()
    if (!conn?.user) return ids
    const pn = decodeJid(conn.user.id)
    const lid = decodeJid(conn.user.lid)
    if (pn) ids.add(pn)
    if (lid) ids.add(lid)
    if (pn && !lid) {
        try {
            const mappedLid = await conn?.signalRepository?.lidMapping?.getLIDForPN(pn)
            if (mappedLid) ids.add(decodeJid(mappedLid))
        } catch {}
    }
    return ids
}

async function isSelfBot(conn, targetJid) {
    if (!targetJid) return false
    const botIds = await getBotIdentifiers(conn)
    const targetIds = await getUserIdentifiers(conn, targetJid)
    for (const tid of targetIds) {
        if (botIds.has(tid)) return true
    }
    return false
}

function extractJidBase(jid) {
    if (!jid || typeof jid !== 'string') return ''
    const norm = decodeJid(jid)
    return String(norm || jid).split('@')[0].split(':')[0]
}

function getBotPrefixList(c) {
    return c?.isSocket
        ? [c.prefix || '!']
        : (Array.isArray(global.prefix) ? global.prefix : [global.prefix || '!'])
}

function extractMessageBody(msg) {
    if (!msg?.message) return ''
    const type = Object.keys(msg.message).find(v => v !== 'messageContextInfo' && v !== 'senderKeyDistributionMessage')
    if (!type) return ''
    let body = ''
    try {
        body = (type === 'conversation') ? msg.message.conversation :
               (type === 'extendedTextMessage') ? msg.message.extendedTextMessage?.text :
               (type === 'imageMessage' || type === 'videoMessage' || type === 'documentMessage') ? msg.message[type]?.caption :
               (type === 'buttonsResponseMessage') ? msg.message.buttonsResponseMessage?.selectedButtonId :
               (type === 'listResponseMessage') ? msg.message.listResponseMessage?.singleSelectReply?.selectedRowId :
               (type === 'templateButtonReplyMessage') ? msg.message.templateButtonReplyMessage?.selectedId :
               (type === 'interactiveResponseMessage') ? JSON.parse(msg.message.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson || '{}').id :
               (msg.message[type]?.text || msg.message[type]?.caption || '')
    } catch {
        body = ''
    }
    return typeof body === 'string' ? body.trim() : ''
}

function getCommandFromBody(body, prefixes) {
    if (!body || !Array.isArray(prefixes)) return ''
    const matched = prefixes.find(p => p && body.startsWith(p))
    if (!matched) return ''
    return body.slice(matched.length).trim().split(/ +/)[0].toLowerCase()
}

function getPrimaryControlMatch(body, extraPrefixes = []) {
    if (!body || typeof body !== 'string') return null
    const prefixes = [...new Set(['.', '!', '/', '#', ...(Array.isArray(extraPrefixes) ? extraPrefixes : [extraPrefixes])].filter(p => typeof p === 'string' && p))]
    prefixes.sort((a, b) => b.length - a.length)
    for (const prefix of prefixes) {
        if (!body.startsWith(prefix)) continue
        const commandText = body.slice(prefix.length).trim()
        const command = commandText.split(/ +/)[0].toLowerCase()
        if (command === 'setprimary' || command === 'delprimary') {
            return { prefix, command, commandText }
        }
    }
    return null
}

async function collectPrimaryIds(conn, jid, groupId) {
    const ids = new Set()
    const add = (value) => {
        if (!value || typeof value !== 'string') return
        const norm = decodeJid(value)
        if (!norm) return
        ids.add(norm)
        const base = extractJidBase(norm)
        if (base) ids.add(base)
    }
    add(jid)
    const resolved = await resolveLidToPnJid(conn, groupId, jid)
    add(resolved)
    if (groupId?.endsWith('@g.us')) {
        try {
            const meta = await getGroupMetadataCached(conn, groupId)
            const participants = Array.isArray(meta?.participants) ? meta.participants : []
            const found = participants.find(p => {
                const candidates = [p?.id, p?.lid, p?.phoneNumber, p?.jid].filter(Boolean).map(v => decodeJid(String(v)))
                return candidates.some(c => ids.has(c) || ids.has(extractJidBase(c)))
            })
            if (found) {
                add(found.id)
                add(found.lid)
                add(found.jid)
                if (found.phoneNumber) {
                    const phone = String(found.phoneNumber)
                    add(phone.includes('@') ? phone : phone + '@s.whatsapp.net')
                }
            }
        } catch {}
    }
    return ids
}

async function isBotMatchingPrimary(conn, rawPrimary, groupId) {
    if (!conn?.user || !rawPrimary) return false
    const primaryJid = decodeJid(String(rawPrimary).trim())
    if (!primaryJid) return false

    const botIds = await getBotIdentifiers(conn)
    const botSet = new Set()
    for (const bid of botIds) {
        const norm = decodeJid(bid)
        if (!norm) continue
        botSet.add(norm)
        const base = extractJidBase(norm)
        if (base) botSet.add(base)
    }
    for (const extra of await collectPrimaryIds(conn, decodeJid(conn.user?.id || ''), groupId)) botSet.add(extra)
    if (conn.user?.lid) {
        for (const extra of await collectPrimaryIds(conn, decodeJid(conn.user.lid), groupId)) botSet.add(extra)
    }

    const primaryIds = await collectPrimaryIds(conn, primaryJid, groupId)
    for (const id of primaryIds) {
        if (botSet.has(id)) return true
    }
    return false
}

async function isPrimaryBotForGroup(conn, groupId) {
    if (!groupId || !groupId.endsWith('@g.us')) return true
    const rawPrimary = global.db?.data?.chats?.[groupId]?.primaryBot
    if (!rawPrimary) return true
    return isBotMatchingPrimary(conn, rawPrimary, groupId)
}

async function findConnectedPrimaryBot(groupId) {
    const rawPrimary = global.db?.data?.chats?.[groupId]?.primaryBot
    if (!rawPrimary) return null
    const allConns = [global.mainConn, ...(global.conns || [])].filter(c => c?.user && (c === global.mainConn || c.isConnected !== false))
    for (const c of allConns) {
        if (await isBotMatchingPrimary(c, rawPrimary, groupId)) return c
    }
    return null
}

global.getBotIdentifiers = getBotIdentifiers
global.getBotPrefixList = getBotPrefixList
global.isBotMatchingPrimary = isBotMatchingPrimary
global.isPrimaryBotForGroup = isPrimaryBotForGroup
global.findConnectedPrimaryBot = findConnectedPrimaryBot

function participantMatchesSet(p, idSet) {
    if (!p) return false
    const candidates = [decodeJid(p.id), decodeJid(p.lid), decodeJid(p.phoneNumber)].filter(Boolean)
    return candidates.some(c => idSet.has(c))
}

async function checkAdmin(conn, groupId, userId, altUserId) {
    try {
        const groupMetadata = await getGroupMetadataCached(conn, groupId)
        const participants = Array.isArray(groupMetadata?.participants) ? groupMetadata.participants : []
        const [userIds, botIds] = await Promise.all([
            getUserIdentifiers(conn, userId, altUserId),
            getBotIdentifiers(conn)
        ])

        const participant = participants.find(p => participantMatchesSet(p, userIds))
        const botParticipant = participants.find(p => participantMatchesSet(p, botIds))

        return {
            isUserAdmin: participant?.admin === 'admin' || participant?.admin === 'superadmin',
            isBotAdmin: botParticipant?.admin === 'admin' || botParticipant?.admin === 'superadmin',
            participants
        }
    } catch {
        return { isUserAdmin: false, isBotAdmin: false, participants: [] }
    }
}

async function resolveParticipantForGroup(conn, groupId, targetJid) {
    const normTarget = decodeJid(targetJid)
    if (!normTarget || !groupId?.endsWith('@g.us')) return normTarget
    try {
        const meta = await getGroupMetadataCached(conn, groupId)
        const participants = Array.isArray(meta?.participants) ? meta.participants : []
        const targetIds = await getUserIdentifiers(conn, normTarget)
        const found = participants.find(p => participantMatchesSet(p, targetIds))
        if (found?.id) return decodeJid(found.id)
    } catch {}
    return normTarget
}

function isOwnerFromIds(idSet) {
    if (!Array.isArray(global.owner)) return false
    const owners = global.owner
        .map(o => (Array.isArray(o) ? o[0] : o))
        .filter(Boolean)
        .map(o => String(o).trim())
    for (const id of idSet) {
        const rawUser = id.split('@')[0]
        if (owners.includes(id) || owners.includes(rawUser)) return true
    }
    return false
}

function detectarEnlaces(texto) {
    if (!texto || typeof texto !== 'string') return []

    const dominiosPermitidos = [
        'facebook.com', 'fb.watch', 'fb.com', 'm.facebook.com',
        'instagram.com', 'instagr.am',
        'tiktok.com', 'vt.tiktok.com', 'vm.tiktok.com',
        'youtube.com', 'youtu.be', 'music.youtube.com',
        'x.com', 'twitter.com', 't.co',
        'pinterest.com', 'pin.it',
        'spotify.com', 'open.spotify.com',
        'soundcloud.com',
        'threads.net', 'threads.com',
        'snapchat.com',
        'twitch.tv',
        'reddit.com'
    ]

    const patrones = [
        /https?:\/\/[^\s]+/gi,
        /www\.[^\s]+/gi,
        /chat\.whatsapp\.com\/[^\s]+/gi,
        /wa\.me\/[^\s]+/gi,
        /[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/[^\s]*)?/gi
    ]

    let enlaces = []
    for (const patron of patrones) {
        const encontrados = texto.match(patron) || []
        enlaces = [...enlaces, ...encontrados]
    }

    enlaces = [...new Set(enlaces)]

    const esPermitido = (url) => {
        try {
            const limpio = url.replace(/^https?:\/\//i, '').replace(/^www\./i, '')
            const host = limpio.split('/')[0].toLowerCase()
            return dominiosPermitidos.some(d => host === d || host.endsWith('.' + d))
        } catch {
            return false
        }
    }

    return enlaces.filter(u => !esPermitido(u))
}

global.checkAdmin = checkAdmin
global.detectarEnlaces = detectarEnlaces
global.isSelfBot = isSelfBot
global.resolveParticipantForGroup = resolveParticipantForGroup
global.getUserIdentifiers = getUserIdentifiers

async function resolveLidToPnJid(conn, chatJid, candidateJid, altJid) {
    const jid = decodeJid(candidateJid)
    if (!jid) return jid
    if (jid.endsWith('@s.whatsapp.net')) return jid

    const normAlt = decodeJid(altJid)
    if (normAlt && normAlt.endsWith('@s.whatsapp.net')) {
        if (jid.endsWith('@lid')) lidCache.set(jid, normAlt)
        return normAlt
    }

    if (!jid.endsWith('@lid')) return jid
    if (lidCache.has(jid)) return lidCache.get(jid)

    try {
        const mappedPn = await conn?.signalRepository?.lidMapping?.getPNForLID(jid)
        if (mappedPn) {
            const finalPn = decodeJid(mappedPn)
            if (finalPn.endsWith('@s.whatsapp.net')) {
                lidCache.set(jid, finalPn)
                return finalPn
            }
        }
    } catch {}

    if (chatJid?.endsWith('@g.us')) {
        try {
            const meta = await getGroupMetadataCached(conn, chatJid)
            const participants = Array.isArray(meta?.participants) ? meta.participants : []
            const found = participants.find(p => {
                const pid = decodeJid(p?.id || '')
                const plid = decodeJid(p?.lid || '')
                return pid === jid || plid === jid
            })

            if (found) {
                const realNumber = found.phoneNumber || (found.id?.endsWith('@s.whatsapp.net') ? found.id : null)
                if (realNumber) {
                    const finalPn = decodeJid(realNumber.includes('@') ? realNumber : `${realNumber}@s.whatsapp.net`)
                    if (finalPn.endsWith('@s.whatsapp.net')) {
                        lidCache.set(jid, finalPn)
                        return finalPn
                    }
                }
            }
        } catch {}
    }

    return jid
}

global.resolveLidToPnJid = resolveLidToPnJid

const execPromise = promisify(exec)
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const tempDirPath = join(__dirname, 'temp')
if (existsSync(tempDirPath)) {
    try {
        rmSync(tempDirPath, { recursive: true, force: true })
        console.log(chalk.cyan('🧹 Carpeta temp eliminada y recreada correctamente'))
    } catch (e) {
        console.log(chalk.red('⚠️ Error borrando carpeta temp:', e.message))
    }
}
mkdirSync(tempDirPath, { recursive: true })

const loadPlugins = (directory) => {
    try {
        const nextPlugins = {}
        const files = readdirSync(directory, { recursive: true })
        for (const file of files) {
            if (file.endsWith('.js')) {
                const fullPath = join(directory, file)
                nextPlugins[file] = readFileSync(fullPath, 'utf8')
            }
        }
        global.plugins = nextPlugins
    } catch {}
}

const commandsDir = join(__dirname, 'commands')
if (!existsSync(commandsDir)) mkdirSync(commandsDir, { recursive: true })
global.loadPlugins = () => loadPlugins(commandsDir)
loadPlugins(commandsDir)

watch(commandsDir, { recursive: true }, (event, filename) => {
    if (filename && filename.endsWith('.js')) {
        loadPlugins(commandsDir)
    }
})

const cleanTmp = () => {
    const dirsToClean = [
        join(__dirname, 'temp'),
        join(__dirname, 'tmp')
    ]

    dirsToClean.forEach(tempDir => {
        if (!existsSync(tempDir)) {
            mkdirSync(tempDir, { recursive: true })
            return
        }
        try {
            const files = readdirSync(tempDir)
            files.forEach(file => {
                const path = join(tempDir, file)
                try {
                    const stat = statSync(path)
                    if (Date.now() - stat.mtimeMs > 300000) {
                        rmSync(path, { recursive: true, force: true })
                    }
                } catch {}
            })
        } catch {}
    })
}

ensureTempDir()
cleanTmp()
setInterval(cleanTmp, 5 * 60 * 1000)

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const question = (text) => new Promise((resolve) => rl.question(text, resolve))

async function isValidPhoneNumber(number) {
    try {
        let num = String(number).replace(/\s+/g, '')
        if (num.startsWith('+521')) {
            num = num.replace('+521', '+52')
        } else if (num.startsWith('+52') && num[4] === '1') {
            num = num.replace('+52 1', '+52')
        }
        return num.length > 10
    } catch {
        return false
    }
}

global.db = { data: { users: {}, chats: {}, settings: {}, mods: [] } }

global.db.write = () => {
    try {
        writeFileSync('./database.json', JSON.stringify(global.db.data, null, 2))
        return true
    } catch {
        return false
    }
}

try {
    if (existsSync('./database.json')) {
        global.db.data = JSON.parse(readFileSync('./database.json', 'utf-8'))
    }
} catch {
    global.db.data = { users: {}, chats: {}, settings: {}, mods: [] }
}

global.rvoMessageStore = global.rvoMessageStore || new Map()
global.rvoHashStore = global.rvoHashStore || new Map()
global.rvoThumbStore = global.rvoThumbStore || new Map()
global.rvoRecentList = global.rvoRecentList || []
global.viewOnceMedia = global.rvoMessageStore

const rvoViewOnceKeys = ['viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension']
const rvoContainerKeys = ['ephemeralMessage', 'documentWithCaptionMessage', 'deviceSentMessage', 'editedMessage', 'associatedChildMessage']

global.rvoToBuffer = (val) => {
    if (!val) return undefined
    if (Buffer.isBuffer(val)) return val
    if (val instanceof Uint8Array) return Buffer.from(val)
    if (typeof val === 'string') {
        try { return Buffer.from(val, 'base64') } catch { return undefined }
    }
    if (val?.type === 'Buffer' && Array.isArray(val.data)) return Buffer.from(val.data)
    if (typeof val === 'object') {
        const keys = Object.keys(val)
        if (keys.length > 0 && keys.every(k => /^\d+$/.test(k))) {
            return Buffer.from(keys.sort((a, b) => Number(a) - Number(b)).map(k => Number(val[k])))
        }
    }
    return undefined
}

const rvoHashBuffer = (buf) => {
    const b = global.rvoToBuffer(buf)
    if (!b || !b.length) return ''
    return crypto.createHash('sha1').update(b).digest('hex')
}

const rvoClone = (val, depth = 0) => {
    if (!val || typeof val !== 'object' || depth > 12) return val
    if (Buffer.isBuffer(val)) return Buffer.from(val)
    if (val instanceof Uint8Array) return Buffer.from(val)
    if (Array.isArray(val)) return val.map(v => rvoClone(v, depth + 1))
    const out = {}
    for (const k of Object.keys(val)) {
        if (k.startsWith('$') || k === '__rvoRaw') continue
        out[k] = rvoClone(val[k], depth + 1)
    }
    return out
}

global.rvoUnwrap = (rawMessage) => {
    const base = rawMessage?.__rvoRaw || rawMessage
    let cur = base
    let isViewOnce = false
    for (let depth = 0; cur && typeof cur === 'object' && depth < 10; depth++) {
        const voKey = Object.keys(cur).find(k => rvoViewOnceKeys.includes(k))
        if (voKey && cur[voKey]?.message) {
            isViewOnce = true
            cur = cur[voKey].message
            continue
        }
        const wrapKey = Object.keys(cur).find(k => rvoContainerKeys.includes(k))
        if (wrapKey && cur[wrapKey]?.message) {
            cur = cur[wrapKey].message
            continue
        }
        break
    }
    if (!cur || typeof cur !== 'object') return { content: null, type: null, body: null, isViewOnce, hasKeys: false }
    if (typeof cur.conversation === 'string') return { content: cur, type: 'conversation', body: cur.conversation, isViewOnce, hasKeys: true }
    const type = Object.keys(cur).find(k => k.endsWith('Message') && k !== 'senderKeyDistributionMessage' && k !== 'messageContextInfo') || null
    const body = type ? cur[type] : null
    if (body && typeof body === 'object' && body.viewOnce === true) isViewOnce = true
    const hasKeys = Boolean(body && typeof body === 'object' && global.rvoToBuffer(body.mediaKey)?.length && (body.directPath || body.url))
    return { content: cur, type, body, isViewOnce, hasKeys }
}

global.rvoSaveRawMessage = (id, key, message, timestamp = 0) => {
    if (!message || typeof message !== 'object') return
    const sourceMsg = message.__rvoRaw || message
    const probe = global.rvoUnwrap(sourceMsg)
    if (!probe.isViewOnce && !probe.hasKeys) return
    const cloned = rvoClone(sourceMsg)
    const parsed = global.rvoUnwrap(cloned)
    const existing = id ? global.rvoMessageStore.get(id) : null
    if (existing) {
        const existingParsed = global.rvoUnwrap(existing.message)
        if (existingParsed.hasKeys && !parsed.hasKeys) return
    }
    const record = {
        id: id || key?.id || null,
        key: key ? rvoClone(key) : id ? { id } : null,
        message: cloned,
        parsedType: parsed.type,
        isViewOnce: parsed.isViewOnce,
        hasKeys: parsed.hasKeys,
        messageTimestamp: Number(timestamp || Math.floor(Date.now() / 1000))
    }
    if (id) {
        global.rvoMessageStore.set(id, record)
        if (global.rvoMessageStore.size > 3000) global.rvoMessageStore.delete(global.rvoMessageStore.keys().next().value)
    }
    if (parsed.hasKeys) {
        const shaBuf = global.rvoToBuffer(parsed.body?.fileSha256)
        if (shaBuf?.length) {
            global.rvoHashStore.set(shaBuf.toString('hex'), record)
            if (global.rvoHashStore.size > 3000) global.rvoHashStore.delete(global.rvoHashStore.keys().next().value)
        }
        const thumbHash = rvoHashBuffer(parsed.body?.jpegThumbnail)
        if (thumbHash) {
            global.rvoThumbStore.set(thumbHash, record)
            if (global.rvoThumbStore.size > 3000) global.rvoThumbStore.delete(global.rvoThumbStore.keys().next().value)
        }
        global.rvoRecentList.push(record)
        if (global.rvoRecentList.length > 400) global.rvoRecentList.shift()
    }
}

global.rvoThumbHash = rvoHashBuffer

const rvoInstallGlobalPatches = () => {
    try {
        const CP = proto?.ClientPayload
        if (CP && !CP.__rvoV5Patched && typeof CP.encode === 'function') {
            const origEncode = CP.encode
            CP.encode = function (message, writer) {
                try {
                    if (message?.userAgent && !message.devicePairingData) {
                        const androidPlatform = proto?.ClientPayload?.UserAgent?.Platform?.ANDROID ?? 0
                        message.userAgent.platform = androidPlatform
                        message.userAgent.osVersion = message.userAgent.osVersion || '13'
                        if ('webInfo' in message) delete message.webInfo
                    }
                } catch {}
                return origEncode.call(this, message, writer)
            }
            CP.__rvoV5Patched = true
        }
    } catch {}
    try {
        const M = proto?.Message
        if (M && !M.__rvoV5DecodePatched && typeof M.decode === 'function') {
            const origDecode = M.decode
            M.decode = function (...args) {
                const decoded = origDecode.apply(this, args)
                try {
                    if (decoded && typeof decoded === 'object') {
                        const parsed = global.rvoUnwrap(decoded)
                        if (parsed.type && (parsed.isViewOnce || parsed.hasKeys)) {
                            const snap = rvoClone(decoded)
                            try {
                                Object.defineProperty(decoded, '__rvoRaw', { value: snap, enumerable: false, configurable: true })
                            } catch {}
                            if (parsed.hasKeys) global.rvoSaveRawMessage(null, null, snap)
                        }
                    }
                } catch {}
                return decoded
            }
            M.__rvoV5DecodePatched = true
        }
    } catch {}
}

const rvoBoundSockets = new WeakSet()
global.attachViewOnceCapture = (sock) => {
    rvoInstallGlobalPatches()
    try {
        if (!sock || typeof sock !== 'object' || !sock.ev) return
        if (!rvoBoundSockets.has(sock)) {
            rvoBoundSockets.add(sock)
            const upsertHandler = (payload) => {
                const messages = payload?.messages
                if (!Array.isArray(messages)) return
                for (const m of messages) {
                    if (m?.message) global.rvoSaveRawMessage(m.key?.id, m.key, m.message, m.messageTimestamp)
                }
            }
            const updateHandler = (updates) => {
                if (!Array.isArray(updates)) return
                for (const item of updates) {
                    const id = item?.key?.id
                    const updatedMsg = item?.update?.message
                    if (id && updatedMsg && typeof updatedMsg === 'object') global.rvoSaveRawMessage(id, item.key, updatedMsg)
                }
            }
            if (typeof sock.ev.prependListener === 'function') {
                sock.ev.prependListener('messages.upsert', upsertHandler)
                sock.ev.prependListener('messages.update', updateHandler)
            } else {
                sock.ev.on('messages.upsert', upsertHandler)
                sock.ev.on('messages.update', updateHandler)
            }
        }
    } catch {}
}

rvoInstallGlobalPatches()

global.processMessage = async function (msg, msgId, connCustom, customPrefix) {
    const conn = connCustom || global.mainConn
    if (!conn || !msg || !msg.key) return

    const from = msg.key.remoteJid
    if (!from) return
    const isGroup = from.endsWith('@g.us')

    try { if (msg.message) global.rvoSaveRawMessage?.(msg.key.id, msg.key, msg.message, msg.messageTimestamp) } catch {}

    if (isGroup && global.db?.data?.chats?.[from]?.primaryBot) {
        const iAmPrimary = await isPrimaryBotForGroup(conn, from)
        if (!iAmPrimary) {
            const earlyBody = extractMessageBody(msg)
            const earlyGroupPrefix = global.db?.data?.chats?.[from]?.prefix
            const earlyPrefixes = customPrefix ? [customPrefix] : [...((typeof earlyGroupPrefix === 'string' && earlyGroupPrefix) ? [earlyGroupPrefix] : []), ...getBotPrefixList(conn)]
            const cmdCheck = getCommandFromBody(earlyBody, earlyPrefixes)
            const controlMatch = getPrimaryControlMatch(earlyBody, earlyPrefixes)

            if (cmdCheck !== 'setprimary' && cmdCheck !== 'delprimary' && !controlMatch) {
                return
            }
        }
    }
    const rawSender = isGroup ? (msg.key.participant || from) : from
    const altSender = isGroup ? msg.key.participantAlt : msg.key.remoteJidAlt
    const sender = decodeJid(rawSender)
    const senderIds = await getUserIdentifiers(conn, sender, altSender)
    const resolvedSender = await resolveLidToPnJid(conn, from, sender, altSender)
    if (resolvedSender) senderIds.add(decodeJid(resolvedSender))

    if (isGroup && global.db.data.mutedUsers) {
        const matchedMutedKey = [...senderIds].find(id => global.db.data.mutedUsers[id]?.groupId === from)
        if (matchedMutedKey) {
            try {
                await conn.sendMessage(from, { delete: msg.key })
            } catch {}
            return
        }
    }

    if (isGroup && msg.message) {
        const isCall = msg.message.callLogMessage ||
                       msg.message.callLog ||
                       (msg.message.protocolMessage && msg.message.protocolMessage.type === 13)

        if (isCall) {
            const antiCallEnabled = global.db.data.chats[from]?.antiCall || false
            const caller = sender
            const callerNumber = caller.split('@')[0]
            const { isUserAdmin } = await checkAdmin(conn, from, caller, altSender)

            if (!isUserAdmin) {
                try {
                    await conn.sendMessage(from, { delete: msg.key })
                } catch {}

                if (antiCallEnabled) {
                    const kickTarget = await resolveParticipantForGroup(conn, from, caller)
                    await conn.groupParticipantsUpdate(from, [kickTarget], 'remove')
                    await conn.sendMessage(from, {
                        text: `> \`ANTI-CALL- ACTIVADO\` @${callerNumber} *Fuiste eliminado del grupo por intentar llamada grupal.*`,
                        mentions: [caller]
                    })
                } else {
                    await conn.sendMessage(from, {
                        text: `⚠️ *LLAMADA DETECTADA*\n\n@${callerNumber} *las llamadas están prohibidas en este grupo.*\n\n> Un administrador puede activar el anti-llamada con .anticall on`,
                        mentions: [caller]
                    })
                }
            } else {
                try {
                    await conn.sendMessage(from, { delete: msg.key })
                } catch {}
            }
            return
        }
    }

    const socketNumber = decodeJid(conn.user?.id || '').split('@')[0]
    const isMainBot = conn === global.mainConn
    const botKey = decodeJid(conn.user?.id || '')

    const prefixList = conn.isSocket
        ? [conn.prefix || '!']
        : (Array.isArray(global.prefix) ? global.prefix : [global.prefix || '!'])

    const groupPrefix = isGroup ? global.db?.data?.chats?.[from]?.prefix : null
    const activePrefixList = (typeof groupPrefix === 'string' && groupPrefix) ? [groupPrefix] : prefixList

    const usedPrefix = customPrefix || activePrefixList.find(p => {
        const body = msg.message?.conversation || msg.message?.extendedTextMessage?.text || ''
        return body.startsWith(p)
    }) || activePrefixList[0]

    try {
        const pushName = msg.pushName || 'Usuario'
        const realSender = decodeJid(resolvedSender || sender)

        if (!global.db.data) global.db.data = { users: {}, chats: {}, settings: {}, mods: [] }
        if (!global.db.data.users) global.db.data.users = {}
        if (!global.db.data.chats) global.db.data.chats = {}
        if (!global.db.data.settings) global.db.data.settings = {}
        if (!global.db.data.cooldowns) global.db.data.cooldowns = {}
        if (!global.socketCooldown) global.socketCooldown = {}

        if (typeof global.db.data.settings[botKey] !== 'object') {
            global.db.data.settings[botKey] = {
                onlyowner: false,
                antiprivado: false
            }
        }

        global.db.data.settings[botKey].antiprivado = false

        let user = global.db.data.users[realSender]

        if (typeof user !== 'object') {
            global.db.data.users[realSender] = {
                name: pushName,
                banned: false,
                level: 1,
                exp: 0,
                coin: 0,
                totalCommands: 0,
                birthday: 'Sin especificar',
                gender: 'Sin especificar',
                stickerPack: '',
                stickerAuthor: '',
                partner: null,
                lastSeen: Date.now()
            }
        } else {
            if (pushName !== 'Usuario' && user.name !== pushName) {
                user.name = pushName
            }
            if (!('banned' in user)) user.banned = false
            if (!('level' in user)) user.level = 1
            if (!('exp' in user)) user.exp = 0
            if (!('coin' in user)) user.coin = 0
            if (!('totalCommands' in user)) user.totalCommands = 0
            if (!('birthday' in user)) user.birthday = 'Sin especificar'
            if (!('gender' in user)) user.gender = 'Sin especificar'
            if (!('stickerPack' in user)) user.stickerPack = ''
            if (!('stickerAuthor' in user)) user.stickerAuthor = ''
            if (!('partner' in user)) user.partner = null
            user.lastSeen = Date.now()
        }

        if (isGroup) {
            if (!global.db.data.chats[from]) {
                global.db.data.chats[from] = {
                    welcome: false,
                    bye: false,
                    antilink: false,
                    economy: true,
                    modoadmin: false,
                    sWelcome: '',
                    sBye: ''
                }
            }
        }

        const settings = global.db.data.settings[botKey] || {}
        const senderNumber = realSender.split('@')[0]
        const isOwner = isOwnerFromIds(senderIds)

        if (user && user.banned && !isOwner) return
        if (settings.onlyowner && !isOwner) return
        if (!isGroup && settings.antiprivado && !isOwner) return

        const type = Object.keys(msg.message).find(v => v !== 'messageContextInfo' && v !== 'senderKeyDistributionMessage')
        if (!type) return

        if (isGroup && !msg.key.fromMe && !['protocolMessage', 'reactionMessage', 'pollUpdateMessage', 'encReactionMessage'].includes(type)) {
            try {
                const botIds = await getBotIdentifiers(conn)
                if (![...senderIds].some(id => botIds.has(id))) {
                    recordGroupActivity(from, [sender, altSender, realSender, ...senderIds])
                }
            } catch {}
        }

        let body = (type === 'conversation') ? msg.message.conversation :
                   (type === 'extendedTextMessage') ? msg.message.extendedTextMessage.text :
                   (type === 'imageMessage' || type === 'videoMessage' || type === 'documentMessage') ? msg.message[type].caption :
                   (type === 'buttonsResponseMessage') ? msg.message.buttonsResponseMessage.selectedButtonId :
                   (type === 'listResponseMessage') ? msg.message.listResponseMessage.singleSelectReply.selectedRowId :
                   (type === 'templateButtonReplyMessage') ? msg.message.templateButtonReplyMessage.selectedId :
                   (type === 'interactiveResponseMessage') ? JSON.parse(msg.message.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson).id :
                   (msg.message[type]?.text || msg.message[type]?.caption || '')

        body = typeof body === 'string' ? body.trim() : ''

        if (isBlockedByMiniBotMode(isOwner)) return

        printLog(msg, conn)

        if (isGroup && global.db.data.chats[from]?.antilink && !isOwner) {
            const enlaces = detectarEnlaces(body)

            if (enlaces.length > 0) {
                const { isUserAdmin } = await checkAdmin(conn, from, sender, altSender)

                if (!isUserAdmin) {
                    await conn.sendMessage(from, { delete: msg.key })

                    await conn.sendMessage(from, {
                        text: `> \`ANTI-LINK- ACTIVADO\` @${sender.split('@')[0]} *Fuiste eliminado del grupo por mandar link*`,
                        mentions: [sender]
                    })

                    const kickTarget = await resolveParticipantForGroup(conn, from, sender)
                    await conn.groupParticipantsUpdate(from, [kickTarget], 'remove')

                    return
                }
            }
        }

        const prefixCommands = ['prefix', 'prefijo', 'Prefijo', 'Prefix', 'PREFIJO']
        if (prefixCommands.includes(body.toLowerCase())) {
            return conn.sendMessage(from, { text: `🪵*prefijo actual:* ${usedPrefix}` }, { quoted: msg })
        }

        const foreignPrimaryControl = isGroup ? getPrimaryControlMatch(body, [...activePrefixList, customPrefix].filter(Boolean)) : null
        const ownPrefixMatch = usedPrefix !== null && usedPrefix !== undefined && activePrefixList.some(p => p && body.startsWith(p))
        if (ownPrefixMatch || foreignPrimaryControl) {
            const matchedPrefix = ownPrefixMatch ? (activePrefixList.find(p => p && body.startsWith(p)) || usedPrefix) : foreignPrimaryControl.prefix
            const commandText = body.slice(matchedPrefix.length).trim()
            const args = commandText.split(/ +/)
            const command = args.shift().toLowerCase()
            const text = args.join(' ')
            const q = text

            const reply = async (text) => {
                if (!text) return
                return conn.sendMessage(from, { text: String(text) }, { quoted: msg })
            }

            const isMod = isOwner || (global.db.data.mods && [...senderIds].some(id => global.db.data.mods.includes(id)))

            if (isGroup && global.db.data.chats[from]?.modoadmin) {
                const freshCheck = await checkAdmin(conn, from, sender, altSender)
                if (!freshCheck.isUserAdmin && !isOwner) {
                    return
                }
            }

            if (global.db.data.users[realSender]) {
                global.db.data.users[realSender].totalCommands += 1
                global.db.data.users[realSender].exp += Math.floor(Math.random() * 15) + 5

                let userStats = global.db.data.users[realSender]
                let expRequired = userStats.level * 500

                if (userStats.exp >= expRequired) {
                    userStats.level += 1
                    userStats.exp = 0
                }
            }

            switch (command) {
                default:
                    let commandFound = false
                    for (let i in global.plugins) {
                        try {
                            if (global.plugins[i].includes(`case '${command}':`) || global.plugins[i].includes(`case "${command}":`)) {
                                const context = {
                                    conn, from, sender, altSender, senderIds, pushName, reply, isGroup, text, q, args,
                                    isOwner, isMod, msg, body, usedPrefix, commandText, command,
                                    realSender, senderNumber, settings, user, prefixList,
                                    global, console, Buffer, process, decodeJid, jidNormalizedUser,
                                    resolveLidToPnJid: global.resolveLidToPnJid,
                                    resolveParticipantForGroup: global.resolveParticipantForGroup,
                                    getUserIdentifiers: global.getUserIdentifiers,
                                    isSelfBot: global.isSelfBot,
                                    checkAdmin: global.checkAdmin,
                                    detectarEnlaces: global.detectarEnlaces,
                                    startSocket: global.startSocket,
                                    downloadContentFromMessage,
                                    downloadMediaMessage,
                                    join, dirname, fs, __dirname,
                                    msToTime
                                }

                                const functionBody = `
                                    (async () => {
                                        const { conn, from, sender, altSender, senderIds, pushName, reply, isGroup, text, q, args,
                                               isOwner, isMod, msg, body, usedPrefix, commandText, command,
                                               realSender, senderNumber, settings, user, prefixList,
                                               global, console, Buffer, process, decodeJid, jidNormalizedUser,
                                               resolveLidToPnJid, resolveParticipantForGroup, getUserIdentifiers,
                                               isSelfBot, checkAdmin, detectarEnlaces, startSocket,
                                               downloadContentFromMessage, downloadMediaMessage,
                                               join, dirname, fs, __dirname, msToTime } = context
                                        
                                        switch (command) {
                                            ${global.plugins[i]}
                                        }
                                    })()
                                `

                                await eval(functionBody)
                                commandFound = true
                                break
                            }
                        } catch (e) {
                            console.error('Error ejecutando comando:', e)
                            reply(`❌ Error: ${e.message}`)
                        }
                    }

                    if (!commandFound && usedPrefix) {
                        reply(`*Este Comando No Esta Disponible*:\`${command}\``)
                    }
                    break
            }
        }

        await handleKilluaAiMessage({ conn, msg, from, isGroup, isOwner, sender: realSender, pushName, customPrefix: customPrefix || ((typeof groupPrefix === 'string' && groupPrefix) ? groupPrefix : null) })
    } catch (err) {
        console.error('Error en processMessage:', err)
    }
    messageCache.set(msgId, Date.now())
}

async function startBot() {
    console.log(chalk.blue.bold('\n C A R G A N D O .  .  .\n'))
    console.log(chalk.blue(`
      Killua | Wa Core
    created by XitleoDev_1884
    `))

    const lineM = '⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ 》'
    const ramInGB = os.totalmem() / (1024 * 1024 * 1024)
    const freeRamInGB = os.freemem() / (1024 * 1024 * 1024)
    const currentTime = new Date().toLocaleString('es-DO', { timeZone: 'America/Santo_Domingo' })

    console.log('')
    console.log(chalk.blue(`╭${lineM}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╭┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.blue.bgBlue.bold('        🖥 INFORMACIÓN DEL SISTEMA        ')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`SO: ${os.type()}, ${os.release()} - ${os.arch()}`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`RAM Total: ${ramInGB.toFixed(2)} GB`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`RAM Libre: ${freeRamInGB.toFixed(2)} GB`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`╰${lineM}`))

    console.log('')
    console.log(chalk.blue(`╭${lineM}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╭┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.blue.bgBlue.bold('        🤖 INFORMACIÓN DEL BOT        ')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`Nombre » ${global.botName || 'Killua-IA'}`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`Versión » ${global.vs || 'Oficial'}`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`Descripción » WhatsApp Bot Multi-Device`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`Creador » ${global.dev || 'xitleoDev1884'}`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`╰${lineM}`))

    console.log('')
    console.log(chalk.blue(`╭${lineM}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╭┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.blue.bgBlue.bold('        ⏰ HORA ACTUAL        ')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`${currentTime}`)}`))
    console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
    console.log(chalk.blue(`╰${lineM}`))

    const { state, saveCreds } = await useMultiFileAuthState('Sessions')
    let version
    try {
        const waVer = await fetchLatestWaWebVersion()
        if (waVer?.version) version = waVer.version
    } catch {}

    let opcion
    let phoneNumber = ''

    if (!fs.existsSync('./Sessions/creds.json')) {
        do {
            console.log('')
            console.log(chalk.blue(`╭${lineM}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('╭┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.blue.bgBlue.bold('MÉTODO DE VINCULACIÓN')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('╭┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.blue.bgBlue.bold('¿CÓMO DESEA CONECTARSE?')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.bold.whiteBright('⇢  Opción 1:')} ${chalk.cyanBright('Código QR.')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.bold.whiteBright('⇢  Opción 2:')} ${chalk.cyanBright('Código de 8 dígitos.')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('╭┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.italic.cyan('Escriba sólo el número de')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.italic.cyan('la opción para conectarse.')}`))
            console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
            console.log(chalk.blue(`╰${lineM}`))

            process.stdout.write(chalk.bold.cyanBright('\n---> '))
            opcion = await question('')

            if (!/^[1-2]$/.test(opcion)) {
                console.log(chalk.red('\n⚠️ Solo opciones 1 o 2\n'))
            }
        } while (opcion !== '1' && opcion !== '2')
    }

    console.info = () => {}

    const conn = makeWASocket({
        ...(version ? { version } : {}),
        logger: P({ level: 'silent' }),
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, P({ level: 'silent' }))
        },
        browser: ['Ubuntu', 'Chrome', '121.0.6167.160'],
        syncFullHistory: false,
        shouldSyncHistoryMessage: () => false,
        markOnlineOnConnect: true,
        keepAliveIntervalMs: 30000,
        defaultQueryTimeoutMs: 0,
        connectTimeoutMs: 60000,
        retryRequestDelayMs: 500,
        generateHighQualityLinkPreview: true,
        msgRetryCounterCache,
        userDevicesCache,
        cachedGroupMetadata: async (jid) => groupCache.get(jid),
        getMessage: async () => undefined
    })
    attachGroupMetadataCache(conn, { onStore: (jid, meta) => groupCache.set(jid, meta) })
    conn.isMainBot = true
    global.mainConn = conn

    if (presenceInterval) clearInterval(presenceInterval)
    presenceInterval = setInterval(async () => {
        if (conn.user) {
            try {
                await conn.sendPresenceUpdate('available')
            } catch {}
        }
    }, 60000)

    conn.getName = (jid, withoutContact = false) => {
        jid = decodeJid(jid) || ''
        withoutContact = conn.withoutContact || withoutContact
        let v
        if (typeof jid === 'string' && jid.endsWith('@g.us')) return new Promise(async (resolve) => {
            v = global.db.data.chats[jid] || {}
            if (v.name || v.subject) return resolve(v.name || v.subject)

            const cached = groupCache.get(jid)
            if (cached) return resolve(cached.subject || cached.name)

            try {
                const metadata = await conn.groupMetadata(jid)
                groupCache.set(jid, metadata)
                resolve(metadata.name || metadata.subject)
            } catch {
                resolve(jid.split('@')[0])
            }
        })
        else v = jid === '0@s.whatsapp.net' ? { jid, name: 'WhatsApp' } : (jid === decodeJid(conn.user?.id) || jid === decodeJid(conn.user?.lid)) ? conn.user : (global.db.data.users[jid] || {})
        return (withoutContact ? '' : v.name) || v.subject || v.verifiedName || (typeof jid === 'string' ? jid.split('@')[0] : '')
    }

    if (!fs.existsSync('./Sessions/creds.json') && opcion === '2') {
        if (!conn.authState.creds.registered) {
            let addNumber
            console.log(chalk.bold.blueBright('\n\n 🪵 Por favor, Ingrese el número de WhatsApp.'))
            console.log(chalk.bold.cyanBright('   Ejemplo: 52××××××××'))
            process.stdout.write(chalk.bold.cyanBright('   ---> '))

            phoneNumber = await question('')
            phoneNumber = phoneNumber.replace(/\D/g, '')
            if (!phoneNumber.startsWith('+')) phoneNumber = `+${phoneNumber}`

            addNumber = phoneNumber.replace(/\D/g, '')
            setTimeout(async () => {
                try {
                    let codeBot = await conn.requestPairingCode(addNumber)
                    codeBot = codeBot.match(/.{1,4}/g)?.join('-') || codeBot
                    console.log('')
                    console.log(chalk.blue(`╭${lineM}`))
                    console.log(chalk.blue(`┊ ${chalk.blueBright('╭┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
                    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.blue.bgBlue.bold('        ⚡️ CÓDIGO GENERADO        ')}`))
                    console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
                    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`Número: ${addNumber}`)}`))
                    console.log(chalk.blue(`┊ ${chalk.blueBright('┊')} ${chalk.cyan(`Código: ${codeBot}`)}`))
                    console.log(chalk.blue(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
                    console.log(chalk.blue(`╰${lineM}`))
                } catch (e) {
                    console.error(chalk.red('Error generando código de vinculación:'), e.message)
                }
            }, 1000)
        }
    }

    conn.ev.on('creds.update', saveCreds)

    conn.ev.on('group-participants.update', async (update) => {
        await handleGroupParticipants(conn, update)
    })

    global.attachViewOnceCapture(conn)

    conn.ev.on('messages.upsert', async (m) => {
        if (!m.messages?.[0] || m.type !== 'notify' || m.messages[0].key.remoteJid === 'status@broadcast') return
        const msg = m.messages[0]
        if (!msg.message) return
        setImmediate(async () => {
            try {
                await processMessage(msg, `${msg.key.remoteJid}-${msg.key.id}`)
            } catch (e) {
                console.error(e)
            }
        })
    })

    conn.ev.on('connection.update', async (u) => {
        if (u.qr && opcion === '1') {
            try {
                console.log(await qrcode.toString(u.qr, { type: 'terminal', small: true }))
            } catch {}
        }

        if (u.connection === 'open') {
            attachGroupMetadataCache(conn, { onStore: (jid, meta) => groupCache.set(jid, meta) })
            global.mainConn = conn
            console.log(chalk.cyan(`🌱 ${global.botName} conectado correctamente`))
            const restartFile = join(__dirname, 'restart.json')
            if (existsSync(restartFile)) {
                try {
                    const restartData = JSON.parse(readFileSync(restartFile, 'utf8'))
                    if (restartData?.from) {
                        await conn.sendMessage(restartData.from, { text: '✅ *Sistema Reiniciado Killua Esta En* \`Linea\`' })
                    }
                    rmSync(restartFile, { force: true })
                } catch {}
            }
            setTimeout(() => reconectarSockets(conn, global.processMessage), 5000)
            setTimeout(() => { autoStartPersonalSession().catch(() => {}) }, 2000)
        }

        if (u.connection === 'close') {
            if (presenceInterval) {
                clearInterval(presenceInterval)
                presenceInterval = null
            }
            const statusCode = new Boom(u.lastDisconnect?.error)?.output?.statusCode
            console.log(chalk.white('Desconectado - Código:', statusCode))

            if (statusCode !== DisconnectReason.loggedOut) {
                console.log(chalk.cyan('⚡️ Reconectando en 3 segundos...'))
                setTimeout(() => startBot(), 3000)
            } else {
                console.log(chalk.white('📂 Sesión cerrada. Borrando carpeta sessions...'))

                const sessionsDir = './Sessions'
                if (fs.existsSync(sessionsDir)) {
                    try {
                        fs.rmSync(sessionsDir, { recursive: true, force: true })
                        console.log(chalk.white('🧹 Carpeta sessions eliminada'))
                    } catch (e) {
                        console.log(chalk.cyan('🗑 Error borrando sessions:', e.message))
                    }
                }

                console.log(chalk.white('🔄 Reinicia el bot manualmente'))
                process.exit(0)
            }
        }
    })
}

function msToTime(duration) {
    let seconds = Math.floor((duration / 1000) % 60)
    let minutes = Math.floor((duration / (1000 * 60)) % 60)
    return minutes > 0
        ? `${minutes} m y ${seconds} s`
        : `${seconds} s`
}

startBot()

setInterval(async () => {
    if (global.db) await global.db.write()
}, 30000)