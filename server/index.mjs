import http from 'node:http';
import { createApp } from './app.mjs';

const app = createApp();
const server = http.createServer(app.handler);

server.listen(app.config.port, app.config.host, () => {
  console.log(
    `[truanayangi-api] listening on http://${app.config.host}:${app.config.port} (AI=${app.config.ai.provider})`
  );
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    server.close(() => {
      app.close();
      process.exit(0);
    });
  });
}
