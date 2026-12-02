/**
 * dsh-vault-sync engine - 纯逻辑层（无宿主依赖，可独立测试）。
 *
 * 对话工具与 Web 路由共享此层；报告格式与 vault-sync-relay CLI 完全一致（三入口同构）。
 */
import { loadConfig, parseScope, plan, sync } from "vault-sync-relay/core";

/**
 * @param {{ workRoot?: string, vaultRoot?: string, exclude?: string[] }} overrides profile 覆盖（空字符串视为未覆盖）
 */
export function makeEngine(overrides = {}) {
  const opts = {
    workRoot: overrides.workRoot || undefined,
    vaultRoot: overrides.vaultRoot || undefined,
    exclude: Array.isArray(overrides.exclude) && overrides.exclude.length ? overrides.exclude : undefined,
  };
  const load = () => loadConfig({ workRoot: opts.workRoot, vaultRoot: opts.vaultRoot, exclude: opts.exclude });

  return {
    /** 只读检查：args.project 可省略（查全部） */
    async check(args = {}) {
      const scope = parseScope(args.project !== undefined ? { project: args.project } : {});
      return plan(await load(), scope);
    },

    /** 写操作：必须 project 或显式 all: true */
    async apply(args = {}) {
      const scope = parseScope({ project: args.project, all: args.all }, { requireExplicit: true });
      return sync(await load(), scope);
    },

    /** Web 状态页：生效配置 + 全量计划 */
    async status() {
      const config = await load();
      return {
        workRoot: config.workRoot,
        vaultRoot: config.vaultRoot,
        exclude: config.exclude ?? [],
        report: await plan(config, { all: true }),
      };
    },
  };
}
