// category: sockets
case 'bots': {
    const desc = 'Muestra la lista de Sockets Activos'

    function convertirMs(ms) {
        let segundos = Math.floor(ms / 1000);
        let minutos = Math.floor(segundos / 60);
        let horas = Math.floor(minutos / 60);
        let dias = Math.floor(horas / 24);
        segundos %= 60;
        minutos %= 60;
        horas %= 24;
        let resultado = "";
        if (dias !== 0) resultado += dias + "d ";
        if (horas !== 0) resultado += horas + "h ";
        if (minutos !== 0) resultado += minutos + "m ";
        if (segundos !== 0) resultado += segundos + "s";
        return resultado.trim();
    }

    const activeConns = (global.conns || []).filter(c => c && c.user && c.isConnected !== false);

    if (activeConns.length === 0) {
        await conn.sendMessage(from, { react: { text: '❌', key: msg.key } })
        return reply('🌱 *No hay* \`Sockets\` *activos en este momento.*')
    }

    const message = activeConns.map((v, i) => {
        const number = v.user?.id?.split(':')[0] || 'desconocido'
        const tiempo = v.uptime ? convertirMs(Date.now() - v.uptime) : 'En línea'
        const prefijo = v.prefix || '#'
        const estado = v.globalStopped ? 'DETENIDO' : (v.stopped ? ' PAUSADO' : 'ACTIVO')
        return `┃ *[ ${i + 1} ]* wa.me/${number}
┃    🕔 ${tiempo}
┃    *Prefijo*: ${prefijo}
┃    *Estado*: \`${estado}\``
    }).join('\n');

    const responseMessage = `┏━━━━[ \`LISTA DE SOCKETS ACTIVOS\`
┃
┃ \`Sockets-Conectado\`: ${activeConns.length}
┃
┃${message}
┗━━━━❏`

    await conn.sendMessage(from, { text: responseMessage }, { quoted: msg })
    await conn.sendMessage(from, { react: { text: '✅', key: msg.key } })

    const _v = (x) => x
    _v(desc)
    break
}