# Skill-Manager 桌面端与 CLI 设计规格书

> [!IMPORTANT]
> 本规格书已严格对齐以下核心原则：
> 1. **零散目录清零**：全部数据、技能原件、CLI 与 Electron 运行缓存收口至 `%USERPROFILE%\.all-skill\`。
> 2. **零废话极简界面**：按键就是按键，介绍就是介绍，**不出现任何解释性提示小字**，空字段自动隐藏。
> 3. **原件一字不改**：中文总结、来源、标签、依赖说明统一存放在 `.all-skill/data/all-skill.db`，不篡改原版 `SKILL.md`。

---

## 1. 工程与运行时目录规范

* **源码工程目录**：`仓库根目录`
  * 技术栈：**Electron + React + TypeScript + Vite + Tailwind CSS**
  * 数据库引擎：Node 内置 `node:sqlite`（免 C++ 原生编译，与 CLI 脚本零依赖共享）
  * 进程策略：关闭窗口直接退出进程，不驻留系统托盘，不额外占后台内存
* **数据与运行收口目录**：`%USERPROFILE%\.all-skill\`

```text
%USERPROFILE%\.all-skill\
├── skills\                         # 主仓库（仅存放原版 Skill 文件夹）
│   ├── skill-manager-installer\    # 内置“安装skill”
│   ├── zread\
│   └── ...
├── data\
│   ├── all-skill.db                # SQLite 主数据库（WAL 模式）
│   ├── window-state.json           # 窗口尺寸记忆
│   └── backups\                    # 迁移前备份与冲突覆盖前快照
├── bin\
│   ├── all-skill-cli.mjs           # Node CLI 核心脚本
│   └── all-skill.cmd               # 全局命令入口（加入 User PATH）
└── cache\                          # Electron userData 强制重定位目录（禁止写入 AppData\Roaming）
```

```mermaid
flowchart LR
  UI["Electron 桌面端 (仓库根目录)"] -->|"直接读写 / fs.watch 热刷新"| DB["SQLite (data/all-skill.db)"]
  CLI["Agent 调用 all-skill.cmd"] -->|"WAL 并发写入"| DB
  CLI -->|"入库原件 / 清理 .agents 散落副本"| Repo["主仓库 (.all-skill/skills/)"]
  UI -->|"物理复制 / 哈希校验"| Repo
  Repo -->|"按勾选分配"| Agents["各 Agent 目标目录 (.claude / .codex / .gemini / .trae 等)"]
