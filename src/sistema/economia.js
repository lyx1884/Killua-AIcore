/*
 # ------------√ ×------------
    # Economía Killua System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Sistema de economía 𝓚𝓲𝓵𝓵𝓾𝓪 con Zeni, perfiles, rangos, tienda, juegos y duelos
 # ------------√ ×------------
*/

export const CURRENCY = 'Zeni'
export const MAX_LEVEL = 100
export const MAX_AMOUNT = 1000000000000
export const WELCOME_BONUS = 500
export const DUEL_TTL_MS = 180000

export const COOLDOWNS = {
    work: 3 * 60 * 1000,
    crime: 5 * 60 * 1000,
    minar: 4 * 60 * 1000,
    pescar: 4 * 60 * 1000,
    cazar: 5 * 60 * 1000,
    robar: 8 * 60 * 1000,
    daily: 24 * 60 * 60 * 1000,
    weekly: 7 * 24 * 60 * 60 * 1000
}

export const RANKS = [
    { minLevel: 100, name: '👑 Rey 𝓚𝓲𝓵𝓵𝓾𝓪' },
    { minLevel: 75, name: '🌩️ Kanmuru' },
    { minLevel: 50, name: '⚡ Relámpago' },
    { minLevel: 30, name: '🗡️ Asesino Zoldyck' },
    { minLevel: 15, name: '🎯 Cazador' },
    { minLevel: 5, name: '🌀 Aprendiz Nen' },
    { minLevel: 1, name: '⚡ Novato' }
]

export const SHOP_ITEMS = [
    {
        id: 1,
        slug: 'yoyo',
        name: 'Yo-Yos de Killua',
        emoji: '🪀',
        price: 1500,
        type: 'permanent',
        desc: '+35% Zeni al usar .cazar y ventaja en duelos'
    },
    {
        id: 2,
        slug: 'pico',
        name: 'Pico Nen',
        emoji: '⛏️',
        price: 1200,
        type: 'permanent',
        desc: '+35% Zeni al usar .minar'
    },
    {
        id: 3,
        slug: 'cana',
        name: 'Caña Dorada',
        emoji: '🎣',
        price: 1200,
        type: 'permanent',
        desc: '+35% Zeni al usar .pescar'
    },
    {
        id: 4,
        slug: 'patineta',
        name: 'Patineta Eléctrica',
        emoji: '🛹',
        price: 2500,
        type: 'permanent',
        desc: '+30% Zeni en .work y mejor escape en .crime'
    },
    {
        id: 5,
        slug: 'escudo',
        name: 'Escudo Zoldyck',
        emoji: '🛡️',
        price: 1800,
        type: 'consumable',
        desc: 'Protege tu cartera de robos por 24 horas'
    },
    {
        id: 6,
        slug: 'suerte',
        name: 'Amuleto de Suerte',
        emoji: '🍀',
        price: 1000,
        type: 'consumable',
        desc: 'Aumenta tu suerte en apuestas por 30 minutos'
    },
    {
        id: 7,
        slug: 'xp',
        name: 'Multiplicador XP',
        emoji: '⚡',
        price: 1500,
        type: 'consumable',
        desc: 'Duplica toda la XP ganada durante 1 hora'
    },
    {
        id: 8,
        slug: 'caja',
        name: 'Caja Misteriosa',
        emoji: '🎁',
        price: 2000,
        type: 'consumable',
        desc: 'Abre una recompensa sorpresa de Zeni, XP u objetos'
    }
]

const WORK_MISSIONS = [
    'Escoltaste un paquete eléctrico por la Torre Celestial',
    'Completaste un encargo relámpago para la familia Zoldyck',
    'Reparaste el generador Nen del cuartel de 𝓚𝓲𝓵𝓵𝓾𝓪',
    'Entregaste informes secretos a la Asociación de Cazadores',
    'Entrenaste novatos en control de aura eléctrica',
    'Descifraste un contrato privado en Ciudad Yorkshin'
]

const CRIME_WINS = [
    'Interceptaste un cofre blindado en Yorkshin',
    'Saqueaste una subasta clandestina sin dejar rastro',
    'Hackeaste la bóveda del mercado negro en segundos',
    'Te llevaste un maletín de cristales Nen de un cartel rival'
]

const CRIME_FAILS = [
    'La seguridad de Yorkshin te atrapó y pagaste fianza',
    'Una trampa Nen activó la alarma y perdiste parte del botín',
    'Te acorraló un cazador de recompensas y cobró multa'
]

