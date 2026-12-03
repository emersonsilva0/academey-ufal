import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));

for (const entry of ['src/server.js', 'backend/src/server.js']) {
  test('publicação inicia por ' + entry + ' sem depender do banco no health', async () => {
    const reservation = createServer().listen(0, '127.0.0.1');
    await once(reservation, 'listening');
    const port = reservation.address().port;
    await new Promise(resolve => reservation.close(resolve));
    const child = spawn(process.execPath, [entry], {
      cwd: root,
      env: { ...process.env, PORT: String(port), NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://teste:teste@127.0.0.1:1/isolado',
        JWT_SECRET: 'segredo-apenas-do-teste-de-publicacao-123456',
        FRONTEND_ORIGIN: 'http://localhost:4173' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let logs = '';
    child.stdout.on('data', chunk => { logs += chunk; });
    child.stderr.on('data', chunk => { logs += chunk; });
    const closed = once(child, 'close');
    try {
      let response;
      for (let attempt = 0; attempt < 100; attempt++) {
        if (child.exitCode !== null) throw new Error('Servidor encerrou: ' + logs);
        try {
          response = await fetch(`http://127.0.0.1:${port}/api/health`);
          break;
        } catch { await new Promise(resolve => setTimeout(resolve, 100)); }
      }
      assert.ok(response, 'Servidor não iniciou. ' + logs);
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { ok: true });
      const unauthorized = await fetch(`http://127.0.0.1:${port}/api/me`);
      assert.equal(unauthorized.status, 401);
    } finally {
      child.kill();
      await closed;
    }
  });
}
