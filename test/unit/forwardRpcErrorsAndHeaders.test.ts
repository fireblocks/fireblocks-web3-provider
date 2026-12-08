import { expect } from "chai";
import http from "http";
import https from "https";
import { AddressInfo } from "net";
import util from "util";
import { FireblocksWeb3Provider } from "../../src/provider";
import { ApiBaseUrl, ChainId } from "../../src/types";
import { version as SDK_VERSION } from "../../package.json";

const DUMMY_PEM =
  "-----BEGIN PRIVATE KEY-----\nTHIS_IS_A_TEST_DUMMY_NOT_A_REAL_KEY_FOR_CI_ONLY\n-----END PRIVATE KEY-----\n";

const rejection = async (promise: Promise<any>) => {
  try {
    await promise;
  } catch (e) {
    return e as any;
  }
  throw new Error("expected the promise to reject");
};

/**
 * Error messages, error causes, agent selection and request headers of the RPC forwarding layer,
 * checked through the provider against a local HTTP server. Runs offline.
 */
describe("RPC forwarding — errors, agents and headers", function () {
  let server: http.Server;
  let rpcUrl: string;
  let respond: (res: http.ServerResponse) => void;
  let requestHeaders: http.IncomingHttpHeaders[];

  const createProvider = (overrides: object = {}) =>
    new FireblocksWeb3Provider({
      apiKey: "test-api-key",
      privateKey: DUMMY_PEM,
      chainId: ChainId.SEPOLIA,
      apiBaseUrl: ApiBaseUrl.Sandbox,
      rpcUrl,
      ...overrides,
    } as any);
  const blockNumber = (provider: FireblocksWeb3Provider) => provider.request({ method: "eth_blockNumber", params: [] });

  before(async function () {
    server = http.createServer((req, res) => {
      requestHeaders.push(req.headers);
      req.resume();
      req.on("end", () => respond(res));
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
    rpcUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  after(function (done) {
    server.closeAllConnections?.();
    server.close(() => done());
  });

  beforeEach(function () {
    requestHeaders = [];
    respond = (res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x1" }));
    };
  });

  describe("a response that is not JSON", function () {
    it("keeps only the start of a long body in the error message", async function () {
      respond = (res) => { res.writeHead(502); res.end(`<html>${"x".repeat(5000)}TAIL_MARKER</html>`); };
      const error = await rejection(blockNumber(createProvider()));

      expect(error.message).to.include("Invalid JSON RPC response").and.to.include("<html>");
      expect(error.message).to.not.include("TAIL_MARKER");
      expect(error.message.length).to.be.lessThan(300);
      expect(error.message.endsWith("…")).to.equal(true);
    });

    it("keeps a short body whole", async function () {
      respond = (res) => { res.writeHead(200); res.end("<html>bad gateway</html>"); };
      const error = await rejection(blockNumber(createProvider()));

      expect(error.message).to.equal('Invalid JSON RPC response: "<html>bad gateway</html>"');
    });
  });

  describe("a node that cannot be reached", function () {
    it("keeps the message and attaches the reason as `cause`", async function () {
      const error = await rejection(blockNumber(createProvider({ rpcUrl: "http://127.0.0.1:1" })));

      expect(error.message).to.equal("CONNECTION ERROR: Couldn't connect to node http://127.0.0.1:1.");
      expect(error.cause).to.be.an.instanceof(Error);
      expect(error.cause.code).to.equal("ECONNREFUSED");
      expect(error.cause.message).to.be.a("string").and.not.equal("");
    });

    it("does not leak credentials from the rpcUrl through the error or its cause", async function () {
      const error = await rejection(blockNumber(createProvider({ rpcUrl: "http://user:pass@127.0.0.1:1" })));
      const printed = util.inspect(error, { depth: 10, showHidden: true });

      expect(error.message).to.include("CONNECTION ERROR");
      expect(printed).to.not.include(Buffer.from("user:pass").toString("base64"));
      expect(printed).to.not.include("user:pass");
      expect(Object.keys(error.cause)).to.not.include.members(["config", "request", "response", "headers"]);
    });
  });

  describe("agents", function () {
    it("uses keep-alive agents that match the scheme, whatever its case", function () {
      const httpsProvider = createProvider({ rpcUrl: "HTTPS://127.0.0.1:1" }) as any;
      const httpProvider = createProvider({ rpcUrl: "HTTP://127.0.0.1:1" }) as any;

      expect(httpsProvider.httpsAgent).to.be.an.instanceof(https.Agent);
      expect(httpsProvider.httpAgent).to.equal(undefined);
      expect(httpProvider.httpAgent).to.be.an.instanceof(http.Agent);
      expect(httpProvider.httpsAgent).to.equal(undefined);
    });

    it("sends the node requests through a plain http.Agent / https.Agent assigned to `agent`", async function () {
      class CountingAgent extends http.Agent {
        public requestCount = 0;
        addRequest(req: any, options: any) {
          this.requestCount++;
          return (http.Agent.prototype as any).addRequest.call(this, req, options);
        }
      }
      const agent = new CountingAgent({ keepAlive: false });
      const provider = createProvider();
      provider.agent = { http: agent, https: new https.Agent() };

      expect(await blockNumber(provider)).to.equal("0x1");
      expect(agent.requestCount).to.equal(1);
    });
  });

  describe("request headers", function () {
    it("identifies the SDK, without sharing the user-supplied userAgent prefix", async function () {
      await blockNumber(createProvider({ userAgent: "my-app/9.9" }));

      expect(requestHeaders).to.have.length(1);
      expect(requestHeaders[0]["user-agent"]).to.equal(`fireblocks-web3-provider/${SDK_VERSION}`);
      expect(requestHeaders[0]["content-type"]).to.equal("application/json");
    });
  });
});
