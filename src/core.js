import { watchFile, unwatchFile } from 'fs'
import chalk from 'chalk'
import { fileURLToPath } from 'url'

global.owner = ['18299826548', '', '', '']
global.dev = '⁷⁷⁷𝐱𝐩___ 🇦🇱'
global.org = '⁷⁷⁷𝐱𝐩___ Operacion.js'
global.botName = '𝗞𝗶𝗹𝗹𝘂𝗮-𝗪𝗮 𝗖𝗼𝗿𝗲 🌳'
global.vs = '1.core.js'
global.prefix = ['.', '+']
global.packname = '⁷⁷⁷𝐱𝐩___'
global.icono = ''
global.banner = 'https://cdn.skyultraplus.com/uploads/u3/9dc7a2893b11c827.jpg'
global.apikey = 'key-core'

const file = fileURLToPath(import.meta.url)
watchFile(file, () => {
  unwatchFile(file)
  console.log(chalk.cyanBright("🌴 Sistema Core Actualizado"))
  import(`${file}?update=${Date.now()}`)
})
