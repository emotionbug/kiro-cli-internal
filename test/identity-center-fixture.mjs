import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

// All traffic is terminated by the Windows smoke's loopback TLS peer. The
// verification URL is displayed and checked, never opened or contacted.
export function identityCenterFixture() {
  const region = "ap-northeast-2", host = `oidc.${region}.amazonaws.com`;
  const portal = "https://portable-fixture.awsapps.com/start";
  const verificationUri = `https://device.sso.${region}.amazonaws.com/`;
  const client = { clientId: "fixture-client", clientSecret: randomBytes(24).toString("hex") };
  const deviceCode = randomBytes(16).toString("hex"), userCode = "TEST-ABCD";
  const token = randomBytes(32).toString("hex");
  const profiles = ["finance", "engineering"].map((name) => ({ profileName: name, arn: `arn:aws:codewhisperer:us-east-1:000000000001:profile/${name}` }));
  const euProfile = { profileName: "Europe", arn: "arn:aws:codewhisperer:eu-central-1:000000000001:profile/europe" };
  const requests = [];
  let outage;
  let rejectRegistration = false;
  let polls = 0;
  return {
    host,
    portal, region, verificationUri, userCode, selectedArn: profiles[1].arn,
    rejectNextRegistration() { rejectRegistration = true; },
    setProfileOutage(value) { outage = value; },
    handle(destination, request, body, response) {
      const send = (data, status = 200) => response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(data));
      if (destination === host) {
        assert.equal(request.headers.authorization, undefined);
        requests.push(request.url);
        if (request.url === "/client/register") {
          assert.equal(body.clientType, "public");
          if (rejectRegistration) {
            rejectRegistration = false;
            send({ error: "invalid_client" }, 400);
            return true;
          }
          send(client);
        } else if (request.url === "/device_authorization") {
          assert.deepEqual(body, { ...client, startUrl: portal });
          polls = 0;
          send({ deviceCode, userCode, verificationUri, interval: 1, expiresIn: 60 });
        } else {
          assert.equal(request.url, "/token");
          assert.deepEqual(body, { ...client, deviceCode, grantType: "urn:ietf:params:oauth:grant-type:device_code" });
          if (++polls === 1) send({ error: "authorization_pending" }, 400);
          else send({ accessToken: token, refreshToken: randomBytes(32).toString("hex"), expiresIn: 3600 });
        }
      } else if (request.headers.authorization === `Bearer ${token}`) {
        const operation = request.headers["x-amz-target"];
        if (operation === "AmazonCodeWhispererService.ListAvailableProfiles") {
          assert.ok(["management.us-east-1.kiro.dev", "management.eu-central-1.kiro.dev"].includes(destination));
          const east = destination === "management.us-east-1.kiro.dev";
          if (!outage) send({ profiles: east ? profiles : [] });
          else if (outage === "all") send({ message: "PRIVATE_DENIAL_DETAIL" }, 403);
          else if (east) send({ profiles: [profiles[0]] });
          else if (outage === "timeout") return true; // Only the client deadline closes the request.
          else if (outage === "recovered") send({ profiles: [euProfile] });
          else if (!body.nextToken) send({ profiles: [euProfile], nextToken: "fixture-page-2" });
          else {
            assert.equal(body.nextToken, "fixture-page-2");
            send({ message: "PRIVATE_DENIAL_DETAIL" }, 403);
          }
        } else {
          assert.equal(operation, "KiroControlPlaneBearerService.ListAvailableModels");
          if (body.profileArn === euProfile.arn) {
            assert.equal(outage, "recovered", "A route from an incomplete page was used");
            assert.equal(destination, "management.eu-central-1.kiro.dev");
          } else {
            assert.ok(profiles.some((p) => p.arn === body.profileArn));
            assert.equal(destination, "management.us-east-1.kiro.dev");
          }
          send({ models: [{ modelId: "office-catalog-model", modelName: "Office catalog model" }] });
        }
      } else return false;
      return true;
    },
    async exercise(auth) {
      const scoped = (command, ...args) => auth([command, "--account", "office", ...args]);
      const defaultBefore = JSON.parse(await auth(["status", "--json"]));
      const login = await scoped("login", "--provider", "identity-center", "--start-url", portal, "--region", region, "--timeout", "60");
      assert.ok(login.includes(verificationUri) && login.includes(userCode));
      for (const secret of [client.clientSecret, token, deviceCode]) assert.ok(!login.includes(secret), "Login exposed fixture credentials");
      assert.deepEqual(requests, ["/client/register", "/device_authorization", "/token", "/token"]);
      const status = JSON.parse(await scoped("status", "--json"));
      assert.equal(status.loggedIn, true);
      assert.equal(status.provider, "identity-center");
      const listing = JSON.parse(await scoped("profiles", "--json"));
      assert.equal(listing.selectedArn, null, "Ambiguous login silently selected a profile");
      assert.deepEqual(listing.profiles.map((profile) => profile.arn).sort(), profiles.map((profile) => profile.arn).sort());
      await scoped("profile", "--profile", "engineering");
      assert.equal(JSON.parse(await scoped("profile", "--json")).arn, profiles[1].arn);
      assert.ok(JSON.parse(await auth(["accounts", "--json"])).targets.some((t) => t.account === "office" && t.arn === profiles[1].arn && t.pinned));
      await scoped("logout");
      assert.equal(JSON.parse(await scoped("status", "--json")).loggedIn, false);
      assert.deepEqual(JSON.parse(await auth(["status", "--json"])), defaultBefore, "Named login/logout changed the default account");
    },
  };
}
