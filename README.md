# Skill-Manager

在本机集中管理 Agent Skills，按需分配给 Codex、Claude Code 等 Agent。桌面端可以查看分配状态、比较副本差异、将修改拉回主库。来源、标签和个人备注保存在 SQLite，原版 `SKILL.md` 保留在主库。

## 本地开发

在 Windows 上准备 Node.js 26 和 pnpm，在仓库根目录运行：

```powershell
pnpm install
pnpm dev
```

桌面端默认使用 `~/.all-skill`。在「平台目录」添加 Agent 并选择技能目录，即可管理分配。「同步差异」可以扫描已有技能并将它们收编入库。

## 通过 Agent 安装

运行 `pnpm build` 后执行 `pnpm sync:cli`，将 CLI 和安装器写入本机主库。把 `skill-manager-installer` 分配给常用 Agent，之后可以把 GitHub 链接、技能名和目标 Agent 一起发给它。只指定技能时默认入库，由你稍后分配。

## 参与开发

运行 `pnpm typecheck` 和 `pnpm test` 可进行类型检查和隔离测试。当前设计见 [规格说明](docs/SPEC.md)，规划中的分配矩阵、Agents 页面和详情侧栏见 [开发待办](TODO.md)。
