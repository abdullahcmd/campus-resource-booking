const createApp = require('./src/app');
const logger = require('./src/logger');

const app = createApp();

// Run directly: listen. Imported by a serverless host: only export the app.
if (require.main === module) {
  const port = Number(process.env.PORT) || 4000;
  app.listen(port, () => logger.info({ port }, 'booking API listening'));
}

module.exports = app;
