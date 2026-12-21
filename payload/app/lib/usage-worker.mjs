import { pathToFileURL } from "node:url";
import path from "node:path";
import { parseArgs } from "node:util";
import { pluginRoot } from "./state.mjs";

const load = (file) => import(pathToFileURL(path.join(pluginRoot, file)).href);
try {
  const { values } = parseArgs({
    args: process.argv.slice(2),
    options: { account: { type: "string" }, profile: { type: "string" } },
  });
  const [{ DEFAULT_ACCOUNT, kiroAccountTargets, validateKiroAccount }, { authFilePath, listKiroAccounts, pinnedKiroAuth }, { fetchKiroUsage }] =
    await Promise.all([load("server/accounts.mjs"), load("server/auth.mjs"), load("server/usage.mjs")]);
  const { account = DEFAULT_ACCOUNT, profile } = values;
  const authOptions = { authFile: authFilePath(), account: validateKiroAccount(account), useEnv: false };
  let authProvider;
  if (profile !== undefined) {
    const { targets } = kiroAccountTargets(await listKiroAccounts(authOptions));
    const available = targets.filter((target) => target.account === account);
    const exact = available.filter((target) => target.arn === profile);
    const matches = exact.length ? exact : available.filter((target) => target.name === profile);
    if (matches.length !== 1)
      throw new Error("Choose an exact profile ARN from auth.cmd profiles for this account.");
    authProvider = pinnedKiroAuth({ ...authOptions, profileArn: matches[0].arn ?? undefined });
  }
  console.log(JSON.stringify(await fetchKiroUsage({
    ...authOptions, authProvider, signal: AbortSignal.timeout(30000),
  }), null, 2));
} catch (error) {
  console.error(`Kiro usage failed: ${error.message}`);
  process.exitCode = error.name === "AbortError" ? 130 : 1;
}
