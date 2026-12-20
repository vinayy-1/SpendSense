const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const createApp = require('./app');

async function startServer() {
  try {
    await connectDB(env.mongoUri);
    const app = createApp();

    const server = app.listen(env.port, () => {
      console.log(`[server] SpendSense API running on http://localhost:${env.port}`);
    });

    const shutdown = async (signal) => {
      console.log(`[server] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[server] Failed to start:', err.message);
    process.exit(1);
  }
}

startServer();
