# Skills

[English](README.md) | [简体中文](README.zh-CN.md)

A collection of reusable skills for Claude Code and Codex. Each skill lives in its own directory with a `SKILL.md` file, supporting references, and client metadata.

## Available Skills

| Skill | Purpose | Documentation |
| --- | --- | --- |
| `fast-do` | Complete clearly scoped development tasks, verify results, and finish agreed delivery steps with fewer interruptions | [Skill instructions](skills/fast-do/SKILL.md) |
| `short-drama` family (12 skills) | End-to-end local workflow for short dramas and motion comics: development, source and benchmark analysis, scripts, visual design, storyboards, prompts, media generation, editing, and review | [Skill instructions](skills/short-drama/SKILL.md) |
| `fast-gen` | Turn one idea into a finished vertical short video of about 10 seconds with music, using the short-drama skills and a running Drama Studio app | [Skill instructions](skills/fast-gen/SKILL.md) |

### fast-do

Use this skill to fix bugs, implement clearly defined features, or carry a task through development, verification, and agreed delivery steps. The workflow covers:

1. Check the task scope, repository conventions, and workspace state while preserving existing changes.
2. Work directly, proceed in stages, or delegate to subagents according to task complexity and available tools and permissions.
3. Implement the change and run relevant tests, checks, or verification of the affected workflows.
4. Commit, merge, and push as authorized by the user. Client application tasks also include packaging, artifact verification, and publishing by default.

Client application tasks follow the project's existing release channels and process. For code changes only, explicitly state "only change the code; do not publish" in your request. This skill does not apply to questions, investigation without fixes, or requests to discuss, plan, or review first.

The skill requires no specific plugins and follows the current client's tools, permissions, and repository instructions.

### short-drama family

A set of cooperating skills for creating short dramas and motion comics. `short-drama` is the entry point: it creates projects, manages global configuration, routes work across stages, and serves the local dashboard. Specific requests go straight to the matching sub-skill. The skill instructions are written in Chinese.

| Skill | Purpose |
| --- | --- |
| [`short-drama`](skills/short-drama/SKILL.md) | Create or continue a project, check progress, choose a production form, set the visual look, export deliverables, open the dashboard |
| [`short-drama-novel-analyze`](skills/short-drama-novel-analyze/SKILL.md) | Break a novel, web serial, or loose multi-episode draft into a traceable source analysis |
| [`short-drama-breakdown`](skills/short-drama-breakdown/SKILL.md) | Analyze the pacing and techniques of a benchmark title, or reverse a finished video into a script and production documents |
| [`short-drama-develop`](skills/short-drama-develop/SKILL.md) | Turn an idea, synopsis, or adaptation material into an adaptation plan, director's statement, and episode outline |
| [`short-drama-write`](skills/short-drama-write/SKILL.md) | Write or revise a shootable episode script, or normalize an existing script |
| [`short-drama-assets`](skills/short-drama-assets/SKILL.md) | Extract characters, looks, locations, props, and continuity from a script into visual design notes |
| [`short-drama-image-prompts`](skills/short-drama-image-prompts/SKILL.md) | Write image prompts for characters, locations, and props |
| [`short-drama-storyboard`](skills/short-drama-storyboard/SKILL.md) | Turn a script and visual design into a storyboard with first-frame prompts |
| [`short-drama-video-prompts`](skills/short-drama-video-prompts/SKILL.md) | Turn storyboards and first frames into video prompts, and optionally music prompts |
| [`short-drama-produce`](skills/short-drama-produce/SKILL.md) | Run image, video, voice, or music generation jobs after explicit confirmation from the creator |
| [`short-drama-edit`](skills/short-drama-edit/SKILL.md) | Cut generated shots into a finished episode, including sound, subtitles, and delivery specs |
| [`short-drama-review`](skills/short-drama-review/SKILL.md) | Review documents and finished cuts at any stage; reports issues and required changes without editing the originals |

The skills reference each other, so install all 12 directories together. Some include Python scripts and need Python 3 on the machine. `short-drama-produce` calls paid generation APIs and requires explicit confirmation from the creator for every run.

### fast-gen

