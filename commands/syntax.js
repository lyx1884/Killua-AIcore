// category: admin
case 'eval': {
    const desc = 'Ejecuta código (creador)'
    
    const resolvedSender = await resolveLidToPnJid(conn, from, sender);
    const senderNumber = resolvedSender.split('@')[0];

    if (!global.owner.includes(senderNumber)) {
        return reply(`*🌴 Comando solo para owner*`)
    }

    try {
        if (!text) return reply(`*🪵 Ingresa código a evaluar.*`);

        let evaled = await eval(text);
        if (typeof evaled !== 'string') evaled = require('util').inspect(evaled);

        await reply(evaled);
    } catch (e) {
        console.error(e);
        await reply(`*🌱 Error del código :*\n\n\`\`\`${e.message}\`\`\``);
    }
    break
}