const MINE_FINDS = [
    'Cristal de Rayo Puro',
    'Gema Nen Azul',
    'Mineral Eléctrico',
    'Fragmento Zoldyck',
    'Cuarzo Relámpago'
]

const FISH_FINDS = [
    'Carpa Eléctrica',
    'Pez Dragón del Lago',
    'Trucha Dorada',
    'Anguila Nen',
    'Salmón Brillante'
]

const HUNT_FINDS = [
    'Lobo Relámpago',
    'Pantera de Sombras',
    'Bestia Nen Salvaje',
    'Halcón de Tormenta',
    'Oso Blindado'
]

const SLOTS_SYMBOLS = ['⚡', '💎', '🪀', '🍀', '👑', '🔥']

export function baseOf(jid) {
    return String(jid || '').split('@')[0].split(':')[0].replace(/[^\dA-Za-z._-]/g, '')
}

export function normJid(jid) {
    if (!jid || typeof jid !== 'string') return ''
    let j = jid.trim().replace(/:\d+(?=@|$)/, '')
    if (!j) return ''
    if (!j.includes('@')) {
        const digits = j.replace(/\D/g, '')
        if (!digits) return ''
        j = digits + '@s.whatsapp.net'
    }
    return j.replace(/@c\.us$/i, '@s.whatsapp.net')
}

export function mentionOf(jid) {
    const clean = normJid(jid)
    const base = baseOf(clean)
    return {
        jid: clean,
        tag: base ? '@' + base : '@usuario'
    }
}

export function formatZeni(n) {
    const num = Math.max(0, Math.floor(Number(n) || 0))
    return num.toLocaleString('en-US') + ' ' + CURRENCY
}

export function formatDuration(ms) {
    const totalSec = Math.max(1, Math.ceil((Number(ms) || 0) / 1000))
    const d = Math.floor(totalSec / 86400)
    const h = Math.floor((totalSec % 86400) / 3600)
    const m = Math.floor((totalSec % 3600) / 60)
    const s = totalSec % 60
    const parts = []
    if (d) parts.push(d + 'd')
    if (h) parts.push(h + 'h')
    if (m) parts.push(m + 'm')
    if (s && !d) parts.push(s + 's')
    return parts.join(' ') || '1s'
}

export function formatDate(ts) {
    try {
        return new Date(Number(ts) || Date.now()).toLocaleDateString('es-ES', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        })
    } catch {
        return 'Hoy'
    }
}

export function box(title, lines, footer = '') {
    const out = ['> 𝓚𝓲𝓵𝓵𝓾𝓪 ✦ *' + title + '*', '┌─']
    for (const line of lines) {
        if (line === '') out.push('│')
        else out.push('│ ' + line)
    }
    out.push('└─')
    if (footer) out.push('> ' + footer)
    return out.join('\n')
}

export async function sendEco(conn, from, msg, text, mentions = []) {
    const cleanMentions = [...new Set((mentions || []).map(normJid).filter(j => j && j.includes('@')))]
    return conn.sendMessage(from, { text: String(text), mentions: cleanMentions }, { quoted: msg })
}

export function ensureDb() {
    if (!global.db) global.db = { data: {} }
    if (!global.db.data) global.db.data = {}
    if (!global.db.data.users) global.db.data.users = {}
    return global.db.data.users
}

export function saveDb() {
    try {
        if (typeof global.db?.write === 'function') global.db.write()
    } catch {}
}

export async function resolveCanonicalJid(conn, from, jid, altJid) {
    const candidate = normJid(jid)
    const alt = normJid(altJid)
    if (candidate && candidate.endsWith('@s.whatsapp.net')) return candidate
    if (alt && alt.endsWith('@s.whatsapp.net')) return alt
    try {
        if (typeof global.resolveLidToPnJid === 'function') {
            const resolved = await global.resolveLidToPnJid(conn, from, candidate || jid, alt || altJid)
            const clean = normJid(resolved)
            if (clean && clean.endsWith('@s.whatsapp.net')) return clean
        }
    } catch {}
    if (candidate && candidate.endsWith('@lid')) {
        try {
            const pn = await conn?.signalRepository?.lidMapping?.getPNForLID(candidate)
            const clean = normJid(pn)
            if (clean) return clean
        } catch {}
    }
    return candidate || alt || ''
}

