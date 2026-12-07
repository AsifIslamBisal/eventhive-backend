import { app } from './app';
import { testDbConnection } from './config/db';
import { env } from './config/env';

async function startServer(): Promise<void> {
  try {
    await testDbConnection();

    app.listen(env.port, () => {
      console.log(`EventHive server running at http://localhost:${env.port}`);
      console.log(`Health check: http://localhost:${env.port}/health`);
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Failed to start server:', message);
    process.exit(1);
  }
}

void startServer();
