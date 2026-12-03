import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { collectComponents } from '../build/prepare-passession.mjs';

test('cache only app and daemon ZIPs that match the pinned source and inventory digest', async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'component-pin-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const cache = path.join(root, 'cache');
  await mkdir(cache);
  const source = { repository: 'https://github.com/emotionbug/Passession', commit: 'c'.repeat(40) };
  const components = {};
  for (const id of ['app', 'daemon']) {
    const bytes = Buffer.from(`an upstream component: ${id}`);
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    components[id] = { id, target: 'windows-x64', identity: { version: '1.0.0', sourceSha: source.commit, inputHash: 'a'.repeat(64), abiVersion: 1 }, artifact: { format: 'zip', sha256, size: bytes.length }, executable: `${id}.exe`, executableSha256: 'd'.repeat(64), requires: {} };
    await writeFile(path.join(root, `Paseo-Component-${id}-1.0.0-windows-x64.zip`), bytes);
  }
  await writeFile(path.join(root, 'components-windows-x64.json'), JSON.stringify({ components }));
  const pins = await collectComponents(source, root, cache);
  assert.equal(pins.passessionDaemon.commit, source.commit);
  assert.equal(await readFile(path.join(cache, `passessionDaemon-${components.daemon.artifact.sha256}.zip`), 'utf8'), 'an upstream component: daemon');
  await assert.rejects(collectComponents({ ...source, commit: 'f'.repeat(40) }, root, cache), /source\/target/);
  await writeFile(path.join(root, 'Paseo-Component-app-1.0.0-windows-x64.zip'), 'changed app');
  await assert.rejects(collectComponents(source, root, cache), /digest or size/);
});
