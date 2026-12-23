import { createApp } from './app.js';
import { createGeminiStoryClient } from './services/storyGenerator.js';

const port = Number(process.env.PORT) || 8080;
const storyClient = createGeminiStoryClient();
const app = createApp({ storyClient });

const server = app.listen(port, '0.0.0.0', () => {
  console.log(
    `elementary-math-api listening on :${port} (storyServiceReady=${Boolean(storyClient)})`
  );
});

const shutdown = () => {
  server.close(() => process.exit(0));
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
