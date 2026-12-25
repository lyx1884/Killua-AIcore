/*
 # ------------√ ×------------
    # Mini-Wa Bridge System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Descarga el módulo privado mini-Wa con las credenciales del servidor, lo carga de forma segura y reexporta el mini-bot y su sesión personal
 # ------------√ ×------------
*/
import fs from 'fs'
import path from 'path'
import { execFileSync } from 'child_process'
import { fileURLToPath, pathToFileURL } from 'url'

const BOT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const REPO_PATH = 'lyx1884/mini-Wa.git'
const PLAIN_URL = 'https://github.com/' + REPO_PATH
const GIT_TIMEOUT_MS = 30000

export function redactSecrets(text) {
    let out = String(text ?? '')
    out = out.replace(/(https?:\/\/)[^\s@\/]+@/gi, '$1***@')
    out = out.replace(/(authorization:\s*basic\s+)[A-Za-z0-9+\/=]+/gi, '$1***')
    out = out.replace(/\b(gh[pousr]_|github_pat_)[A-Za-z0-9_]+/g, '$1***')
    return out
}

function gitEnv() {
    return { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: 'echo', SSH_ASKPASS: 'echo', GCM_INTERACTIVE: 'never' }
}

function runGit(args, cwd = BOT_ROOT) {
    return execFileSync('git', args, { cwd, encoding: 'utf8', timeout: GIT_TIMEOUT_MS, killSignal: 'SIGKILL', stdio: ['ignore', 'pipe', 'pipe'], env: gitEnv() })
}

function decodeMaybe(v) {
    try { return decodeURIComponent(v) } catch { return v }
}

export function credentialsFromRemoteUrl(url) {
    const m = String(url || '').trim().match(/^https?:\/\/([^@\/\s]+)@github\.com\//i)
    if (!m) return null
    const cred = m[1]
    const idx = cred.indexOf(':')
    if (idx === -1) return { user: 'x-access-token', token: decodeMaybe(cred) }
    return { user: decodeMaybe(cred.slice(0, idx)) || 'x-access-token', token: decodeMaybe(cred.slice(idx + 1)) }
}

export function resolveGitCredentials({ env = process.env, remoteUrl } = {}) {
    const token = env.MINI_WA_TOKEN || env.ACCESS_TOKEN || env.GITHUB_TOKEN || env.GIT_TOKEN
    if (token) {
        const user = env.USERNAME_GIT || env.GIT_USERNAME || env.GITHUB_USERNAME || 'x-access-token'
        return { user, token, source: 'env' }
    }
    let remote = remoteUrl
    if (remote === undefined) {
        try { remote = runGit(['remote', 'get-url', 'origin']).trim() } catch { remote = '' }
    }
    const fromRemote = credentialsFromRemoteUrl(remote)
    if (fromRemote && fromRemote.token) return { ...fromRemote, source: 'origin' }
    return null
}

export function buildAuthHeader(creds) {
    if (!creds || !creds.token) return null
    return 'AUTHORIZATION: basic ' + Buffer.from(String(creds.user || 'x-access-token') + ':' + String(creds.token)).toString('base64')
}

function authArgs(creds) {
    const header = buildAuthHeader(creds)
    return header ? ['-c', 'http.extraheader=' + header] : []
}

function quietMiniWaNotice() {
    return Boolean(process.env.TERMUX_VERSION) && !resolveGitCredentials()
}

function shortReason(e) {
    const raw = String(e?.stderr || e?.stdout || e?.message || e || 'error desconocido')
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    const useful = lines.filter(l => /fatal|error|denied|not found|Authentication|could not/i.test(l))
    return redactSecrets((useful.length ? useful : lines).slice(0, 2).join(' | ')).slice(0, 300)
}

function targetDir() {
    return path.join(BOT_ROOT, 'node_modules', 'mini-wa')
}

function installed(dir) {
    return fs.existsSync(path.join(dir, 'src', 'minibot.js'))
}

function repoUrl() {
    return process.env.MINI_WA_REPO || PLAIN_URL
}

function stripRemoteCredentials(dir) {
    try { runGit(['-C', dir, 'remote', 'set-url', 'origin', repoUrl().replace(/^(https?:\/\/)[^@\/]+@/i, '$1')], dir) } catch {}
}

export function ensureMiniWaInstalled({ forcePull = false } = {}) {
    try {
        if (process.env.MINI_WA_PATH) {
            const base = path.resolve(process.env.MINI_WA_PATH)
            if (fs.existsSync(base)) return base
        }
        const target = targetDir()
        if (installed(target) && !forcePull) return target
        const creds = repoUrl().startsWith('http') ? resolveGitCredentials() : null
        if (installed(target) && forcePull && fs.existsSync(path.join(target, '.git'))) {
            try {
                runGit([...authArgs(creds), '-C', target, 'pull', '--ff-only', '--depth', '1', 'origin', 'main'], target)
                stripRemoteCredentials(target)
                return target
            } catch (e) {
                if (!quietMiniWaNotice()) console.warn('[mini-Wa] No se pudo actualizar mini-Wa: ' + shortReason(e))
                return target
            }
        }
        fs.mkdirSync(path.dirname(target), { recursive: true })
        const tmp = fs.mkdtempSync(path.join(path.dirname(target), '.mini-wa-tmp-'))
        const cloneDir = path.join(tmp, 'mini-wa')
        try {
            runGit([...authArgs(creds), 'clone', '--depth', '1', '--branch', 'main', repoUrl(), cloneDir], BOT_ROOT)
        } catch (e) {
            fs.rmSync(tmp, { recursive: true, force: true })
            if (!quietMiniWaNotice()) console.warn('[mini-Wa] No se pudo descargar mini-Wa: ' + shortReason(e))
            return installed(target) ? target : null
        }
        stripRemoteCredentials(cloneDir)
        if (!installed(cloneDir)) {
            fs.rmSync(tmp, { recursive: true, force: true })
            if (!quietMiniWaNotice()) console.warn('[mini-Wa] No se pudo descargar mini-Wa: la descarga no contiene src/minibot.js')
            return null
        }
        if (fs.existsSync(target)) fs.rmSync(target, { recursive: true, force: true })
        fs.renameSync(cloneDir, target)
        fs.rmSync(tmp, { recursive: true, force: true })
        console.log('[mini-Wa] Módulo mini-Wa instalado en node_modules/mini-wa' + (creds ? ' usando las credenciales de GitHub del servidor.' : '.'))
        return target
    } catch (e) {
        if (!quietMiniWaNotice()) console.warn('[mini-Wa] No se pudo descargar mini-Wa: ' + shortReason(e))
        return null
    }
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
if (isMain) {
    ensureMiniWaInstalled({ forcePull: process.argv.includes('--pull') })
    process.exit(0)
}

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
        if (!quietMiniWaNotice()) console.warn('[mini-Wa] Módulo no instalado. El mini-bot queda desactivado y Killua-AIcore sigue funcionando normal. Revisa que el servidor tenga acceso a GitHub para descargar el repo privado lyx1884/mini-Wa.')
    }
    return null
}

