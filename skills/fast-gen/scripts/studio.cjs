#!/usr/bin/env node
// 通过正在运行的短剧创作台出图、出视频。只有 submit 会扣灵感值。用法见 SKILL.md。
const fs = require('fs'), path = require('path'), cp = require('child_process')
const J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), PORT = 9229
const args = process.argv.slice(2), cmd = args.shift(), o = {}
for (let i = 0; i < args.length; i += 2) {
  if (!args[i].startsWith('--') || args[i + 1] === undefined) die('参数要成对写成 --名称 值：' + args[i])
  o[args[i].slice(2)] = args[i + 1]
}
let live = false // 连上之后出错要抛出，让 finally 关掉调试口
function die(m) { if (live) throw new Error(m); console.error('失败：' + m); process.exit(1) }
const need = (...k) => k.map((x) => o[x] ?? die('缺少 --' + x))
const digits = /^\d+$/

/** 创作台主进程：开发版是仓库里的 electron，安装版是 DramaStudio.exe */
function findPid() {
  if (o.pid) return digits.test(o.pid) ? Number(o.pid) : die('--pid 要是数字')
  const ps = "Get-CimInstance Win32_Process | Where-Object { ($_.Name -eq 'electron.exe' -or $_.Name -eq 'DramaStudio.exe') -and $_.CommandLine -notlike '*--type=*' -and $_.ExecutablePath -match 'drama-?studio' } | ForEach-Object { $_.ProcessId }"
  const ids = cp.execFileSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8' }).split(/\s+/).filter((x) => digits.test(x))
  if (!ids.length) die('短剧创作台没有运行，先打开它')
  if (ids.length > 1) die('开着多个创作台：' + ids.join('、') + '，用 --pid 指定')
  return Number(ids[0])
}

/** 临时打开主进程调试口，用完一定关上；先核对进程号，避免连到别的 Node 程序 */
async function connect(pid) {
  const get = async () => { try { return (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json())[0] } catch { return null } }
  let t = await get()
  if (!t) { process._debugProcess(pid); for (let i = 0; i < 24 && !t; i++) { await sleep(250); t = await get() } }
  if (!t) throw new Error('连不上创作台')
  const ws = new WebSocket(t.webSocketDebuggerUrl), wait = new Map(); let n = 0
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('调试口拒绝连接')) })
  ws.onmessage = (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d); wait.delete(d.id) }
  const main = async (e) => {
    const d = await new Promise((r) => { const id = ++n; wait.set(id, r); ws.send(J({ id, method: 'Runtime.evaluate', params: { expression: e, awaitPromise: true, returnByValue: true } })) })
    const x = d.result?.exceptionDetails
    if (x) throw new Error(x.exception?.description ?? x.text)
    return d.result.result.value
  }
  if ((await main('process.pid')) !== pid) { ws.close(); throw new Error(`调试口 ${PORT} 被别的程序占用`) }
  return {
    api: async (body) => {
      const r = await main(`process.getBuiltinModule('module').createRequire(process.cwd()+'/x.js')('electron').BrowserWindow.getAllWindows()[0].webContents.executeJavaScript(${J(`(async()=>{try{return {ok:await(async()=>{${body}})()}}catch(e){return {err:String(e.message||e)}}})()`)})`)
      if (r.err) throw new Error(r.err)
      return r.ok
    },
    close: async () => {
      await main("(()=>{const i=process.getBuiltinModule('inspector');setTimeout(()=>i.close(),300);return 1})()").catch(() => {})
      ws.close()
    }
  }
}

const brief = (p) => {
  const i = p.items[0]
  return { planId: p.planId, 通道: p.channel, 数量: p.count, 分辨率: p.resolution, 余额: p.credits?.remaining ?? null, 上次同类实扣: i.lastCredits ?? null, 工具: i.tool, 模型: i.model, 秒数: i.seconds, 首帧: i.firstFrame, 参考图: i.refs.map((x) => `${x.name}：${x.file ?? '无'}`), 拦截: i.blocked, 提醒: p.warnings, 提示词: i.prompt }
}