export function contextInfoOf(msg) {
    const m = msg?.message || {}
    for (const v of Object.values(m)) {
        if (v && typeof v === 'object' && v.contextInfo) return v.contextInfo
    }
    return null
}

export async function extractTargetJid(conn, from, msg, args = [], allowRawNumber = true) {
    const ci = contextInfoOf(msg)
    let raw = ''
    if (Array.isArray(ci?.mentionedJid) && ci.mentionedJid[0]) {
        raw = ci.mentionedJid[0]
    } else if (ci?.participant) {
        raw = ci.participant
    } else if (allowRawNumber) {
        const token = (args || []).find(a => /^@\d{6,}$/.test(String(a || '')) || /^\d{8,15}$/.test(String(a || '')))
        if (token) raw = String(token).replace(/\D/g, '') + '@s.whatsapp.net'
    }
    if (!raw) return ''
    return resolveCanonicalJid(conn, from, raw)
}

export function getAmountArg(args = []) {
    for (const a of args || []) {
        const s = String(a || '').trim()
        if (!s || s.startsWith('@')) continue
        if (/^(all|todo|half|mitad|\d+)$/i.test(s)) return s
    }
    return ''
}

export function parseAmount(raw, maxAvailable = Infinity) {
    const s = String(raw || '').trim().toLowerCase()
    if (!s) return null
    if (s === 'all' || s === 'todo') {
        const v = Math.floor(Number(maxAvailable) || 0)
        return v >= 1 && v <= MAX_AMOUNT ? v : null
    }
    if (s === 'half' || s === 'mitad') {
        const v = Math.floor((Number(maxAvailable) || 0) / 2)
        return v >= 1 && v <= MAX_AMOUNT ? v : null
    }
    if (!/^\d+$/.test(s)) return null
    const n = Number(s)
    if (!Number.isSafeInteger(n) || n < 1 || n > MAX_AMOUNT) return null
    return n
}

export function rankForLevel(level) {
    const lv = Math.max(1, Math.floor(Number(level) || 1))
    for (const r of RANKS) {
        if (lv >= r.minLevel) return r.name
    }
    return RANKS[RANKS.length - 1].name
}

export function xpNeededFor(level) {
    const lv = Math.max(1, Math.floor(Number(level) || 1))
    return 150 + (lv - 1) * 100
}

export function xpBar(xp, needed, size = 10) {
    const ratio = needed > 0 ? Math.max(0, Math.min(1, xp / needed)) : 1
    const filled = Math.round(ratio * size)
    return '▰'.repeat(filled) + '▱'.repeat(Math.max(0, size - filled)) + ' ' + Math.round(ratio * 100) + '%'
}

export function findUserKey(canonicalJid, senderIds) {
    const users = ensureDb()
    const clean = normJid(canonicalJid)
    if (clean && users[clean]?.economia?.registered) return clean
    if (senderIds) {
        for (const id of senderIds) {
            const n = normJid(id)
            if (n && users[n]?.economia?.registered) return n
        }
    }
    return clean
}

export function getEco(userKey) {
    const users = ensureDb()
    const key = normJid(userKey)
    if (!key) return null
    const u = users[key]
    if (!u || !u.economia || !u.economia.registered) return null
    normalizeEcoShape(u)
    return u.economia
}

function normalizeEcoShape(u) {
    const e = u.economia
    e.wallet = Math.max(0, Math.floor(Number(e.wallet) || 0))
    e.bank = Math.max(0, Math.floor(Number(e.bank) || 0))
    e.level = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(e.level) || 1)))
    e.xp = Math.max(0, Math.floor(Number(e.xp) || 0))
    e.wins = Math.max(0, Math.floor(Number(e.wins) || 0))
    e.losses = Math.max(0, Math.floor(Number(e.losses) || 0))
    e.streak = Math.max(0, Math.floor(Number(e.streak) || 0))
    if (!e.cooldowns || typeof e.cooldowns !== 'object') e.cooldowns = {}
    if (!e.inventory || typeof e.inventory !== 'object') e.inventory = {}
    if (!e.buffs || typeof e.buffs !== 'object') e.buffs = { luckUntil: 0, xpUntil: 0, shieldUntil: 0 }
    u.coin = e.wallet + e.bank
    return e
}

