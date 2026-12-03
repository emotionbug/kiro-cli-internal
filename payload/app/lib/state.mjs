import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import {
  chmod,
  lstat,
  mkdir,
  open,
  readFile,
  readdir,
  realpath,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const bundleRoot = path.resolve(fileURLToPath(new URL("../../", import.meta.url)));
export const pluginRoot = path.join(bundleRoot, "app/plugin/omp-kiro");
export const pluginExtension = path.join(pluginRoot, "index.js");
export const pluginPin = "87da56a5d308799fba434c558ff08eef718778f7";
export const profileId = "kiro-http";
export const daemonExecutable = path.join(bundleRoot, "runtime/passession/paseo.exe");
export const appExecutable = path.join(bundleRoot, "runtime/passession-app/paseo_sessions.exe");
export const ompExecutable = path.join(bundleRoot, "runtime/omp/omp.exe");
export const ompNetworkPolicy = path.join(bundleRoot, "app/omp-network-policy.json");
// Passession's OMP family maps these mode IDs to --approval-mode yolo|write|always-ask.
export const ompModes = ["full", "write", "ask"];
// Built-in Passession providers. This private home exposes only Kiro HTTP.
const builtinProviders = ["claude", "codex", "copilot", "opencode", "pi", "omp", "antigravity", "muse", "hoplite"];

export async function json(file, fallback = null) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return fallback;
    throw error;
  }
}
export async function save(file, value, expected) {
  const original =
    expected === undefined
      ? undefined
      : await readFile(file, "utf8").catch((error) => {
          if (error.code === "ENOENT") return null;
          throw error;
        });
  if (expected !== undefined && original !== expected)
    throw new Error(
      "Configuration changed concurrently; no overwrite performed. Rerun the command.",
    );
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(
      temporary,
      typeof value === "string" ? value : `${JSON.stringify(value, null, 2)}\n`,
      { flag: "wx", mode: 0o600 },
    );
    if (expected !== undefined) {
      const latest = await readFile(file, "utf8").catch((error) => {
        if (error.code === "ENOENT") return null;
        throw error;
      });
      if (latest !== expected)
        throw new Error(
          "Configuration changed concurrently; no overwrite performed. Rerun the command.",
        );
    }
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}
export async function command(executable, args, options = {}) {
  const { input, ...spawnOptions } = options;
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, { windowsHide: true, stdio: "pipe", ...spawnOptions });
    let stdout = "",
      stderr = "",
      bytes = 0,
      overflow = false;
    const collect = (data, error) => {
      bytes += data.length;
      if (bytes > 1024 * 1024) {
        overflow = true;
        child.kill();
        return;
      }
      if (error) stderr += data;
      else stdout += data;
    };
    child.stdout?.on("data", (data) => collect(data, false));
    child.stderr?.on("data", (data) => collect(data, true));
    child.stdin?.on("error", () => {});
    child.stdin?.end(input);
    child.once("error", reject);
    child.once("close", (code) =>
      overflow
        ? reject(new Error(`${path.basename(executable)} output exceeded 1 MiB.`))
        : code === 0
          ? resolve(stdout)
          : reject(new Error(`${path.basename(executable)} failed (${code}). ${stderr.trim()}`)),
    );
  });
}
export async function initialize(dataDir) {
  if (dataDir !== undefined && !path.isAbsolute(dataDir))
    throw new Error("--data-dir must be absolute.");
  const root = path.resolve(
    dataDir ??
      (process.platform === "win32"
        ? path.join(
            process.env.LOCALAPPDATA ?? path.join(homedir(), "AppData/Local"),
            "KiroInternal",
          )
        : path.join(homedir(), ".local/share/kiro-internal")),
  );
  const contains = (parent, child) => {
    const relative = path.relative(parent, child);
    return (
      relative === "" ||
      (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative))
    );
  };
  if (root === path.parse(root).root || contains(bundleRoot, root))
    throw new Error("User data must use a dedicated directory outside the portable bundle.");
  // Check every existing component before mkdir: a junction in an ancestor must
  // not redirect private state into the bundle or an unrelated directory.
  for (let component = root; ; component = path.dirname(component)) {
    const info = await lstat(component).catch((error) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (info && (info.isSymbolicLink() || !info.isDirectory()))
      throw new Error("User data path cannot contain a symbolic link, junction or non-directory.");
    if (component === path.dirname(component)) break;
  }
  await mkdir(root, { recursive: true, mode: 0o700 });
  const canonical = await realpath(root);
  const canonicalBundle = await realpath(bundleRoot);
  if (contains(canonicalBundle, canonical) || (await lstat(root)).isSymbolicLink())
    throw new Error("User data must use a real directory outside the portable bundle.");
  const marker = path.join(root, "portable-state.json");
  const before = await lstat(marker).catch((error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (before && (!before.isFile() || before.isSymbolicLink()))
    throw new Error("User data marker must be a regular file.");
  if (!before && (await readdir(root)).length)
    throw new Error(
      "Refusing to adopt a nonempty unrelated data directory. Choose a new --data-dir.",
    );
  // Privacy precedes reading trusted state or creating the adoption marker.
  if (process.platform === "win32") {
    const system = path.join(process.env.SystemRoot ?? "C:\\Windows", "System32");
    const output = await command(path.join(system, "whoami.exe"), ["/user", "/fo", "csv", "/nh"]);
    const sid = output.match(/"(S-\d+(?:-\d+)+)"/)?.[1];
    if (!sid) throw new Error("Cannot resolve Windows user SID for private data ACL.");
    if (!before) await command(path.join(system, "icacls.exe"), [root, "/reset", "/q"]);
    await command(path.join(system, "icacls.exe"), [
      root,
      "/inheritance:r",
      "/grant:r",
      `*${sid}:(OI)(CI)F`,
      "*S-1-5-18:(OI)(CI)F",
      "/q",
    ]);
  } else await chmod(root, 0o700);
  let state = await json(marker);
  if (!state) {
    if ((await readdir(root)).length)
      throw new Error(
        "Data directory changed during adoption; no marker was written. Rerun with a dedicated empty directory.",
      );
    const handle = await open(marker, "wx", 0o600);
    try {
      await handle.writeFile(
        `${JSON.stringify({ format: "kiro-internal-user-data", version: 1 })}\n`,
      );
    } finally {
      await handle.close();
    }
    state = await json(marker);
  }
  if (state?.format !== "kiro-internal-user-data" || state.version !== 1)
    throw new Error("Unrecognized user data format.");
  // Native Passession, OMP and desktop state use new directories. Earlier
  // Node-Paseo homes (paseo/) and native-HTTP plugin history (.local/state) are
  // never opened, migrated or reinterpreted.
  for (const name of ["passession", "omp", "gui", "proxy", "accounts", "catalogs"]) {
    const dir = path.join(root, name);
    await mkdir(dir, { recursive: true, mode: 0o700 });
    const info = await lstat(dir);
    if (info.isSymbolicLink() || !info.isDirectory())
      throw new Error(`Private state directory ${name} cannot be a symbolic link or junction.`);
  }
  // SQLite and the shared Kiro usage cache must not follow links out of the
  // private directory, including through a sidecar or an explicitly named store.
  async function checkAuthFile(file) {
    const info = await exists(file);
    if (info && (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1))
      throw new Error(`Private Kiro auth file must be an unlinked regular file: ${file}`);
  }
  const authFile = path.join(root, "auth.sqlite3");
  for (const suffix of ["", "-journal", "-wal", "-shm"]) await checkAuthFile(authFile + suffix);
  await checkAuthFile(path.join(root, "usage-cache.json"));
  const accounts = path.join(root, "accounts");
  for (const name of await readdir(accounts)) {
    if (/\.sqlite3(?:-journal|-wal|-shm)?$|^usage-cache\.json$/i.test(name))
      await checkAuthFile(path.join(accounts, name));
  }
  const configFile = path.join(root, "config.json");
  let config = await json(configFile);
  if (!config) {
    const initial = { version: 1, network: { mode: "system" }, port: 16767, nodeHeapMb: 256 };
    try {
      await writeFile(configFile, `${JSON.stringify(initial, null, 2)}\n`, {
        flag: "wx",
        mode: 0o600,
      });
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
    config = await json(configFile);
  }
  if (
    config?.version !== 1 ||
    !Number.isInteger(config.port) ||
    config.port < 1024 ||
    config.port > 65535 ||
    config.port === 6767 ||
    !Number.isInteger(config.nodeHeapMb) ||
    config.nodeHeapMb < 128 ||
    config.nodeHeapMb > 4096
  )
    throw new Error(
      "Invalid wrapper config: version=1, port=1024..65535 except the main Paseo port 6767, nodeHeapMb=128..4096 required.",
    );
  return {
    root,
    config,
    configFile,
    home: path.join(root, "passession"),
    ompDir: path.join(root, "omp"),
    guiDir: path.join(root, "gui"),
    authFile,
  };
}
// OMP (pi-utils dirs.ts) keeps agent state (agent.db login/settings, models.db,
// sessions, history, extensions, commands, memories) under the absolute
// PI_CODING_AGENT_DIR. Its machine-level root (logs, caches, stats, worktrees,
// run/daemon and security state) is path.join(os.homedir(), PI_CONFIG_DIR),
// so PI_CONFIG_DIR must be relative to the child's profile. A data directory on
// another drive cannot be reached relatively; it gets a dedicated root per data
// directory instead of sharing the user's ~/.omp.
export function ompConfigDir(state, home = homedir()) {
  const relative = path.relative(home, state.ompDir);
  if (relative && !path.isAbsolute(relative)) return relative;
  const identity = path.resolve(state.root);
  return path.join(
    ".kiro-internal-omp",
    createHash("sha256")
      .update(process.platform === "win32" ? identity.toLowerCase() : identity)
      .digest("hex"),
  );
}
export function ompMachineRoot(state, home = homedir()) {
  return path.join(home, ompConfigDir(state, home));
}
export function ompEnvironment(state, home = homedir()) {
  return {
    PI_CONFIG_DIR: ompConfigDir(state, home),
    PI_CODING_AGENT_DIR: path.join(state.ompDir, "agent"),
    // OMP 19.4.1 resolves Codex's cache namespace even when the provider is
    // disabled. Use its shipped wire version rather than querying npm at startup.
    PI_AI_CODEX_CLIENT_VERSION: "0.172.0",
    OMP_KIRO_TRANSPORT: "http",
    OMP_KIRO_AUTH_FILE: state.authFile,
  };
}
// The profile directory the child process will see (libuv/Bun os.homedir():
// USERPROFILE on Windows, HOME elsewhere), not necessarily this process's.
function environmentHome(entries) {
  const name = process.platform === "win32" ? /^userprofile$/i : /^home$/;
  const value = entries.find(([key]) => name.test(key))?.[1];
  return value && path.isAbsolute(value) ? value : homedir();
}
export function runtimeEnv(state, env = process.env) {
  const entries = Object.entries(env);
  const inheritedPath = entries.find(([key]) => /^path$/i.test(key))?.[1] ?? "";
  const inheritedNoProxy = entries.find(([key]) => /^no_proxy$/i.test(key))?.[1] ?? "";
  const noProxy = [
    ...new Set(
      `${inheritedNoProxy},localhost,127.0.0.1,::1,[::1]`
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  ].join(",");
  const virtualEnv = entries.find(([key]) => /^virtual_env$/i.test(key))?.[1];
  const condaPrefix = entries.find(([key]) => /^conda_prefix$/i.test(key))?.[1];
  const activePython =
    virtualEnv && path.isAbsolute(virtualEnv)
      ? path.join(virtualEnv, process.platform === "win32" ? "Scripts" : "bin")
      : condaPrefix && path.isAbsolute(condaPrefix)
        ? condaPrefix
        : null;
  // PASEO_* includes PASEO_PASSWORD/PASEO_LISTEN/PASEO_HOST: an inherited value
  // would override this daemon's stored password or select another daemon. The
  // private CLI and desktop app authenticate with the home's local credential.
  // PI_ and OMP_ can override config overlays, paths and proxy routing. Kiro's
  // API-key env would shadow the account explicitly selected in private state.
  const clean = Object.fromEntries(
    entries.filter(
      ([key]) =>
        !/^(?:PATH$|NO_PROXY$|PASEO_|PI_|OMP_|KIRO_API_(?:KEY|REGION)$|KIRO_INTERNAL_DATA_DIR$|NODE_OPTIONS$|BUN_OPTIONS$|BUN_BE_BUN$)/i.test(
          key,
        ),
    ),
  );
  return {
    ...clean,
    PATH: [
      path.join(bundleRoot, "runtime/node"),
      path.join(bundleRoot, "runtime/tools"),
      ...(activePython ? [activePython, inheritedPath] : []),
      path.join(bundleRoot, "runtime/python"),
      path.join(bundleRoot, "runtime/git/cmd"),
      path.join(bundleRoot, "runtime/git/bin"),
      path.join(bundleRoot, "runtime/git/mingw64/bin"),
      path.join(bundleRoot, "runtime/git/usr/bin"),
      ...(!activePython ? [inheritedPath] : []),
    ].join(path.delimiter),
    PASEO_HOME: state.home,
    NO_PROXY: noProxy,
    no_proxy: noProxy,
    NODE_OPTIONS: `--max-old-space-size=${state.config.nodeHeapMb}`,
    ...ompEnvironment(state, environmentHome(entries)),
    KIRO_INTERNAL_DATA_DIR: state.root,
  };
}
// Passession model selectors for the OMP family are `<OMP provider>/<model id>`.
// As omp-kiro's own Passession setup does, a model whose request-fields schema
// advertises effort levels (thinkingConfig is the plugin's kiroThinkingConfig)
// offers Auto, Off unless reasoning is mandatory, then the advertised efforts.
// A previous row's default thinking choice is kept only while still offered;
// options disappear when the schema no longer advertises them.
export function modelRows(catalog, thinkingConfig, previousRows, provider = profileId) {
  if (!Array.isArray(catalog) || !catalog.length)
    throw new Error("No account model metadata. Run auth.cmd login, then models.cmd.");
  const ids = new Set();
  for (const model of catalog) {
    if (
      !model ||
      typeof model.id !== "string" ||
      !model.id.trim() ||
      ids.has(model.id)
    )
      throw new Error("Invalid or duplicate model ID in account catalog.");
    ids.add(model.id);
  }
  const previousDefaults = new Map(
    (Array.isArray(previousRows) ? previousRows : [])
      .filter((row) => row && typeof row === "object" && typeof row.id === "string")
      .map((row) => [row.id, row.defaultThinkingOptionId]),
  );
  return catalog.map((model) => {
    const id = `${provider}/${model.id}`;
    const row = {
      id,
      label: typeof model.name === "string" && model.name.trim() ? model.name : model.id,
      ...(model.id === "auto" ? { isDefault: true } : {}),
    };
    const thinking = thinkingConfig(model.additionalModelRequestFieldsSchema);
    if (!thinking) return row;
    const levels = ["auto", ...(thinking.requiresEffort ? [] : ["off"]), ...thinking.efforts];
    const previousDefault = previousDefaults.get(id);
    const defaultLevel = levels.includes(previousDefault)
      ? previousDefault
      : (thinking.defaultLevel ?? "auto");
    return {
      ...row,
      thinkingOptions: levels.map((level) => ({
        id: level,
        label: level === "xhigh" ? "XHigh" : level[0].toUpperCase() + level.slice(1),
        ...(level === defaultLevel ? { isDefault: true } : {}),
      })),
      defaultThinkingOptionId: defaultLevel,
    };
  });
}
const exists = (file) =>
  lstat(file).catch((error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
const loadServer = (file) => import(pathToFileURL(path.join(pluginRoot, "server", file)).href);

// Resolve only routes reported by the private credential stores. A snapshot
// can describe models, never supply credentials, enable a signed-out account,
// or cause a request. Upstream verifies its schema, size and account binding.
export async function readPortableCatalog(state) {
  const result = { targets: [], pinned: false, offlineFile: undefined };
  if (!(await exists(state.authFile)) && !(await readdir(path.join(state.root, "accounts"))).length)
    return result;
  const [{ listKiroAccounts, kiroAccountTargets, pinnedKiroTargets }, { readKiroAuth }, { readKiroModelCatalog }] =
    await Promise.all([loadServer("accounts.mjs"), loadServer("auth.mjs"), loadServer("model-catalog.mjs")]);
  const accounts = await listKiroAccounts({ authFile: state.authFile, useEnv: false });
  const { targets } = kiroAccountTargets(accounts);
  result.pinned = pinnedKiroTargets(targets).length > 0;
  const credentials = new Map();
  for (const target of targets) {
    const snapshots = [path.join(state.root, "catalogs", `${target.provider}.json`)];
    const selected = target.arn === accounts.find((item) => item.name === target.account)?.selectedArn;
    if (target.account === "default" && selected) {
      const legacy = path.join(state.root, "models.json");
      if (result.pinned) snapshots.push(legacy);
      else snapshots.unshift(legacy);
    }
    for (const file of snapshots) {
      try {
        if (!(await exists(file))) continue;
        if (!credentials.has(target.authFile))
          credentials.set(target.authFile, await readKiroAuth({ authFile: target.authFile, useEnv: false }));
        const auth = credentials.get(target.authFile);
        const models = await readKiroModelCatalog(file, { auth: target.arn ? { ...auth, profile_arn: target.arn } : auth });
        if (models.length) {
          result.targets.push({ ...target, selected, models });
          if (!result.pinned && selected) result.offlineFile = file;
        }
        break;
      } catch {
        console.warn(`Ignoring stale or invalid ${target.provider} metadata; refresh it with models.cmd.`);
      }
    }
  }
  return result;
}

async function passessionModels(catalog, previousRows) {
  if (!catalog.targets.length) return [];
  const { kiroThinkingConfig } = await loadServer("effort.mjs");
  if (!catalog.pinned) return modelRows(catalog.targets[0].models, kiroThinkingConfig, previousRows);
  const rows = [], pooled = new Map();
  // Prefer a pinned, explicitly selected profile rather than silently routing
  // a new enterprise session through a different account in the shared pool.
  const targets = [...catalog.targets].sort((a, b) => Number(b.selected) - Number(a.selected));
  for (const target of targets) {
    const group = modelRows(target.models, kiroThinkingConfig, previousRows, target.provider);
    for (const row of group) {
      row.label = `${target.label} · ${row.label} (${target.provider})`;
      if (rows.length) delete row.isDefault;
    }
    rows.push(...group);
    for (const model of target.models) if (!pooled.has(model.id)) pooled.set(model.id, model);
  }
  for (const row of modelRows([...pooled.values()], kiroThinkingConfig, previousRows)) {
    delete row.isDefault;
    row.label = `Account pool · ${row.label}`;
    rows.push(row);
  }
  return rows;
}

export async function configureDaemon(state, { passwordHash, port = state.config.port } = {}) {
  const file = path.join(state.home, "config.json");
  const original = await readFile(file, "utf8").catch((error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  const previous = original ? JSON.parse(original) : {};
  const catalog = await readPortableCatalog(state);
  const previousProvider = previous.agents?.providers?.[profileId];
  const models = await passessionModels(catalog, previousProvider?.models);
  // Keep desired activation separate from catalog gating: an empty model list
  // would make Passession discover OMP models itself, so no catalog disables it.
  const gateFile = path.join(state.root, "passession-profile.json");
  const storedGate = await json(gateFile);
  const gate = storedGate?.profileId === profileId ? storedGate : null;
  const configurationHash = (bytes) => createHash("sha256").update(bytes).digest("hex");
  const changedExternally =
    gate && original && configurationHash(original) !== gate.configurationHash;
  let requestedEnabled = gate?.requestedEnabled ?? previousProvider?.enabled ?? true;
  if (
    gate &&
    typeof previousProvider?.enabled === "boolean" &&
    (previousProvider.enabled !== gate.appliedEnabled ||
      (changedExternally && previousProvider.enabled === false))
  )
    requestedEnabled = previousProvider.enabled;
  const appliedEnabled = models.length > 0 && requestedEnabled;
  const providers = Object.fromEntries(builtinProviders.map((id) => [id, { enabled: false }]));
  const previousOptions =
    previousProvider?.options && typeof previousProvider.options === "object"
      ? previousProvider.options
      : {};
  providers[profileId] = {
    extends: "omp",
    label: "Kiro HTTP",
    // --trusted-extension loads this exact file without ambient extension or
    // hook discovery. No npm or network is used to load it.
    command: [ompExecutable, "--trusted-extension", pluginExtension, "--config", ompNetworkPolicy],
    env: {
      ...Object.fromEntries(
        Object.entries(previousProvider?.env ?? {}).filter(
          ([key]) =>
            !/^(?:OMP_|PI_|PASEO_|KIRO_API_(?:KEY|REGION)$|HOME$|USERPROFILE$|NODE_OPTIONS$|BUN_|XDG_|HTTPS?_PROXY$|ALL_PROXY$|NO_PROXY$|NODE_EXTRA_CA_CERTS$)/i.test(
              key,
            ),
        ),
      ),
      ...ompEnvironment(state),
      ...(catalog.offlineFile ? { OMP_KIRO_MODEL_CATALOG_FILE: catalog.offlineFile } : {}),
    },
    // Compiled OMP plus extension loading can exceed the 20 s default ready
    // wait on a cold Windows start; an explicit user value is retained.
    options: { rpcTimeoutMs: 120000, ...previousOptions },
    enabled: appliedEnabled,
    models,
  };
  const profiles = (previous.daemon?.agentProfiles ?? []).filter(
    (profile) => profile.id !== profileId && profile.provider === profileId,
  );
  const automatic = models.find((model) => model.isDefault) ?? models[0];
  const previousProfile = previous.daemon?.agentProfiles?.find(
    (profile) => profile.id === profileId,
  );
  // When upgrading from a single route, keep its model on the selected
  // profile. The old kiro-http ID now means a pool, not an account pin.
  let previousId = previousProfile?.model;
  if (catalog.pinned && previousId?.startsWith(`${profileId}/`) &&
      !previousProvider?.models?.some((row) => typeof row?.id === "string" && !row.id.startsWith(`${profileId}/`)))
    previousId = `${automatic?.id.split("/")[0]}${previousId.slice(profileId.length)}`;
  const preferred = models.find((model) => model.id === previousId) ?? automatic;
  const profileSettings = { ...previousProfile };
  delete profileSettings.model;
  let requestedCliDefault =
    gate?.requestedCliDefault ??
    previousProfile?.cliDefault ??
    !profiles.some((profile) => profile.cliDefault);
  if (
    gate &&
    typeof previousProfile?.cliDefault === "boolean" &&
    (previousProfile.cliDefault !== gate.appliedCliDefault ||
      (changedExternally && previousProfile.cliDefault === false))
  )
    requestedCliDefault = previousProfile.cliDefault;
  const appliedCliDefault = appliedEnabled && Boolean(preferred) && requestedCliDefault;
  profiles.unshift({
    ...profileSettings,
    id: profileId,
    name: previousProfile?.name ?? "Kiro HTTP",
    provider: profileId,
    modeId: ompModes.includes(previousProfile?.modeId) ? previousProfile.modeId : "full",
    cliDefault: appliedCliDefault,
    ...(preferred ? { model: preferred.id } : {}),
  });
  const next = {
    ...previous,
    version: 1,
    daemon: {
      ...previous.daemon,
      listen: `127.0.0.1:${port}`,
      cors: { allowedOrigins: previous.daemon?.cors?.allowedOrigins ?? [] },
      relay: { ...previous.daemon?.relay, enabled: false },
      web: { ...previous.daemon?.web, enabled: false },
      auth: { ...previous.daemon?.auth, ...(passwordHash ? { password: passwordHash } : {}) },
      git: { ...previous.daemon?.git, maxProcessConcurrency: 2, maxProcessesPerSecond: 8 },
      agentProfiles: profiles,
    },
    agents: {
      ...previous.agents,
      providers,
      metadataGeneration: { ...previous.agents?.metadataGeneration, providers: [] },
    },
  };
  await save(file, next, original);
  await save(gateFile, {
    profileId,
    requestedEnabled,
    appliedEnabled,
    requestedCliDefault,
    appliedCliDefault,
    configurationHash: configurationHash(`${JSON.stringify(next, null, 2)}\n`),
  });
  return next;
}
