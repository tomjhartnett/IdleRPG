# Dependency advisories after Angular 22 (dc-8, 2026-12)

Date: 2026-12-02

Baseline was audit R1 #16 (10 advisories, 4 high, on Angular 14). This record is facts only; no package changes were made.

Commands run:

1. `npm audit --omit=dev --json` (production dependencies)
2. `npm audit --json` (all dependencies, including dev)

Counts by severity:

| scope | info | low | moderate | high | critical | total |
|---|---|---|---|---|---|---|
| production (`--omit=dev`) | 0 | 0 | 0 | 0 | 0 | 0 |
| all dependencies | 0 | 1 | 8 | 14 | 1 | 24 |

All 24 advisories are in dev or build tooling (Angular CLI build, typescript-eslint, Playwright, Karma socket.io stack); none ships in the game bundle (production count 0). Every one has a fix through `npm audit fix` without a major bump (Playwright via @playwright/test 1.65.2), i.e. a lockfile refresh, which is a dependency change for a later task.

| package | severity | prod or dev | advisory title | fix available | suggested line |
|---|---|---|---|---|---|
| @angular-devkit/build-angular | moderate | dev (direct) | via http-proxy-middleware; via terser | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| @playwright/test | high | dev (direct) | via playwright | yes, @playwright/test 1.65.2 (minor/patch) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| @typescript-eslint/eslint-plugin | moderate | dev (direct) | via @typescript-eslint/type-utils; via @typescript-eslint/utils | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| @typescript-eslint/parser | moderate | dev (direct) | via @typescript-eslint/typescript-estree | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| @typescript-eslint/type-utils | moderate | dev | via @typescript-eslint/typescript-estree; via @typescript-eslint/utils | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| @typescript-eslint/typescript-estree | moderate | dev | via minimatch | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| @typescript-eslint/utils | moderate | dev | via @typescript-eslint/typescript-estree | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| brace-expansion | high | dev | brace-expansion Regular Expression Denial of Service vulnerability; brace-expansion: Zero-step sequence causes process hang and memory exhaustion; brace-expansion: DoS via exponential-time expansion of consecutive non-expanding {} groups; brace-expansion: DoS via unbounded expansion length causing an out-of-memory process crash; brace-expansion: DoS via unbounded intermediate arrays, bypassing the CVE-2026-14257 mitigation; brace-expansion: Quadratic-time expansion of the `{a},b}` rewrite causes CPU denial of service; brace-expansion: DoS via uncontrolled recursion on nested brace groups causing stack exhaustion; brace-expansion: DoS via uncontrolled recursion in parseCommaParts causing stack exhaustion | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| cookie | low | dev | cookie accepts cookie name, path, and domain with out of bounds characters | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| cross-spawn | critical | dev | cross-spawn: Command injection on Windows when spawning batch files | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| engine.io | high | dev | Socket.IO: Engine.IO Polling Transport Connection Exhaustion; Socket.IO: Engine.IO WebTransport SID DoS; Socket.IO: Engine.IO DoS via unhandled upgrade error; via cookie; via ws | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| flatted | high | dev | flatted vulnerable to unbounded recursion DoS in parse() revive phase; Prototype Pollution via parse() in NodeJS flatted | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| http-proxy-middleware | high | dev | http-proxy-middleware smuggles a second request when fixRequestBody runs before body arrival; http-proxy-middleware: Unauthenticated remote gateway crash via an `Upgrade` request to a path outside `pathFilter` followed by a TCP RST (ws: true) | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| lodash | high | dev | lodash vulnerable to Code Injection via `_.template` imports key names; Lodash has Prototype Pollution Vulnerability in `_.unset`, `_.omit`, and `_.pullAt` functions | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| minimatch | high | dev | minimatch has a ReDoS via repeated wildcards with non-matching literal in pattern; minimatch has ReDoS: matchOne() combinatorial backtracking via multiple non-adjacent GLOBSTAR segments; minimatch ReDoS: nested *() extglobs generate catastrophically backtracking regular expressions; minimatch has potential denial of service via globparts amplification; minimatch: minimatch.escape() output matches more or less than the literal input | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| picomatch | high | dev | Picomatch: Method Injection in POSIX Character Classes causes incorrect Glob Matching; Picomatch has a ReDoS vulnerability via extglob quantifiers | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| playwright | high | dev | Playwright downloads and installs browsers without verifying the authenticity of the SSL certificate | yes, @playwright/test 1.65.2 (minor/patch) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| socket.io | high | dev | via engine.io | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| socket.io-adapter | high | dev | via ws | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| socket.io-parser | high | dev | socket.io allows an unbounded number of binary attachments; Socket.IO: Zero-attachment Memory Exhaustion | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| terser | moderate | dev | Terser: Input sourcemap sourcesContent leaks, revealing input source code | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| tmp | high | dev | tmp allows arbitrary temporary file / directory write via symbolic link `dir` parameter; tmp has Path Traversal via unsanitized prefix/postfix that enables directory escape | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| typescript-eslint | moderate | dev (direct) | via @typescript-eslint/eslint-plugin; via @typescript-eslint/parser; via @typescript-eslint/typescript-estree; via @typescript-eslint/utils | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
| ws | high | dev | ws affected by a DoS when handling a request with many HTTP headers; ws: Uninitialized memory disclosure; ws: Memory exhaustion DoS from tiny fragments and data chunks; ws: Memory exhaustion DoS via unbounded automatic pong responses | yes, npm audit fix (no major) | accepted for now: dev/test tooling, not shipped; lockfile refresh in a later task |
