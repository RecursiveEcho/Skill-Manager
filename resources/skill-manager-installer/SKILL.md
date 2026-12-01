---
name: skill-manager-installer
description: Install or update requested agent skills in ~/.all-skill with Chinese metadata and dependency notes. Use when the user asks to download, install, import or update skills managed by Skill-Manager.
---

# Skill Manager 安装器

将用户请求的技能装入共享主库。根目录为 `ALL_SKILL_HOME`，未设置时为 `~/.all-skill`。保留原始 SKILL.md 和附带文件，中文说明写进数据库。

1. 首先运行 `all-skill sources --json`，对齐已有来源 ID、名称及 URL；再运行 `all-skill list --json` 参考同来源标签。命令不可用时使用根目录下 `bin/all-skill.cmd`；跨平台可用 `node --no-warnings <根目录>/bin/all-skill-cli.mjs`。
2. 下载到临时工作目录，核对仓库来源与目标技能目录。不要将 `~/.agents/skills` 当作安装位置，不留下散落副本。只下载用户请求的技能；发现搭档技能时先说明用途，未获授权不自动扩装。
3. 阅读目标 SKILL.md、脚本与同仓库相邻技能说明，区分必需搭档、可选搭档、CLI/运行时、登录配置和项目内前置产物。不得仅凭名字猜依赖。
4. 编写准确的中文 `title_zh`、`summary_zh`、`tags`，以及 `source_id`、`source_label`、`source_url`、`dep_note`。来源优先复用现有记录；GitHub 来源通常为 `github:owner/repo`。无依赖时 `dep_note` 为 `""`。
5. 将元数据写入 UTF-8 JSON 文件，然后运行：

   ```sh
   all-skill upsert --dir <downloaded-dir> --json <metadata.json>
   all-skill clean-scatter --name <id>
   ```

   JSON 示例：

   ```json
   {"title_zh":"技能中文名","summary_zh":"说明实际能力和适用场景","tags":["开发"],"source_id":"github:owner/repo","source_label":"仓库名称","source_url":"https://github.com/owner/repo","dep_note":""}
   ```

   `id` 由下载目录名决定，目录必须直接包含 SKILL.md。更新已有技能会备份旧主库；不要把另一仓库的同名技能误当成更新。
6. 默认不分配平台。只有用户明确指定平台时，先运行 `all-skill agents --json` 核对 ID，再给 upsert 增加 `--assign claude,codex` 等参数。

完成时报告入库名称、来源、依赖与实际分配结果。检查每条命令的退出码和 JSON `ok`；失败时停止后续清理并说明原因。
