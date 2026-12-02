/**
 * dsh-vault-sync 测试（node --test）：
 *   1. engine 语义（对话工具与 Web 共享层）：只读检查、显式写门禁、报告格式与 CLI 同构
 *   2. routes 本机同源围栏与状态码
 *   3. client 工厂可加载并注册 settings.section
 */
import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync, symlinkSync, unlinkSync, lstatSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const { makeEngine } = await import(pathToFileURL(join(here, "..", "lib", "engine.js")));
const { makeRoutes, isLoopbackRequest } = await import(pathToFileURL(join(here, "..", "lib", "routes.js")));

let root, workRoot, vaultRoot;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "dsh-vault-sync-test-"));
  workRoot = join(root, "work");
  vaultRoot = join(root, "vault");
  mkdirSync(join(workRoot, "demo", "docs"), { recursive: true });
  writeFileSync(join(workRoot, "demo", "README.md"), "# demo");
  writeFileSync(join(workRoot, "demo", "AGENTS.md"), "# a");
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

const engine = () => makeEngine({ workRoot, vaultRoot });

describe("engine 语义", () => {
  test("check 省略 project 检查全部，报告含五态计数", async () => {
    const report = await engine().check();
    assert.equal(report.projects.length, 1);
    assert.equal(report.projects[0].project, "demo");
    for (const k of ["ok", "todo", "conflict", "manual", "deprecated"]) {
      assert.ok(k in report.counts, "counts 缺 " + k);
    }
    assert.ok(report.counts.todo > 0);
  });

  test("check 指定 project 只查该项目；未知项目抛错", async () => {
    const report = await engine().check({ project: "demo" });
    assert.deepEqual(report.projects.map((p) => p.project), ["demo"]);
    await assert.rejects(() => engine().check({ project: "nope" }), /未知项目/);
  });

  test("apply 缺省参数拒绝执行（须显式 project 或 all:true）", async () => {
    await assert.rejects(() => engine().apply({}), /all/);
    await assert.rejects(() => engine().apply({ project: "", all: undefined }), /./);
    assert.equal(existsSync(vaultRoot), false, "拒绝执行时不得写入");
  });

  test("apply 指定 project 同步且幂等", async () => {
    const first = await engine().apply({ project: "demo" });
    assert.ok(first.applied.length > 0);
    assert.ok(existsSync(join(vaultRoot, "projects", "demo", "index.md")));
    const second = await engine().apply({ project: "demo" });
    assert.deepEqual(second.applied, []);
  });

  test("apply all:true 全量同步", async () => {
    const result = await engine().apply({ all: true });
    assert.equal(result.plan.projects.length, 1);
    assert.deepEqual(result.failed, []);
  });

  test("源移除条目标废弃不删除（统计可用）", async () => {
    await engine().apply({ project: "demo" });
    unlinkSync(join(workRoot, "demo", "AGENTS.md"));
    const report = await engine().check({ project: "demo" });
    assert.equal(report.counts.deprecated, 1, "check 立即可见废弃统计");
    // 主页废弃清单随下一次 apply 落盘
    await engine().apply({ project: "demo" });
    const text = readFileSync(join(vaultRoot, "projects", "demo", "index.md"), "utf8");
    assert.match(text, /废弃（1）：/);
    assert.ok(lstatSync(join(vaultRoot, "projects", "demo", "AGENTS.md")).isSymbolicLink(), "废弃条目软链接必须保留（不删除）");
  });

  test("status 与 CLI plan() 报告同构（三入口一致性）", async () => {
    const core = await import("vault-sync-relay/core");
    const viaStatus = (await engine().status()).report;
    const viaCli = await core.plan(await core.loadConfig({ workRoot, vaultRoot }), { all: true });
    assert.deepEqual(viaStatus, viaCli);
  });
});

/* ─────────────── routes ─────────────── */

function fakeReq({ method = "GET", headers = {}, remote = "127.0.0.1", body } = {}) {
  const req = new EventEmitter();
  req.method = method;
  req.headers = { host: "localhost:1234", ...headers };
  req.socket = { remoteAddress: remote };
  if (body !== undefined) {
    setImmediate(() => {
      req.emit("data", Buffer.from(JSON.stringify(body)));
      req.emit("end");
    });
  } else {
    setImmediate(() => req.emit("end"));
  }
  return req;
}