/** 图片提示词某一条里 “> ” 引用块的正文 */
function promptOf(dir, ep, img) {
  const md = fs.readFileSync(path.join(dir, 'episodes', ep, 'image-prompts.md'), 'utf8').replace(/\r\n/g, '\n')
  const sec = md.split(/^(?=## )/m).find((s) => s.startsWith(`## ${img} `) || s.startsWith(`## ${img}\n`))
  if (!sec) die('图片提示词里没有 ' + img)
  return sec.split('\n').filter((l) => l.startsWith('>')).map((l) => l.replace(/^>\s?/, '')).join('\n')
}

const scopeOf = (dir, ep, s) => (s === 'sandbox' ? { type: 'sandbox', dir, episode: ep } : { type: 'episode', dir, episode: ep })

async function waitFor(a, dir, ep, scope, planId) {
  const limit = Date.now() + Number(o.timeout ?? 540) * 1000
  for (let miss = 0; Date.now() < limit; await sleep(4000)) {
    // 只认这次计划的任务：同一条目可能有更早的完成记录
    const t = (await a.api(`return (await window.api.kling.recordIn(${J(scopeOf(dir, ep, scope))})).tasks.filter(t=>t.planId===${J(planId)}).map(t=>({status:t.status,error:t.error,files:t.files,creditsUsed:t.creditsUsed??null}))`)).at(-1)
    if (!t) { if (++miss > 15) throw new Error('一分钟内没看到这次的任务，先在创作台核对，别重复提交'); continue }
    if (['done', 'failed', 'unknown'].includes(t.status)) {
      const c = await a.api('return await window.api.kling.mcpCredits()').catch(() => null)
      console.log(J({ ...t, 余额: c?.remaining ?? null }, null, 1))
      if (t.status !== 'done') process.exitCode = 1
      return
    }
  }
  throw new Error(`还没完成，任务仍在进行。用 wait --plan ${planId} 继续等，别重复提交`)
}

const CMDS = {
  async status(a) {
    const s = await a.api('return {通道与登录:await window.api.kling.mcpStatus(),项目根:await window.api.creation.root()}')
    console.log(J(s, null, 1))
  },
  // 普通条目：image / firstFrame / video
  async plan(a) {
    const [dir, ep, kind, item] = need('project', 'episode', 'kind', 'item')
    const p = await a.api(`return await window.api.kling.plan(${J({ dir, episode: ep, kind, itemIds: [item], count: 1, ...(kind === 'video' ? { resolution: o.resolution ?? '720p' } : {}) })})`)
    console.log(J(brief(p), null, 1))
  },
  // 带参考图的角色卡（“图片提示词”页的设定图不能挂参考图，所以走画布试图）
  async 'plan-card'(a) {
    const [dir, ep, img, ref] = need('project', 'episode', 'item', 'ref')
    const rec = await a.api(`return (await window.api.kling.recordIn(${J(scopeOf(dir, ep, 'sandbox'))})).tasks.map(t=>t.itemId)`)
    const id = 'TRY-' + (Math.max(100, ...rec.map((x) => Number(/^TRY-(\d+)$/.exec(x)?.[1] ?? 0))) + 1)
    const p = await a.api(`return await window.api.canvas.planTry(${J(dir)},${J(ep)},${J({ id, prompt: promptOf(dir, ep, img), refs: ref.split(','), aspectRatio: o.aspect ?? '16:9', count: 1 })})`)
    console.log(J({ 试图编号: id, 挂载: ref, ...brief(p) }, null, 1))
  },
  // 唯一会扣费的命令
  async submit(a) {
    const [dir, ep, plan, max] = need('project', 'episode', 'plan', 'max-credits')
    if (!(Number(max) > 0)) die('--max-credits 要是正数')
    const c = await a.api('return await window.api.kling.mcpCredits()')
    if (c.remaining < Number(max)) throw new Error(`余额 ${c.remaining} 低于预估 ${max}，没有提交`)
    await a.api(`await window.api.kling.submit(${J(plan)});return 1`)
    console.log('已提交，提交前余额 ' + c.remaining)
    await waitFor(a, dir, ep, o.scope ?? 'episode', plan)
  },
  async wait(a) {
    const [dir, ep, plan] = need('project', 'episode', 'plan')
    await waitFor(a, dir, ep, o.scope ?? 'episode', plan)
  },
  // 定稿：条目可以是 IMG-… 或 SHOT-…
  async final(a) {
    const [dir, ep, item, file] = need('project', 'episode', 'item', 'file')
    await a.api(`await window.api.kling.setFinal(${J(dir)},${J(ep)},${J(item)},${J(file)});return 1`)
    console.log('已定稿 ' + item + ' → ' + file)
  },
  // 收进设定：先定稿，再收。人物收为角色卡，场景和道具收为设定图
  async collect(a) {
    const [dir, ep, item, kind, name] = need('project', 'episode', 'item', 'kind', 'name')
    if (!['person', 'place', 'prop'].includes(kind)) die('--kind 只能是 person、place、prop')
    const state = o.state ?? '默认'
    const f = JSON.parse(fs.existsSync(path.join(dir, 'bible/assets.json')) ? fs.readFileSync(path.join(dir, 'bible/assets.json'), 'utf8') : '{"assets":[]}')
    const s = f.assets.find((x) => x.kind === kind && x.name === name)?.states?.[state]
    if (s?.card || s?.sheet) throw new Error(`设定里「${name}·${state}」已有定稿图，换图请在创作台里选`)
    await a.api(`return await window.api.assets.collect(${J(dir)},[${J({ imgId: item, episode: ep, kind, name, state, as: kind === 'person' ? 'card' : 'sheet' })}])`)
    console.log(`已收进设定：${name}·${state}`)
  }
}

;(async () => {
  if (!CMDS[cmd]) die('命令：' + Object.keys(CMDS).join('、'))
  if (o.project) o.project = path.resolve(o.project)
  const a = await connect(findPid()).catch((e) => die(e.message))
  live = true
  try { await CMDS[cmd](a) } catch (e) { console.error('失败：' + e.message); process.exitCode = 1 } finally { await a.close() }
})()