Use this skill to take a single idea to `final.mp4` in one pass: documents, character sheet, location image, first frame, video, music, and final edit. It targets vertical videos of about 10 seconds, usually a single shot. For scripts only, prompts only, editing only, or longer multi-shot episodes, use the matching `short-drama` sub-skill. The skill instructions are written in Chinese.

**It spends paid credits without asking for each generation.** Invoking the skill counts as consent to spend Kling credits within a limit: your stated budget, or by default 100 credits in total for a 10-second video. To limit spending, state a budget or a stopping point in your request, such as "storyboard only".

Requirements:

- Claude Code on Windows. The scripts locate the app through PowerShell, and the instructions use `~/.claude/skills/` paths and `py -3.14`; adjust the Python command to your installed version (3.9 or later).
- The Drama Studio desktop app, running and signed in. It is not included in this repository.
- All 12 `short-drama` skills, installed in the same skills directory.
- Node.js 22 or later, Python with NumPy, and `ffmpeg`/`ffprobe` on `PATH`.

## Installation

Clone the repository:

```sh
git clone https://github.com/denggaopan/skills.git
cd skills
```

Copy or link the **entire `skills/fast-do/` directory** into a skill location supported by your client, including `references/` and `agents/`.

| Client | Project installation (relative to the target project root) | User installation |
| --- | --- | --- |
| Claude Code | `.claude/skills/fast-do/` | `~/.claude/skills/fast-do/` |
| Codex | `.agents/skills/fast-do/` | `$CODEX_HOME/skills/fast-do/`, normally `~/.codex/skills/fast-do/` |

For example, install for the current Codex user with Windows PowerShell (run from this repository's root):

```powershell
$codexSkillRoot = if ($env:CODEX_HOME) {
    Join-Path $env:CODEX_HOME 'skills'
} else {
    Join-Path $HOME '.codex/skills'
}
New-Item -ItemType Directory -Path $codexSkillRoot -Force | Out-Null
Copy-Item -LiteralPath './skills/fast-do' -Destination $codexSkillRoot -Recurse
```

To install for the current Codex user on macOS or Linux:

```sh
mkdir -p "${CODEX_HOME:-$HOME/.codex}/skills"
cp -R skills/fast-do "${CODEX_HOME:-$HOME/.codex}/skills/"
```

Other skills install the same way; substitute the directory name. The `short-drama` family needs every `skills/short-drama*/` directory. For example, to install for the current Claude Code user on macOS or Linux:

```sh
mkdir -p ~/.claude/skills
cp -R skills/short-drama* ~/.claude/skills/
```

These examples are for a first installation. After installing, confirm that your client lists `fast-do`. If a skill with the same name already exists, inspect it before updating, and avoid multiple copies within the same client's discovery scope. This repository's `skills/` directory contains the source; cloning the repository alone does not load the skill into your client.

See the [platform reference](skills/fast-do/references/platforms.md) for more details on platform differences and tool compatibility.

## Usage

Invoke the skill in your client conversation and specify the task and delivery scope.

Claude Code:

```text
/fast-do Fix the login button staying in its loading state after a failed sign-in. Add a regression test. Only modify files; do not commit.
```

Codex:

```text
$fast-do Add theme switching to the settings page. Verify, commit, merge, and push the changes, then package and publish the client using the project's existing process.
```

You can also describe the task in natural language, such as "fast do ..." or "complete this task in one go ...". Automatic skill selection depends on your client's skill discovery and matching behavior.

## Directory Structure

```text
skills/
    fast-do/
        SKILL.md                # Skill entry point and workflow
        agents/
            openai.yaml         # Codex UI metadata
        references/
            platforms.md        # Platform, installation, and worktree reference
    fast-gen/                   # One idea to a finished short video
        SKILL.md
        assets/example/         # Sample documents for a single-shot episode
        evals/
        scripts/                # App control, frame review, and music synthesis
    short-drama/                # Short-drama entry point: projects, routing, dashboard
        SKILL.md
        agents/
        assets/                 # Dashboard frontend and project template
        references/
        scripts/                # Project tooling and dashboard server
    short-drama-*/              # 11 sub-skills with the same layout (assets/ and scripts/ where needed)
```

## License

This repository is licensed under the [MIT License](LICENSE).
