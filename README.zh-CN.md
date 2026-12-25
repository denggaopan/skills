# Skills

[English](README.md) | [简体中文](README.zh-CN.md)

适用于 Claude Code 和 Codex 的可复用技能集合。每个技能以独立目录维护，包含 `SKILL.md` 以及所需的参考资料和客户端元数据。

## 技能列表

| 技能 | 用途 | 文档 |
| --- | --- | --- |
| `fast-do` | 连续完成范围明确的开发任务，验证结果并完成已约定的交付步骤，减少确认往返 | [技能说明](skills/fast-do/SKILL.md) |
| `short-drama` 系列（12 个） | 本地短剧、漫剧创作全流程：立项、原著与对标拆解、剧本、视觉设定、分镜、提示词、媒体生成、剪辑与审查 | [技能说明](skills/short-drama/SKILL.md) |
| `fast-gen` | 借助短剧系列技能和运行中的短剧创作台，把一个点子做成 10 秒左右、带配乐的竖屏成片 | [技能说明](skills/fast-gen/SKILL.md) |

### fast-do

适合修复 bug、实现明确的功能，以及需要一次完成开发、验证和约定收尾的任务。执行流程包括：

1. 检查任务范围、仓库约定和工作区状态，保留已有修改。
2. 根据复杂度直接执行、分阶段推进，或在工具和权限允许时使用子代理协作。
3. 完成实现，并运行与改动相关的测试、检查或实际流程验证。
4. 按用户授权完成提交、合并和推送；客户端应用默认还包含打包、产物验证和发布。

客户端任务沿用项目既有的发布渠道和流程。如果只需要修改代码，可以在请求中明确写出“只改代码，不发布”。纯问答、仅排查不修复，以及要求先讨论、先计划或先评审的任务不适用此技能。

技能不依赖特定插件，实际执行遵循当前客户端的工具、权限和仓库指令。

### short-drama 系列

一组相互配合的短剧、漫剧创作技能。`short-drama` 是入口，负责建项目、全局配置、跨环节路由和本地创作台（Dashboard）；明确的单项请求由对应子技能直接处理。

| 技能 | 用途 |
| --- | --- |
| [`short-drama`](skills/short-drama/SKILL.md) | 创建或继续项目、查看进度、制作形态选型、视觉风格定调、打包导出、创作台 |
| [`short-drama-novel-analyze`](skills/short-drama-novel-analyze/SKILL.md) | 把小说、连载网文或多集散稿拆成有据可查的原著拆解 |
| [`short-drama-breakdown`](skills/short-drama-breakdown/SKILL.md) | 拆解对标成片的节奏与手法，或把成片反推成剧本与制作文档 |
| [`short-drama-develop`](skills/short-drama-develop/SKILL.md) | 把点子、梗概或改编材料整理成改编方案、导演阐述与分集大纲 |
| [`short-drama-write`](skills/short-drama-write/SKILL.md) | 编写或修订可拍摄的单集剧本，整理现成剧本为标准格式 |
| [`short-drama-assets`](skills/short-drama-assets/SKILL.md) | 从剧本拆出角色、造型、场景、道具及连戏关系，写成视觉设定 |
| [`short-drama-image-prompts`](skills/short-drama-image-prompts/SKILL.md) | 编写人物、场景、道具等图片提示词 |
| [`short-drama-storyboard`](skills/short-drama-storyboard/SKILL.md) | 把剧本和视觉设定写成带首帧提示词的分镜 |
| [`short-drama-video-prompts`](skills/short-drama-video-prompts/SKILL.md) | 把分镜和首帧写成视频提示词，也可写配乐提示词 |
| [`short-drama-produce`](skills/short-drama-produce/SKILL.md) | 在创作者明确确认后执行图片、视频、配音或配乐生成任务 |
| [`short-drama-edit`](skills/short-drama-edit/SKILL.md) | 把已生成的镜头剪成成片，处理声音、字幕与交付规格 |
| [`short-drama-review`](skills/short-drama-review/SKILL.md) | 审查各环节文档与成片，只出问题单和修改要求，不直接改稿 |

各技能之间会相互引用，建议 12 个目录一起安装。部分技能自带 Python 脚本，需要本机有 Python 3；`short-drama-produce` 调用的是付费生成接口，每次执行都需要创作者明确确认。

### fast-gen