function fakeRes() {
  const res = { status: 0, body: null };
  res.writeHead = (status) => { res.status = status; return res; };
  res.end = (payload) => { res.body = payload ? JSON.parse(payload) : null; return res; };
  return res;
}

describe("routes 围栏与状态码", () => {
  test("拒绝跨站与非本机请求", async () => {
    const [statusRoute] = makeRoutes({ status: async () => ({}) });
    for (const headers of [
      { origin: "https://evil.example" },
      { "sec-fetch-site": "cross-site" },
      { host: "evil.example" },
    ]) {
      const res = fakeRes();
      await statusRoute.handler(fakeReq({ headers }), res);
      assert.equal(res.status, 403, JSON.stringify(headers));
    }
    const res = fakeRes();
    await statusRoute.handler(fakeReq({ remote: "8.8.8.8" }), res);
    assert.equal(res.status, 403);
    assert.equal(isLoopbackRequest(fakeReq()), true);
  });

  test("GET status 返回配置与报告", async () => {
    const engineImpl = engine();
    const [statusRoute] = makeRoutes({ status: () => engineImpl.status() });
    const res = fakeRes();
    await statusRoute.handler(fakeReq(), res);
    assert.equal(res.status, 200);
    assert.equal(res.body.workRoot, workRoot);
    assert.ok(res.body.report.projects.length === 1);
  });

  test("POST sync 写门禁：缺省参数 400，显式参数执行", async () => {
    const engineImpl = engine();
    const [, syncRoute] = makeRoutes({ sync: (body) => engineImpl.apply(body) });
    const bad = fakeRes();
    await syncRoute.handler(fakeReq({ method: "POST", body: {} }), bad);
    assert.equal(bad.status, 400);
    const good = fakeRes();
    await syncRoute.handler(fakeReq({ method: "POST", body: { project: "demo" } }), good);
    assert.equal(good.status, 200);
    assert.ok(good.body.applied.length > 0);
    const wrongMethod = fakeRes();
    await syncRoute.handler(fakeReq({ method: "GET" }), wrongMethod);
    assert.equal(wrongMethod.status, 403);
  });
});

/* ─────────────── client 加载 ─────────────── */

describe("client 工厂", () => {
  test("可加载并注册 settings.section（中英文词典齐全）", async () => {
    const source = readFileSync(join(here, "..", "lib", "client.js"), "utf8");
    let loaded;
    globalThis.window = {
      __ModuleLoader__: {
        load: (mod) => { loaded = mod; },
      },
    };
    // eslint-disable-next-line no-new-func
    new Function(source)();
    assert.equal(loaded.id, "dsh-vault-sync");

    const slotsRegistered = [];
    const fakeCtx = {
      effect: (fn) => fn && fn(),
      locale: {
        register: (ns, dict) => {
          assert.equal(ns, "dsh-vault-sync");
          assert.ok(dict.zh && dict.en, "必须中英双语");
          assert.equal(dict.en.nav, "Vault Sync");
          assert.equal(dict.zh.nav, "Vault Sync");
          assert.ok("syncAll" in dict.zh && "syncAll" in dict.en);
        },
        bind: () => (k) => k,
      },
      slots: {
        inject: (name, fn) => {
          assert.equal(name, "settings.section");
          fn();
        },
        register: (meta, component) => {
          slotsRegistered.push({ meta, component });
          return () => {};
        },
      },
    };
    const stubRequire = (name) => {
      if (name === "react") {
        return {
          createElement: (type, props, ...children) => ({ type, props, children }),
          useState: (v) => [v, () => {}],
          useEffect: () => {},
          useCallback: (fn) => fn,
        };
      }
      throw new Error("unexpected require: " + name);
    };
    const mod = loaded.factory(stubRequire);
    assert.deepEqual(mod.inject, ["slots", "locale"]);
    mod.apply(fakeCtx);
    assert.equal(slotsRegistered.length, 1);
    assert.equal(slotsRegistered[0].meta.id, "dsh-vault-sync");
    assert.equal(typeof slotsRegistered[0].component, "function");
  });
});
