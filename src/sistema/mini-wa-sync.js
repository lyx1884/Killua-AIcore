/*
 # ------------√ ×------------
    # Mini-Wa Sync System
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Descarga automática del módulo privado mini-Wa usando las credenciales de GitHub que ya tiene el servidor, sin exponer el token
 # ------------√ ×------------
*/

import fs from 'fs'
import path from 'path'
import { execFileSync } from 'child_process'
import { fileURLToPath, pathToFileURL } from 'url'

export const BOT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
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
                console.warn('[mini-Wa] No se pudo actualizar mini-Wa: ' + shortReason(e))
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
            console.warn('[mini-Wa] No se pudo descargar mini-Wa: ' + shortReason(e))
            return installed(target) ? target : null
        }
        stripRemoteCredentials(cloneDir)
        if (!installed(cloneDir)) {
            fs.rmSync(tmp, { recursive: true, force: true })
            console.warn('[mini-Wa] No se pudo descargar mini-Wa: la descarga no contiene src/minibot.js')
            return null
        }
        if (fs.existsSync(target)) fs.rmSync(target, { recursive: true, force: true })
        fs.renameSync(cloneDir, target)
        fs.rmSync(tmp, { recursive: true, force: true })
        console.log('[mini-Wa] Módulo mini-Wa instalado en node_modules/mini-wa' + (creds ? ' usando las credenciales de GitHub del servidor.' : '.'))
        return target
    } catch (e) {
        console.warn('[mini-Wa] No se pudo descargar mini-Wa: ' + shortReason(e))
        return null
    }
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
if (isMain) {
    ensureMiniWaInstalled({ forcePull: process.argv.includes('--pull') })
    process.exit(0)
}
