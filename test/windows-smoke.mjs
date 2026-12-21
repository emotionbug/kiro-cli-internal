// Windows qualification: real Passession -> OMP -> Kiro HTTP -> native proxy.
// Only Kiro's upstream is a controlled TLS fixture; no live account or cloud inference.
// Native desktop interaction is verified separately, never represented by a web screenshot.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { identityCenterFixture } from "./identity-center-fixture.mjs";

assert.equal(process.platform, "win32");
assert.equal(process.arch, "x64");
const bundle = process.argv[2];
assert.ok(bundle && path.isAbsolute(bundle), "An absolute assembled bundle root is required");
const node = path.join(bundle, "runtime/node/node.exe");
if (path.resolve(process.execPath).toLowerCase() !== path.resolve(node).toLowerCase()) {
  const child = spawn(node, [process.argv[1], ...process.argv.slice(2)], { stdio: "inherit" });
  child.once("error", (error) => { console.error(error.message); process.exitCode = 1; });
  child.once("exit", (code) => { process.exitCode = code ?? 1; });
} else {
  await qualify();
}

async function digest(file) {
  const hash = createHash("sha256");
  for await (const bytes of createReadStream(file)) hash.update(bytes);
  return hash.digest("hex");
}
async function inventory(root, prefix = "") {
  const files = [];
  for (const entry of await readdir(root, { withFileTypes: true })) {
    assert.ok(!entry.isSymbolicLink(), "Bundle contains a link");
    const name = prefix + entry.name;
    if (entry.isDirectory()) files.push(...await inventory(path.join(root, entry.name), `${name}/`));
    else files.push([name, await digest(path.join(root, entry.name))]);
  }
  return files.sort(([a], [b]) => a.localeCompare(b));
}
function records(value, predicate) {
  if (!value || typeof value !== "object") return [];
  return [...(predicate(value) ? [value] : []), ...Object.values(value).flatMap((child) => records(child, predicate))];
}

