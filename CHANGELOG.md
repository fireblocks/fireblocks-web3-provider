### Changelog

All notable changes to this project will be documented in this file. Dates are displayed in UTC.

#### [v2.0.0](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.5.1...v2.0.0)

> 17 December 2026

**Breaking changes**

- `FireblocksWeb3Provider` no longer extends web3.js's `HttpProvider`. JSON-RPC calls to the node are now sent with `axios`. Still available: `host`, `connected`, `disconnect()`, `supportsSubscriptions()`, `send()`, `sendAsync()` and `request()`. The `timeout` and `withCredentials` members inherited from `HttpProvider` are gone, and `provider instanceof HttpProvider` is no longer `true`.
- When `proxyPath` is set, JSON-RPC calls to the node now go through that proxy on Node 18 and later. Before, only Fireblocks API calls did, because the built-in `fetch` ignores the proxy agent. The proxy must allow `CONNECT` to the RPC host. If it does not, or it is unreachable, RPC calls now fail with a connection error instead of bypassing it.
- The error for a node response that is not JSON now includes the start of the response body (the first 200 characters, followed by `…` when it is longer).
- JSON-RPC requests to the node now send `User-Agent: fireblocks-web3-provider/<version>`. Before, it was `node` (Node 18 and later) or `node-fetch/1.0 (+https://github.com/bitinn/node-fetch)` (Node 16). Only the SDK name and version are sent, never the `userAgent` prefix from your configuration. `Accept` is now `application/json, text/plain, */*` instead of `*/*`. This only matters if an RPC provider or firewall filters on these headers.
- Added `"engines": { "node": ">=22" }`. Node 22, 24 and 26 are the versions we test and the ones that still receive security and root-certificate updates. npm warns when the package is installed on an older Node, and refuses only when `engine-strict` is set. Older versions are no longer tested or supported.

**Improvements**

- A connection failure keeps its message (`CONNECTION ERROR: Couldn't connect to node …`) and now also carries the underlying reason (DNS, TLS, proxy or timeout) as `error.cause`, with a `code` and a `message`. Only the code and message are included, not the request.
- `provider.agent` is typed as `{ http: http.Agent; https: http.Agent }`, so a plain `http.Agent` / `https.Agent` can be assigned without a cast.
- A scheme in capital letters in the `rpcUrl` (for example `HTTPS://…`) now gets the keep-alive HTTPS agent too.

**Fixes**

- Transaction polling now returns as soon as the transaction reaches a final status. Before, it waited one more polling interval before returning.

**Security**

- Removed `web3-providers-http` and, with it, the web3.js 1.x packages it pulled in (`web3-core-helpers`, `web3-eth-iban`, `web3-utils`) and their dependencies `ethereumjs-util` and `rlp`. web3.js is no longer maintained, and these packages were licensed under LGPL-3.0 and MPL-2.0. The production dependencies now use permissive licenses only (MIT, BSD-3-Clause, Apache-2.0, ISC, 0BSD).
- Removed `@ethersproject/units`. Fee and amount formatting now uses `ethers` v6, which was already a dependency, with identical results.
- Raised the minimum `axios` version to `^1.21.0`. JSON-RPC calls are now sent with it directly, and earlier 1.x releases have published advisories, for example GHSA-m8m8-qj5v-23w3.

#### [v1.5.1](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.5.0...v1.5.1)

> 12 November 2026

**Fixes**

- Polygon mainnet's default RPC `polygon-rpc.com` no longer allows public access (HTTP 401). The default is now `polygon-bor-rpc.publicnode.com`.
- Polygon Amoy's default RPC `rpc-amoy.polygon.technology` was retired. The default is now `polygon-amoy-bor-rpc.publicnode.com`.

#### [v1.4.0](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.19...v1.4.0)

> 2 June 2026

**Security**

- Resolves Wiz finding **GHSA-x3ff-w252-2g7j** by removing the transitive `@stablelib/ed25519@1.0.3` dependency. Internally migrated from `fireblocks-sdk` to `@fireblocks/ts-sdk@^17.0.0`.

**Public API**

