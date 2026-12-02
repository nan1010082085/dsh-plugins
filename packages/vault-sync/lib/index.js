/**
 * dsh-vault-sync - host half.
 *
 * 把本地项目文档软链接进 Obsidian Vault 的对话工具与 Web 设置页：
 *   对话：vault_sync_check（只读计划）/ vault_sync_apply（显式项目或 all:true 才写）
 *   Web ：GET /api/dsh-vault-sync/status、POST /api/dsh-vault-sync/sync
 *
 * 同步逻辑复用 npm 包 vault-sync-relay（core 库入口），三入口共享同一报告格式。
 */
import z from "@deepseek-ai/schemastery";
import { defineTool } from "@deepseek-ai/dsh-tools";
import { message } from "vault-sync-relay/core";
import { makeEngine } from "./engine.js";
import { makeRoutes } from "./routes.js";

/** Stable cordis plugin name. */
export const name = "dsh-vault-sync";

/** tools=对话工具（必需）；webServer 有则挂载设置页 API，无 Web 的 profile 仍可用对话工具。 */
export const inject = ["tools"];

/** Plugin config schema. */
export const Config = z.object({
  enabled: z.boolean().default(true),
  workRoot: z.string().default(""),
  vaultRoot: z.string().default(""),
  exclude: z.array(z.string()).default([]),
});

function resolveConfig(config) {
  const c = config && typeof config === "object" ? config : {};
  return {
    enabled: c.enabled ?? true,
    workRoot: c.workRoot || undefined,
    vaultRoot: c.vaultRoot || undefined,
    exclude: Array.isArray(c.exclude) && c.exclude.length ? c.exclude : undefined,
  };
}

export function apply(ctx, config) {
  const opts = resolveConfig(config);
  if (!opts.enabled) {
    ctx.logger.info("[vault-sync] plugin disabled");
    return;
  }
  ctx.logger.info("[vault-sync] initializing");

  const engine = makeEngine(opts);

  // ── 对话工具 ──────────────────────────────────────────────
  const checkTool = ctx.tools.register(defineTool({
    name: "vault_sync_check",
    description:
      "只读检查本地项目文档与 Obsidian Vault 的同步状态（不产生任何写入）。" +
      "返回逐项目逐入口的 ok/todo/conflict/manual/deprecated 计划与计数；省略 project 检查全部。" +
      "典型问题：「检查 claude-plugins 缺哪些文档入口」「Vault 里哪些文档已废弃」。",
    parameters: {
      project: { type: "string", description: "工作区一级目录名；省略则检查全部项目" },
    },
    output: { schema: { type: "object", additionalProperties: true } },
    execute: (args) => engine.check(args || {}),
  }));

  const applyTool = ctx.tools.register(defineTool({
    name: "vault_sync_apply",
    description:
      "把本地项目文档同步进 Vault（写操作）：创建缺失主页与软链接、更新主页托管段、标记废弃清单。" +
      "永不删除用户文档与链接（仅清理自身崩溃残留的 .index.md.*.tmp）；有冲突的项目整体跳过。必须显式给出 project=项目名 或 all=true（不接受省略）。" +
      "典型问题：「把这个项目同步到 Vault」「同步全部项目」。",
    parameters: {
      project: { type: "string", description: "工作区一级目录名（与 all 二选一）" },
      all: { type: "boolean", description: "全量同步全部项目，须显式传 true" },
    },
    output: { schema: { type: "object", additionalProperties: true } },
    execute: async (args) => {
      const result = await engine.apply(args || {});
      ctx.logger.info("[vault-sync] applied " + result.applied.length + " failed=" + result.failed.length);
      return result;
    },
  }));

  // ── Web 设置页 API（有 webServer 才挂） ───────────────────
  let routeDisposers = [];
  const web = ctx.webServer;
  if (web) {
    routeDisposers = makeRoutes({ status: () => engine.status(), sync: (body) => engine.apply(body || {}) }).map((route) => web.register(route));
    ctx.logger.info("[vault-sync] routes registered | count=" + routeDisposers.length);
  } else {
    ctx.logger.info("[vault-sync] no webServer | 对话工具仍可用");
  }

  ctx.logger.info("[vault-sync] ready | tools=vault_sync_check,vault_sync_apply");

  return () => {
    checkTool();
    applyTool();
    for (const dispose of routeDisposers) dispose();
    ctx.logger.info("[vault-sync] unloaded");
  };
}

export { message };
