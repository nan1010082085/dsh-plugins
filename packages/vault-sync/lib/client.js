/**
 * dsh-vault-sync - browser half (hand-written, zero-build).
 *
 * 设置 → Vault Sync：生效路径、逐项目状态与冲突原因、单项目同步 / 同步全部。
 * 配置经 API 读写，不使用 localStorage。
 */
window.__ModuleLoader__.load({
	id: "dsh-vault-sync",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;

		const React = require("react");
		const { useState, useEffect, useCallback } = React;
		const h = React.createElement;

		const NS = "dsh-vault-sync";
		const API = { status: "/api/dsh-vault-sync/status", sync: "/api/dsh-vault-sync/sync" };

		const zh = {
			nav: "Vault Sync",
			title: "文档同步到 Obsidian Vault",
			workRoot: "工作区",
			vaultRoot: "Vault",
			refresh: "刷新",
			syncAll: "同步全部",
			syncOne: "同步",
			running: "执行中…",
			lastResult: "上次操作",
			applied: "已应用",
			failed: "失败",
			counts: "计数",
			blocked: "有冲突，同步跳过",
			noProjects: "没有发现项目",
			error: "错误",
			statusOk: "正常",
			statusTodo: "待同步",
			statusConflict: "冲突",
			statusManual: "手工",
			statusDeprecated: "已废弃",
		};
		const en = {
			nav: "Vault Sync",
			title: "Sync documentation into an Obsidian Vault",
			workRoot: "Workspace",
			vaultRoot: "Vault",
			refresh: "Refresh",
			syncAll: "Sync all",
			syncOne: "Sync",
			running: "Running…",
			lastResult: "Last action",
			applied: "Applied",
			failed: "Failed",
			counts: "Counts",
			blocked: "conflicts present — sync skipped",
			noProjects: "no projects found",
			error: "Error",
			statusOk: "ok",
			statusTodo: "todo",
			statusConflict: "conflict",
			statusManual: "manual",
			statusDeprecated: "deprecated",
		};

		async function getJSON(url) {
			var res = await fetch(url, { headers: { accept: "application/json" } });
			var body = await res.json().catch(function () { return null; });
			if (!res.ok) throw new Error((body && body.error) || "HTTP " + res.status);
			return body;
		}
		async function postJSON(url, data) {
			var res = await fetch(url, {
				method: "POST",
				headers: { accept: "application/json", "content-type": "application/json" },
				body: JSON.stringify(data),
			});
			var body = await res.json().catch(function () { return null; });
			if (!res.ok) throw new Error((body && body.error) || "HTTP " + res.status);
			return body;
		}

		function VaultSyncSettings(props) {
			const t = props.locale ? props.locale.bind(NS) : (k) => (zh[k] || k);
			const [state, setState] = useState({ loading: true, data: null, error: null, result: null, busy: false });

			const refresh = useCallback(async () => {
				setState((s) => ({ ...s, loading: true, error: null }));
				try {
					const data = await getJSON(API.status);
					setState((s) => ({ ...s, loading: false, data }));
				} catch (e) {
					setState((s) => ({ ...s, loading: false, error: String(e?.message || e) }));
				}
			}, []);
			useEffect(() => { refresh(); }, [refresh]);

			async function doSync(body) {
				setState((s) => ({ ...s, busy: true, error: null }));
				try {
					const result = await postJSON(API.sync, body);
					setState((s) => ({ ...s, busy: false, result }));
					await refresh();
				} catch (e) {
					setState((s) => ({ ...s, busy: false, error: String(e?.message || e) }));
				}
			}

			if (state.loading && !state.data) return h("div", { className: "vsx-root" }, t("running"));
			if (state.error && !state.data) return h("div", { className: "vsx-root" }, t("error") + ": " + state.error);

			const data = state.data || {};
			const report = data.report || { projects: [], counts: {} };
			const c = report.counts || {};

			return h("div", { className: "vsx-root" },
				h("div", { className: "vsx-title" }, t("title")),
				h("div", { className: "vsx-meta" },
					t("workRoot") + ": " + (data.workRoot || "-"), h("br"),
					t("vaultRoot") + ": " + (data.vaultRoot || "-"),
				),
				h("div", { className: "vsx-counts" },
					t("counts") + ": ok " + (c.ok || 0) + " / todo " + (c.todo || 0) + " / conflict " + (c.conflict || 0) + " / manual " + (c.manual || 0) + " / deprecated " + (c.deprecated || 0),
				),
				h("div", { className: "vsx-buttons" },
					h("button", { className: "vsx-btn", onClick: refresh, disabled: state.busy }, t("refresh")),
					h("button", { className: "vsx-btn vsx-primary", onClick: () => doSync({ all: true }), disabled: state.busy }, state.busy ? t("running") : t("syncAll")),
				),
				state.result ? h("div", { className: "vsx-result" },
					t("lastResult") + ": " + t("applied") + " " + ((state.result.applied || []).length) + "，" + t("failed") + " " + ((state.result.failed || []).length),
				) : null,
				state.error ? h("div", { className: "vsx-error" }, t("error") + ": " + state.error) : null,
				h("div", { className: "vsx-list" },
					(report.projects || []).length === 0 ? h("div", null, t("noProjects")) :
					(report.projects || []).map((p) =>
						h("div", { key: p.project, className: "vsx-row" },
							h("div", { className: "vsx-rowHead" },
								h("span", { className: "vsx-name" }, p.project),
								p.blocked ? h("span", { className: "vsx-badge vsx-warn" }, t("blocked")) : null,
								h("button", {
									className: "vsx-btn vsx-small",
									disabled: state.busy,
									onClick: () => doSync({ project: p.project }),
								}, t("syncOne")),
							),
							h("div", { className: "vsx-items" },
								(p.items || []).map((i) =>
									h("div", { key: i.path, className: "vsx-item" },
										h("span", { className: "vsx-st vsx-" + i.status }, i.status),
										h("span", { className: "vsx-path" }, i.path),
										h("span", { className: "vsx-detail" }, i.detail),
									),
								),
							),
						),
					),
				),
			);
		}

		const inject = ["slots", "locale"];

		function apply(ctx) {
			console.log("[vault-sync] 客户端初始化");
			ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-vault-sync: dictionaries");
			ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section",
				id: "dsh-vault-sync",
				order: 40,
				label: () => (ctx.locale ? ctx.locale.bind(NS)("nav") : "Vault Sync"),
				locale: NS,
				inject: () => ({}),
			}, VaultSyncSettings));
			console.log("[vault-sync] 设置页注册完成");
		}

		exports.NS = NS;
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	},
});
