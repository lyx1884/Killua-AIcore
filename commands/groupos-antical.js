// category: grupo
case 'anticall':
case 'antillamada': {
    const desc = 'Activar o desactivar la expulsión automática por llamadas grupales'
    
    if (!isGroup) return reply('🕷 *Este comando solo funciona en grupos*')
    
    // Verificar si el usuario es admin
    const { isUserAdmin } = await checkAdmin(conn, from, sender)
    const isCreatorGlobal = global.owner && global.owner.some(o => sender.includes(o[0]))
    
    if (!isUserAdmin && !isCreatorGlobal) {
        return reply('❌ *Solo los administradores del grupo pueden usar este comando*')
    }
    
    // Inicializar configuración del grupo si no existe
    if (!global.db.data.chats[from]) {
        global.db.data.chats[from] = {}
    }
    
    const estadoActual = global.db.data.chats[from].antiCall || false
    
    // Activar
    if (args[0] === 'on' || args[0] === 'activar') {
        global.db.data.chats[from].antiCall = true
        global.db.write()
        return reply(`📞 *ANTI-LLAMADA ACTIVADO*\n\n┃ *Estado:* ACTIVADO ✅\n┃\n┃ Cualquier miembro que intente llamar será expulsado automáticamente.\n┃ Los administradores pueden llamar sin problemas.\n┃\n┃ *Para desactivar:* .anticall off`)
    } 
    // Desactivar
    else if (args[0] === 'off' || args[0] === 'desactivar') {
        global.db.data.chats[from].antiCall = false
        global.db.write()
        return reply(`📞 *ANTI-LLAMADA DESACTIVADO*\n\n┃ *Estado:* DESACTIVADO ❌\n┃\n┃ Ya no se expulsará a los miembros por llamar.\n┃\n┃ *Para activar:* .anticall on`)
    }
    
    // Mostrar estado actual
    reply(`📞 *ESTADO ANTI-LLAMADA*\n\n┃ *Grupo:* ${isGroup ? '✅' : '❌'}\n┃ *Estado:* ${estadoActual ? 'ACTIVADO ✅' : 'DESACTIVADO ❌'}\n┃\n┃ *Para activar:* .anticall on\n┃ *Para desactivar:* .anticall off\n┃\n┃ > Cuando está activado, los miembros normales\n┃ > que intenten llamar serán expulsados.`)
    break
}