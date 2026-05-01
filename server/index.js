const http = require('http');
const { Server: SocketServer } = require('socket.io');

const env = require('./config/env');
const { initializeServer } = require('./bootstrap');
const { createApp } = require('./app');

const app = createApp();
const server = http.createServer(app);

const io = new SocketServer(server, {
  cors: { origin: env.clientUrl, credentials: true },
});

app.set('io', io);

io.on('connection', (socket) => {
  socket.emit('connected', { ok: true });
});

async function start() {
  await initializeServer();

  server.listen(env.port, () => {
    console.info(`[api] running on http://localhost:${env.port}`);
  });
}

start();
