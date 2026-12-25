/*
 # ------------√ ×------------
    # Prefijo Termux
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Cambia el prefijo general del bot desde Termux con npm run prefix y aplica BOT_PREFIX de .env al iniciar
 # ------------√ ×------------
*/

import fs from 'fs'
import path from 'path'
import readline from 'readline'
import { fileURLToPath, pathToFileURL } from 'url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const DEFAULT_PREFIX = '.'
const RESET_WORDS = new Set(['default', 'reset', 'reiniciar'])
const SAFE_PREFIX = /^[^\s'"\\`]{1,3}$/

export function splitPrefixes(input) {
    return String(input ?? '')
        .split(/[\s,]+/)
        .map(p => p.trim())
        .filter(Boolean)
}

export function isResetWord(input) {
    return RESET_WORDS.has(String(input ?? '').trim().toLowerCase())
}

export function validatePrefixInput(input) {
    const raw = String(input ?? '')
    if (!raw.trim()) return { ok: false, error: 'El prefijo no puede estar vacío.' }
    if (isResetWord(raw)) return { ok: true, reset: true, prefixes: [DEFAULT_PREFIX] }
    const prefixes = splitPrefixes(raw)
    if (!prefixes.length) return { ok: false, error: 'El prefijo no puede estar vacío.' }
    for (const prefix of prefixes) {
        if (!SAFE_PREFIX.test(prefix)) {
            return { ok: false, error: 'Usa de 1 a 3 caracteres, sin espacios, comillas ni barras invertidas. Ejemplos: !   #   /' }
        }
    }
    return { ok: true, reset: false, prefixes: [...new Set(prefixes)] }
}

function corePath(root = ROOT) {
    return path.join(root, 'src', 'core.js')
}

function envPath(root = ROOT) {
    return path.join(root, '.env')
}

export function readCorePrefixes(root = ROOT) {
    const file = corePath(root)
    if (!fs.existsSync(file)) return [DEFAULT_PREFIX]
    const text = fs.readFileSync(file, 'utf8')
    const match = text.match(/global\.prefix\s*=\s*\[([^\]]*)\]/)
    if (!match) return [DEFAULT_PREFIX]
    const found = [...match[1].matchAll(/'((?:\\'|[^'])*)'|"((?:\\"|[^"])*)"/g)].map(m => (m[1] ?? m[2] ?? '').replace(/\\'/g, "'"))
    return found.length ? found : [DEFAULT_PREFIX]
}

export function readEnvPrefix(root = ROOT) {
    const file = envPath(root)
    if (!fs.existsSync(file)) return null
    const text = fs.readFileSync(file, 'utf8')
    for (const raw of text.split(/\r?\n/)) {
        const line = raw.trim()
        if (!line || line.startsWith('#')) continue
        const idx = line.indexOf('=')
        if (idx <= 0) continue
        let key = line.slice(0, idx).trim()
        if (key.startsWith('export ')) key = key.slice(7).trim()
        if (key !== 'BOT_PREFIX') continue
        let value = line.slice(idx + 1).trim()
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1)
        return value
    }
    return null
}

export function resolvePrefixes({ root = ROOT, env = process.env } = {}) {
    const fromEnv = env.BOT_PREFIX
    if (typeof fromEnv === 'string' && fromEnv.trim()) {
        const checked = validatePrefixInput(fromEnv)
        if (checked.ok && !checked.reset) return checked.prefixes
        if (checked.ok && checked.reset) return [DEFAULT_PREFIX]
    }
    const fromFile = readEnvPrefix(root)
    if (typeof fromFile === 'string' && fromFile.trim()) {
        const checked = validatePrefixInput(fromFile)
        if (checked.ok && !checked.reset) return checked.prefixes
        if (checked.ok && checked.reset) return [DEFAULT_PREFIX]
    }
    return readCorePrefixes(root)
}

export function applyEnvPrefix(env = process.env, root = ROOT) {
    const prefixes = resolvePrefixes({ root, env })
    global.prefix = prefixes
    return prefixes
}

function formatCore(prefixes) {
    const formatted = prefixes.map(p => "'" + String(p).replace(/'/g, "\\'") + "'").join(', ')
    return 'global.prefix = [' + formatted + ']'
}

export function writeCorePrefixes(prefixes, root = ROOT) {
    const file = corePath(root)
    let text = fs.readFileSync(file, 'utf8')
    if (!/global\.prefix\s*=\s*\[.*?\]/s.test(text)) throw new Error('No encontré global.prefix en src/core.js')
    text = text.replace(/global\.prefix\s*=\s*\[.*?\]/s, formatCore(prefixes))
    fs.writeFileSync(file, text)
}

function quoteEnv(value) {
    return '"' + String(value).replace(/"/g, '') + '"'
}

export function writeEnvPrefix(prefixes, root = ROOT) {
    const file = envPath(root)
    const line = 'BOT_PREFIX=' + quoteEnv(prefixes.join(' '))
    let text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
    const lines = text.length ? text.split(/\r?\n/) : []
    let replaced = false
    const next = []
    for (const raw of lines) {
        const trimmed = raw.trim()
        const key = trimmed.startsWith('export ') ? trimmed.slice(7).trim() : trimmed
        if (/^BOT_PREFIX\s*=/.test(key)) {
            if (!replaced) next.push(line)
            replaced = true
            continue
        }
        next.push(raw)
    }
    if (!replaced) {
        if (next.length && next[next.length - 1] !== '') next.push(line)
        else if (!next.length) next.push(line)
        else next.splice(next.length - 1, 0, line)
    }
    let out = next.join('\n')
    if (!out.endsWith('\n')) out += '\n'
    fs.writeFileSync(file, out)
}

export function clearEnvPrefix(root = ROOT) {
    const file = envPath(root)
    if (!fs.existsSync(file)) return
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/)
    const next = lines.filter(raw => {
        const trimmed = raw.trim()
        const key = trimmed.startsWith('export ') ? trimmed.slice(7).trim() : trimmed
        return !/^BOT_PREFIX\s*=/.test(key)
    })
    let out = next.join('\n')
    if (out && !out.endsWith('\n')) out += '\n'
    fs.writeFileSync(file, out)
}

export function savePrefixes(prefixes, { root = ROOT, reset = false } = {}) {
    writeCorePrefixes(prefixes, root)
    if (reset) clearEnvPrefix(root)
    else writeEnvPrefix(prefixes, root)
    process.env.BOT_PREFIX = reset ? undefined : prefixes.join(' ')
    if (reset) delete process.env.BOT_PREFIX
    global.prefix = prefixes
    return prefixes
}

export function currentPrefixes(root = ROOT) {
    return resolvePrefixes({ root, env: process.env })
}

function describe(prefixes) {
    return prefixes.map(p => p).join(' ')
}

export function applyPrefixChoice(input, { root = ROOT } = {}) {
    const checked = validatePrefixInput(input)
    if (!checked.ok) return { ok: false, message: '❌ ' + checked.error }
    const prefixes = checked.reset ? [DEFAULT_PREFIX] : checked.prefixes
    savePrefixes(prefixes, { root, reset: checked.reset })
    if (checked.reset) {
        return { ok: true, prefixes, message: '✅ Prefijo restaurado al valor por defecto: ' + DEFAULT_PREFIX + '\nEl bot lo usará en el próximo inicio.' }
    }
    const label = prefixes.length > 1 ? 'Prefijos guardados' : 'Prefijo guardado'
    return { ok: true, prefixes, message: '✅ ' + label + ': ' + describe(prefixes) + '\nEl bot lo usará en el próximo inicio.' }
}

function ask(question) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
    return new Promise(resolve => {
        let done = false
        const finish = (answer) => {
            if (done) return
            done = true
            rl.close()
            resolve(answer)
        }
        rl.question(question, finish)
        rl.on('close', () => finish(''))
    })
}

export async function runPrefixCli(argv = process.argv.slice(2), { root = ROOT } = {}) {
    const current = currentPrefixes(root)
    const direct = argv.join(' ')
    if (argv.length > 0) {
        const result = applyPrefixChoice(direct, { root })
        console.log('Prefijo actual: ' + describe(current))
        console.log(result.message)
        return result.ok ? 0 : 1
    }
    console.log('Prefijo actual: ' + describe(current))
    console.log('Escribe el nuevo prefijo. Puedes poner varios separados por espacio, por ejemplo: ! #')
    console.log('Escribe default para volver al prefijo .')
    const answer = await ask('Nuevo prefijo: ')
    const result = applyPrefixChoice(answer, { root })
    console.log(result.message)
    return result.ok ? 0 : 1
}

const invoked = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : ''
if (invoked === import.meta.url) {
    const code = await runPrefixCli()
    process.exit(code)
}
