// category: admin
case 'eval': {
    const desc = 'Ejecuta código (creador)'
    
    if (!isOwner) {
        return reply(`*🌴 Comando solo para owner*`)
    }

    try {
        if (!text) return reply(`*🪵 Ingresa código a evaluar.*`);

        let evaled = await eval(text);
        if (typeof evaled !== 'string') evaled = (await import('util')).inspect(evaled);

        await reply(evaled);
    } catch (e) {
        console.error(e);
        await reply(`*🌱 Error del código :*\n\n\`\`\`${e.message}\`\`\``);
    }
    break
}