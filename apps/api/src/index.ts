import { ensureDevDemoUser } from './auth/seedDemo.js';
import { createApp } from './app.js';
import { env } from './config.js';

const app = createApp();

void ensureDevDemoUser()
  .catch((err) => {
    console.warn('Dev demo seed skipped:', err instanceof Error ? err.message : err);
  })
  .finally(() => {
    app.listen(env.PORT, () => {
      console.log(`STUDENTOS API listening on port ${env.PORT}`);
    });
  });
