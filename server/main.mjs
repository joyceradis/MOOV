#!/usr/bin/env node
// server/main.mjs
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { backupDatabase, openDatabase } from './db.mjs';
import { createApp } from './app.mjs';
import { createService, makeClock } from './service.mjs';
import { seedDemo } from './seed.mjs';

const [command = 'serve', ...args] = process.argv.slice(2);
const dbPath = process.env.MOOV_DB || 'moov-dev.sqlite';

function run() {
  const db = openDatabase(dbPath);
  const service = createService(db, makeClock({ timeZone: process.env.MOOV_TZ || 'America/Sao_Paulo' }), {
    linkHours: Number(process.env.MOOV_LINK_HOURS || 12)
  });

  if (command === 'seed-demo') {
    seedDemo(db);
    console.log(`Conjunto fictício carregado em ${dbPath}.`);
  } else if (command === 'create-user') {
    const [username, role] = args;
    service.createUser(username, process.env.MOOV_NEW_PASSWORD, role);
    console.log(`Usuário ${username} (${role}) criado.`);
  } else if (command === 'list-users') {
    console.log(JSON.stringify(service.listUsers(), null, 2));
  } else if (command === 'deactivate-user' || command === 'activate-user') {
    const [username] = args;
    const res = service.setUserActive(username, command === 'activate-user');
    console.log(`Usuário ${res.username}: ${res.active ? 'ativo' : 'desativado'}.`);
  } else if (command === 'verify-audit') {
    const check = service.verifyChain();
    console.log(JSON.stringify(check, null, 2));
    if (!check.ok) process.exitCode = 1;
  } else if (command === 'backup') {
    const [target] = args;
    const check = service.verifyChain();
    if (!check.ok) throw new Error(`Trilha inconsistente no evento #${check.brokenAt}; backup abortado.`);
    service.log('sistema', 'backup.criado', target);
    const saved = backupDatabase(db, target);
    console.log(`Backup íntegro gravado em ${saved} (${check.count} eventos; head ${check.head}).`);
  } else if (command === 'serve') {
    const port = Number(process.env.MOOV_PORT || 8787);
    const host = process.env.MOOV_HOST || '127.0.0.1';
    const staticRoot = fileURLToPath(new URL('../', import.meta.url));
    const httpServer = createServer(createApp(service, { trustProxy: process.env.MOOV_TRUST_PROXY === '1', staticRoot }));
    const shutdown = () => httpServer.close(() => { try { db.close(); } catch {} process.exit(0); });
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
    httpServer.listen(port, host, () => console.log(`MOOV em http://${host}:${port} (painel e API; banco: ${dbPath})`));
  } else {
    console.error('Comandos: serve | seed-demo | create-user <usuario> <perfil> | list-users | deactivate-user <usuario> | activate-user <usuario> | verify-audit | backup <destino.sqlite>');
    process.exitCode = 1;
  }
}

try {
  run();
} catch (error) {
  console.error(`Erro: ${error.message}`);
  process.exitCode = 1;
}
