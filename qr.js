const { makeid } = require('./id');
const QRCode = require('qrcode');
const express = require('express');
const fs = require('fs');
let router = express.Router();
const pino = require('pino');
const {
    default: makeWASocket,
    useMultiFileAuthState,
    Browsers,
    delay
} = require('@whiskeysockets/baileys');

function removeFile(FilePath) {
    if (!fs.existsSync(FilePath)) return false;
    fs.rmSync(FilePath, { recursive: true, force: true });
}

router.get('/', async (req, res) => {
    const id = makeid();

    async function ADMIN_MD_QR_CODE() {
        const { state, saveCreds } = await useMultiFileAuthState('./temp/' + id);
        try {
            const sock = makeWASocket({
                auth: state,
                printQRInTerminal: false,
                logger: pino({ level: 'silent' }),
                browser: Browsers.macOS('Desktop')
            });

            sock.ev.on('creds.update', saveCreds);
            sock.ev.on('connection.update', async (s) => {
                const { connection, lastDisconnect, qr } = s;

                // Only one response can be sent per request
                if (qr && !res.headersSent) {
                    const image = await QRCode.toBuffer(qr);
                    if (!res.headersSent) res.type('png').end(image);
                }

                if (connection === 'open') {
                    await delay(5000);
                    const data = fs.readFileSync(`./temp/${id}/creds.json`);
                    await delay(800);
                    const b64data = Buffer.from(data).toString('base64');
                    const session = await sock.sendMessage(sock.user.id, { text: 'ADMIN-MD~' + b64data });

                    const ADMIN_MD_TEXT = `
╔════════════════════◇
║『 SESSION CONNECTED 』
║ ✨ ADMIN-MD 🔷
╚════════════════════╝

╔════════════════════◇
║『 YOU'VE CHOSEN ADMIN-MD 』
║ - Set the message above as SESSION_ID
║ - ⚠️ Never share it with anyone
╚════════════════════╝

╔════════════════════◇
║ 『 FOR HELP 』
║❍ Owner: ADMIN (+2349129090283)
║❍ Telegram: https://t.me/ONLYCHILDFF
╚════════════════════╝
𒂀 Enjoy ADMIN-MD`;

                    await sock.sendMessage(sock.user.id, { text: ADMIN_MD_TEXT }, { quoted: session });

                    await delay(100);
                    await sock.ws.close();
                    return removeFile('./temp/' + id);
                } else if (connection === 'close' && lastDisconnect?.error && lastDisconnect.error.output?.statusCode != 401) {
                    await delay(10000);
                    ADMIN_MD_QR_CODE();
                }
            });
        } catch (err) {
            console.log('QR failed:', err.message);
            removeFile('./temp/' + id);
            if (!res.headersSent) {
                res.json({ code: 'Service is Currently Unavailable' });
            }
        }
    }

    return ADMIN_MD_QR_CODE();
});

module.exports = router;