export function syncCoin(userKey) {
    const users = ensureDb()
    const key = normJid(userKey)
    const u = users[key]
    if (u?.economia) u.coin = (u.economia.wallet || 0) + (u.economia.bank || 0)
}

export function registerProfile(userKey, name) {
    const users = ensureDb()
    const key = normJid(userKey)
    const cleanName = sanitizeDisplayName(name) || 'Usuario'
    if (!users[key] || typeof users[key] !== 'object') {
        users[key] = {
            name: cleanName,
            banned: false,
            level: 1,
            exp: 0,
            coin: 0,
            totalCommands: 0,
            lastSeen: Date.now()
        }
    }
    if (users[key].economia?.registered) {
        return { already: true, eco: normalizeEcoShape(users[key]) }
    }
    users[key].economia = {
        registered: true,
        name: cleanName,
        registeredAt: Date.now(),
        wallet: WELCOME_BONUS,
        bank: 0,
        level: 1,
        xp: 0,
        wins: 0,
        losses: 0,
        streak: 0,
        lastDailyAt: 0,
        cooldowns: {},
        inventory: {},
        buffs: {
            luckUntil: 0,
            xpUntil: 0,
            shieldUntil: 0
        }
    }
    normalizeEcoShape(users[key])
    saveDb()
    return { already: false, eco: users[key].economia }
}

export function addXp(eco, baseAmount) {
    const now = Date.now()
    const mult = (eco.buffs?.xpUntil || 0) > now ? 2 : 1
    const gained = Math.max(1, Math.floor((Number(baseAmount) || 0) * mult))
    const oldLevel = eco.level
    if (eco.level >= MAX_LEVEL) {
        eco.level = MAX_LEVEL
        eco.xp = 0
        return { gained, mult, leveledUp: false, oldLevel, newLevel: MAX_LEVEL }
    }
    eco.xp += gained
    while (eco.level < MAX_LEVEL) {
        const needed = xpNeededFor(eco.level)
        if (eco.xp < needed) break
        eco.xp -= needed
        eco.level += 1
    }
    if (eco.level >= MAX_LEVEL) eco.xp = 0
    return { gained, mult, leveledUp: eco.level > oldLevel, oldLevel, newLevel: eco.level }
}

export function hasItem(eco, slug) {
    return (Number(eco?.inventory?.[slug]) || 0) > 0
}

export function itemCount(eco) {
    return Object.values(eco?.inventory || {}).reduce((acc, v) => acc + Math.max(0, Number(v) || 0), 0)
}

export function findShopItem(query) {
    const q = String(query || '').trim().toLowerCase()
    if (!q) return null
    const asNum = Number(q)
    if (Number.isInteger(asNum)) {
        const byId = SHOP_ITEMS.find(i => i.id === asNum)
        if (byId) return byId
    }
    return SHOP_ITEMS.find(i =>
        i.slug === q ||
        i.name.toLowerCase() === q ||
        i.name.toLowerCase().includes(q)
    ) || null
}

export function checkCooldown(eco, key) {
    const duration = COOLDOWNS[key] || 0
    const last = Number(eco.cooldowns?.[key]) || 0
    const left = last + duration - Date.now()
    return left > 0 ? left : 0
}

export function setCooldown(eco, key) {
    if (!eco.cooldowns) eco.cooldowns = {}
    eco.cooldowns[key] = Date.now()
}

export function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min
}

export function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)]
}

export function getDuelMap() {
    if (!(global.killuaDuels instanceof Map)) global.killuaDuels = new Map()
    const now = Date.now()
    for (const [k, v] of global.killuaDuels.entries()) {
        if (!v || now > v.expiresAt) global.killuaDuels.delete(k)
    }
    return global.killuaDuels
}

export function duelKey(chatJid, targetJid) {
    return String(chatJid) + '::' + normJid(targetJid)
}

export function createDuel(chatJid, challengerJid, targetJid, bet) {
    const map = getDuelMap()
    const key = duelKey(chatJid, targetJid)
    const entry = {
        chatJid: String(chatJid),
        challenger: normJid(challengerJid),
        target: normJid(targetJid),
        bet,
        createdAt: Date.now(),
        expiresAt: Date.now() + DUEL_TTL_MS
    }
    map.set(key, entry)
    return entry
}

export function getPendingDuel(chatJid, targetJid) {
    const map = getDuelMap()
    return map.get(duelKey(chatJid, targetJid)) || null
}

