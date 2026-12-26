// Vercel only accepts an entry file that imports express and exports the app.
const express = require('express');
const createApp = require('./src/create-app');
const logger = require('./src/logger');

const port = Number(process.env.PORT) || 4000;
const server = express();

server.disable('x-powered-by');
server.use(createApp());
server.listen(port, () => logger.info({ port }, 'booking API listening'));

module.exports = server;
