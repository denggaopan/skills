#!/usr/bin/env node
// 抽帧看片：node review.cjs <视频> <输出目录>。生成 overview.png（每秒 2 帧全身）和 face-*.png（每秒 8 帧上半身）
const cp = require('child_process'), fs = require('fs'), path = require('path')
const [, , v, out] = process.argv
if (!v || !out) { console.error('用法：review.cjs <视频> <输出目录>'); process.exit(1) }
fs.mkdirSync(out, { recursive: true })
const probe = JSON.parse(cp.execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate:format=duration', '-of', 'json', v], { encoding: 'utf8' }))
const s = probe.streams.find((x) => x.codec_type === 'video'), d = Number(probe.format.duration)
console.log(JSON.stringify({ 秒: d, 宽: s.width, 高: s.height, 帧率: s.r_frame_rate, 有声音: probe.streams.some((x) => x.codec_type === 'audio') }))
const run = (vf, f, n) => new Promise((r, j) => cp.spawn('ffmpeg', ['-y', '-v', 'error', '-i', v, '-vf', vf, '-frames:v', String(n), path.join(out, f)], { stdio: 'inherit' }).on('exit', (c) => (c ? j(new Error('ffmpeg 失败')) : r())))
const pages = Math.max(1, Math.ceil((d * 8) / 40))
Promise.all([
  run(`fps=2,scale=300:-1,tile=7x${Math.max(1, Math.ceil((d * 2) / 7))}`, 'overview.png', 1),
  // 上半身：横向取中间八成，纵向取上半段
  run('fps=8,crop=iw*0.8:ih*0.36:iw*0.1:ih*0.11,scale=280:-1,tile=8x5', 'face-%d.png', pages)
]).then(() => console.log(fs.readdirSync(out).filter((f) => /^(overview|face-\d+)\.png$/.test(f)).join('\n')), (e) => { console.error(e.message); process.exit(1) })