export function deletePendingDuel(chatJid, targetJid) {
    const map = getDuelMap()
    return map.delete(duelKey(chatJid, targetJid))
}

export function applyGodmode(userKey, fallbackName = 'Owner') {
    const users = ensureDb()
    const key = normJid(userKey)
    if (!users[key]?.economia?.registered) {
        registerProfile(key, fallbackName)
    }
    const eco = normalizeEcoShape(users[key])
    eco.level = MAX_LEVEL
    eco.xp = 0
    eco.wallet = 999999999
    eco.bank = 999999999
    for (const item of SHOP_ITEMS) {
        eco.inventory[item.slug] = item.type === 'permanent' ? 1 : Math.max(10, Number(eco.inventory[item.slug]) || 0)
    }
    const now = Date.now()
    eco.buffs.shieldUntil = now + 30 * 24 * 60 * 60 * 1000
    eco.buffs.xpUntil = now + 30 * 24 * 60 * 60 * 1000
    eco.buffs.luckUntil = now + 30 * 24 * 60 * 60 * 1000
    syncCoin(key)
    saveDb()
    return eco
}

export function getLeaderboard(limit = 10) {
    const users = ensureDb()
    const list = []
    for (const [jid, u] of Object.entries(users)) {
        if (!u?.economia?.registered) continue
        const eco = normalizeEcoShape(u)
        const clean = normJid(jid)
        if (!clean) continue
        list.push({
            jid: clean,
            name: eco.name,
            level: eco.level,
            rank: rankForLevel(eco.level),
            wallet: eco.wallet,
            bank: eco.bank,
            total: eco.wallet + eco.bank
        })
    }
    list.sort((a, b) => b.total - a.total || b.level - a.level)
    return list.slice(0, limit)
}

export function rollWork(eco) {
    const base = randInt(160, 360)
    const bonus = hasItem(eco, 'patineta') ? Math.round(base * 0.3) : 0
    const reward = base + bonus
    const xp = randInt(25, 45)
    return { mission: pickRandom(WORK_MISSIONS), base, bonus, reward, xp }
}

export function rollMine(eco) {
    const base = randInt(180, 420)
    const bonus = hasItem(eco, 'pico') ? Math.round(base * 0.35) : 0
    const reward = base + bonus
    const xp = randInt(30, 50)
    return { find: pickRandom(MINE_FINDS), base, bonus, reward, xp }
}

export function rollFish(eco) {
    const base = randInt(150, 390)
    const bonus = hasItem(eco, 'cana') ? Math.round(base * 0.35) : 0
    const reward = base + bonus
    const xp = randInt(25, 48)
    return { find: pickRandom(FISH_FINDS), base, bonus, reward, xp }
}

export function rollHunt(eco) {
    const base = randInt(220, 480)
    const bonus = hasItem(eco, 'yoyo') ? Math.round(base * 0.35) : 0
    const reward = base + bonus
    const xp = randInt(35, 60)
    return { find: pickRandom(HUNT_FINDS), base, bonus, reward, xp }
}

export function rollCrime(eco) {
    const chance = hasItem(eco, 'patineta') ? 0.65 : 0.52
    const win = Math.random() < chance
    if (win) {
        return { win: true, text: pickRandom(CRIME_WINS), amount: randInt(400, 950), xp: randInt(45, 75) }
    }
    const maxFine = Math.min(eco.wallet, randInt(180, 450))
    return { win: false, text: pickRandom(CRIME_FAILS), amount: maxFine, xp: randInt(10, 20) }
}

export function rollSlots(eco, bet) {
    const lucky = (eco.buffs?.luckUntil || 0) > Date.now()
    const a = pickRandom(SLOTS_SYMBOLS)
    let b = pickRandom(SLOTS_SYMBOLS)
    let c = pickRandom(SLOTS_SYMBOLS)
    if (lucky && a !== b && b !== c && Math.random() < 0.25) b = a
    let multiplier = 0
    if (a === b && b === c) {
        multiplier = a === '👑' ? 5 : (a === '⚡' || a === '💎' ? 4 : 3)
    } else if (a === b || b === c || a === c) {
        multiplier = 1.5
    }
    const payout = Math.floor(bet * multiplier)
    return { reels: [a, b, c], multiplier, payout, profit: payout - bet }
}