const mbMod = await loadMiniWa('minibot', 'minibot.js')
const ssMod = await loadMiniWa('session', 'minibot-session.js')

export const PROJECT_ROOT = BOT_ROOT
export const DEFAULT_AWAY_MESSAGE = mbMod ? mbMod.DEFAULT_AWAY_MESSAGE : undefined
export const DEFAULT_AWAY_PROMPT = mbMod ? mbMod.DEFAULT_AWAY_PROMPT : undefined
export const DEFAULT_XAI_MODEL = mbMod ? mbMod.DEFAULT_XAI_MODEL : undefined
export const AWAY_COOLDOWN_MS = mbMod ? mbMod.AWAY_COOLDOWN_MS : undefined
export const AWAY_AI_COOLDOWN_MS = mbMod ? mbMod.AWAY_AI_COOLDOWN_MS : undefined
export const loadEnvFile = (...args) => mbMod ? mbMod.loadEnvFile(...args) : undefined
export const getXaiApiKey = (...args) => mbMod ? mbMod.getXaiApiKey(...args) : undefined
export const activeAiProvider = (...args) => mbMod ? mbMod.activeAiProvider(...args) : undefined
export const normalizeJid = (...args) => mbMod ? mbMod.normalizeJid(...args) : undefined
export const getOwnerEntries = (...args) => mbMod ? mbMod.getOwnerEntries(...args) : undefined
export const idsMatchOwner = (...args) => mbMod ? mbMod.idsMatchOwner(...args) : undefined
export const getMiniState = (...args) => mbMod ? mbMod.getMiniState(...args) : undefined
export const isAwayActive = (...args) => mbMod ? mbMod.isAwayActive(...args) : undefined
export const trackMiniBotSentMessage = (...args) => mbMod ? mbMod.trackMiniBotSentMessage(...args) : undefined
export const isMiniBotSentMessage = (...args) => mbMod ? mbMod.isMiniBotSentMessage(...args) : undefined
export const clearTrackedMiniBotMessages = (...args) => mbMod ? mbMod.clearTrackedMiniBotMessages(...args) : undefined
export const detectOwnerPrivateChat = (...args) => mbMod ? mbMod.detectOwnerPrivateChat(...args) : undefined
export const unwrapMessageContent = (...args) => mbMod ? mbMod.unwrapMessageContent(...args) : undefined
export const extractBody = (...args) => mbMod ? mbMod.extractBody(...args) : undefined
export const extractContextInfo = (...args) => mbMod ? mbMod.extractContextInfo(...args) : undefined
export const parseMiniCommand = (...args) => mbMod ? mbMod.parseMiniCommand(...args) : undefined
export const rawTailText = (...args) => mbMod ? mbMod.rawTailText(...args) : undefined
export const safeResolve = (...args) => mbMod ? mbMod.safeResolve(...args) : undefined
export const listDirectory = (...args) => mbMod ? mbMod.listDirectory(...args) : undefined
export const handleFolderNumberReply = (...args) => mbMod ? mbMod.handleFolderNumberReply(...args) : undefined
export const cpuUsagePercent = (...args) => mbMod ? mbMod.cpuUsagePercent(...args) : undefined
export const diskUsage = (...args) => mbMod ? mbMod.diskUsage(...args) : undefined
export const serverMetricsText = (...args) => mbMod ? mbMod.serverMetricsText(...args) : undefined
export const setMiniBotRuntime = (...args) => mbMod ? mbMod.setMiniBotRuntime(...args) : undefined
export const awaySummaryLabel = (...args) => mbMod ? mbMod.awaySummaryLabel(...args) : undefined
export const awayStatusText = (...args) => mbMod ? mbMod.awayStatusText(...args) : undefined
export const miniMenuText = (...args) => mbMod ? mbMod.miniMenuText(...args) : undefined
export const fetchLiveGroups = (...args) => mbMod ? mbMod.fetchLiveGroups(...args) : undefined
export const reactToMessage = (...args) => mbMod ? mbMod.reactToMessage(...args) : undefined
export const isMiniBotErrorReply = (...args) => mbMod ? mbMod.isMiniBotErrorReply(...args) : undefined
export const runMiniCommand = (...args) => mbMod ? mbMod.runMiniCommand(...args) : undefined
export const handleOwnerMiniBot = async (...args) => mbMod ? mbMod.handleOwnerMiniBot(...args) : false
export const isBlockedByMiniBotMode = (...args) => mbMod ? mbMod.isBlockedByMiniBotMode(...args) : false
export const resetAwayCooldown = (...args) => mbMod ? mbMod.resetAwayCooldown(...args) : undefined
export const setAwayCooldownEntry = (...args) => mbMod ? mbMod.setAwayCooldownEntry(...args) : undefined
export const handleAwayAutoReply = (...args) => mbMod ? mbMod.handleAwayAutoReply(...args) : undefined
export const AWAY_HISTORY_TTL_MS = mbMod ? mbMod.AWAY_HISTORY_TTL_MS : undefined
export const AWAY_STATIC_COOLDOWN_MS = mbMod ? mbMod.AWAY_STATIC_COOLDOWN_MS : undefined
export const resetAwayHistory = (...args) => mbMod ? mbMod.resetAwayHistory(...args) : undefined
export const extractXaiText = (...args) => mbMod ? mbMod.extractXaiText(...args) : undefined
export const extractGeminiText = (...args) => mbMod ? mbMod.extractGeminiText(...args) : undefined
export const extractChatGptText = (...args) => mbMod ? mbMod.extractChatGptText(...args) : undefined
export const generateAwayReply = (...args) => mbMod ? mbMod.generateAwayReply(...args) : undefined
export const handlePersonalAwayAutoReply = (...args) => mbMod ? mbMod.handlePersonalAwayAutoReply(...args) : undefined
export const miniWaLoaded = !!mbMod && !!ssMod
export const PERSONAL_SESSION_DIR = path.join(BOT_ROOT, 'sessions', 'minibot-owner')
export const setPersonalSessionDeps = (...args) => ssMod ? ssMod.setPersonalSessionDeps(...args) : undefined
export const personalSessionHasCreds = (...args) => ssMod ? ssMod.personalSessionHasCreds(...args) : undefined
export const formatPairingCode = (...args) => ssMod ? ssMod.formatPairingCode(...args) : undefined
export const getPersonalSessionInfo = (...args) => ssMod ? ssMod.getPersonalSessionInfo(...args) : undefined
export const personalSessionStatusText = (...args) => ssMod ? ssMod.personalSessionStatusText(...args) : undefined
export const startPersonalPairing = async (...args) => ssMod ? ssMod.startPersonalPairing(...args) : { ok: false, message: '❌ El módulo mini-Wa no está instalado en el servidor.' }
export const disconnectPersonalSession = (...args) => ssMod ? ssMod.disconnectPersonalSession(...args) : undefined
export const closePersonalSessionForExit = (...args) => ssMod ? ssMod.closePersonalSessionForExit(...args) : undefined
export const autoStartPersonalSession = async (...args) => ssMod ? ssMod.autoStartPersonalSession(...args) : false
export const handlePersonalMessage = async (...args) => ssMod ? ssMod.handlePersonalMessage(...args) : 'ignored'
