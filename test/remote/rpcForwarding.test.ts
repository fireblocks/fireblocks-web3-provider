import { expect } from "chai";
import https from "https";
import { FireblocksWeb3Provider } from "../../src/provider";
import { ApiBaseUrl, ChainId } from "../../src/types";
import { getAssetByChain } from "../../src/utils";

const DUMMY_PEM =
  "-----BEGIN PRIVATE KEY-----\nTHIS_IS_A_TEST_DUMMY_NOT_A_REAL_KEY_FOR_CI_ONLY\n-----END PRIVATE KEY-----\n";

// These tests send read-only JSON-RPC calls to a real node, so `npm test` excludes them.
// Run them with `npm run test:remote`.
// The node is FIREBLOCKS_RPC_URL when set, otherwise the provider's default RPC for Sepolia.
// No Fireblocks credentials are needed: only methods the provider forwards are called.
const rpcUrl = process.env.FIREBLOCKS_RPC_URL || getAssetByChain(ChainId.SEPOLIA)?.rpcUrl;

class CountingAgent extends https.Agent {
  public requestCount = 0;
  public connectionCount = 0;
  addRequest(req: any, options: any) {
    this.requestCount++;
    return (https.Agent.prototype as any).addRequest.call(this, req, options);
  }
  createConnection(options: any, callback?: any) {
    this.connectionCount++;
    return (https.Agent.prototype as any).createConnection.call(this, options, callback);
  }
}

const rejection = async (promise: Promise<any>) => {
  try {
    await promise;
  } catch (e) {
    return e as any;
  }
  throw new Error("expected the promise to reject");
};

describe("RPC forwarding — against a remote node", function () {
  this.timeout(60_000);
  this.retries(2);

  const createProvider = (overrides: object = {}) =>
    new FireblocksWeb3Provider({
      apiKey: "test-api-key",
      privateKey: DUMMY_PEM,
      chainId: ChainId.SEPOLIA,
      apiBaseUrl: ApiBaseUrl.Sandbox,
      rpcUrl,
      ...overrides,
    } as any);

  it("talks to the node over HTTPS and returns real results", async function () {
    const provider = createProvider();
    const blockNumber = await provider.request({ method: "eth_blockNumber", params: [] });

    expect(String(rpcUrl).startsWith("https://"), "this suite is meant to run against an https node").to.equal(true);
    expect(blockNumber).to.match(/^0x[0-9a-f]+$/);
    expect(Number(blockNumber)).to.be.greaterThan(10_000);
  });

  it("detects the chain from the node when only rpcUrl is configured", async function () {
    const provider = createProvider({ chainId: undefined });
    const chainId = await provider.request({ method: "eth_chainId", params: [] });

    expect(chainId).to.match(/^0x[0-9a-f]+$/);
  });

  it("surfaces the node's JSON-RPC errors with their codes", async function () {
    const provider = createProvider();
    const unknown = await rejection(provider.request({ method: "eth_fooBar", params: [] }));
    const badParams = await rejection(provider.request({ method: "eth_getBalance", params: ["0xnot-an-address", "latest"] }));

    expect(unknown.code).to.equal(-32601);
    expect(unknown.message).to.be.a("string").and.not.equal("");
    expect(badParams.code).to.be.a("number").and.lessThan(0);
  });

  it("serves concurrent requests without mixing up their responses", async function () {
    const provider = createProvider();
    const [chainId, blockNumber, gasPrice, netVersion] = await Promise.all([
      provider.request({ method: "eth_chainId", params: [] }),
      provider.request({ method: "eth_blockNumber", params: [] }),
      provider.request({ method: "eth_gasPrice", params: [] }),
      provider.request({ method: "net_version", params: [] }),
    ]);

    expect(chainId).to.match(/^0x[0-9a-f]+$/);
    expect(Number(blockNumber)).to.be.greaterThan(10_000);
    expect(gasPrice).to.match(/^0x[0-9a-f]+$/);
    expect(String(Number(chainId))).to.equal(netVersion);
  });

  it("ignores HTTP_PROXY / HTTPS_PROXY environment variables", async function () {
    const saved = { http: process.env.HTTP_PROXY, https: process.env.HTTPS_PROXY, no: process.env.NO_PROXY };
    process.env.HTTP_PROXY = "http://127.0.0.1:1";
    process.env.HTTPS_PROXY = "http://127.0.0.1:1";
    delete process.env.NO_PROXY;
    try {
      const blockNumber = await createProvider().request({ method: "eth_blockNumber", params: [] });
      expect(blockNumber).to.match(/^0x[0-9a-f]+$/);
    } finally {
      for (const [key, value] of [["HTTP_PROXY", saved.http], ["HTTPS_PROXY", saved.https], ["NO_PROXY", saved.no]] as const) {
        if (value === undefined) { delete process.env[key]; } else { process.env[key] = value; }
      }
    }
  });

  it("sends HTTPS node traffic through the configured agent and reuses its connection", async function () {
    const provider = createProvider({ proxyPath: "http://proxy.example.com:8080" });
    const agent = new CountingAgent({ keepAlive: true });
    provider.agent = { http: agent as any, https: agent as any };

    for (let i = 0; i < 3; i++) {
      await provider.request({ method: "eth_blockNumber", params: [] });
    }
    agent.destroy();

    expect(agent.requestCount, "the configured agent must carry the node requests").to.be.greaterThan(0);
    // A remote node or its load balancer may close an idle socket between requests, so do not require exactly one
    // connection. Fewer connections than requests is enough to show that keep-alive reuse happens.
    expect(agent.connectionCount, "keep-alive: at least one connection is reused across the 3 requests").to.be.lessThan(3);
  });
});