export function buildNotRegisteredText(usedPrefix, targetSelf = true, targetMentionTag = '') {
    if (targetSelf) {
        return box('Registro Requerido', [
            '⚠️ Todavía no tienes un perfil en la economía de *𝓚𝓲𝓵𝓵𝓾𝓪*.',
            '📌 Regístrate con: `' + usedPrefix + 'registrar TuNombre`',
            '⚡ Recibirás *' + formatZeni(WELCOME_BONUS) + '* de bienvenida.'
        ])
    }
    return box('Perfil No Registrado', [
        '⚠️ ' + targetMentionTag + ' todavía no está registrado en la economía de *𝓚𝓲𝓵𝓵𝓾𝓪*.',
        '📌 Puede registrarse con: `' + usedPrefix + 'registrar`'
    ])
}

export function activeBuffsList(eco) {
    const now = Date.now()
    const list = []
    if ((eco.buffs?.shieldUntil || 0) > now) list.push('🛡️ Escudo (' + formatDuration(eco.buffs.shieldUntil - now) + ')')
    if ((eco.buffs?.luckUntil || 0) > now) list.push('🍀 Suerte (' + formatDuration(eco.buffs.luckUntil - now) + ')')
    if ((eco.buffs?.xpUntil || 0) > now) list.push('⚡ XP x2 (' + formatDuration(eco.buffs.xpUntil - now) + ')')
    return list
}

export const DEFAULT_AVATAR = 'https://cdn.ryuzei.xyz/files/ut77qjd.jpeg'

