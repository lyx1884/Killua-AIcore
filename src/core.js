import { watchFile, unwatchFile } from 'fs'
import chalk from 'chalk'
import { fileURLToPath } from 'url'
import { applyEnvPrefix } from './sistema/prefix-termux.js'

global.owner = ['16693024950', '905364919591', '5216641784469', '50493516016', '5212431268546', '50498273976']
global.dev = '𝕯ᴇᴠɪɪ'
global.org = '𝗔𝗜𝗰𝗼𝗿𝗲 Operacion.js'
global.botName = '𝗞𝗶𝗹𝗹𝘂𝗮-𝗔𝗜𝗰𝗼𝗿𝗲'
global.vs = '2-𝗔𝗜𝗰𝗼𝗿𝗲'
global.prefix = ['.']
applyEnvPrefix()
global.packname = '𝗔𝗜𝗰𝗼𝗿𝗲.𝗷𝘀'
global.icono = ''
global.banner = 'https://cdn.skyultraplus.com/uploads/u3/9dc7a2893b11c827.jpg'
global.apikey = process.env.SYLPHYY_API_KEY || process.env.API_KEY || ''
global.mayApiKey = process.env.MAY_API_KEY || ''

const file = fileURLToPath(import.meta.url)
watchFile(file, () => {
  unwatchFile(file)
  console.log(chalk.cyanBright("🌴Sistema Core Actualizado"))
  import(`${file}?update=${Date.now()}`)
})
