/*
 # ------------√ ×------------
    # Mini-Bot Session Bridge
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Puente que carga la sesión personal del mini-bot desde el módulo externo mini-Wa
 # ------------√ ×------------
*/
import fs from 'fs'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
const BOT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
if (!process.env.MINI_WA_ROOT) process.env.MINI_WA_ROOT = BOT_ROOT

async function loadMiniWa(sub, file) {
    const candidates = []
    if (process.env.MINI_WA_PATH) {
        const base = path.resolve(process.env.MINI_WA_PATH)
        candidates.push(pathToFileURL(fs.existsSync(path.join(base, 'src', file)) ? path.join(base, 'src', file) : base).href)
    }
    candidates.push('mini-wa/' + sub)
    for (const c of candidates) {
        try { return await import(c) } catch (e) {
            if (e?.code !== 'ERR_MODULE_NOT_FOUND' && e?.code !== 'MODULE_NOT_FOUND') console.warn('[mini-Wa] No se pudo cargar ' + c + ': ' + (e?.message || e))
        }
    }
    if (!global.__miniWaMissingWarned) {
        global.__miniWaMissingWarned = true
        console.warn('[mini-Wa] Módulo no instalado. El mini-bot queda desactivado y Killua-AIcore sigue funcionando normal. Instala con: npm install github:lyx1884/mini-Wa (repo privado, necesita credenciales de GitHub).')
    }
    return null
}

const mod = await loadMiniWa('session', 'minibot-session.js')

export const PERSONAL_SESSION_DIR = path.join(BOT_ROOT, 'sessions', 'minibot-owner')
export const setPersonalSessionDeps = (...args) => mod ? mod.setPersonalSessionDeps(...args) : undefined
export const personalSessionHasCreds = (...args) => mod ? mod.personalSessionHasCreds(...args) : undefined
export const formatPairingCode = (...args) => mod ? mod.formatPairingCode(...args) : undefined
export const getPersonalSessionInfo = (...args) => mod ? mod.getPersonalSessionInfo(...args) : undefined
export const personalSessionStatusText = (...args) => mod ? mod.personalSessionStatusText(...args) : undefined
export const startPersonalPairing = async (...args) => mod ? mod.startPersonalPairing(...args) : { ok: false, message: '❌ El módulo mini-Wa no está instalado en el servidor.' }
export const disconnectPersonalSession = (...args) => mod ? mod.disconnectPersonalSession(...args) : undefined
export const closePersonalSessionForExit = (...args) => mod ? mod.closePersonalSessionForExit(...args) : undefined
export const autoStartPersonalSession = async (...args) => mod ? mod.autoStartPersonalSession(...args) : false
export const handlePersonalMessage = async (...args) => mod ? mod.handlePersonalMessage(...args) : 'ignored'
export const miniWaLoaded = !!mod
