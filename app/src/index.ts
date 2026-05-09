import { buildApp } from './app';
import { loadConfig } from './config';

async function main(): Promise<void> {
  const config = loadConfig();
  const app    = buildApp();

  // systemd socket activation: when LISTEN_FDS is set, systemd hands us
  // an already-bound socket on fd 3 (SD_LISTEN_FDS_START).
  const listenFds = parseInt(process.env.LISTEN_FDS ?? '0', 10);

  if (listenFds >= 1) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (app.listen as any)({ fd: 3 });
  } else {
    await app.listen({ host: config.host, port: config.port });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
