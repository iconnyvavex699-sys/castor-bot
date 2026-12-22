const { default: makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const pino = require('pino');

// Hii inakumbuka status zilizosha-like ili zisijirudie
const likedStatus = new Set();

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState('session');
    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: false,
        logger: pino({ level: 'silent' })
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, qr } = update;
        if (qr) {
            console.log('Scan hii QR na WhatsApp yako:');
            qrcode.generate(qr, { small: true });
        }
        if (connection === 'open') {
            console.log('Bot iko tayari! - Castor Bot');
        }
        if (connection === 'close') {
            console.log('Imekatika, inajaribu tena baada ya sekunde 3...');
            setTimeout(() => start(), 3000);
        }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message) return;

        // ZUIA LOOP: Usijibu ujumbe wako mwenyewe au like yako mwenyewe
        if (msg.key.fromMe) return;
        if (msg.message.reactionMessage) return;

        // 1 + 2. AUTO STATUS VIEWER + AUTO LIKE
        if (msg.key.remoteJid === 'status@broadcast') {
            // Kama status hii imesha-like, ruka
            if (likedStatus.has(msg.key.id)) return;
            likedStatus.add(msg.key.id);

            // Like tu kama ni picha / video / maandishi, sio kitu kingine
            if (!msg.message.imageMessage && !msg.message.videoMessage && !msg.message.extendedTextMessage && !msg.message.conversation) return;

            try {
                // 1. Angalia status
                await sock.readMessages([msg.key]);

                // 2. Like na emoji random
                const emojis = ['❤️', '🔥', '👍', '😍', '🙌'];
                const randomEmoji = emojis[Math.floor(Math.random() * emojis.length)];
                await sock.sendMessage(msg.key.remoteJid, {
                    react: { text: randomEmoji, key: msg.key }
                });
                console.log('Nimeangalia + nime-like ' + randomEmoji + ' status ya: ' + (msg.pushName || 'Mtu'));
            } catch (e) {}
            return;
        }

        // 3. AUTO REPLY
        const text = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').toLowerCase().trim();
        const from = msg.key.remoteJid;

        if (text === 'hi' || text === 'mambo') {
            await sock.sendMessage(from, { text: 'Mambo! Karibu, mimi ni bot wa Castor. Andika *menu*' });
        }
        if (text === 'menu') {
            await sock.sendMessage(from, { text: 'MENU:\n1. Andika *bei* kuona bei\n2. Andika *location* kuona location' });
        }
        if (text === 'bei') {
            await sock.sendMessage(from, { text: 'Bei zetu ni nafuu sana! Uliza chochote.' });
        }
        if (text === 'location') {
            await sock.sendMessage(from, { text: 'Tupo Dar es Salaam, Tanzania.' });
        }
    });
}
start();