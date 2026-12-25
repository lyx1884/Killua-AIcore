/*
 # ------------√ ×------------
    # API De Sub-Bots Para La Web
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Servidor HTTP interno que entrega códigos reales de vinculación de Sub-Bots a la web Killua Ofc
 # ------------√ ×------------
*/

import http from 'http'
import crypto from 'crypto'
import { assistant_accessSocket, codigosActivos, getSocketByNumber, setSocketPrefix, getSubbotSessionsSnapshot, disconnectSubbotSession } from './subcore.js'

const MAX_BODY_BYTES = 8 * 1024
const IP_WINDOW_MS = 60 * 1000
const IP_MAX_REQUESTS = 5
const PHONE_COOLDOWN_MS = 30 * 1000
const CODE_TTL_MS = 300000

const ipHits = new Map()
const phoneHits = new Map()
const phoneInFlight = new Set()
let server = null

function resolvePort() {
    const raw = process.env.KILLUA_API_PORT || process.env.SERVER_PORT || process.env.PORT || '0'
    const port = Number(raw)
    if (!Number.isInteger(port) || port <= 0 || port > 65535) return 0
    return port
}

function sendJson(res, status, payload, extraHeaders = {}) {
    const body = JSON.stringify(payload)
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(body),
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Cache-Control': 'no-store',
        ...extraHeaders
    })
    res.end(body)
}

function clientIp(req) {
    const forwarded = req.headers['x-forwarded-for']
    if (typeof forwarded === 'string' && forwarded.trim()) return forwarded.split(',')[0].trim()
    return req.socket?.remoteAddress || 'unknown'
}

function pruneMaps(now) {
    for (const [ip, hits] of ipHits) {
        const fresh = hits.filter(t => now - t < IP_WINDOW_MS)
        if (fresh.length) ipHits.set(ip, fresh)
        else ipHits.delete(ip)
    }
    for (const [phone, t] of phoneHits) {
        if (now - t >= PHONE_COOLDOWN_MS) phoneHits.delete(phone)
    }
}

function checkIpLimit(ip, now) {
    const hits = (ipHits.get(ip) || []).filter(t => now - t < IP_WINDOW_MS)
    if (hits.length >= IP_MAX_REQUESTS) {
        ipHits.set(ip, hits)
        const retry = Math.max(1, Math.ceil((IP_WINDOW_MS - (now - hits[0])) / 1000))
        return retry
    }
    hits.push(now)
    ipHits.set(ip, hits)
    return 0
}

function tokenOk(req) {
    const expected = process.env.KILLUA_API_TOKEN
    if (!expected) return true
    const header = String(req.headers.authorization || '')
    const match = header.match(/^Bearer\s+(.+)$/i)
    if (!match) return false
    const given = Buffer.from(match[1].trim())
    const want = Buffer.from(expected)
    if (given.length !== want.length) {
        crypto.timingSafeEqual(want, want)
        return false
    }
    return crypto.timingSafeEqual(given, want)
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = []
        let size = 0
        let tooBig = false
        req.on('data', (chunk) => {
            size += chunk.length
            if (size > MAX_BODY_BYTES) {
                tooBig = true
                return
            }
            chunks.push(chunk)
        })
        req.on('end', () => {
            if (tooBig) return resolve({ tooBig: true })
            resolve({ raw: Buffer.concat(chunks).toString('utf8') })
        })
        req.on('error', reject)
    })
}

function extractPhone(body) {
    const source = body.phoneNumber ?? body.phone ?? body.number ?? body.telefono ?? body.numero ?? ''
    let digits = String(source).replace(/\D/g, '')
    const country = String(body.countryCode ?? body.country ?? body.prefijoPais ?? body.dialCode ?? '').replace(/\D/g, '')
    if (country && digits && !digits.startsWith(country) && digits.length + country.length <= 15 && digits.length <= 11) {
        digits = country + digits
    }
    return digits
}

function isMainBotNumber(digits) {
    const ids = [global.mainConn?.user?.id, global.mainConn?.user?.lid, global.conn?.user?.id]
    return ids.some(id => id && String(id).split('@')[0].split(':')[0] === digits)
}

