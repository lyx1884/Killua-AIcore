/*
 # ------------√ ×------------
    # Preparar Entorno
    # Creador: lyx1884 Solo Para Killua-Wa
    # Detalle: Crea la carpeta temporal del bot y apunta TMPDIR a una ruta escribible en Termux y en servidor
 # ------------√ ×------------
*/

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

function usable(dir) {
    try {
        fs.mkdirSync(dir, { recursive: true })
        fs.accessSync(dir, fs.constants.W_OK)
        return true
    } catch {
        return false
    }
}

export function ensureTempDir() {
    const local = path.join(ROOT, 'temp')
    let dir = local
    const envDir = process.env.TMPDIR
    if (envDir && path.isAbsolute(envDir) && usable(envDir)) dir = envDir
    else usable(local)
    fs.mkdirSync(path.join(ROOT, 'tmp'), { recursive: true })
    process.env.TMPDIR = dir
    process.env.TMP = dir
    process.env.TEMP = dir
    return dir
}

export function loadEnvFile(file = path.join(ROOT, '.env')) {
    if (!fs.existsSync(file)) return
    const text = fs.readFileSync(file, 'utf8')
    for (const raw of text.split(/\r?\n/)) {
        const line = raw.trim()
        if (!line || line.startsWith('#')) continue
        const idx = line.indexOf('=')
        if (idx <= 0) continue
        let key = line.slice(0, idx).trim()
        if (key.startsWith('export ')) key = key.slice(7).trim()
        if (!key) continue
        let value = line.slice(idx + 1).trim()
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1)
        if (process.env[key] === undefined) process.env[key] = value
    }
}

loadEnvFile()
ensureTempDir()
