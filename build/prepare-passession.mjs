import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const target = 'windows-x64';
const repository = 'https://github.com/emotionbug/Passession';

// Upstream's Linux compile job signs nothing and publishes nothing. The native
// finalizer verifies its plan, compiled identities and hashes of every input.
export async function preparePassession(source, cache) {
  if (source?.repository !== repository || !/^[0-9a-f]{40}$/.test(source.commit)) throw Error('Invalid Passession source pin');
  const handoff = process.env.PASSESSION_BUILD_HANDOFF;
  if (!handoff || !path.isAbsolute(handoff)) throw Error('Set PASSESSION_BUILD_HANDOFF to the absolute directory with the pinned upstream component-plan.json and handoff-windows-x64, or supply verified --component-inputs.');
  const planPath = path.join(handoff, 'component-plan.json');
  const plan = JSON.parse(await readFile(planPath, 'utf8'));
  if (plan.sourceSha !== source.commit || !['beta', 'stable'].includes(plan.channel)) throw Error('Component plan source or channel mismatch');
  const cwd = await mkdtemp(path.join(os.tmpdir(), 'passession-src-'));
  const env = { ...process.env, PASEO_BUILD_SOURCE_SHA: source.commit, PASEO_NATIVE_RELEASE: '1', PASEO_UPDATE_REPOSITORY: 'emotionbug/Passession', PASEO_RELEASE_CHANNEL: plan.channel };
  const run = (bin, args) => {
    const result = spawnSync(bin, args, { cwd, env, stdio: 'inherit', shell: false });
    if (result.error) throw result.error;
    if (result.status !== 0) throw Error(`${bin} failed preparing the pinned Passession components (${result.status ?? result.signal})`);
  };
  try {
    run('git', ['init', '-q']);
    run('git', ['config', 'core.autocrlf', 'false']);
    run('git', ['remote', 'add', 'origin', repository]);
    run('git', ['fetch', '--depth=1', '--no-tags', 'origin', source.commit]);
    run('git', ['checkout', '--detach', source.commit]);
    run('cargo', ['xtask', 'components', 'build', '--plan', planPath, '--target', target, '--stage', 'finalize', '--handoff', path.join(handoff, `handoff-${target}`)]);
    return await collectComponents(source, path.join(cwd, 'artifacts/native'), cache);
  } finally {
    await rm(cwd, { force: true, recursive: true, maxRetries: 3 });
  }
}

export async function collectComponents(source, directory, cache) {
  const inventory = `components-${target}.json`;
  const { components } = JSON.parse(await readFile(path.join(directory, inventory), 'utf8'));
  const pins = {};
  for (const [key, id] of [['passessionApp', 'app'], ['passessionDaemon', 'daemon']]) {
    const { target: platform, identity, artifact, executable, executableSha256, requires, id: componentId } = components[id];
    if (platform !== target || componentId !== id || identity.sourceSha !== source.commit || !/^\d+\.\d+\.\d+(?:-beta\.\d+)?$/.test(identity.version) || artifact.format !== 'zip' || !/^[a-f0-9]{64}$/.test(artifact.sha256)) throw Error(`Mismatched ${id} component source/target`);
    const zip = path.join(directory, `Paseo-Component-${id}-${identity.version}-${target}.zip`);
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(zip)) hash.update(chunk);
    if (hash.digest('hex') !== artifact.sha256 || (await stat(zip)).size !== artifact.size) throw Error(`Mismatched ${id} ZIP digest or size`);
    await copyFile(zip, path.join(cache, `${key}-${artifact.sha256}.zip`));
    pins[key] = {
      repository, commit: source.commit, version: identity.version, component: { id, target, inputHash: identity.inputHash, abiVersion: identity.abiVersion, requires }, executable, executableSha256,
      sha256: artifact.sha256, size: artifact.size, url: `${repository}/tree/${source.commit}`, checksumSource: `Verified source build: ${inventory}`, license: 'Apache-2.0; packaged third-party notices retained', purpose: `Passession ${id} built from the pinned upstream source`,
    };
  }
  return pins;
}