export function sanitizeDisplayName(name) {
    const cleaned = String(name || '')
        .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\uFFF0-\uFFFF\u2800\u3164]/g, '')
        .replace(/[\r\n*_`~]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 22)
    return cleaned
}

export function formatCompactDuration(ms) {
    const totalSec = Math.max(1, Math.ceil((Number(ms) || 0) / 1000))
    const d = Math.floor(totalSec / 86400)
    const h = Math.floor((totalSec % 86400) / 3600)
    const m = Math.floor((totalSec % 3600) / 60)
    if (d) return d + 'd' + (h ? ' ' + h + 'h' : '')
    if (h) return h + 'h' + (m ? ' ' + m + 'm' : '')
    if (m) return m + 'm'
    return totalSec + 's'
}

export function formatNumber(n) {
    return Math.max(0, Math.floor(Number(n) || 0)).toLocaleString('en-US')
}

export function profileXpBar(xp, needed, size = 8) {
    const ratio = needed > 0 ? Math.max(0, Math.min(1, xp / needed)) : 1
    const filled = Math.round(ratio * size)
    return '▰'.repeat(filled) + '▱'.repeat(Math.max(0, size - filled)) + ' ' + Math.round(ratio * 100) + '%'
}

export function profileBuffLines(eco) {
    const now = Date.now()
    const list = []
    if ((eco.buffs?.shieldUntil || 0) > now) list.push('🛡️ Escudo · ' + formatCompactDuration(eco.buffs.shieldUntil - now))
    if ((eco.buffs?.luckUntil || 0) > now) list.push('🍀 Suerte · ' + formatCompactDuration(eco.buffs.luckUntil - now))
    if ((eco.buffs?.xpUntil || 0) > now) list.push('⚡ XP x2 · ' + formatCompactDuration(eco.buffs.xpUntil - now))
    return list
}

export function buildProfileCaption(eco, mentionTag) {
    const name = sanitizeDisplayName(eco.name)
    const level = Math.max(1, Math.floor(Number(eco.level) || 1))
    const maxed = level >= MAX_LEVEL
    const needed = xpNeededFor(level)
    const bar = maxed ? profileXpBar(1, 1) : profileXpBar(eco.xp, needed)
    const xpLabel = maxed ? 'XP MAX' : 'XP ' + Math.max(0, Math.floor(Number(eco.xp) || 0)) + '/' + needed
    const userLines = [
        '│ 👤 ' + mentionTag,
    ]
    if (name) userLines.push('│ 🏷️ ' + name)
    userLines.push('│ 🏅 ' + rankForLevel(level))
    userLines.push('│ ⭐ Nivel ' + level + ' · ' + xpLabel)
    userLines.push('│ ' + bar)

    const blocks = [
        '*✦ 𝓟𝓮𝓻𝓯𝓲𝓵 𝓚𝓲𝓵𝓵𝓾𝓪 ✦*',
        '',
        '╭─「 *Usuario* 」',
        ...userLines,
        '╰───────────',
        '',
        '╭─「 *Economía* 」',
        '│ ⚡ Cartera: ' + formatNumber(eco.wallet),
        '│ 🏦 Banco: ' + formatNumber(eco.bank),
        '│ 💎 Total: ' + formatNumber((eco.wallet || 0) + (eco.bank || 0)) + ' Zeni',
        '╰───────────',
        '',
        '╭─「 *Actividad* 」',
        '│ 🎒 Objetos: ' + itemCount(eco),
        '│ ⚔️ Duelos: ' + (eco.wins || 0) + 'W / ' + (eco.losses || 0) + 'L',
        '│ 🔥 Racha: ' + (eco.streak || 0) + ((eco.streak || 0) === 1 ? ' día' : ' días'),
        '│ 📅 Registro: ' + formatDate(eco.registeredAt),
        '╰───────────'
    ]
    const buffs = profileBuffLines(eco)
    if (buffs.length) {
        blocks.push('', '╭─「 *Buffs Activos* 」')
        for (const b of buffs) blocks.push('│ ' + b)
        blocks.push('╰───────────')
    }
    return blocks.join('\n')
}

export const KILLUA_PROFILE_IMAGES = [
    'https://upload.hackstorex.com/uploads/8fa7768033e55e7d6e324c56096698b1.jpg',
    'https://cdn.nexylight.xyz/files/sq8pum.jpeg',
    'https://static.wikia.nocookie.net/hunterxhunter/images/b/bd/HxH2011_EP147_Killua_Portrait.png/revision/latest?format=original',
    'https://static.wikia.nocookie.net/hunterxhunter/images/d/dc/Killua_close_up.png/revision/latest?format=original',
    'https://static.wikia.nocookie.net/hunterxhunter/images/1/1d/KilluaLightning.png/revision/latest?format=original',
    'https://static.wikia.nocookie.net/hunterxhunter/images/a/ad/Killua%27s_godspeed_mode.png/revision/latest?format=original',
    'https://static.wikia.nocookie.net/hunterxhunter/images/b/b7/Killua_activating_Godspeed.png/revision/latest?format=original',
    'https://static.wikia.nocookie.net/hunterxhunter/images/d/d0/2011_EP119_Killua_Godspeed.png/revision/latest?format=original',
    'https://static.wikia.nocookie.net/hunterxhunter/images/3/3b/Killua_Godspeed_EP119_IMG1.png/revision/latest?format=original',
    'https://static.wikia.nocookie.net/hunterxhunter/images/0/08/Killua_Godspeed_EP119_IMG2.png/revision/latest?format=original',
    'https://static.wikia.nocookie.net/hunterxhunter/images/1/14/2011_EP142_ED_Card_Killua.png/revision/latest?format=original',
    'https://static.wikia.nocookie.net/hunterxhunter/images/2/24/118_Killua%27s_lethal_look.png/revision/latest?format=original',
    'https://static.wikia.nocookie.net/hunterxhunter/images/7/78/Killua_Zoldyck_HCE_Portrait.png/revision/latest?format=original',
    'https://static.wikia.nocookie.net/hunterxhunter/images/2/2f/Killua_Zoldyck_GI_Portrait.png/revision/latest?format=original',
    'https://static.wikia.nocookie.net/hunterxhunter/images/f/f5/2011_EP85_Killua_smiles_at_Gon.png/revision/latest?format=original',
    'https://static.wikia.nocookie.net/hunterxhunter/images/c/c3/HxH2011_EP27_Killua_smiles_at_Gon.png/revision/latest?format=original'
]

export function pickKilluaProfileImage(exclude = '') {
    const pool = KILLUA_PROFILE_IMAGES.filter(url => url !== exclude)
    const list = pool.length ? pool : KILLUA_PROFILE_IMAGES
    return list[Math.floor(Math.random() * list.length)]
}

export async function sendProfileCard(conn, from, msg, text, mentions) {
    const cleanMentions = [...new Set((mentions || []).map(normJid).filter(j => j && j.includes('@')))]
    const first = pickKilluaProfileImage()
    const second = pickKilluaProfileImage(first)
    for (const url of [first, second]) {
        if (!url) continue
        try {
            return await conn.sendMessage(from, { image: { url }, caption: String(text), mentions: cleanMentions }, { quoted: msg })
        } catch {}
    }
    return conn.sendMessage(from, { text: String(text), mentions: cleanMentions }, { quoted: msg })
}