async function qualify() {
  const evidence = path.resolve(process.argv[3] ?? "windows-smoke-evidence");
  assert.ok(evidence !== bundle && !evidence.startsWith(`${bundle}${path.sep}`), "Evidence must be outside the bundle");
  await mkdir(evidence, { recursive: true });
  const scratch = await mkdtemp(path.join(os.tmpdir(), "Kiro native 공간 "));
  const data = path.join(scratch, "private state 사용자");
  const workspace = path.join(scratch, "workspace 작업");
  const callerHome = path.join(scratch, "original caller 홈");
  const tlsDir = path.join(scratch, "tls");
  await Promise.all([mkdir(workspace), mkdir(callerHome), mkdir(tlsDir)]);
  const password = randomBytes(32).toString("base64url");
  const accessToken = randomBytes(32).toString("base64url");
  const account = "qualification";
  const pinnedProvider = `kiro-${account}-portableselected`;
  const selectedProfileArn = "arn:aws:codewhisperer:us-east-1:000000000000:profile/portable-selected";
  const otherProfileArn = "arn:aws:codewhisperer:us-east-1:000000000000:profile/portable-alternative";
  const enterprise = identityCenterFixture();
  const serviceHosts = new Set([
    enterprise.host,
    "runtime.us-east-1.kiro.dev",
    "management.us-east-1.kiro.dev",
    "management.eu-central-1.kiro.dev",
  ]);
  const report = {
    qualification: "Windows: Passession -> OMP -> Kiro HTTP -> WinHTTP/SSPI proxy",
    startedAt: new Date().toISOString(), result: "failed", phase: "setup",
    upstream: "Controlled loopback HTTPS fixture; no real Kiro account or inference",
    desktopUi: "Not exercised by this CLI qualification; separate native UI evidence required",
  };
  const environment = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
    !/^(?:HOME$|USERPROFILE$|PSESS_|PASEO_|OMP_|PI_|KIRO_|BUN_|NODE_OPTIONS$|NODE_EXTRA_CA_CERTS$|(?:HTTP|HTTPS|ALL|NO)_PROXY$)/i.test(key)));
  Object.assign(environment, { HOME: callerHome, USERPROFILE: callerHome, NODE_TLS_REJECT_UNAUTHORIZED: "1", DO_NOT_TRACK: "1", PSESS_PASSWORD: password });
  // These caller settings must not replace the managed DB login or select ACP.
  environment.KIRO_API_KEY = "ksk_deliberately_ignored_fixture_key";
  environment.KIRO_API_REGION = "us-east-1";
  environment.OMP_KIRO_TRANSPORT = "acp";
  const children = new Set(), sockets = new Set(), servers = new Set();
  let daemon, fixtureFailure, cleanStop = false;
  let generations = 0, proxyConnects = 0, searches = 0, quotaRequests = 0;
  const catalogProfiles = [];
  const violations = [], sequence = [], cadence = [];
  const observedModels = [];
  const fileText = "KIRO_OMP_REAL_WRITE\nUnicode: 한글 ✓\n";
  const guardedText = `${fileText}COMPLETED_WRITE_MUST_NOT_REPEAT\n`;
  const outputFile = path.join(workspace, "chain result 한글.txt");
  const promptMarker = "KIRO_PORTABLE_RECOVERY_REQUEST";
  const partialText = "KIRO_PORTABLE_INTERRUPTED_TEXT";
  const continueMarker = "KIRO_PORTABLE_EXPLICIT_CONTINUATION";
  const finalText = "KIRO_PORTABLE_CHAIN_OK";
  const resumeMarker = "KIRO_PORTABLE_RESUME_REQUEST";
  const toolId = "portable-write-1", searchId = "portable-search-1";
  const searchQuery = "portable Kiro Windows 검색 qualification";
  const citation = { title: "Controlled source", url: "https://kiro-source.invalid/qualification", snippet: "CITATION_ONLY_NO_FETCH", citationId: "source-1", maxVerbatimWordLimit: 17 };
  let conversationId, failedAt;

  function safe(text) {
    for (const value of [password, accessToken, scratch, bundle]) text = text.replaceAll(value, "[fixture]");
    return text;
  }
  function launch(executable, args, { stdin = "", timeout = 60000 } = {}) {
    const child = spawn(executable, args, { cwd: workspace, env: environment, stdio: ["pipe", "pipe", "pipe"], windowsHide: true,
      windowsVerbatimArguments: /^cmd\.exe$/i.test(path.basename(executable)) });
    children.add(child);
    let stdout = "", stderr = "";
    child.stdout.on("data", (bytes) => { if (stdout.length < 4 * 1024 * 1024) stdout += bytes; });
    child.stderr.on("data", (bytes) => { if (stderr.length < 4 * 1024 * 1024) stderr += bytes; });
    child.stdin.on("error", () => {});
    child.stdin.end(stdin);
    const done = new Promise((resolve, reject) => {
      const timer = timeout ? setTimeout(() => { child.kill(); reject(new Error("Owned command deadline exceeded")); }, timeout) : undefined;
      child.once("error", (error) => { clearTimeout(timer); children.delete(child); reject(error); });
      child.once("close", (code) => { clearTimeout(timer); children.delete(child); resolve({ code, stdout, stderr }); });
    });
    done.catch(() => {});
    return { child, done, output: () => ({ stdout, stderr }) };
  }
  function cmd(name, args = [], options) {
    const values = [path.join(bundle, `${name}.cmd`), "--data-dir", data, ...args];
    for (const value of values) assert.ok(!/["%\r\n&|<>^!]/.test(value), "Unsafe fixture argument");
    return launch(process.env.ComSpec ?? "C:\\Windows\\System32\\cmd.exe", ["/d", "/s", "/c", `"${values.map((value) => `"${value}"`).join(" ")}"`], options);
  }
  async function checked(job, label) {
    const result = await job.done;
    if (result.code !== 0) console.error(safe(`${label}: ${result.stderr}\n${result.stdout}`));
    assert.equal(result.code, 0, `${label} failed`);
    return result.stdout;
  }
  async function until(probe, label, timeout = 60000) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      if (fixtureFailure) throw fixtureFailure;
      if (await probe()) return;
      await delay(200);
    }
    throw new Error(`${label} deadline exceeded`);
  }
  async function listen(server) {
    servers.add(server);
    server.on("connection", (socket) => { sockets.add(socket); socket.on("close", () => sockets.delete(socket)); });
    await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
    return server.address().port;
  }
  async function start() {
    daemon = cmd("start", ["--no-app"], { timeout: 0 });
    await until(async () => {
      if (daemon.child.exitCode !== null) {
        const output = daemon.output();
        console.error(safe(output.stdout + output.stderr));
        throw new Error("Launcher exited before readiness");
      }
      return /(?:Passession|Paseo).*Kiro HTTP ready:/i.test(daemon.output().stdout);
    }, "Private daemon startup", 90000);
  }
  async function stop() {
    await checked(cmd("stop", [], { timeout: 45000 }), "Private stop");
    await Promise.race([daemon.done, delay(45000, undefined, { ref: false }).then(() => { throw new Error("Launcher did not exit after stop"); })]);
  }
  async function withPrivateDaemon(port, exercise, clientType = "cli") {
    const token = (await readFile(path.join(data, "passession", "local-credential"), "utf8")).trim();
    assert.ok(/^[a-zA-Z0-9_-]{43}$/.test(token), "Missing private owner credential");
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
    function expect(match, send) {
      return new Promise((resolve, reject) => {
        const abort = new AbortController();
        const deadline = setTimeout(() => fail("Private daemon response timed out"), 90000);
        function finish() { clearTimeout(deadline); abort.abort(); }
        function fail(reason) { finish(); reject(new Error(reason)); }
        ws.addEventListener("error", () => fail("Private daemon WebSocket failed"), { signal: abort.signal });
        ws.addEventListener("close", () => fail("Private daemon WebSocket closed"), { signal: abort.signal });
        ws.addEventListener("message", ({ data }) => {
          if (typeof data !== "string") return;
          try {
            const message = JSON.parse(data).message;
            if (message && match(message)) { finish(); resolve(message.payload); }
          } catch {
            fail("Private daemon returned an invalid response");
          }
        }, { signal: abort.signal });
        if (ws.readyState === WebSocket.CONNECTING)
          ws.addEventListener("open", send, { once: true, signal: abort.signal });
        else send();
      });
    }
    const send = (frame) => ws.send(JSON.stringify(frame));
    try {
      const hello = await expect(({ type, payload }) => type === "status" && payload?.status === "server_info", () =>
        send({
          type: "hello", protocolVersion: 1, clientType, clientId: "portable-windows-fixture",
          capabilities: { all_providers: true, ...(clientType === "mobile" && { provider_setup_ui_v2: true }) },
          auth: { kind: "localCredential", token },
        }));
      if (clientType === "mobile") assert.equal(hello.capabilities?.provider_setup, true);
      return await exercise((type, fields) => {
        const requestId = randomBytes(16).toString("hex");
        const expected = type.replace(/_request$/, "_response");
        return expect(({ type, payload }) => type === expected && payload?.requestId === requestId,
          () => send({ type: "session", message: { ...fields, type, requestId } }));
      });
    } finally {
      ws.close();
    }
  }
  function completedResult(state, id) {
    const results = records(state, (item) => item.toolUseId === id && "status" in item);
    assert.equal(results.length, 1, "Completed tool result must be preserved exactly once");
    if (results[0].status !== "success") console.error(safe(JSON.stringify(results[0])));
    assert.equal(results[0].status, "success", "Real OMP tool execution failed");
    return results[0];
  }
  function retryObserved(kind) {
    const elapsedMs = performance.now() - failedAt;
    assert.ok(elapsedMs >= 29000 && elapsedMs < 65000, "Transport must retain its 30-second recovery cadence");
    cadence.push({ kind, elapsedMs });
  }
  try {
    const pristine = await inventory(bundle);
    const manifest = JSON.parse(await readFile(path.join(bundle, "bundle-manifest.json"), "utf8"));
    const plugin = path.join(bundle, "app/plugin/omp-kiro");
    const { crc32 } = await import(pathToFileURL(path.join(plugin, "server/eventstream.mjs")).href);
    function frame(type, body) {
      const headers = Buffer.concat(Object.entries({ ":message-type": "event", ":event-type": type }).map(([name, value]) => {
        const key = Buffer.from(name), text = Buffer.from(value), header = Buffer.alloc(key.length + 4);
        header[0] = key.length; key.copy(header, 1); header[key.length + 1] = 7;
        header.writeUInt16BE(text.length, key.length + 2);
        return Buffer.concat([header, text]);
      }));
      const payload = Buffer.from(JSON.stringify(body));
      const bytes = Buffer.alloc(16 + headers.length + payload.length);
      bytes.writeUInt32BE(bytes.length, 0); bytes.writeUInt32BE(headers.length, 4);
      bytes.writeUInt32BE(crc32(bytes.subarray(0, 8)), 8);
      headers.copy(bytes, 12); payload.copy(bytes, 12 + headers.length);
      bytes.writeUInt32BE(crc32(bytes.subarray(0, -4)), bytes.length - 4);
      return bytes;
    }
    const openssl = path.join(bundle, "runtime/git/usr/bin/openssl.exe");
    const ca = path.join(tlsDir, "ca.pem"), caKey = path.join(tlsDir, "ca.key"), leaf = path.join(tlsDir, "leaf.pem"), leafKey = path.join(tlsDir, "leaf.key"), csr = path.join(tlsDir, "leaf.csr"), extensions = path.join(tlsDir, "leaf.ext");
    await writeFile(extensions, `subjectAltName=${[...serviceHosts].map((host) => `DNS:${host}`).join(",")}\nbasicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n`);
    await checked(launch(openssl, ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-sha256", "-days", "1", "-keyout", caKey, "-out", ca, "-subj", "/CN=Portable Ephemeral CA", "-addext", "basicConstraints=critical,CA:TRUE"]), "Fixture CA");
    await checked(launch(openssl, ["req", "-newkey", "rsa:2048", "-nodes", "-sha256", "-keyout", leafKey, "-out", csr, "-subj", "/CN=runtime.us-east-1.kiro.dev"]), "Fixture CSR");
    await checked(launch(openssl, ["x509", "-req", "-in", csr, "-CA", ca, "-CAkey", caKey, "-CAcreateserial", "-days", "1", "-sha256", "-extfile", extensions, "-out", leaf]), "Fixture certificate");
    const tlsServer = https.createServer({ key: await readFile(leafKey), cert: await readFile(leaf) }, async (request, response) => {
      try {
        const host = request.headers.host?.replace(/:443$/, "");
        assert.ok(serviceHosts.has(host), "Unexpected service host");
        assert.equal(request.method, "POST");
        let raw = "";
        for await (const bytes of request) { raw += bytes; assert.ok(raw.length < 16 * 1024 * 1024); }
        const body = JSON.parse(raw);
        if (enterprise.handle(host, request, body, response)) return;
        assert.equal(request.headers.authorization, `Bearer ${accessToken}`, "Wrong managed account");
        const target = request.headers["x-amz-target"];
        if (request.url.split("?")[0] === "/mcp") {
          assert.equal(body.method, "tools/call");
          assert.equal(body.params.name, "web_search");
          assert.deepEqual(body.params.arguments, { query: searchQuery });
          assert.equal(++searches, 1, "Search was repeated");
          sequence.push("search");
          response.writeHead(200, { "content-type": "application/json" });
          response.end(JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { content: [{ type: "text", text: JSON.stringify({ results: [citation] }) }] } }));
          return;
        }
        if (target === "AmazonCodeWhispererService.ListAvailableProfiles") {
          assert.deepEqual(body, {});
          response.writeHead(200, { "content-type": "application/x-amz-json-1.0" });
          response.end(JSON.stringify({ profiles: host === "management.us-east-1.kiro.dev" ? [
            { arn: otherProfileArn, profileName: "Alternate fixture profile" },
            { arn: selectedProfileArn, profileName: "Selected fixture profile" },
          ] : [] }));
          return;
        }
        if (target === "KiroControlPlaneBearerService.ListAvailableModels") {
          catalogProfiles.push(body.profileArn);
          assert.ok([selectedProfileArn, otherProfileArn].includes(body.profileArn), "Requested models for a foreign profile");
          response.writeHead(200, { "content-type": "application/x-amz-json-1.0" });
          const id = body.profileArn === selectedProfileArn ? "fixture-named" : "fixture-alternate";
          response.end(JSON.stringify({ models: ["auto", id].map((modelId) => ({
            modelId, modelName: modelId, tokenLimits: { maxInputTokens: 100000, maxOutputTokens: 8192 },
            ...(modelId === "fixture-alternate" ? {
              additionalModelRequestFieldsSchema: {
                properties: { reasoning: { properties: { effort: { enum: ["low", "high"], default: "low" } } } },
              },
            } : {}),
          })) }));
          return;
        }
        if (target === "AmazonCodeWhispererService.GetUsageLimits") {
          quotaRequests++;
          assert.equal(body.profileArn, selectedProfileArn, "Requested quota from an unselected profile");
          response.writeHead(200, { "content-type": "application/x-amz-json-1.0" });
          response.end(JSON.stringify({ nextDateReset: Math.floor(Date.now() / 1000) + 86400, subscriptionInfo: { type: "Q_DEVELOPER_STANDALONE_PRO_PLUS" }, overageConfiguration: { overageStatus: "DISABLED" }, usageBreakdownList: [{ resourceType: "CREDIT", unit: "INVOCATIONS", currentUsage: 12, currentUsageWithPrecision: 12.375, usageLimit: 100, usageLimitWithPrecision: 100.5, bonuses: [] }] }));
          return;
        }
        assert.equal(target, "AmazonCodeWhispererStreamingService.GenerateAssistantResponse", "Unexpected upstream operation");
        assert.equal(body.profileArn, selectedProfileArn, "Generation did not use the selected profile");
        const state = body.conversationState, current = state.currentMessage.userInputMessage;
        observedModels.push(current.modelId);
        assert.equal(current.modelId, "fixture-named", "Selected model changed");
        generations++;
        if (generations === 6) {
          assert.ok(JSON.stringify(state).includes(resumeMarker), "Resumed prompt missing");
          assert.ok(JSON.stringify(state).includes(finalText), "OMP lost completed history after daemon restart");
          assert.equal(await readFile(outputFile, "utf8"), guardedText);
          sequence.push("resume");
          response.writeHead(200, { "content-type": "application/vnd.amazon.eventstream" });
          response.end(frame("assistantResponseEvent", { content: "KIRO_PORTABLE_RESUME_OK" }));
          return;
        }
        assert.ok(generations <= 5, "Unexpected generation");
        conversationId ??= state.conversationId;
        assert.equal(state.conversationId, conversationId, "Retry changed conversation");
        assert.equal(JSON.stringify(state).split(promptMarker).length - 1, 1, "Retry duplicated the original prompt");
        const offered = current.userInputMessageContext.tools.map((tool) => tool.toolSpecification);
        const write = offered.find((tool) => tool.name === "write");
        const search = offered.find((tool) => tool.name === "web_search");
        assert.ok(write?.inputSchema.json.properties.path && write.inputSchema.json.properties.content, "OMP write tool missing");
        assert.ok(search?.inputSchema.json.properties.query, "Kiro search tool missing");
        if (generations === 1) {
          sequence.push("503"); failedAt = performance.now();
          response.writeHead(503, { "content-type": "application/x-amz-json-1.0", "x-amzn-errortype": "ServiceUnavailableException", "retry-after": "0" });
          response.end(JSON.stringify({ __type: "ServiceUnavailableException", message: "Controlled temporary failure" }));
          return;
        }
        if (generations === 2) {
          retryObserved("503"); sequence.push("write");
          response.writeHead(200, { "content-type": "application/vnd.amazon.eventstream" });
          response.end(frame("toolUseEvent", { toolUseId: toolId, name: "write", input: JSON.stringify({ path: outputFile, content: fileText, i: "Writing qualification fixture" }), stop: true }));
          return;
        }
        completedResult(state, toolId);
        if (generations === 3) {
          assert.equal(await readFile(outputFile, "utf8"), fileText, "Actual OMP write did not produce the expected bytes");
          await writeFile(outputFile, guardedText);
          sequence.push("partial-disconnect");
          const partial = frame("assistantResponseEvent", { content: partialText });
          response.writeHead(200, { "content-type": "application/vnd.amazon.eventstream", "content-length": partial.length + 1024 });
          response.flushHeaders(); response.write(partial);
          await delay(300); response.destroy();
          return;
        }
        assert.equal(await readFile(outputFile, "utf8"), guardedText, "Completed write was replayed");
        if (generations === 4) {
          assert.ok(current.content.includes(continueMarker), "Partial response was replayed without user input");
          sequence.push("explicit-continuation", "search-tool");
          response.writeHead(200, { "content-type": "application/vnd.amazon.eventstream" });
          response.end(frame("toolUseEvent", { toolUseId: searchId, name: "web_search", input: JSON.stringify({ query: searchQuery }), stop: true }));
          return;
        }
        const searchResult = completedResult(state, searchId);
        const text = JSON.stringify(searchResult.content);
        for (const expected of [citation.url, citation.citationId, "maxVerbatimWordLimit", "17"]) assert.ok(text.includes(expected), "Search citation/quotation limit lost");
        sequence.push("final");
        response.writeHead(200, { "content-type": "application/vnd.amazon.eventstream" });
        response.end(frame("assistantResponseEvent", { content: finalText }));
      } catch (error) {
        fixtureFailure ??= error;
        console.error(safe(error.message));
        if (!response.headersSent) response.writeHead(400, { "content-type": "application/json", "x-amzn-errortype": "ValidationException" }).end(JSON.stringify({ __type: "ValidationException", message: "Fixture invariant failed" }));
        else response.destroy();
      }
    });
    const tlsPort = await listen(tlsServer);
    function rejectedDestination(method, target) {
      let destination = "invalid destination";
      try {
        const url = new URL(method === "CONNECT" ? `http://${target}` : target);
        destination = url.host;
      } catch {}
      const observation = { method, destination, phase: report.phase };
      violations.push(observation);
      console.error(`Rejected outbound destination: ${JSON.stringify(observation)}`);
    }
    const proxyServer = http.createServer((request, response) => {
      rejectedDestination(request.method, request.url);
      response.writeHead(403).end();
    });
    proxyServer.on("connect", (request, client, head) => {
      proxyConnects++;
      if (!request.url?.endsWith(":443") || !serviceHosts.has(request.url.slice(0, -4))) {
        rejectedDestination("CONNECT", request.url); client.end("HTTP/1.1 403 Forbidden\r\n\r\n"); return;
      }
      const upstream = net.connect(tlsPort, "127.0.0.1");
      sockets.add(upstream); upstream.on("close", () => { sockets.delete(upstream); client.destroy(); });
      upstream.once("connect", () => { client.write("HTTP/1.1 200 Connection Established\r\n\r\n"); if (head.length) upstream.write(head); client.pipe(upstream); upstream.pipe(client); });
      upstream.on("error", () => client.destroy()); client.on("error", () => upstream.destroy()); client.on("close", () => upstream.destroy());
    });
    const proxyPort = await listen(proxyServer);
    const reserve = net.createServer(), port = await listen(reserve);
    await new Promise((resolve) => reserve.close(resolve));
    assert.notEqual(port, 6767);
    const neighbor = http.createServer((_request, response) => response.end("UNRELATED_SERVICE_UNCHANGED"));
    const neighborPort = await listen(neighbor);
    const networkArgs = ["--mode", "manual", "--proxy", `http://127.0.0.1:${proxyPort}`];
    report.phase = "signed-out offline startup and private login setup";
    await checked(cmd("setup", ["--accept-plugin-code", "--password-stdin", "--port", String(port)], { stdin: `${password}\n` }), "Setup");
    await checked(cmd("network", networkArgs), "Network without CA");
    await start();
    await withPrivateDaemon(port, async (request) => {
      const snapshot = await request("get_providers_snapshot_request", { cwd: workspace });
      const enabled = snapshot.entries.filter((entry) => entry.enabled);
      assert.deepEqual(enabled.map(({ provider }) => provider), ["kiro-http"]);
      assert.equal(enabled[0].catalogDiscovery, "manual", "Pinned Passession must support manual discovery");
      assert.equal(enabled[0].setupAvailable, true);
      assert.deepEqual(enabled[0].models ?? [], [], "Signed-out startup advertised a model");
      const setup = (operation, fields = {}) => request("provider_setup_request", { provider: "kiro-http", operation, ...fields });
      let state = await setup("start");
      assert.ok(state.setupId && !state.error, "Provider setup was not available without models or a session");
      const { setupId } = state;
      await until(async () => {
        if (!state.step) state = await setup("poll", { setupId });
        assert.ok(!state.error, "Provider setup failed before prompting");
        return state.step !== null;
      }, "Private login account-name prompt");
      assert.equal(state.step.kind, "input");
      assert.equal(state.step.masked, false);
      assert.ok(!(await setup("cancel", { setupId })).error, "Provider setup cancellation failed");
    }, "mobile"); // Model the direct authenticated app connection, not the administrative CLI.
    assert.equal(proxyConnects, 0, "Signed-out startup/setup contacted upstream");
    assert.equal(generations, 0);
    report.providerSetup = { availableWithoutModels: true, cancelledAtFirstPrompt: true, upstreamConnections: 0 };
    await stop();
    report.phase = "explicit credential import";
    const privateStatus = async (name = "default") =>
      JSON.parse(await checked(cmd("auth", ["status", "--account", name, "--json"]), "Private credential status"));
    const beforeImport = await privateStatus();
    assert.equal(beforeImport.authFile, path.join(data, "accounts.sqlite3"));
    assert.equal(beforeImport.loggedIn, false, "Inherited API key was accepted");
    const sourceDb = path.join(callerHome, ".local/share/kiro-cli/data.sqlite3");
    await mkdir(path.dirname(sourceDb), { recursive: true });
    await checked(launch(node, ["--input-type=module", "-e", "import{DatabaseSync}from'node:sqlite';let s='';for await(const b of process.stdin)s+=b;const d=new DatabaseSync(process.argv[1]);d.exec('CREATE TABLE auth_kv(key TEXT PRIMARY KEY,value TEXT NOT NULL)');d.prepare('INSERT INTO auth_kv VALUES(?,?)').run('kirocli:social:token',s);d.close();", sourceDb], { stdin: JSON.stringify({ kind: "social", provider: "google", access_token: accessToken, refresh_token: randomBytes(32).toString("base64url"), expires_at: new Date(Date.now() + 3600000).toISOString(), profile_arn: otherProfileArn }) }), "Synthetic credential source");
    const sourceHash = await digest(sourceDb);
    assert.notEqual((await cmd("auth", ["import-cli"]).done).code, 0, "Noninteractive import must name the account");
    await checked(cmd("auth", ["import-cli", "--account", "default"]), "Explicit default credential import");
    assert.equal((await privateStatus()).kind, "social", "Import did not populate the managed database");
    assert.equal(await digest(sourceDb), sourceHash, "Import modified the original store");
    report.phase = "strict TLS and account catalog";
    const beforeUntrusted = proxyConnects;
    assert.notEqual((await cmd("models", ["--account", "default"]).done).code, 0, "Untrusted certificate accepted");
    assert.ok(proxyConnects > beforeUntrusted, "Explicit model refresh did not attempt HTTPS");
    assert.equal(catalogProfiles.length, 0, "Authenticated request crossed an untrusted connection");
    await checked(cmd("network", [...networkArgs, "--ca", ca]), "Approved fixture CA");
    report.phase = "named Identity Center device login and logout";
    await enterprise.exercise((args) => checked(cmd("auth", args), `Enterprise ${args[0]}`));
    report.identityCenter = { pendingThenApproved: true, explicitProfileSelected: true, scopedLogout: true, defaultLoginPreserved: true };
    report.phase = "owner Settings OIDC recovery and login through to model selection";
    await start();
    await withPrivateDaemon(port, async (request) => {
      const setup = (operation, fields = {}) => request("provider_setup_request", { provider: "kiro-http", operation, ...fields });
      async function signIn(expectRejection, selection = enterprise.selectedArn) {
        const { setupId, error } = await setup("start");
        assert.ok(setupId && !error);
        let previous;
        async function next(kind, value) {
          let step;
          await until(async () => {
            const state = await setup("poll", { setupId });
            assert.ok(!state.error);
            step = state.step;
            return step && step.id !== previous;
          }, `Settings sign-in: ${kind}`, 30000);
          assert.equal(step.kind, kind);
          previous = step.id;
          if (kind === "input") assert.equal(step.masked, false);
          if (value !== undefined) {
            if (kind === "select") assert.ok(step.options.some((o) => o.value === value));
            assert.ok(!(await setup("answer", { setupId, stepId: step.id, value })).error);
          }
          return step;
        }
        await next("input", "ui-office");
        await next("select", "identity-center");
        await next("input", `${enterprise.portal}/#/`);
        await next("input", enterprise.region);
        await next("select", "continue");
        if (expectRejection) {
          assert.equal((await next("error")).reason, "oidc_registration");
          assert.equal((await privateStatus("ui-office")).loggedIn, false);
          return;
        }
        const verify = await next("verify");
        assert.equal(verify.url, enterprise.verificationUri);
        assert.equal(verify.code, enterprise.userCode);
        await next("select", selection);
        const done = await next("done");
        assert.ok(!done.refreshNeeded && !done.reason, "Expected usable models after sign-in");
      }
      enterprise.rejectNextRegistration();
      await signIn(true);
      await signIn(false);
      assert.equal((await privateStatus("ui-office")).loggedIn, true);
      const office = async () => JSON.parse(await checked(cmd("auth", ["accounts", "--json"]),
        "Settings account selection")).accounts.find(({ name }) => name === "ui-office");
      assert.equal((await office()).selectedArn, enterprise.selectedArn);
      await signIn(false, "none");
      const unselected = await office();
      assert.equal(unselected.selectedArn, null);
      assert.deepEqual(unselected.catalog.profiles.map(({ name }) => name).sort(), ["engineering", "finance"]);
      const ack = await request("refresh_providers_snapshot_request", { cwd: workspace, providers: ["kiro-http"] });
      assert.equal(ack.acknowledged, true);
      const models = await request("list_provider_models_request", { provider: "kiro-http", cwd: workspace });
      assert.equal(models.error, null);
      for (const profile of ["engineering", "finance"])
        assert.ok(models.models.some(({ id }) => id === `kiro-ui-office-${profile}/office-catalog-model`));
    }, "mobile");
    await stop();
    await checked(cmd("auth", ["logout", "--account", "ui-office"]), "Settings fixture account logout");
    Object.assign(report.providerSetup, {
      ordinaryInputsVisible: true, oidcRegistrationFailureIdentified: true, settingsLoginModelVisible: true,
      modelsWithoutDefault: true,
    });
    const listing = JSON.parse(await checked(cmd("models", ["--account", "default", "--json"]), "Default account catalog"));
    assert.equal(listing.account, "default");
    assert.deepEqual(listing.providers.map(({ provider, models }) => [provider, models.map(({ id }) => id)]), [
      ["kiro-default-portablealternative", ["auto", "fixture-alternate"]],
      ["kiro-default-portableselected", ["auto", "fixture-named"]],
    ]);
    const reasoning = listing.providers[0].models.find(({ id }) => id === "fixture-alternate").thinking;
    assert.equal(reasoning.defaultLevel, "low");
    assert.equal(reasoning.requiresEffort, true);
    await checked(cmd("auth", ["logout"]), "Default logout");
    report.phase = "two Identity Center accounts without a selected profile";
    const offices = ["office-a", "office-b"];
    const regionalModel = (name, id) => `kiro-${name}-${id}/office-catalog-model`;
    const eastModels = offices.map((name) => regionalModel(name, "finance"));
    const refreshOffices = () => cmd("models", ["--omp-json"]).done;
    enterprise.setProfileOutage("second-page");
    for (const name of offices) {
      await checked(cmd("auth", ["login", "--account", name, "--provider", "identity-center",
        "--start-url", enterprise.portal, "--region", enterprise.region]), "Regional sign-in");
    }
    const regional = await refreshOffices();
    assert.equal(regional.code, 0);
    assert.deepEqual(JSON.parse(regional.stdout).map((row) => `${row.provider}/${row.id}`),
      ["kiro-http/office-catalog-model", ...eastModels]);
    for (const name of offices)
      assert.ok(regional.stderr.includes(`${name} profiles in eu-central-1: HTTP 403`));
    assert.ok(!regional.stderr.includes("PRIVATE_DENIAL_DETAIL"));
    const accountRows = async () => JSON.parse(await checked(cmd("auth", ["accounts", "--json"]),
      "Regional account inventory")).accounts.filter(({ name }) => offices.includes(name));
    assert.deepEqual((await accountRows()).map(({ name, selectedArn, catalog }) =>
      [name, selectedArn, catalog.complete, catalog.profiles.map((p) => p.name)]),
      offices.map((name) => [name, null, false, ["finance"]]));
    const select = await cmd("auth", ["profile", "--account", offices[0], "--profile", "finance"]).done;
    assert.equal(select.code, 1);
    assert.match(select.stderr, /profile lookup was incomplete/);
    enterprise.setProfileOutage("all");
    const unavailable = await refreshOffices();
    assert.equal(unavailable.code, 1, "An old partial listing masked a total outage");
    assert.equal(unavailable.stdout.trim(), "");
    assert.match(unavailable.stderr, /profile lookup did not complete/);
    for (const name of offices)
      for (const region of ["us-east-1", "eu-central-1"])
        assert.ok(unavailable.stderr.includes(`${name} profiles in ${region}: HTTP 403`));
    assert.ok(!unavailable.stderr.includes("PRIVATE_DENIAL_DETAIL"));
    enterprise.setProfileOutage("timeout");
    await start();
    await withPrivateDaemon(port, async (request) => {
      const ack = await request("refresh_providers_snapshot_request", { cwd: workspace, providers: ["kiro-http"] });
      assert.equal(ack.acknowledged, true);
      const response = await request("list_provider_models_request", { provider: "kiro-http", cwd: workspace });
      assert.equal(response.error, null);
      for (const model of eastModels) assert.ok(response.models.some(({ id }) => id === model));
      assert.ok(!response.models.some(({ id }) => id.includes("-europe/")));
    });
    await stop();
    report.identityCenter.regionalDiscovery = true;
    enterprise.setProfileOutage("recovered");
    const recovered = await refreshOffices();
    assert.equal(recovered.code, 0);
    assert.deepEqual(JSON.parse(recovered.stdout).map((row) => `${row.provider}/${row.id}`).sort(),
      ["kiro-http/office-catalog-model", ...eastModels, ...offices.map((name) => regionalModel(name, "europe"))].sort());
    const complete = await accountRows();
    assert.deepEqual(complete.map(({ name, selectedArn, catalog }) => [name, selectedArn, catalog.complete]),
      offices.map((name) => [name, null, true]));
    enterprise.setProfileOutage("second-page");
    await checked(cmd("auth", ["profiles", "--account", offices[0], "--json"]), "Incomplete manual lookup");
    assert.deepEqual(await accountRows(), complete, "Partial lookup replaced the last complete account listing");
    for (const name of offices)
      await checked(cmd("auth", ["logout", "--account", name]), "Regional logout");
    enterprise.setProfileOutage(undefined);
    report.identityCenter.regionalRecovery = true;
    await checked(cmd("auth", ["import-cli", "--account", account]), "Named credential import");
    const named = await privateStatus(account);
    assert.equal(named.kind, "social");
    assert.equal(named.authFile, beforeImport.authFile);
    assert.equal((await privateStatus()).loggedIn, false, "Named import changed the default account");
    assert.equal(await digest(sourceDb), sourceHash, "Named import modified the original store");
    const profiles = JSON.parse(await checked(cmd("auth", ["profiles", "--account", account, "--json"]), "Assigned named profiles"));
    assert.equal(profiles.complete, true);
    assert.equal(profiles.selectedArn, null, "CLI import must not select an unverified profile");
    assert.deepEqual(profiles.profiles.map(({ arn }) => arn).sort(), [otherProfileArn, selectedProfileArn].sort());
    const selected = JSON.parse(await checked(cmd("auth", ["profile", "--account", account, "--profile", selectedProfileArn, "--json"]), "Explicit named profile selection"));
    assert.equal(selected.arn, selectedProfileArn);
    const listed = JSON.parse(await checked(cmd("auth", ["accounts", "--json"]), "Named account inventory"));
    assert.ok(listed.targets.some((target) => target.account === account && target.provider === pinnedProvider && target.pinned));
    const quota = JSON.parse(await checked(cmd("usage", ["--account", account, "--profile", selectedProfileArn]), "Pinned profile usage"));
    const balance = quota.balances.find((item) => item.id === "credits-base");
    assert.equal(balance.used, 12.375); assert.equal(balance.limit, 100.5); assert.equal(balance.remaining, 88.125);
    assert.equal(quotaRequests, 1, "Explicit usage should perform one quota request");
    report.phase = "signed-in passive discovery and explicit native catalog refresh";
    const connectsBeforeStart = proxyConnects;
    await start();
    const liveModels = await withPrivateDaemon(port, async (request) => {
      const snapshot = await request("get_providers_snapshot_request", { cwd: workspace });
      const enabled = snapshot.entries.filter((entry) => entry.enabled);
      assert.deepEqual(enabled.map(({ provider }) => provider), ["kiro-http"]);
      assert.equal(enabled[0].catalogDiscovery, "manual");
      assert.deepEqual(enabled[0].models ?? [], []);
      assert.equal(proxyConnects, connectsBeforeStart, "Passive catalog read contacted upstream");
      const refresh = await request("refresh_providers_snapshot_request", { cwd: workspace, providers: ["kiro-http"] });
      assert.equal(refresh.acknowledged, true);
      const response = await request("list_provider_models_request", { cwd: workspace, provider: "kiro-http" });
      assert.equal(response.error, null);
      return response.models;
    });
    assert.ok(proxyConnects > connectsBeforeStart, "Native catalog refresh did not contact Kiro");
    assert.ok(liveModels.some(({ id }) => id === `${pinnedProvider}/fixture-named`));
    const alternate = liveModels.find(({ id }) => id === "kiro-http/fixture-alternate");
    // PSESS forwards the OMP picker (Auto, Off, then advertised efforts).
    // Its current slider value is session-specific, not Kiro's schema default.
    assert.deepEqual(alternate?.thinkingOptions?.map(({ id }) => id), ["auto", "off", "low", "high"]);
    assert.deepEqual(alternate.thinkingOptions.filter((option) => option.isDefault).map(({ id }) => id), [alternate.defaultThinkingOptionId]);
    const allowed = new Set(listed.targets.map(({ provider }) => provider));
    allowed.add("kiro-http");
    assert.ok(liveModels.every(({ id }) => allowed.has(id.split("/")[0])), "Native catalog exposed an unrelated provider");
    const beforeScoped = catalogProfiles.length;
    const scoped = JSON.parse(await checked(cmd("models", ["--account", account, "--profile", selectedProfileArn, "--json"]), "Scoped pinned model catalog"));
    assert.equal(scoped.account, account);
    assert.deepEqual(scoped.providers.map(({ provider }) => provider), [pinnedProvider]);
    const scopedModels = scoped.providers[0].models.map(({ id }) => id).sort();
    assert.deepEqual(scopedModels, ["auto", "fixture-named"]);
    assert.deepEqual(catalogProfiles.slice(beforeScoped), [selectedProfileArn], "Scoped refresh requested a different profile");
    assert.equal(generations, 0, "Catalog refresh generated a turn");
    assert.equal((await cmd("setup", []).done).code, 1, "Setup did not guard the running daemon");
    report.phase = "real OMP generation and recovery";
    const result = JSON.parse(await checked(cmd("paseo", ["--", "run", `${promptMarker}: write the requested file and perform the requested Kiro search.`, "--provider", "kiro-http", "--model", `${pinnedProvider}/fixture-named`, "--mode", "full", "--cwd", workspace, "--wait-timeout", "240s", "--json"], { timeout: 270000 }), "Passession OMP run with pinned named profile"));
    if (fixtureFailure) throw fixtureFailure;
    assert.equal(result.status, "error", "A partial response must stop the turn, not retry it");
    assert.equal(generations, 3);
    assert.equal(result.provider, "kiro-http");
    const replies = async () => {
      const rows = JSON.parse(await checked(cmd("paseo", ["--", "agent", "logs", result.agentId, "--filter", "assistant_message", "--json"]), "Persisted transcript"));
      // Passession adds a separate error row quoting the partial reply.
      const errors = rows.filter(({ text }) => text.startsWith("[System Error]"));
      assert.equal(errors.length, 1, "Expected only the interrupted turn to fail");
      assert.match(errors[0].text, /Kiro did not finish the partial response\. It was not replayed\./);
      return rows.filter((row) => row !== errors[0]).map(({ text }) => text).join("");
    };
    assert.equal(await replies(), partialText, "Expected exactly one interrupted response");
    const continued = JSON.parse(await checked(cmd("paseo", ["--", "send", result.agentId, continueMarker, "--json"], { timeout: 90000 }), "Explicit continuation"));
    if (fixtureFailure) throw fixtureFailure;
    assert.equal(continued.status, "completed", "Explicit continuation did not complete");
    assert.equal(await replies(), partialText + finalText, "Partial or final response missing or duplicated");
    assert.equal(await readFile(outputFile, "utf8"), guardedText);
    assert.deepEqual(sequence, ["503", "write", "partial-disconnect", "explicit-continuation", "search-tool", "search", "final"]);
    report.phase = "restart and persisted session resume";
    const beforeRestart = catalogProfiles.length;
    await stop();
    await start();
    assert.equal(await replies(), partialText + finalText, "Daemon restart changed persisted history");
    const resumed = JSON.parse(await checked(cmd("paseo", ["--", "send", result.agentId, resumeMarker, "--json"], { timeout: 90000 }), "Resume OMP conversation"));
    assert.equal(resumed.status, "completed");
    assert.equal(await replies(), partialText + finalText + "KIRO_PORTABLE_RESUME_OK", "Resumed response not persisted");
    assert.equal(generations, 6); assert.equal(searches, 1);
    assert.equal(catalogProfiles.length, beforeRestart, "Restart/resume did not reuse the extension's verified offline catalog");
    assert.equal(quotaRequests, 1, "Pinned generation queried quotas to choose a different profile");
    report.phase = "registered OMP extension commands";
    const generationsBeforeCommands = generations;
    const commands = await withPrivateDaemon(port, (request) => request("list_commands_request", { agentId: result.agentId }));
    assert.equal(commands.error, null);
    const commandNames = commands.commands.map(({ name }) => name);
    for (const name of ["kiro", "kiro-models", "kiro-accounts"])
      assert.ok(commandNames.includes(name), `OMP did not register ${name}`);
    assert.ok(!commandNames.includes("kiro-login"), "Shared Passession chat exposed an identity command");
    assert.equal(generations, generationsBeforeCommands, "Listing extension commands generated a turn");
    report.extensionCommands = { listed: commandNames.filter((name) => /^kiro(?:-|$)/.test(name)), generationRequests: 0 };
    report.phase = "refresh a new account in the open OMP session";
    await checked(cmd("auth", ["import-cli", "--account", "added"]), "Additional account import");
    await checked(cmd("models", ["--account", "added", "--json"]), "Additional account models");
    const beforeSwitch = proxyConnects;
    await withPrivateDaemon(port, async (request) => {
      for (const model of ["kiro-added-portablealternative/fixture-alternate", `${pinnedProvider}/fixture-named`]) {
        const switched = await request("set_agent_model_request", { agentId: result.agentId, model });
        assert.equal(switched.accepted, true, switched.error ?? "Open session rejected the refreshed model");
      }
    });
    assert.equal(proxyConnects, beforeSwitch, "Switching cached models triggered online discovery");
    assert.equal(generations, generationsBeforeCommands);
    await checked(cmd("auth", ["logout", "--account", "added"]), "Additional account logout");
    assert.equal((await privateStatus(account)).loggedIn, true);
    report.phase = "owned cleanup and bundle integrity";
    await stop(); cleanStop = true;
    await checked(cmd("stop"), "Idempotent stop");
    assert.equal(await (await fetch(`http://127.0.0.1:${neighborPort}`)).text(), "UNRELATED_SERVICE_UNCHANGED");
    await checked(cmd("doctor", ["--verify-all"]), "Doctor");
    await checked(cmd("auth", ["logout", "--account", account]), "Named logout");
    assert.equal((await privateStatus(account)).loggedIn, false);
    await assert.rejects(readFile(path.join(data, "models.json")), { code: "ENOENT" });
    await assert.rejects(readdir(path.join(data, "catalogs")), { code: "ENOENT" });
    assert.deepEqual(await inventory(bundle), pristine, "Runtime modified or added bundle files");
    assert.equal(violations.length, 0, "Unapproved proxy destination attempted");
    report.chain = { provider: "kiro-http", engine: "omp", generations, requestedModel: "fixture-named", selectedModels: observedModels, sequence, retryCadence: cadence, realTools: ["write", "web_search"], completedWriteNotRepeated: true, partialNotReplayed: true, persistedResume: true, fileSHA256: createHash("sha256").update(guardedText).digest("hex") };
    report.transport = { backend: "WinHTTP/SSPI", mode: "manual", untrustedTlsRejected: true, approvedCaAccepted: true, upstreamSockets: "loopback only" };
    report.quota = { used: balance.used, limit: balance.limit, remaining: balance.remaining, requests: quotaRequests };
    report.catalog = { requests: catalogProfiles.length, models: scopedModels, explicitRefreshVerified: true, openSessionRefresh: true, passiveUpstreamRequests: 0 };
    report.profileRouting = { availableProfiles: profiles.profiles.length, pinnedProvider, namedAccountIsolated: true, defaultCatalogVerified: true };
    report.webSearch = { requests: searches, citationAndQuotationLimitPreserved: true, returnedSourcesFetched: 0 };
    report.applicationProxyViolations = { count: violations.length };
    report.cleanup = { foregroundLauncherExited: true, unrelatedServicePreserved: true, bundleUnchanged: true };
    report.versions = Object.fromEntries(Object.entries(manifest.inputs).filter(([, value]) => value.version).map(([key, value]) => [key, value.version]));
    report.result = "passed"; report.phase = "complete";
  } catch (error) {
    console.error(safe(error.stack ?? error.message));
    report.failure = { type: error.name, message: safe(error.message.split("\n")[0]) };
    process.exitCode = 1;
  } finally {
    report.applicationProxyViolations = { count: violations.length, destinations: violations };
    if (daemon && !cleanStop) {
      try { await stop(); } catch { report.cleanupFailed = true; }
    }
    for (const child of children) child.kill();
    for (const socket of sockets) socket.destroy();
    for (const server of servers) {
      server.closeAllConnections?.();
      if (server.listening) await new Promise((resolve) => server.close(resolve));
    }
    try { await rm(scratch, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 }); report.privateFixturesRemoved = true; }
    catch { report.privateFixturesRemoved = false; report.result = "failed"; process.exitCode = 1; }
    report.finishedAt = new Date().toISOString();
    await writeFile(path.join(evidence, "report.json"), JSON.stringify(report, null, 2) + "\n");
    console.log(JSON.stringify({ result: report.result, phase: report.phase, privateFixturesRemoved: report.privateFixturesRemoved }));
  }
}