适合把一个点子一口气做到 `final.mp4`：写文档、出角色卡、场景图、首帧和视频，再配乐剪辑。面向 10 秒左右、以单镜头为主的竖屏短视频；只写剧本、只写提示词、只剪辑或多镜头长集，请用对应的 `short-drama` 子技能。

**生成时会直接扣费，不逐次询问。** 调用本技能即视为同意在额度内消耗可灵灵感值：给了预算就按预算，没给时一条 10 秒片子合计不超过 100。想控制花费，可以在请求里写明预算或做到哪一步，例如“只生成分镜”。

使用条件：

- Windows 上的 Claude Code。脚本通过 PowerShell 查找创作台进程，说明里使用 `~/.claude/skills/` 路径和 `py -3.14`；Python 命令请按本机版本调整（3.9 以上）。
- 短剧创作台桌面应用已打开并登录，本仓库不包含该应用。
- 12 个 `short-drama` 系列技能已安装在同一技能目录。
- Node.js 22 以上、装有 NumPy 的 Python，以及 `PATH` 中可用的 `ffmpeg`、`ffprobe`。

## 安装

先克隆仓库：

```sh
git clone https://github.com/denggaopan/skills.git
cd skills
```

将 `skills/fast-do/` **整个目录**复制或链接到所用客户端支持的技能目录，保留其中的 `references/` 和 `agents/`。

| 客户端 | 项目级安装位置（相对于目标项目根目录） | 用户级安装位置 |
| --- | --- | --- |
| Claude Code | `.claude/skills/fast-do/` | `~/.claude/skills/fast-do/` |
| Codex | `.agents/skills/fast-do/` | `$CODEX_HOME/skills/fast-do/`，通常为 `~/.codex/skills/fast-do/` |

例如，在 Windows PowerShell 中安装到 Codex 用户目录（在本仓库根目录执行）：

```powershell
$codexSkillRoot = if ($env:CODEX_HOME) {
    Join-Path $env:CODEX_HOME 'skills'
} else {
    Join-Path $HOME '.codex/skills'
}
New-Item -ItemType Directory -Path $codexSkillRoot -Force | Out-Null
Copy-Item -LiteralPath './skills/fast-do' -Destination $codexSkillRoot -Recurse
```

在 macOS 或 Linux 中安装到 Codex 用户目录：

```sh
mkdir -p "${CODEX_HOME:-$HOME/.codex}/skills"
cp -R skills/fast-do "${CODEX_HOME:-$HOME/.codex}/skills/"
```

其他技能的安装方式相同，把目录名换成对应技能即可。`short-drama` 系列需要安装全部 `skills/short-drama*/` 目录，例如在 macOS 或 Linux 中安装到 Claude Code 用户目录：

```sh
mkdir -p ~/.claude/skills
cp -R skills/short-drama* ~/.claude/skills/
```

以上示例用于首次安装。安装后确认客户端已列出 `fast-do`；如已有同名技能，先检查现有内容再更新，并避免在同一客户端的发现范围内保留多份副本。本仓库的 `skills/` 是源码目录，仅克隆仓库不代表客户端已加载技能。

更多平台差异和工具适配说明见 [平台参考](skills/fast-do/references/platforms.md)。

## 使用

在客户端对话中调用，并写明任务及交付范围。

Claude Code：

```text
/fast-do 修复登录失败后按钮一直处于加载状态的问题，补充回归测试，只修改文件，不提交。
```

Codex：

```text
$fast-do 为设置页增加主题切换，验证后提交、合并并推送；客户端按项目现有流程打包和发布。
```

也可以使用“快速搞定……”或“一口气做完……”等自然语言描述任务。是否自动选择技能取决于客户端的技能发现与匹配行为。

## 目录结构

```text
skills/
    fast-do/
        SKILL.md                # 技能入口与执行流程
        agents/
            openai.yaml         # Codex 界面元数据
        references/
            platforms.md        # 平台适配、安装与 worktree 参考
    fast-gen/                   # 从一个点子到短视频成片
        SKILL.md
        assets/example/         # 单镜头成片的文档范例
        evals/
        scripts/                # 创作台调用、抽帧检查与配乐合成
    short-drama/                # 短剧创作入口：项目、路由、创作台
        SKILL.md
        agents/
        assets/                 # 创作台前端与项目模板
        references/
        scripts/                # 项目工具与创作台服务
    short-drama-*/              # 11 个子技能，结构同上（assets/、scripts/ 按需提供）
```

## 许可证

本仓库采用 [MIT License](LICENSE)。