- The `FireblocksWeb3Provider` class, `FireblocksProviderConfig` shape, and EIP-1193 surface are unchanged. Existing consumer code does not need to change.
- New public re-export: `FeeLevel` (from `@fireblocks/ts-sdk` — keys are `Low`/`Medium`/`High`, string values unchanged: `"LOW"`/`"MEDIUM"`/`"HIGH"`).

**Notes for consumers**

- `fireblocks-sdk` is no longer a dependency. Consumers who imported it directly should add it to their own `package.json`.
- TypeScript: the element type of `FINAL_TRANSACTION_STATES` and `FINAL_SUCCESSFUL_TRANSACTION_STATES` is now `TransactionStateEnum` (from `@fireblocks/ts-sdk`) instead of `TransactionStatus` (from `fireblocks-sdk`). Same string values; cast to your existing type if you annotated arrays explicitly.

**Behavioral improvements (silent failures now produce explicit errors)**

- Transaction polling aborts with an error after 5 consecutive Fireblocks API errors. Previously, transient errors were silently retried forever. The transaction itself is not cancelled — it remains live in Fireblocks.
- `eth_sendTransaction` (and equivalents) now throws an explicit error if Fireblocks returns no transaction id. Previously: would hang polling on an undefined id.
- Account population (`vaultAccountIds` explicitly configured) and gasless gas-tank initialization now throw explicit errors when Fireblocks returns no deposit address for the configured asset.

#### [v1.3.19](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.18...v1.3.19)

> 30 November 2025

