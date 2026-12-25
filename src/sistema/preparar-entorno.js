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

ensureTempDir()