async function requestPairingCode(digits, prefix) {
    if (getSocketByNumber(digits) || isMainBotNumber(digits)) {
        return { status: 200, payload: { ok: true, connected: true, phoneNumber: digits, status: 'connected', message: 'Este número ya está conectado como Sub-Bot.' } }
    }

    const active = codigosActivos.get(digits)
    if (active && active.expira > Date.now()) {
        const code = String(active.codigo).replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
        return { status: 200, payload: { ok: true, code, pairingCode: code, formattedCode: active.codigo, phoneNumber: digits, status: 'pending', message: 'Código activo generado por Killua.' } }
    }
    if (active) codigosActivos.delete(digits)

    if (!global.conns) global.conns = []
    if (global.conns.filter(c => c && c.user).length >= 15) {
        return { status: 503, payload: { ok: false, error: 'No hay espacios disponibles para registrar un Sub-Bot.', status: 'full' } }
    }

    if (phoneInFlight.has(digits)) {
        return { status: 429, payload: { ok: false, error: 'Ya hay una solicitud de código en curso para este número.', status: 'busy' } }
    }
    phoneInFlight.add(digits)
    let result
    try {
        const pairFn = typeof global.killuaSubbotPairing === 'function' ? global.killuaSubbotPairing : assistant_accessSocket
        result = await pairFn({
            phoneNumber: digits,
            msg: null,
            conn: global.mainConn || global.conn || null,
            fromCommand: true,
            processMessageFn: global.processMessage
        })
    } finally {
        phoneInFlight.delete(digits)
    }

    if (result === 'Conectado') {
        return { status: 200, payload: { ok: true, connected: true, phoneNumber: digits, status: 'connected', message: 'Este número ya está conectado como Sub-Bot.' } }
    }

    const clean = typeof result === 'string' ? result.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() : ''
    if (!clean) {
        return { status: 502, payload: { ok: false, error: 'Killua no pudo generar el código de vinculación. Intenta de nuevo en unos segundos.', status: 'failed' } }
    }

    codigosActivos.set(digits, { codigo: result, expira: Date.now() + CODE_TTL_MS })

    if (typeof prefix === 'string' && prefix.trim() && prefix.trim().length <= 3) {
        try { setSocketPrefix(digits, prefix.trim()) } catch {}
    }

    return { status: 200, payload: { ok: true, code: clean, pairingCode: clean, formattedCode: result, phoneNumber: digits, status: 'pending', message: 'Código generado por Killua.' } }
}

async function handleCode(req, res) {
    if (!tokenOk(req)) {
        return sendJson(res, 401, { ok: false, error: 'No autorizado.' }, { 'WWW-Authenticate': 'Bearer' })
    }

    const now = Date.now()
    pruneMaps(now)
    const retryIp = checkIpLimit(clientIp(req), now)
    if (retryIp) {
        return sendJson(res, 429, { ok: false, error: 'Demasiadas solicitudes. Espera un momento.', retryAfter: retryIp }, { 'Retry-After': String(retryIp) })
    }

    let body
    try {
        body = await readBody(req)
    } catch {
        return sendJson(res, 400, { ok: false, error: 'No se pudo leer la solicitud.' })
    }
    if (body.tooBig) {
        return sendJson(res, 413, { ok: false, error: 'La solicitud es demasiado grande.' })
    }

    let parsed = {}
    if (body.raw && body.raw.trim()) {
        try {
            parsed = JSON.parse(body.raw)
        } catch {
            return sendJson(res, 400, { ok: false, error: 'El cuerpo debe ser JSON válido.' })
        }
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return sendJson(res, 400, { ok: false, error: 'El cuerpo debe ser un objeto JSON.' })
    }

    const digits = extractPhone(parsed)
    if (!digits) {
        return sendJson(res, 400, { ok: false, error: 'Falta el número de WhatsApp.' })
    }
    if (digits.length < 8 || digits.length > 15) {
        return sendJson(res, 400, { ok: false, error: 'El número debe tener entre 8 y 15 dígitos, con código de país.' })
    }

    const last = phoneHits.get(digits)
    if (last && now - last < PHONE_COOLDOWN_MS && !codigosActivos.has(digits)) {
        const retry = Math.max(1, Math.ceil((PHONE_COOLDOWN_MS - (now - last)) / 1000))
        return sendJson(res, 429, { ok: false, error: 'Ya pediste un código para este número. Espera unos segundos.', retryAfter: retry }, { 'Retry-After': String(retry) })
    }
    phoneHits.set(digits, now)

    try {
        const out = await requestPairingCode(digits, parsed.prefix ?? parsed.prefijo)
        return sendJson(res, out.status, out.payload)
    } catch (e) {
        console.error('[ SUBBOT API ] Error generando código:', e?.message || e)
        return sendJson(res, 500, { ok: false, error: 'Error interno al generar el código.' })
    }
}

