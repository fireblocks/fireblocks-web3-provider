import { expect } from "chai";
import { execFileSync } from "child_process";
import fs from "fs";
import http from "http";
import https from "https";
import { AddressInfo, Socket } from "net";
import os from "os";
import path from "path";
import { HttpsProxyAgent } from "https-proxy-agent";
import { FireblocksWeb3Provider } from "../../src/provider";
import { ApiBaseUrl, ChainId } from "../../src/types";

const DUMMY_PEM =
  "-----BEGIN PRIVATE KEY-----\nTHIS_IS_A_TEST_DUMMY_NOT_A_REAL_KEY_FOR_CI_ONLY\n-----END PRIVATE KEY-----\n";

type Captured = { method?: string, url?: string, headers: http.IncomingHttpHeaders, body: string };
type Responder = (res: http.ServerResponse, captured: Captured) => void;

class CountingAgent extends http.Agent {
  public requestCount = 0;
  addRequest(req: any, options: any) {
    this.requestCount++;
    return (http.Agent.prototype as any).addRequest.call(this, req, options);
  }
}

const jsonResponse = (status: number, body: unknown): Responder => (res) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
};

const listen = (server: http.Server | https.Server) =>
  new Promise<number>((resolve) => server.listen(0, "127.0.0.1", () => resolve((server.address() as AddressInfo).port)));

const rejection = async (promise: Promise<any>) => {
  try {
    await promise;
  } catch (e) {
    return e as any;
  }
  throw new Error("expected the promise to reject");
};

/**
 * Every JSON-RPC method the provider does not handle itself is forwarded to the node (rpcUrl).
 * These tests pin that forwarding layer through the provider's public API only (request / send),
 * against a local HTTP server. They run offline and must pass unchanged whatever HTTP client
 * is used underneath, which is what makes them safe to run before and after swapping it.
 */
