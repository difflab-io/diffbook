import net from 'node:net';
import { expect, it } from 'vitest';
import { findFreePort } from '../src/preview.js';

it('finds a free preview port after an occupied requested port', async () => {
  const server = net.createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('test server did not bind a port');

  await expect(findFreePort(address.port)).resolves.toBeGreaterThan(address.port);
  await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
});
