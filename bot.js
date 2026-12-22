const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys')
const pino = require('pino')
const http = require('http')

// Kufungua Port ili Render isiuwe bot
http.createServer((req, res) => {
  res.writeHead(200)
  res.end('Castor Bot is running')
}).listen(process.env.PORT || 3000)

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys')

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: false,
    logger: pino({ level: 'silent' }),
    browser: ['Castor Bot', 'Chrome', '1.0.0']
  })

  sock.ev.on('creds.update', saveCreds)

  // PAIRING CODE KWA NAMBA 255699257505
  if (!sock.authState.creds.registered) {
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode("255699257505")
        console.log('============================')
        console.log('PAIRING CODE: ' + code)
        console.log('============================')
      } catch (e) {
        console.log('Pairing error:', e.message)
      }
    }, 3000)
  }

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut
      console.log('Connection closed, reconnecting:', shouldReconnect)
      if (shouldReconnect) startBot()
    } else if (connection === 'open') {
      console.log('Bot imeunganishwa! Castor Bot iko online')
    }
  })

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0]
    if (!msg.message || msg.key.fromMe) return
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || ""
    const from = msg.key.remoteJid

    if (text.toLowerCase() === '.ping') {
      await sock.sendMessage(from, { text: 'Pong! Castor Bot iko online' })
    }
  })
}

startBot()