describe("RPC forwarding — public API against a local node", function () {
  let server: http.Server;
  let rpcUrl: string;
  let captured: Captured[];
  let connections: number;
  const sockets = new Set<Socket>();
  let respond: Responder;

  const createProvider = (overrides: object = {}) =>
    new FireblocksWeb3Provider({
      apiKey: "test-api-key",
      privateKey: DUMMY_PEM,
      chainId: ChainId.SEPOLIA,
      apiBaseUrl: ApiBaseUrl.Sandbox,
      rpcUrl,
      ...overrides,
    } as any);

  const rpcCalls = (method: string) => captured.filter((c) => JSON.parse(c.body).method === method);

  before(async function () {
    server = http.createServer((req, res) => {
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        const entry = { method: req.method, url: req.url, headers: req.headers, body };
        captured.push(entry);
        respond(res, entry);
      });
    });
    server.on("connection", (socket) => {
      connections++;
      sockets.add(socket);
      socket.on("close", () => sockets.delete(socket));
    });
    rpcUrl = `http://127.0.0.1:${await listen(server)}`;
  });

  after(function (done) {
    // Older Node versions wait for keep-alive connections on close(), so end them explicitly
    sockets.forEach((socket) => socket.destroy());
    server.close(() => done());
  });

  beforeEach(function () {
    captured = [];
    connections = 0;
    respond = jsonResponse(200, { jsonrpc: "2.0", id: 1, result: "0x1" });
  });

  describe("request and response", function () {
    it("POSTs the JSON-RPC payload as JSON with a Content-Type header", async function () {
      await createProvider().request({ method: "eth_blockNumber", params: [] });

      const [call] = rpcCalls("eth_blockNumber");
      expect(call.method).to.equal("POST");
      expect(call.headers["content-type"]).to.equal("application/json");
      expect(JSON.parse(call.body)).to.include({ jsonrpc: "2.0", method: "eth_blockNumber" });
      expect(JSON.parse(call.body).params).to.deep.equal([]);
    });

    it("returns the result of the node's JSON-RPC response", async function () {
      respond = jsonResponse(200, { jsonrpc: "2.0", id: 7, result: "0xabc" });

      expect(await createProvider().request({ method: "eth_blockNumber", params: [] })).to.equal("0xabc");
    });

    it("surfaces a node JSON-RPC error as a provider error with its code, message and data", async function () {
      respond = jsonResponse(200, { jsonrpc: "2.0", id: 1, error: { code: -32601, message: "method not found", data: "x" } });
      const error = await rejection(createProvider().request({ method: "eth_unknownMethod", params: [] }));

      expect(error).to.be.an.instanceof(Error);
      expect(error.message).to.equal("method not found");
      expect(error.code).to.equal(-32601);
      expect(error.data).to.equal("x");
    });

    it("surfaces a JSON-RPC error body the same way when the node answers with a non-2xx status", async function () {
      respond = jsonResponse(500, { jsonrpc: "2.0", id: 1, error: { code: -32000, message: "execution reverted" } });
      const error = await rejection(createProvider().request({ method: "eth_call", params: [] }));

      expect(error.message).to.equal("execution reverted");
      expect(error.code).to.equal(-32000);
    });

    it("rejects when the node does not answer with JSON", async function () {
      respond = (res) => { res.writeHead(200); res.end("<html>bad gateway</html>"); };
      const error = await rejection(createProvider().request({ method: "eth_blockNumber", params: [] }));

      expect(error).to.be.an.instanceof(Error);
      expect(error.message).to.include("Invalid JSON RPC response");
    });

    it("rejects with a connection error naming the host when the node is unreachable", async function () {
      const error = await rejection(createProvider({ rpcUrl: "http://127.0.0.1:1" }).request({ method: "eth_blockNumber", params: [] }));

      expect(error).to.be.an.instanceof(Error);
      expect(error.message).to.include("CONNECTION ERROR: Couldn't connect to node http://127.0.0.1:1");
    });

    it("answers through the callback style send() and sendAsync() too", async function () {
      respond = jsonResponse(200, { jsonrpc: "2.0", id: 1, result: "0x2a" });
      const provider = createProvider();
      const viaCallback = (fn: "send" | "sendAsync") =>
        new Promise<any>((resolve) =>
          (provider as any)[fn]({ jsonrpc: "2.0", id: 1, method: "eth_blockNumber", params: [] }, (error: any, response: any) => resolve({ error, response }))
        );

      for (const fn of ["send", "sendAsync"] as const) {
        const { error, response } = await viaCallback(fn);
        expect(error, fn).to.equal(null);
        expect(response.result, fn).to.equal("0x2a");
      }
    });
  });

  describe("connection behaviour", function () {
    it("moves credentials out of the URL into an Authorization header (current behaviour, no Basic prefix)", async function () {
      const provider = createProvider({ rpcUrl: rpcUrl.replace("http://", "http://user:secret@") });
      await provider.request({ method: "eth_blockNumber", params: [] });

      expect(provider.host).to.equal(rpcUrl);
      expect(rpcCalls("eth_blockNumber")[0].headers.authorization).to.equal(Buffer.from("user:secret").toString("base64"));
    });

    it("ignores HTTP_PROXY / HTTPS_PROXY environment variables", async function () {
      const saved = { http: process.env.HTTP_PROXY, https: process.env.HTTPS_PROXY, no: process.env.NO_PROXY };
      process.env.HTTP_PROXY = "http://127.0.0.1:1";
      process.env.HTTPS_PROXY = "http://127.0.0.1:1";
      delete process.env.NO_PROXY;
      try {
        expect(await createProvider().request({ method: "eth_blockNumber", params: [] })).to.equal("0x1");
      } finally {
        for (const [key, value] of [["HTTP_PROXY", saved.http], ["HTTPS_PROXY", saved.https], ["NO_PROXY", saved.no]] as const) {
          if (value === undefined) { delete process.env[key]; } else { process.env[key] = value; }
        }
      }
    });

    it("sends the request through the proxy agent when proxyPath is set", async function () {
      const provider = createProvider({ proxyPath: "http://proxy.example.com:8080" });
      expect(provider.agent!.http).to.be.an.instanceof(HttpsProxyAgent);

      const agent = new CountingAgent();
      provider.agent = { http: agent as any, https: agent as any };
      await provider.request({ method: "eth_blockNumber", params: [] });

      expect(agent.requestCount).to.be.greaterThan(0);
    });

    it("reuses one connection for sequential requests (keep-alive)", async function () {
      const provider = createProvider();
      for (let i = 0; i < 3; i++) {
        await provider.request({ method: "eth_blockNumber", params: [] });
      }

      expect(connections).to.equal(1);
    });

    it("follows a 307 redirect from the node, keeping the POST body", async function () {
      respond = (res, entry) => {
        if (entry.url === "/moved") {
          jsonResponse(200, { jsonrpc: "2.0", id: 1, result: "0xmoved" })(res, entry);
        } else {
          res.writeHead(307, { Location: "/moved" });
          res.end();
        }
      };

      expect(await createProvider().request({ method: "eth_blockNumber", params: [] })).to.equal("0xmoved");
      expect(captured.filter((c) => c.url === "/moved").every((c) => c.method === "POST" && c.body.length > 0)).to.equal(true);
    });

    it("keeps concurrent requests apart: each call gets its own response", async function () {
      const methods = ["eth_blockNumber", "eth_gasPrice", "net_version", "eth_getBlockByNumber", "web3_clientVersion"];
      // Deterministic reverse-order delays: the first request gets the longest delay, so the responses
      // always arrive in the opposite order to the requests.
      respond = (res, entry) => {
        const { method } = JSON.parse(entry.body);
        const delayMs = (methods.length - methods.indexOf(method)) * 10;
        setTimeout(() => jsonResponse(200, { jsonrpc: "2.0", id: 1, result: `echo:${method}` })(res, entry), delayMs);
      };
      const provider = createProvider();
      const results = await Promise.all(methods.map((method) => provider.request({ method, params: [] })));

      expect(results).to.deep.equal(methods.map((method) => `echo:${method}`));
    });

    // This pins only the outgoing request body. It is not batch support: send() treats the node's reply as a
    // single response object, so the batch response is not delivered to the callback and is ignored here.
    it("sends a JSON-RPC batch (array payload) to the node unchanged", async function () {
      const batch = [
        { jsonrpc: "2.0", id: 1, method: "eth_blockNumber", params: [] },
        { jsonrpc: "2.0", id: 2, method: "eth_gasPrice", params: [] },
      ];
      respond = jsonResponse(200, batch.map((b) => ({ jsonrpc: "2.0", id: b.id, result: "0x1" })));
      await new Promise((resolve) => createProvider().send(batch, () => resolve(undefined)));

      expect(captured.some((c) => Array.isArray(JSON.parse(c.body)) && JSON.parse(c.body).length === 2)).to.equal(true);
    });
  });

  describe("TLS", function () {
    let tmp: string;
    let tlsServer: https.Server | undefined;
    let tlsHits: number;

    beforeEach(function () {
      tlsHits = 0;
      tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fb-provider-tls-"));
      const keyFile = path.join(tmp, "key.pem");
      const certFile = path.join(tmp, "cert.pem");
      try {
        // Throwaway self-signed certificate, generated per run so no key material is committed
        execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", keyFile, "-out", certFile, "-days", "1", "-subj", "/CN=127.0.0.1"], { stdio: "ignore" });
      } catch {
        this.skip();
      }
      tlsServer = https.createServer({ key: fs.readFileSync(keyFile), cert: fs.readFileSync(certFile) }, (_req, res) => {
        tlsHits++;
        jsonResponse(200, { jsonrpc: "2.0", id: 1, result: "0x1" })(res, {} as Captured);
      });
    });

    afterEach(function (done) {
      fs.rmSync(tmp, { recursive: true, force: true });
      if (tlsServer && tlsServer.listening) { tlsServer.close(() => done()); } else { done(); }
    });

    it("refuses a node with an untrusted (self-signed) certificate", async function () {
      const port = await listen(tlsServer!);
      const error = await rejection(createProvider({ rpcUrl: `https://127.0.0.1:${port}` }).request({ method: "eth_blockNumber", params: [] }));

      expect(error.message).to.include("CONNECTION ERROR");
      expect(tlsHits, "the request must not reach the node when the certificate is not trusted").to.equal(0);
    });
  });

  describe("provider surface", function () {
    it("keeps the connection-style surface of the former HTTP base class", function () {
      const provider = createProvider();

      expect(provider.host).to.equal(rpcUrl);
      expect(provider.connected).to.equal(false);
      expect(provider.supportsSubscriptions()).to.equal(false);
      expect(() => provider.disconnect()).to.not.throw();
    });
  });
});