- feat: :sparkles: add new chains and normalize xdc address functionality [`#65`](https://github.com/fireblocks/fireblocks-web3-provider/pull/65)
- Add Arc testnet [`#64`](https://github.com/fireblocks/fireblocks-web3-provider/pull/64)
- refactor: enhance error handling in FireblocksWeb3Provider [`8f0ad27`](https://github.com/fireblocks/fireblocks-web3-provider/commit/8f0ad27028fcee14ef73a787d3004737fe396d0b)
- chore: update test configurations and add .gitignore entries [`61acad5`](https://github.com/fireblocks/fireblocks-web3-provider/commit/61acad5d6d2b6e09d52cced58695269774f6c051)
- release 1.3.18 [`8ed2867`](https://github.com/fireblocks/fireblocks-web3-provider/commit/8ed2867e78ec84c7d6a7a6d7be23285b0fa0dc88)
- refactor: improve test code readability and error handling [`3181159`](https://github.com/fireblocks/fireblocks-web3-provider/commit/3181159424a69014521fee407923a943a1f52961)
- Added Arc testnet [`3a75627`](https://github.com/fireblocks/fireblocks-web3-provider/commit/3a75627ff38594cea3d4cd1a057d15701baeca05)
- chore: remove address normalization tests for XDC [`9c2dafb`](https://github.com/fireblocks/fireblocks-web3-provider/commit/9c2dafb5feec27c125a894f7ce41700276efbec9)
- Update asset ID for ARC_TEST in constants.ts [`a3fd516`](https://github.com/fireblocks/fireblocks-web3-provider/commit/a3fd516abf617c86ebf18bc636038388771d84d3)
- fix: update import path for normalizeAddress in address normalization tests [`0712f59`](https://github.com/fireblocks/fireblocks-web3-provider/commit/0712f59a63738eb0568e5b415a109541b52156ce)
- feat: :sparkles: add SOPHON chain support [`8ec3309`](https://github.com/fireblocks/fireblocks-web3-provider/commit/8ec3309fb1b25be9a651accbf12065b4f408440f)

#### [v1.3.18](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.17...v1.3.18)

> 9 September 2025

- release 1.3.17 [`b50f71e`](https://github.com/fireblocks/fireblocks-web3-provider/commit/b50f71efe4281ba5249cff77c552158962b2bb78)
- feat: :sparkles: added several new chains [`6bb7e36`](https://github.com/fireblocks/fireblocks-web3-provider/commit/6bb7e362b3cfe81d8764479c44af92c343c3ab1e)

#### [v1.3.17](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.16...v1.3.17)

> 14 May 2025

- Add Ethereum Hoodi and Linea Sepolia to chain chain and asset IDs [`#60`](https://github.com/fireblocks/fireblocks-web3-provider/pull/60)
- release 1.3.16 [`72702c5`](https://github.com/fireblocks/fireblocks-web3-provider/commit/72702c520af471cfaa6ccde11d1d2bcd7a21c697)

#### [v1.3.16](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.15...v1.3.16)

> 7 May 2025

- Add HyperEVM and Abstract chains [`#56`](https://github.com/fireblocks/fireblocks-web3-provider/pull/56)
- Update Github Actions to v4 [`#57`](https://github.com/fireblocks/fireblocks-web3-provider/pull/57)
- release 1.3.15 [`6a7ea98`](https://github.com/fireblocks/fireblocks-web3-provider/commit/6a7ea98ba026d626f5c8ae1602cd489f4a5f70c1)

#### [v1.3.15](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.14...v1.3.15)

> 15 January 2025

- Add Soneium [`#48`](https://github.com/fireblocks/fireblocks-web3-provider/pull/48)
- release 1.3.14 [`493bd0b`](https://github.com/fireblocks/fireblocks-web3-provider/commit/493bd0b6b7e4fe50abae5c72f3579777c7f67efc)
- Add Soneium to types.ts [`bdf3b00`](https://github.com/fireblocks/fireblocks-web3-provider/commit/bdf3b0031f6a8b793bd938f6e19902f9ca3dcab7)
- Update CHANGELOG.md to fix chain name [`3bc3aea`](https://github.com/fireblocks/fireblocks-web3-provider/commit/3bc3aeaebac8fa186193d463cc24f5da72253d53)
- Add Soneium to constants.ts [`aabbd5d`](https://github.com/fireblocks/fireblocks-web3-provider/commit/aabbd5d79a60e6c72ec84cec9c822e73107b23d8)

#### [v1.3.14](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.13...v1.3.14)

> 10 December 2024

- Update web3-utils [`#43`](https://github.com/fireblocks/fireblocks-web3-provider/pull/43)
- release 1.3.13 [`9ebdfaa`](https://github.com/fireblocks/fireblocks-web3-provider/commit/9ebdfaa8d783f1761c71339694a427015a2b1b4f)

#### [v1.3.13](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.12...v1.3.13)

> 10 December 2024

- Add support to LaChain mainnet [`#32`](https://github.com/fireblocks/fireblocks-web3-provider/pull/32)
- fix: package.json & package-lock.json to reduce vulnerabilities [`#41`](https://github.com/fireblocks/fireblocks-web3-provider/pull/41)
- release 1.3.12 [`120d889`](https://github.com/fireblocks/fireblocks-web3-provider/commit/120d889af6d2d2b689c7b1918ed49c234485793c)

#### [v1.3.12](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.11...v1.3.12)

> 12 November 2024

- Update dependencies (including ethers to v6) [`#40`](https://github.com/fireblocks/fireblocks-web3-provider/pull/40)
- release 1.3.11 [`c8f6618`](https://github.com/fireblocks/fireblocks-web3-provider/commit/c8f6618876953a65c5fd3d4ae199758717b79c70)

#### [v1.3.11](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.10...v1.3.11)

> 29 October 2024

- npm audit fix [`9b51249`](https://github.com/fireblocks/fireblocks-web3-provider/commit/9b51249d14c39ee6e18e23c0ed4ea325b0c828e2)
- Change tests to run on Holesky [`b7bb11b`](https://github.com/fireblocks/fireblocks-web3-provider/commit/b7bb11be085ddcf706512fdfdcb4ca85e4758cb7)
- release 1.3.10 [`308140d`](https://github.com/fireblocks/fireblocks-web3-provider/commit/308140d3e2aeda2e75d1f6835528fbdf31db0d58)

#### [v1.3.10](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.9...v1.3.10)

> 30 September 2024

- add support Sepolia Minato [`#31`](https://github.com/fireblocks/fireblocks-web3-provider/pull/31)
- release 1.3.9 [`b791c9a`](https://github.com/fireblocks/fireblocks-web3-provider/commit/b791c9a0a27e8fa0b21b19b007171c912c328c21)

#### [v1.3.9](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.8...v1.3.9)

> 26 September 2024

- add blast mainnet rpc_url and chainId to types and constants [`#30`](https://github.com/fireblocks/fireblocks-web3-provider/pull/30)
- release 1.3.8 [`3dda98f`](https://github.com/fireblocks/fireblocks-web3-provider/commit/3dda98fa35cd78e111c2439aeaebb29ef76dda77)

#### [v1.3.8](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.7...v1.3.8)

> 29 July 2024

- release 1.3.7 [`c0ee722`](https://github.com/fireblocks/fireblocks-web3-provider/commit/c0ee722f103548b26ef1317bf00f660d962cc603)
- Add MANTLE and MANTLE_TEST [`0ea1cb1`](https://github.com/fireblocks/fireblocks-web3-provider/commit/0ea1cb1c31fbcffac7e27b08e6d4f5b64721a8ac)
- Add EU and EU2 base urls [`924e1e5`](https://github.com/fireblocks/fireblocks-web3-provider/commit/924e1e5a8241fc4ee3cbf8bafd5c3118d93144ba)

#### [v1.3.7](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.6...v1.3.7)

> 25 June 2024

- fix chainId hex issue [`#26`](https://github.com/fireblocks/fireblocks-web3-provider/pull/26)
- release 1.3.6 [`3e9bfae`](https://github.com/fireblocks/fireblocks-web3-provider/commit/3e9bfae90e7ed426c985639b8c23247f010deb81)

#### [v1.3.6](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.5...v1.3.6)

> 10 April 2024

- Add Polygon Amoy [`#24`](https://github.com/fireblocks/fireblocks-web3-provider/pull/24)
- release 1.3.5 [`56f0a8f`](https://github.com/fireblocks/fireblocks-web3-provider/commit/56f0a8fb446b0acec3b8ec28b51541208fb7e3f6)

#### [v1.3.5](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.4...v1.3.5)

> 18 March 2024

- Fix tenderly simulation URL params [`#22`](https://github.com/fireblocks/fireblocks-web3-provider/pull/22)
- release 1.3.4 [`398c04f`](https://github.com/fireblocks/fireblocks-web3-provider/commit/398c04fbf85317d8c40efa1882e11b30dd7ad498)

#### [v1.3.4](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.3...v1.3.4)

> 14 February 2024

- release 1.3.3 [`407c260`](https://github.com/fireblocks/fireblocks-web3-provider/commit/407c2608c59c7b9ceee39e65abc375b123443150)
- Add L2 Sepolia testnets (Optimism, Arbitrum, Base) [`0a3b178`](https://github.com/fireblocks/fireblocks-web3-provider/commit/0a3b17877854f64508c6a85fa8b788eb4fd25ebd)

#### [v1.3.3](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.2...v1.3.3)

> 5 February 2024

- change getDepositAddresses to getPaginatedAddresses [`#20`](https://github.com/fireblocks/fireblocks-web3-provider/pull/20)
- release 1.3.2 [`8277431`](https://github.com/fireblocks/fireblocks-web3-provider/commit/8277431cfb86fa4008a09a71309fd528e0e19f95)

#### [v1.3.2](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.1...v1.3.2)

> 1 February 2024

- Add logo file and update README [`#19`](https://github.com/fireblocks/fireblocks-web3-provider/pull/19)
- Use httpsAgent instead of axiosconfig.proxy configuration for fireblocks-sdk [`55c5967`](https://github.com/fireblocks/fireblocks-web3-provider/commit/55c596700ffbf6650eae25b0df0053842e61685a)
- release 1.3.1 [`eb8d896`](https://github.com/fireblocks/fireblocks-web3-provider/commit/eb8d896e3626743848bff3cbc6449f3e30bea0f1)

#### [v1.3.1](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.3.0...v1.3.1)

> 9 January 2024

- Add chains [`#18`](https://github.com/fireblocks/fireblocks-web3-provider/pull/18)
- release 1.3.0 [`6bb3486`](https://github.com/fireblocks/fireblocks-web3-provider/commit/6bb3486020e980dc5bff1fd6cf49b4a7cada199e)

#### [v1.3.0](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.2.6...v1.3.0)

> 4 January 2024

- feat: added proxy support [`#17`](https://github.com/fireblocks/fireblocks-web3-provider/pull/17)
- release 1.2.6 [`c016644`](https://github.com/fireblocks/fireblocks-web3-provider/commit/c016644d6dcfcb01f6c88ab69ab63e14b4776718)

#### [v1.2.6](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.2.5...v1.2.6)

> 13 November 2023

- release 1.2.5 [`8da1211`](https://github.com/fireblocks/fireblocks-web3-provider/commit/8da1211a6c6083314ac50ee40057e62e68ac6295)
- Add Holesky testnet [`3cecc8a`](https://github.com/fireblocks/fireblocks-web3-provider/commit/3cecc8a0e22ce1072b47dfe05a584ded93ad23c2)

#### [v1.2.5](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.2.4...v1.2.5)

> 16 October 2023

- Support web3.js v4 (`input` instead of `data`) [`c8b4c9a`](https://github.com/fireblocks/fireblocks-web3-provider/commit/c8b4c9afc15eab0328ef79eb1dc9e1510af75d14)
- Add contract call tests [`ea875fb`](https://github.com/fireblocks/fireblocks-web3-provider/commit/ea875fb4bf79936c7e2f85121534a847bae6105a)
- Add `logRequestsAndResponses` flag [`622c31a`](https://github.com/fireblocks/fireblocks-web3-provider/commit/622c31a6419d96349f1ec3a863dd3cfc78f87319)

#### [v1.2.4](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.2.3...v1.2.4)

> 13 September 2023

- fix: added support for http basic authentication [`#14`](https://github.com/fireblocks/fireblocks-web3-provider/pull/14)
- Move ethers dependency from dev [`651641f`](https://github.com/fireblocks/fireblocks-web3-provider/commit/651641ff76ab1598b305df495d1edee95f72d486)
- release 1.2.3 [`dfca083`](https://github.com/fireblocks/fireblocks-web3-provider/commit/dfca0833e668360ea0c403b5f7214e9c3e1e17d5)
- Throw with clear error if `privateKey` is not provided [`dcb73f2`](https://github.com/fireblocks/fireblocks-web3-provider/commit/dcb73f289d35ab83456cc992b27643afdd73d8e7)
- Update to new Tenderly url encoding [`47812b1`](https://github.com/fireblocks/fireblocks-web3-provider/commit/47812b190399fe95912117408936b7032220bfe4)

#### [v1.2.3](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.2.2...v1.2.3)

> 21 May 2023

- 🐛 fix floating promises in provider [`#12`](https://github.com/fireblocks/fireblocks-web3-provider/pull/12)
- release 1.2.2 [`971e19c`](https://github.com/fireblocks/fireblocks-web3-provider/commit/971e19c3d24c90e4531cfb190ac8539619f8a2d6)

#### [v1.2.2](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.2.1...v1.2.2)

> 7 May 2023

- added rpcURL and sepolia mappings [`#10`](https://github.com/fireblocks/fireblocks-web3-provider/pull/10)
- release 1.2.1 [`f21a6bd`](https://github.com/fireblocks/fireblocks-web3-provider/commit/f21a6bd7a5fb2fd0023f68725f22151f52e9852a)
- Fix config parsing bug [`be52edc`](https://github.com/fireblocks/fireblocks-web3-provider/commit/be52edc720c66d8137a29f74aa3764d526731e06)

#### [v1.2.1](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.2.0...v1.2.1)

> 25 February 2023

- Fix debug namespaces overriding [`12094bd`](https://github.com/fireblocks/fireblocks-web3-provider/commit/12094bd2918afdcaa6887ceec0cda3b36215baf8)
- release 1.2.0 [`dd63e9e`](https://github.com/fireblocks/fireblocks-web3-provider/commit/dd63e9e6728bbd94d3c099b89a0b66636926ba87)
- Fix gasless race condition [`a5fa7a5`](https://github.com/fireblocks/fireblocks-web3-provider/commit/a5fa7a5b91fc8ee0ea775772a0057e85b4b6293a)

#### [v1.2.0](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.1.5...v1.2.0)

> 24 February 2023

- Initial gasless transactions support [`#8`](https://github.com/fireblocks/fireblocks-web3-provider/pull/8)
- release 1.1.5 [`914121c`](https://github.com/fireblocks/fireblocks-web3-provider/commit/914121cb5e341df676d691851f62a55cd7c4353a)

#### [v1.1.5](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.1.4...v1.1.5)

> 23 February 2023

- Add `enhancedErrorHandling` flag and use `debug` [`9977281`](https://github.com/fireblocks/fireblocks-web3-provider/commit/997728167a03011bc4e17c3e79675c8e32071537)
- release 1.1.4 [`b6e8d49`](https://github.com/fireblocks/fireblocks-web3-provider/commit/b6e8d49420397c1551de60a60c767724fa9a22bc)

#### [v1.1.4](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.1.3...v1.1.4)

> 19 February 2023

- Better error handling when missing an asset wallet [`3afb2f9`](https://github.com/fireblocks/fireblocks-web3-provider/commit/3afb2f9b03dd90c4f4f6b6de1e324e75b25ef1fa)
- release 1.1.3 [`39077d6`](https://github.com/fireblocks/fireblocks-web3-provider/commit/39077d665e905cefea178702401b5f94c97cabb7)
- Avoid including `createError` in the stack trace [`204b71b`](https://github.com/fireblocks/fireblocks-web3-provider/commit/204b71b3cd4102d6875db82a068308c31e4cf255)

#### [v1.1.3](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.1.2...v1.1.3)

> 14 February 2023

- release 1.1.2 [`fa1b7ff`](https://github.com/fireblocks/fireblocks-web3-provider/commit/fa1b7ff154d25155d3f5d6b16298fd89a10f69f0)
- Remove console.log [`8600aaa`](https://github.com/fireblocks/fireblocks-web3-provider/commit/8600aaac62c0b90d936c75b63e69d5bbf45b0a76)

#### [v1.1.2](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.1.1...v1.1.2)

> 14 February 2023

- EIP-1193 Compliant Error Handling [`9b122d2`](https://github.com/fireblocks/fireblocks-web3-provider/commit/9b122d287d2b94abe025d3cc223bb1d71dc52a81)
- Update ethers [`ddefe88`](https://github.com/fireblocks/fireblocks-web3-provider/commit/ddefe889c1ca3d9853d12544e8e9b8b7f900dab1)
- Better error handling [`22241ff`](https://github.com/fireblocks/fireblocks-web3-provider/commit/22241ffcd8f4028aa16ea06c20a4017be095eacd)

#### [v1.1.1](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.1.0...v1.1.1)

> 7 February 2023

- release 1.1.0 [`780eb7e`](https://github.com/fireblocks/fireblocks-web3-provider/commit/780eb7eda1f9a45bd23332c2340e0b61545e79f8)
- Improved error message for assetId [`ffec2a4`](https://github.com/fireblocks/fireblocks-web3-provider/commit/ffec2a405999b665449e54ddb6a0c4dacec27ab1)

#### [v1.1.0](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.0.2...v1.1.0)

> 7 February 2023

- Add `assetId` config to support private blockchains [`#6`](https://github.com/fireblocks/fireblocks-web3-provider/pull/6)
- release 1.0.2 [`ca145ef`](https://github.com/fireblocks/fireblocks-web3-provider/commit/ca145efab2be40ecf965d5c5d12861a910f78739)
- Upgrade http-cache-semantics [`b6b3707`](https://github.com/fireblocks/fireblocks-web3-provider/commit/b6b37070d68b9682143b58dd6ccec09a846b6acc)

#### [v1.0.2](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.0.1...v1.0.2)

> 22 January 2023

- Upgrade web3 [`181fd28`](https://github.com/fireblocks/fireblocks-web3-provider/commit/181fd28d950f6b1cbc9bced6b2a29b8a2e96f001)
- Use TSDoc notation [`e1184ef`](https://github.com/fireblocks/fireblocks-web3-provider/commit/e1184ef1a3f97cb8d505c2369ff3d9f4eaa80d91)
- Update fireblocks-sdk to 3.1.3 [`fd1f5f4`](https://github.com/fireblocks/fireblocks-web3-provider/commit/fd1f5f49d1af00b602db934c77cd7d1153578cc9)

#### [v1.0.1](https://github.com/fireblocks/fireblocks-web3-provider/compare/v1.0.0...v1.0.1)

> 1 January 2023

- Bump jsonwebtoken and fireblocks-sdk [`#3`](https://github.com/fireblocks/fireblocks-web3-provider/pull/3)
- release 1.0.0 [`727dfff`](https://github.com/fireblocks/fireblocks-web3-provider/commit/727dfff0a71c656e3dc51a2919883ea5d34e6156)

### [v1.0.0](https://github.com/fireblocks/fireblocks-web3-provider/compare/v0.0.9...v1.0.0)

> 29 December 2022

- Publish v1 release [`#2`](https://github.com/fireblocks/fireblocks-web3-provider/pull/2)
- Document the configuration options [`6338712`](https://github.com/fireblocks/fireblocks-web3-provider/commit/63387123ebb05aa6a5739e3b89b637f69e348e0e)
- release 0.0.9 [`a76188e`](https://github.com/fireblocks/fireblocks-web3-provider/commit/a76188e64c0926877d145306d3140dda3f65df56)
- remove "Beta" warning message [`f697939`](https://github.com/fireblocks/fireblocks-web3-provider/commit/f6979396169d707f0288eecc1a939a39cb25e6c2)
- Generate full changelogs [`293c187`](https://github.com/fireblocks/fireblocks-web3-provider/commit/293c1878648d45027077f629a5944d5cb2c2f5ae)

#### [v0.0.9](https://github.com/fireblocks/fireblocks-web3-provider/compare/v0.0.8...v0.0.9)

> 29 September 2022

- Refactor to replace @json-rpc-tools/provider with web3-providers-http [`c1b7043`](https://github.com/fireblocks/fireblocks-web3-provider/commit/c1b7043be5ab54eb33854ce7254be89a9214f878)
- release 0.0.8 [`95cd557`](https://github.com/fireblocks/fireblocks-web3-provider/commit/95cd5571b53a98cdb65d2d0db604cef6625ce474)
- Update tests to use Goerli [`eb1a8a1`](https://github.com/fireblocks/fireblocks-web3-provider/commit/eb1a8a1bec4997cbb556f6825f9ba15196b9327f)

#### [v0.0.8](https://github.com/fireblocks/fireblocks-web3-provider/compare/v0.0.7...v0.0.8)

> 29 September 2022

- Move deps from devDependencies to dependencies [`43dfc21`](https://github.com/fireblocks/fireblocks-web3-provider/commit/43dfc21bf628d128f9114178f6b00d9130e575db)
- release 0.0.7 [`06e180c`](https://github.com/fireblocks/fireblocks-web3-provider/commit/06e180cca43d0d3a2324228b083721534b097667)

#### [v0.0.7](https://github.com/fireblocks/fireblocks-web3-provider/compare/v0.0.6...v0.0.7)

> 29 September 2022

- release 0.0.6 [`95e1cfe`](https://github.com/fireblocks/fireblocks-web3-provider/commit/95e1cfe619cc9b09a53737340f9a6950ae51d472)
- Update example snippet to use Goerli [`9f7b538`](https://github.com/fireblocks/fireblocks-web3-provider/commit/9f7b5386880b236409ebf5167678623714945a9a)
- Fix default Goerli RPC url [`a01fb74`](https://github.com/fireblocks/fireblocks-web3-provider/commit/a01fb74f6e59b4692749585644b03b5677b00aa0)

#### [v0.0.6](https://github.com/fireblocks/fireblocks-web3-provider/compare/v0.0.5...v0.0.6)

> 16 September 2022

- Pin dependencies' versions [`a579b04`](https://github.com/fireblocks/fireblocks-web3-provider/commit/a579b047082b41ded38d270aaf2988b5e99fd3b5)
- release 0.0.5 [`889feeb`](https://github.com/fireblocks/fireblocks-web3-provider/commit/889feebf47e207fc84e462f5037b8523ed72cec5)
- Use `accounts_paged` instead of `accounts` API [`2b9a853`](https://github.com/fireblocks/fireblocks-web3-provider/commit/2b9a8534132b7e55996a1dfed2ce8103ab0bc408)

#### [v0.0.5](https://github.com/fireblocks/fireblocks-web3-provider/compare/v0.0.4...v0.0.5)

> 31 August 2022

- Pin @json-rpc-tools/provider to 1.7.5 [`d32f1e0`](https://github.com/fireblocks/fireblocks-web3-provider/commit/d32f1e0b9fbe2c7780a22b6737e521d1a74c780a)
- release 0.0.4 [`7c134b1`](https://github.com/fireblocks/fireblocks-web3-provider/commit/7c134b1265c240a3cae148d7e7fdb1a34cb43159)
- Pin node 16 version to 16.14.2 in build action [`0949b6d`](https://github.com/fireblocks/fireblocks-web3-provider/commit/0949b6db82a48744704f962c76418536f8b770e7)

#### [v0.0.4](https://github.com/fireblocks/fireblocks-web3-provider/compare/v0.0.3...v0.0.4)

> 30 August 2022

- release 0.0.3 [`662b799`](https://github.com/fireblocks/fireblocks-web3-provider/commit/662b799ebadad21350f32541e2ed313621996963)
- Fix typo [`d180e06`](https://github.com/fireblocks/fireblocks-web3-provider/commit/d180e060d105985df19c19f257e61e49e9a61e7f)

#### [v0.0.3](https://github.com/fireblocks/fireblocks-web3-provider/compare/v0.0.2...v0.0.3)

> 29 August 2022

- Added externalTxId to transaction creation (contract call \ typed message). [`#1`](https://github.com/fireblocks/fireblocks-web3-provider/pull/1)
- Added externalTxId parameter and setter for externalTxId. [`0d190d4`](https://github.com/fireblocks/fireblocks-web3-provider/commit/0d190d4a020da2fe6371aa7f2a4215751672a889)
- release 0.0.2 [`51ab3ff`](https://github.com/fireblocks/fireblocks-web3-provider/commit/51ab3ff141d2c678ae380467e5ce65fa96925737)
- Update warning [`179d576`](https://github.com/fireblocks/fireblocks-web3-provider/commit/179d576aa8dd8e984fed4f32cac8540e059afcb9)
- Added externalTxId to transaction creation [`cb387f7`](https://github.com/fireblocks/fireblocks-web3-provider/commit/cb387f762645c8af5120e785afd20fb6ed3516c9)
- Add network: Celo Alfajores (Testnet) [`7099dcf`](https://github.com/fireblocks/fireblocks-web3-provider/commit/7099dcffb2be8566cc93ee3678169e0baf04bbfb)
- Update broken link [`e8b99d5`](https://github.com/fireblocks/fireblocks-web3-provider/commit/e8b99d505d08cb2cdd565a1f2ee9315fe22c8d90)
- Add npm badge [`c589fb3`](https://github.com/fireblocks/fireblocks-web3-provider/commit/c589fb3d250fb90021cd8acbc6f1368237486651)
- Remove unused import [`52df529`](https://github.com/fireblocks/fireblocks-web3-provider/commit/52df5293765e7a4203322499b9f9183d9646eaec)

#### v0.0.2

> 7 August 2022

- Initial commit [`89a252a`](https://github.com/fireblocks/fireblocks-web3-provider/commit/89a252a80b7d3e9cb3c01c9ab3ef7cce629245e6)
- release 0.0.1 [`1ed2e02`](https://github.com/fireblocks/fireblocks-web3-provider/commit/1ed2e02506da34e927f91a1f07d2ae82387cf7a6)
- Add GitHub Actions [`561ea6b`](https://github.com/fireblocks/fireblocks-web3-provider/commit/561ea6bb92c323e06dda8af239201bff50af8df7)