async function handleRequest(req, res) {
    const url = new URL(req.url || '/', 'http://localhost')
    const pathname = url.pathname.replace(/\/+$/, '') || '/'

    if (req.method === 'OPTIONS') {
        res.writeHead(204, {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            'Access-Control-Max-Age': '86400'
        })
        return res.end()
    }

    if (pathname === '/api/health' && req.method === 'GET') {
        return sendJson(res, 200, {
            ok: true,
            service: 'Killua-AIcore',
            subbotApi: true,
            connected: Boolean(global.mainConn?.user || global.conn?.user),
            activeSubbots: getSubbotSessionsSnapshot().summary.connected
        })
    }

    if (pathname === '/api/subbots') {
        if (req.method !== 'GET') {
            return sendJson(res, 405, { ok: false, error: 'Método no permitido.' }, { Allow: 'GET, OPTIONS' })
        }
        if (!tokenOk(req)) {
            return sendJson(res, 401, { ok: false, error: 'No autorizado.' }, { 'WWW-Authenticate': 'Bearer' })
        }
        return sendJson(res, 200, { ok: true, ...getSubbotSessionsSnapshot() })
    }

    if (pathname === '/api/subbots/disconnect') {
        if (req.method !== 'POST') {
            return sendJson(res, 405, { ok: false, error: 'Método no permitido.' }, { Allow: 'POST, OPTIONS' })
        }
        if (!tokenOk(req)) {
            return sendJson(res, 401, { ok: false, error: 'No autorizado.' }, { 'WWW-Authenticate': 'Bearer' })
        }
        let body
        try {
            body = await readBody(req)
        } catch {
            return sendJson(res, 400, { ok: false, error: 'No se pudo leer la solicitud.' })
        }
        if (body.tooBig) {
            return sendJson(res, 413, { ok: false, error: 'La solicitud es demasiado grande.' })
        }
        let parsed = {}
        if (body.raw && body.raw.trim()) {
            try {
                parsed = JSON.parse(body.raw)
            } catch {
                return sendJson(res, 400, { ok: false, error: 'El cuerpo debe ser JSON válido.' })
            }
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            return sendJson(res, 400, { ok: false, error: 'El cuerpo debe ser un objeto JSON.' })
        }
        const digits = String(parsed.phoneNumber ?? parsed.phone ?? parsed.number ?? '').replace(/\D/g, '')
        if (!digits || digits.length < 8 || digits.length > 15) {
            return sendJson(res, 400, { ok: false, error: 'Falta un número de WhatsApp válido.' })
        }
        try {
            const result = await disconnectSubbotSession(digits)
            return sendJson(res, 200, { ok: true, disconnected: Boolean(result?.disconnected), phoneNumber: digits })
        } catch (e) {
            console.error('[ SUBBOT API ] Error desconectando Sub-Bot:', e?.message || e)
            return sendJson(res, 500, { ok: false, error: 'No se pudo desconectar el Sub-Bot.' })
        }
    }

    if (pathname === '/api/subbot/code') {
        if (req.method !== 'POST') {
            return sendJson(res, 405, { ok: false, error: 'Método no permitido.' }, { Allow: 'POST, OPTIONS' })
        }
        return handleCode(req, res)
    }

    return sendJson(res, 404, { ok: false, error: 'Ruta no encontrada.' })
}

export function startSubbotApi(options = {}) {
    if (server) return server
    const port = Number.isInteger(options.port) ? options.port : resolvePort()
    if (!port || port <= 0) return null
    const host = options.host || '0.0.0.0'

    const srv = http.createServer((req, res) => {
        handleRequest(req, res).catch(() => {
            try { sendJson(res, 500, { ok: false, error: 'Error interno.' }) } catch {}
        })
    })

    srv.on('error', (err) => {
        if (server === srv) server = null
        console.warn('[ SUBBOT API ] No se pudo abrir el puerto ' + port + ': ' + (err?.code || err?.message || err))
    })

    srv.listen(port, host, () => {
        console.log('[ SUBBOT API ] Escuchando en ' + host + ':' + port)
    })
    server = srv
    return srv
}

export function stopSubbotApi() {
    if (!server) return
    try { server.close() } catch {}
    server = null
}

export function resetSubbotApiLimits() {
    ipHits.clear()
    phoneHits.clear()
    phoneInFlight.clear()
}
