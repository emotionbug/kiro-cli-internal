import { pathToFileURL } from "node:url";
import path from "node:path";
import { parseArgs } from "node:util";
import { initialize, modelRows, pluginRoot, save } from "./state.mjs";

const action = process.argv[2];
const load = (file) => import(pathToFileURL(path.join(pluginRoot, file)).href);
try {
  const { values } = parseArgs({
    args: process.argv.slice(3),
    options: { account: { type: "string" }, profile: { type: "string" } },
  });
  const state = await initialize(process.env.KIRO_INTERNAL_DATA_DIR);
  const [{ kiroAccountAuthFile, kiroAccountTargets, listKiroAccounts }, { loadKiroAuth, pinnedKiroAuth }] =
    await Promise.all([load("server/accounts.mjs"), load("server/auth.mjs")]);
  const { account, profile } = values;
  const scopedAccount = profile === undefined ? account : (account ?? "default");
  const authOptions = {
    authFile: kiroAccountAuthFile(account ?? "default", { authFile: state.authFile }),
    useEnv: false,
  };
  function selectProfile(rows) {
    const exact = rows.filter((target) => target.arn === profile);
    const matches = exact.length ? exact : rows.filter((target) => target.name === profile);
    if (matches.length !== 1)
      throw new Error("Choose an exact profile ARN from auth.cmd profiles for this account.");
    return matches;
  }
  const accountInventory = () => listKiroAccounts({ authFile: state.authFile, useEnv: false });
  const pinnedAuth = ({ authFile, arn }) =>
    pinnedKiroAuth({ authFile, profileArn: arn ?? undefined, useEnv: false });
  if (action === "models") {
    const [{ discoverHttpModels }, { kiroCatalogAccountId }, { kiroThinkingConfig }] =
      await Promise.all([load("server/http.mjs"), load("server/model-catalog.mjs"), load("server/effort.mjs")]);
    let accounts = await accountInventory();
    // Imported legacy OAuth stores can have no selected profile or saved list.
    // Resolve only the accounts explicitly in scope; never select an ambiguous ARN.
    const unresolved = accounts.filter((entry) =>
      (scopedAccount === undefined || entry.name === scopedAccount) && entry.status?.loggedIn &&
      !entry.status.disabled && entry.status.kind !== "api-key" && !entry.selectedArn &&
      !entry.catalog?.profiles.length,
    );
    for (const entry of unresolved)
      await loadKiroAuth({ authFile: entry.authFile, useEnv: false, signal: AbortSignal.timeout(60000) });
    if (unresolved.length) accounts = await accountInventory();
    const { targets } = kiroAccountTargets(accounts);
    let selected = scopedAccount === undefined ? targets : targets.filter((target) => target.account === scopedAccount);
    if (profile !== undefined) selected = selectProfile(selected);
    if (!selected.length)
      throw new Error("No usable Kiro account profile. Sign in with auth.cmd login and check auth.cmd profiles.");
    const loneDefault = targets.length === 1 && targets[0].account === "default" &&
      (targets[0].arn === null || accounts[0].selectedArn === targets[0].arn);
    const snapshots = [];
    let count = 0;
    for (const target of selected) {
      const provider = pinnedAuth(target);
      let auth;
      const models = await discoverHttpModels({
        signal: AbortSignal.timeout(60000),
        authProvider: async (options) => (auth = await provider(options)),
      });
      if (!models.length)
        throw new Error(`Kiro returned an empty catalog for ${target.provider}; previous metadata was not replaced.`);
      modelRows(models, kiroThinkingConfig);
      const file = loneDefault ?
        path.join(state.root, "models.json") :
        path.join(state.root, "catalogs", `${target.provider}.json`);
      snapshots.push([file, {
        version: 1,
        fetchedAt: new Date().toISOString(),
        accountId: kiroCatalogAccountId(auth),
        models,
      }]);
      count += models.length;
    }
    for (const [file, snapshot] of snapshots) await save(file, snapshot);
    console.log(`Account model catalogs refreshed: ${count} models across ${selected.length} profiles. No generation request sent.`);
  } else if (action === "usage") {
    const { fetchKiroUsage } = await load("server/usage.mjs");
    const signal = AbortSignal.timeout(30000);
    let authProvider;
    if (profile !== undefined) {
      const { targets } = kiroAccountTargets(await accountInventory());
      const [target] = selectProfile(targets.filter((target) => target.account === scopedAccount));
      authProvider = pinnedAuth(target);
    }
    console.log(JSON.stringify(await fetchKiroUsage({ ...authOptions, authProvider, signal }), null, 2));
  } else throw new Error("Unknown metadata action.");
} catch (error) {
  console.error(`Kiro ${action} failed: ${error.message}`);
  process.exitCode = error.name === "AbortError" ? 130 : 1;
}
