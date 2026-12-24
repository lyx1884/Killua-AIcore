/*
 # ------------√ ×------------
    # Mini-Bot Bridge
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Puente que carga el mini-bot desde el módulo externo mini-Wa y evita que Killua-AIcore falle si no está instalado
 # ------------√ ×------------
*/
import fs from 'fs'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import { ensureMiniWaInstalled } from './mini-wa-sync.js'
const BOT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
if (!process.env.MINI_WA_ROOT) process.env.MINI_WA_ROOT = BOT_ROOT

async function loadMiniWa(sub, file, retried = false) {
    const candidates = []
    if (process.env.MINI_WA_PATH) {
        const base = path.resolve(process.env.MINI_WA_PATH)
        candidates.push(pathToFileURL(fs.existsSync(path.join(base, 'src', file)) ? path.join(base, 'src', file) : base).href)
    }
    const localEntry = path.join(BOT_ROOT, 'node_modules', 'mini-wa', 'src', file)
    if (retried && fs.existsSync(localEntry)) candidates.push(pathToFileURL(localEntry).href)
    candidates.push('mini-wa/' + sub)
    for (const c of candidates) {
        try { return await import(c) } catch (e) {
            if (e?.code !== 'ERR_MODULE_NOT_FOUND' && e?.code !== 'MODULE_NOT_FOUND') console.warn('[mini-Wa] No se pudo cargar ' + c + ': ' + (e?.message || e))
        }
    }
    if (!retried && !process.env.MINI_WA_PATH && ensureMiniWaInstalled()) {
        retried = true
        return loadMiniWa(sub, file, true)
    }
    if (!global.__miniWaMissingWarned) {
        global.__miniWaMissingWarned = true
        console.warn('[mini-Wa] Módulo no instalado. El mini-bot queda desactivado y Killua-AIcore sigue funcionando normal. Revisa que el servidor tenga acceso a GitHub para descargar el repo privado lyx1884/mini-Wa.')
    }
    return null
}

const mod = await loadMiniWa('minibot', 'minibot.js')

export const PROJECT_ROOT = BOT_ROOT
export const DEFAULT_AWAY_MESSAGE = mod ? mod.DEFAULT_AWAY_MESSAGE : undefined
export const DEFAULT_AWAY_PROMPT = mod ? mod.DEFAULT_AWAY_PROMPT : undefined
export const DEFAULT_XAI_MODEL = mod ? mod.DEFAULT_XAI_MODEL : undefined
export const AWAY_COOLDOWN_MS = mod ? mod.AWAY_COOLDOWN_MS : undefined
export const AWAY_AI_COOLDOWN_MS = mod ? mod.AWAY_AI_COOLDOWN_MS : undefined
export const loadEnvFile = (...args) => mod ? mod.loadEnvFile(...args) : undefined
export const getXaiApiKey = (...args) => mod ? mod.getXaiApiKey(...args) : undefined
export const activeAiProvider = (...args) => mod ? mod.activeAiProvider(...args) : undefined
export const normalizeJid = (...args) => mod ? mod.normalizeJid(...args) : undefined
export const getOwnerEntries = (...args) => mod ? mod.getOwnerEntries(...args) : undefined
export const idsMatchOwner = (...args) => mod ? mod.idsMatchOwner(...args) : undefined
export const getMiniState = (...args) => mod ? mod.getMiniState(...args) : undefined
export const isAwayActive = (...args) => mod ? mod.isAwayActive(...args) : undefined
export const trackMiniBotSentMessage = (...args) => mod ? mod.trackMiniBotSentMessage(...args) : undefined
export const isMiniBotSentMessage = (...args) => mod ? mod.isMiniBotSentMessage(...args) : undefined
export const clearTrackedMiniBotMessages = (...args) => mod ? mod.clearTrackedMiniBotMessages(...args) : undefined
export const detectOwnerPrivateChat = (...args) => mod ? mod.detectOwnerPrivateChat(...args) : undefined
export const unwrapMessageContent = (...args) => mod ? mod.unwrapMessageContent(...args) : undefined
export const extractBody = (...args) => mod ? mod.extractBody(...args) : undefined
export const extractContextInfo = (...args) => mod ? mod.extractContextInfo(...args) : undefined
export const parseMiniCommand = (...args) => mod ? mod.parseMiniCommand(...args) : undefined
export const rawTailText = (...args) => mod ? mod.rawTailText(...args) : undefined
export const safeResolve = (...args) => mod ? mod.safeResolve(...args) : undefined
export const listDirectory = (...args) => mod ? mod.listDirectory(...args) : undefined
export const handleFolderNumberReply = (...args) => mod ? mod.handleFolderNumberReply(...args) : undefined
export const cpuUsagePercent = (...args) => mod ? mod.cpuUsagePercent(...args) : undefined
export const diskUsage = (...args) => mod ? mod.diskUsage(...args) : undefined
export const serverMetricsText = (...args) => mod ? mod.serverMetricsText(...args) : undefined
export const setMiniBotRuntime = (...args) => mod ? mod.setMiniBotRuntime(...args) : undefined
export const awaySummaryLabel = (...args) => mod ? mod.awaySummaryLabel(...args) : undefined
export const awayStatusText = (...args) => mod ? mod.awayStatusText(...args) : undefined
export const miniMenuText = (...args) => mod ? mod.miniMenuText(...args) : undefined
export const fetchLiveGroups = (...args) => mod ? mod.fetchLiveGroups(...args) : undefined
export const reactToMessage = (...args) => mod ? mod.reactToMessage(...args) : undefined
export const isMiniBotErrorReply = (...args) => mod ? mod.isMiniBotErrorReply(...args) : undefined
export const runMiniCommand = (...args) => mod ? mod.runMiniCommand(...args) : undefined
export const handleOwnerMiniBot = async (...args) => mod ? mod.handleOwnerMiniBot(...args) : false
export const isBlockedByMiniBotMode = (...args) => mod ? mod.isBlockedByMiniBotMode(...args) : false
export const resetAwayCooldown = (...args) => mod ? mod.resetAwayCooldown(...args) : undefined
export const setAwayCooldownEntry = (...args) => mod ? mod.setAwayCooldownEntry(...args) : undefined
export const handleAwayAutoReply = (...args) => mod ? mod.handleAwayAutoReply(...args) : undefined
export const AWAY_HISTORY_TTL_MS = mod ? mod.AWAY_HISTORY_TTL_MS : undefined
export const AWAY_STATIC_COOLDOWN_MS = mod ? mod.AWAY_STATIC_COOLDOWN_MS : undefined
export const resetAwayHistory = (...args) => mod ? mod.resetAwayHistory(...args) : undefined
export const extractXaiText = (...args) => mod ? mod.extractXaiText(...args) : undefined
export const extractGeminiText = (...args) => mod ? mod.extractGeminiText(...args) : undefined
export const extractChatGptText = (...args) => mod ? mod.extractChatGptText(...args) : undefined
export const generateAwayReply = (...args) => mod ? mod.generateAwayReply(...args) : undefined
export const handlePersonalAwayAutoReply = (...args) => mod ? mod.handlePersonalAwayAutoReply(...args) : undefined
export const miniWaLoaded = !!mod
