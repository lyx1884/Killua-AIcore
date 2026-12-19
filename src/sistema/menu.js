for (let i = 0; i < sortedCommands.length; i++) {
    const cmd = sortedCommands[i]
    const desc = (catMapeada === 'anime' && animeDesc[cmd.name])
        ? animeDesc[cmd.name]
        : (cmd.desc || 'Comando disponible')

    if (i + 1 < sortedCommands.length) {
        const nextCmd = sortedCommands[i + 1]
        const nextDesc = (catMapeada === 'anime' && animeDesc[nextCmd.name])
            ? animeDesc[nextCmd.name]
            : (nextCmd.desc || 'Comando disponible')
        comandosLista.push(`*ര* ${emoji} \`${usedPrefix}${cmd.name}\` « *${desc}* »`);
        comandosLista.push(`*ര* ${emoji} \`${usedPrefix}${nextCmd.name}\` « *${nextDesc}* »`);
        i++ 
    } else {
        comandosLista.push(`*ര* ${emoji} ${usedPrefix}${cmd.name} « *${desc}* »`);
    }
}