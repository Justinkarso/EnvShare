import { createServer } from 'http';
import open from 'open';
import boxen from 'boxen';
import chalk from 'chalk';
import { app } from './app.js';
import { initWebSocket } from './websocket/handler.js';
import { DiscoveryService } from './services/discovery.service.js';
import { VaultService } from './services/vault.service.js';
import { getLocalIP } from './utils/network.js';
import { DEFAULT_PORT } from '@envshare/shared';

const PORT = parseInt(process.env.PORT || String(DEFAULT_PORT), 10);
const HOST = process.env.HOST || '0.0.0.0';
const isDev = process.env.NODE_ENV !== 'production';

async function main() {
  const vault = VaultService.getInstance();
  await vault.initialize();

  const server = createServer(app);
  initWebSocket(server);

  server.listen(PORT, HOST, async () => {
    const localIP = getLocalIP();
    const localUrl = `http://localhost:${PORT}`;
    const networkUrl = `http://${localIP}:${PORT}`;

    const collections = await vault.getCollections();
    const settings = await vault.getSettings();

    const discovery = DiscoveryService.getInstance();
    discovery.start(PORT, settings.deviceName);

    const message = [
      `${chalk.bold.cyan('EnvShare')} is running!`,
      '',
      `${chalk.dim('Local:')}    ${chalk.cyan(localUrl)}`,
      `${chalk.dim('Network:')}  ${chalk.cyan(networkUrl)}`,
      '',
      `${chalk.green('*')} Sharing ${settings.sharingEnabled ? 'enabled' : 'disabled'}`,
      `${chalk.green('*')} ${collections.length} collection${collections.length !== 1 ? 's' : ''}`,
      `${chalk.green('*')} Device: ${settings.deviceName}`,
    ].join('\n');

    console.log(
      boxen(message, {
        padding: 1,
        margin: 1,
        borderStyle: 'round',
        borderColor: 'cyan',
      })
    );

    if (!isDev || process.env.OPEN_BROWSER === 'true') {
      try {
        await open(localUrl);
        console.log(chalk.dim('  Browser opened automatically\n'));
      } catch {
        console.log(chalk.dim('  Open your browser to get started\n'));
      }
    } else {
      console.log(chalk.dim('  Dev mode: Open browser manually or set OPEN_BROWSER=true\n'));
    }
  });

  const shutdown = () => {
    console.log(chalk.yellow('\n  Shutting down...'));
    const discovery = DiscoveryService.getInstance();
    discovery.stop();
    server.close(() => {
      console.log(chalk.green('  Goodbye!\n'));
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error(chalk.red('Failed to start EnvShare:'), error);
  process.exit(1);
});