```

---

## 2. 数据库表结构设计（SQLite · 5 张表）

开启 `PRAGMA journal_mode = WAL;`，保证桌面端与 Agent 后台调用 CLI 同时读写时互不锁库。

```mermaid
erDiagram
  sources ||--o{ skills : "groups"
  skills ||--o{ assignments : "assigned_to"
  agents ||--o{ assignments : "receives"
  agents ||--o{ native_notes : "annotates"

  sources {
    TEXT id PK
    TEXT label
    TEXT url
    TEXT note
    INTEGER created_at
  }

  skills {
    TEXT id PK
    TEXT title_zh
    TEXT summary_zh
    TEXT source_id FK
    TEXT source_url
    TEXT tags_json
    TEXT dep_note
    TEXT user_note
    TEXT content_hash
    INTEGER installed_at
    INTEGER updated_at
  }

  agents {
    TEXT id PK
    TEXT name
    TEXT target_dir
    TEXT native_dirs_json
    TEXT protected_names_json
    INTEGER sort_order
  }

  assignments {
    TEXT skill_id PK
    TEXT agent_id PK
    TEXT synced_hash
    INTEGER synced_at
  }

  native_notes {
    TEXT agent_id PK
    TEXT skill_name PK
    TEXT title_zh
    TEXT tags_json
    TEXT note
  }
```

### 字段说明

* **`sources`（套件 / 下载来源表）**
  * `id`：唯一标识（如 `github:mattpocock/skills`、`local:custom`）
  * `label`：中文分组名（如 `Matt Pocock 工程套件`、`个人自建`）
  * `url`：来源仓库或页面地址
  * `note`：来源级附带说明
* **`skills`（主仓库技能元数据表）**
  * `id`：Skill 文件夹名称（主仓库内唯一）
  * `title_zh`：中文简短标题（如 `方案连环拷问`）
  * `summary_zh`：中文功能介绍（直接用于列表展示，代替晦涩英文）
  * `source_id` / `source_url`：所属套件 ID 与下载链接
  * `tags_json`：标签数组（如 `["求职", "简历"]`）
  * `dep_note`：结构化文本，醒目提示“前置搭档 Skill”与“外部 CLI / 环境依赖”
  * `user_note`：个人备注
  * `content_hash`：全目录所有文件按相对路径排序计算的聚合 SHA-256
* **`agents`（平台目录配置表）**
  * `target_dir`：可分配副本的目标目录（如 `%USERPROFILE%\.claude\skills`）
  * `native_dirs_json`：该平台的原生内置目录列表（只读展示，支持多目录）
  * `protected_names_json`：位于 `target_dir` 内的原生保护白名单（如 Claude 的 `academy-guide`、`claude-api`、`discernment-nudge`；所有以 `.` 开头的系统目录如 `.system`、`.kits` 默认全局忽略）
* **`assignments`（分配映射表）**
  * 记录某 Skill 当前分配给了哪些 Agent，以及复制当时的 `synced_hash`
* **`native_notes`（原生技能标签备注表）**
  * 为各平台自带的原生 Skill 独立记录中文标签、标题与备注，不改动任何系统内置文件

---

## 3. 界面与交互设计草图

### 极简四原则

1. **无解释性小字**：绝不出现页面副标题、区域导语、“点击此处可…”、“勾选后将…”等提示文案。
2. **按键纯粹化**：按钮仅由 `[图标 + 2~4 字动词]` 组成（如 `同步扫描`、`打开目录`、`添加平台`、`拉回主库`、`主库还原`）。
3. **空字段隐身**：`dep_note` 或 `user_note` 为空时，对应区块直接不渲染，不显示“暂无备注”。
4. **同源套件折叠**：同一 `source_id` 下有 2 个及以上 Skill 时，默认折叠为套件组头，可一键整组展开、整组开关分配，也可顶栏一键切换为平铺视图。

### 整体布局与 4 个主导航视图

左侧窄导航栏固定 4 项：`技能库` ｜ `原生技能` ｜ `同步差异` ｜ `平台目录`

#### 视图 1：`技能库`

```text
+------------+-----------------------------------------------------------------------+
|  技能库    | [ 搜索技能 / 标签 / 来源... ]  [ 全部标签 v ]  [ 分组/平铺 ] [ 同步扫描 ] |
|  原生技能  +-----------------------------------------------------------------------+
|  同步差异  | ▼ Matt Pocock 工程套件 (27)    https://github.com/mattpocock/skills   |
|  平台目录  |   整组分配: [Claude] [Codex] [AGY] [TRAE]                             |
|            | --------------------------------------------------------------------- |
|            |   grill-me · 方案连环拷问                      [开发] [方案]          |
|            |   写代码前通过高压追问逼出方案漏洞。                                   |
|            |   依赖：无                                                            |
|            |   分配: [✓ Claude] [ Codex ] [✓ AGY]               [打开目录]         |
|            | --------------------------------------------------------------------- |
|            |   implement-spec · 按规格工单落地              [开发] [流水线]        |
|            |   读取 /to-spec 与 /to-tickets 产出编写实现代码。                      |
|            |   依赖：setup-matt-pocock-skills, to-spec, to-tickets, tdd, code-review|
|            |   分配: [ Claude ] [ Codex ] [ AGY ]               [打开目录]         |
|            +-----------------------------------------------------------------------+
|            | ▶ 独立与单品 (14)                                                     |
|            |   resume-master · 简历大师                     [求职] [简历]          |
|            |   用 HTML 制作或按 JD 定制简历并导出 PDF。                             |
|            |   依赖：本机 Chrome 或 Edge（用于导出 PDF）                            |
|            |   分配: [ Claude ] [ Codex ] [✓ AGY]               [打开目录]         |
+------------+-----------------------------------------------------------------------+
```

* **点击任意技能行**：右侧滑出编辑抽屉，可修改 `中文标题`、`中文总结`、`标签`、`来源`、`依赖说明`、`个人备注`，点击 `[保存]` 入库；下方附带 `[查看 SKILL.md]` 只读预览与 `[删除]` 按钮。
* **点击 `[打开目录]`**：直接调用系统资源管理器（`explorer.exe`）定位打开 `%USERPROFILE%\.all-skill\skills\<id>`。

#### 视图 2：`原生技能`

```text
+------------+-----------------------------------------------------------------------+
|  技能库    | [ 全部 ] [ Claude Code ] [ Cursor ] [ AGY ] [ Codex ] [ TRAE ] ...    |
| *原生技能  +-----------------------------------------------------------------------+
|  同步差异  | Claude Code (3)                                                       |
|  平台目录  |   claude-api · Claude SDK 开发参考         [API] [官方]  [编辑标签] [打开目录] |
|            |   academy-guide · 官方课程推荐             [官方]       [编辑标签] [打开目录] |
|            |   discernment-nudge · 回复后追问纠偏       [交互]       [编辑标签] [打开目录] |
|            +-----------------------------------------------------------------------+
|            | Antigravity (17)                                                      |
|            |   native_swarm · 多智能体蜂群协作          [内置] [协作]  [编辑标签] [打开目录] |
|            |   codex-delegate · 委派 Codex 写代码       [插件]       [编辑标签] [打开目录] |
|            |   ...                                                                 |
+------------+-----------------------------------------------------------------------+
```

#### 视图 3：`同步差异`

```text
+------------+-----------------------------------------------------------------------+
|  技能库    |                                                        [ 重新扫描 ]   |
|  原生技能  +-----------------------------------------------------------------------+
| *同步差异  | [外部新技能]  my-new-tool · 来自 Claude Code                          |
|  平台目录  |   %USERPROFILE%\.claude\skills\my-new-tool        [打开目录] [收编入库] |
|            +-----------------------------------------------------------------------+
|            | [副本有修改]  zread · Codex 目录副本与主仓库不一致                    |
|            |   主仓库: 2026-12-01 21:00  |  外部: 2026-12-01 22:15                |
|            |                         [查看差异] [拉回主库] [主库还原] [打开目录]     |
|            +-----------------------------------------------------------------------+
|            | [散落残留]   some-skill · 位于 ~/.agents/skills                       |
|            |                         [收编并清理] [直接清理] [打开目录]             |
+------------+-----------------------------------------------------------------------+
```

#### 视图 4：`平台目录`

```text
+------------+-----------------------------------------------------------------------+
|  技能库    |                                                        [ 添加平台 ]   |
|  原生技能  +-----------------------------------------------------------------------+
|  同步差异  | Claude Code                                                           |
| *平台目录  |   分配目录: %USERPROFILE%\.claude\skills                  [打开目录] |
|            |   原生保护: academy-guide, claude-api, discernment-nudge                |
|            |                                                      [编辑] [删除]   |
|            +-----------------------------------------------------------------------+
|            | OpenAI Codex                                                          |
|            |   分配目录: %USERPROFILE%\.codex\skills                   [打开目录] |
|            |   原生目录: %USERPROFILE%\.codex\skills\.system                      |
|            |                                                      [编辑] [删除]   |
+------------+-----------------------------------------------------------------------+
```

---

## 4. 双向同步与哈希校验逻辑

| 动作 | 执行逻辑 | 对主仓库 / 外部目录的影响 |
| :--- | :--- | :--- |
| **勾选分配** | 将 `~/.all-skill/skills/<id>` 物理复制到 `target_dir/<id>`，写入 `assignments` 并记录 `synced_hash` | 外部获得独立完整副本，不改写 `SKILL.md` |
| **取消分配** | 删除 `target_dir/<id>` 副本，移除该条 `assignments` 记录 | 主仓库原件与中文备注、标签完整保留 |
| **点击 `[同步扫描]`** | 递归计算主仓库与各平台目录内每个 Skill 文件夹的全文件聚合 SHA-256（跳过 `.*` 与 `protected_names`） | 生成三类差异清单：`未入库新技能`、`外部副本已改`、`目标副本缺失` |
| **点击 `[拉回主库]`** | 备份主仓库旧版至 `data/backups/`，用外部新文件覆盖主仓库并更新 `content_hash`，同时询问/一键推送到其余已勾选平台 | 外部定制改动安全回流 |
| **点击 `[主库还原]`** | 用主仓库原件重新覆盖外部 `target_dir/<id>` | 丢弃外部意外修改，恢复一致 |
| **自动热刷新** | Electron 主进程监听 `data/all-skill.db` 变更 | CLI 入库后桌面端列表即时刷新 |

---

## 5. CLI 接口与内置“安装skill”协议

### CLI 命令设计（`all-skill.cmd`）

* `all-skill upsert --dir <path> --json <meta-file-or-string>`
  * 校验 `<path>/SKILL.md` 存在，计算聚合哈希并复制到 `~/.all-skill/skills/<id>`。
  * 将中文标题（`title_zh`）、中文功能总结（`summary_zh`）、来源（`source_id` / `source_url` / `source_label`）、标签（`tags`）、依赖说明（`dep_note`）、个人备注（`user_note`）写入或更新至 `all-skill.db`。
  * **默认策略**：不自动创建任何 `assignments` 记录（除非显式传 `--assign <agent_id>`）。
* `all-skill clean-scatter --name <skill_id>`
  * 检查并移除 `npx skills` 等安装器顺手落在 `~/.agents/skills/<skill_id>` 的散落副本，防止跨平台污染。
* `all-skill list [--json]` / `all-skill sources [--json]`
  * 供 Agent 在安装前查询已有来源分组与标签体系，自动对齐命名。

### 内置 `skill-manager-installer`（安装 Skill）工作流

该 Skill 存放在 `~/.all-skill/skills/skill-manager-installer/SKILL.md`，启用给任意 Agent 后，当你说“帮我安装 xxx skill”时，Agent 自动执行：

1. 先查 `all-skill sources --json` 获取现有来源与标签规范。
2. 从 GitHub / 本地路径下载目标 Skill 到临时目录，检查其附属脚本、CLI 要求以及同仓库关联 Skill。
3. 自动提炼中文标题、中文功能总结、推荐标签、来源信息与完整依赖说明（`dep_note`）。
4. 调用 `all-skill upsert` 入库至 `~/.all-skill/`，若通过 `npx skills` 安装则执行 `all-skill clean-scatter` 清理 `~/.agents/skills`。
5. 向你汇报入库摘要；若没有额外要求，**保持未分配状态**，由你在桌面端按需勾选平台。
