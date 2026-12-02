# dsh-vault-sync

把本地项目文档软链接进 Obsidian Vault 的 DSH 插件：**对话工具 + Web 设置页**，同步逻辑复用 npm 包 [`vault-sync-relay`](https://www.npmjs.com/package/vault-sync-relay)，三入口共享同一报告格式。

## 对话工具

| 工具 | 说明 |
|------|------|
| `vault_sync_check` | 只读检查：逐项目逐入口 `ok/todo/conflict/manual/deprecated` 计划与计数；省略 project 查全部 |
| `vault_sync_apply` | 写操作：创建主页与软链接、更新托管段、标记废弃清单；**必须显式 project=某项目 或 all:true**；永不删除文件 |

## Web 设置页

设置 → **Vault Sync**：生效工作区与 Vault 路径、逐项目状态与冲突原因、单项目同步 / 同步全部、操作后结果刷新。

- `GET /api/dsh-vault-sync/status` — 生效配置 + 全量计划
- `POST /api/dsh-vault-sync/sync` — body `{ project }` 或 `{ all: true }`（本机同源 JSON，拒绝跨站）

## 配置

默认读 `~/.config/vault-sync/config.json`（与 CLI 共用），profile 可在 `cordis.patch.yml` 覆盖 `workRoot` / `vaultRoot` / `exclude`。

## 安装

```bash
dsh plugin --profile web add dsh-vault-sync
```
