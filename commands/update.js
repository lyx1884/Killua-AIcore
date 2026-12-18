// category: admin
case 'up': {
    const desc = 'actualiza el bot (solo owner)'

    if (!isOwner) {
        return reply(`*🌴 Este Comando No Esta Disponible En Mi Base De Datos*: *${command}*\n\n> _Te Recomiendo Usar *${usedPrefix}help* para ver los comandos disponibles._`)
    }

    const { exec } = await import('child_process')
    const runCmd = (cmd) => new Promise((resolve, reject) => {
        exec(cmd, { cwd: __dirname }, (error, stdout, stderr) => {
            if (error) {
                reject(new Error((stderr || stdout || error.message).trim()))
                return
            }
            resolve(stdout.trim())
        })
    })

    try {
        const beforeHash = await runCmd('git rev-parse HEAD')
        const pullOutput = await runCmd('git pull')

        if (/Already up to date|Ya está actualizado/i.test(pullOutput)) {
            return reply('ℹ️ *Killua* ya está actualizado.')
        }

        const afterHash = await runCmd('git rev-parse HEAD')
        const diffOutput = await runCmd(`git diff --name-status ${beforeHash} ${afterHash}`)
        const changedLines = diffOutput ? diffOutput.split(/\r?\n/).filter(Boolean) : []

        const statusLabels = {
            A: '\`Agregado\`',
            M: '\`Editado\`',
            D: '\`Eliminado\`',
            R: '\`Renombrado\`',
            C: '\`Copiado\`'
        }

        const isPluginPath = (filePath) => {
            const normalized = filePath.replace(/\\/g, '/')
            return normalized.startsWith('commands/') && normalized.endsWith('.js')
        }

        let needsRestart = false
        const formattedFiles = []

        for (const line of changedLines) {
            const parts = line.split('\t')
            const rawStatus = parts[0] || 'M'
            const statusKey = rawStatus[0]
            const label = statusLabels[statusKey] || 'Modificado'

            if (statusKey === 'R' && parts.length >= 3) {
                const oldPath = parts[1].replace(/\\/g, '/')
                const newPath = parts[2].replace(/\\/g, '/')
                if (!isPluginPath(oldPath) || !isPluginPath(newPath)) needsRestart = true
                formattedFiles.push(`• [${label}] ${oldPath} -> ${newPath}`)
            } else {
                const filePath = (parts[1] || '').replace(/\\/g, '/')
                if (!filePath) continue
                if (!isPluginPath(filePath)) needsRestart = true
                formattedFiles.push(`• [${label}] ${filePath}`)
            }
        }

        if (typeof global.loadPlugins === 'function') {
            global.loadPlugins()
        }

        const fileList = formattedFiles.length > 0
            ? formattedFiles.join('\n')
            : '• Sin detalles de archivos'

        if (needsRestart) {
            fs.writeFileSync(join(__dirname, 'restart.json'), JSON.stringify({ from }))
            await reply(`❇️ *Actualización realizada*\n\n 📂*Archivos modificados:*\n${fileList}\n\n *🔄 Reiniciando El* \`Sistema...\``)
            setTimeout(() => process.exit(0), 1000)
        } else {
            await reply(`✅ *Ya Los Archivos Estan* \`Actualizados!\`\n\n📂 *Archivos modificados:*\n${fileList}`)
        }
    } catch (e) {
        await reply(`❌ *Tengo Un Error al Actualizar:*\n${e.message}`)
    }
    break
}