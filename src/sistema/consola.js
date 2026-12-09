import chalk from 'chalk'

const colors = {
  border: chalk.blue,
  title: chalk.blue.bold,
  label: chalk.gray,
  text: chalk.gray,
  footer: chalk.gray
}

export default async function printLog(m, conn) {
  const botName = global.botName || "Killua-Wa"
  const devName = global.dev || "EvoCore.js"
  const pushName = m.pushName || 'Usuario'
  const sender = ((m.key && (m.key.participant || m.key.remoteJid)) || '').split('@')[0]
  const type = Object.keys(m.message || {})[0] || 'Desconocido'
  const me = ((conn && conn.user && conn.user.id) || '').split(':')[0]
  const lineM = '⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ ⋯ >'
  const from = m.key?.remoteJid || ''
  const isGroup = from.endsWith('@g.us')
  let chatName = 'Chat privado'
  if (isGroup) {
    try {
      if (conn && typeof conn.getName === 'function') {
        chatName = await conn.getName(from).catch(() => 'Grupo desconocido')
      } else if (conn && conn.groupMetadata && conn.groupMetadata[from] && conn.groupMetadata[from].subject) {
        chatName = conn.groupMetadata[from].subject
      } else if (conn && conn.contacts && conn.contacts[from] && (conn.contacts[from].vname || conn.contacts[from].name)) {
        chatName = conn.contacts[from].vname || conn.contacts[from].name
      } else {
        chatName = 'Grupo desconocido'
      }
    } catch (e) {
      chatName = 'Grupo desconocido'
    }
  }
  const groupLink = isGroup ? `https://chat.whatsapp.com/` : ''
  const waLink = `wa.me/${sender}`
  const dateTime = new Date().toLocaleString('es-DO', {
    timeZone: 'America/Santo_Domingo',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })

  console.log('')
  console.log(colors.border(`╭${lineM}`))
  console.log(colors.border(`┊ ${chalk.blueBright('╭┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
  console.log(colors.border(`┊ ${chalk.blueBright('┊')} ${chalk.blue.bgBlue.bold('       💻 K I L L U A - C O N S O L A 💻        ')}`))
  console.log(colors.border(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
  console.log(colors.border(`┊ ${chalk.blueBright('┊')} ${chalk.gray(`Bot: ${me} ~ ${botName}`)}`))
  console.log(colors.border(`┊ ${chalk.blueBright('┊')} ${chalk.gray(`Bot Link: wa.me/${me}`)}`))
  console.log(colors.border(`┊ ${chalk.blueBright('┊')} ${chalk.gray(`Fecha y Hora: ${dateTime}`)}`))
  console.log(colors.border(`┊ ${chalk.blueBright('┊')} ${chalk.gray(`Remitente Link: wa.me/${sender}`)}`))
  console.log(colors.border(`┊ ${chalk.blueBright('┊')} ${chalk.gray(`Tipo de chat: ${isGroup ? 'Grupo' : 'Privado'}`)}`))
  console.log(colors.border(`┊ ${chalk.blueBright('┊')} ${chalk.gray(`Chat: ${chatName}`)}`))
  if (isGroup) {
    console.log(colors.border(`┊ ${chalk.blueBright('┊')} ${chalk.gray(`Grupo ID: ${from}`)}`))
  }
  console.log(colors.border(`┊ ${chalk.blueBright('┊')} ${colors.text(`Tipo de mensaje: ${String(type).replace('Message', '')}`)}`))
  console.log(colors.border(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
  console.log(colors.border(`┊ ${chalk.blueBright('┊')} ${chalk.gray(`Powered by ${devName}`)}`))
  console.log(colors.border(`┊ ${chalk.blueBright('╰┅┅┅┅┅┅┅┅┅┅┅┅┅┅┅')}`))
  console.log(colors.border(`╰${lineM}`))
                                                                  }
