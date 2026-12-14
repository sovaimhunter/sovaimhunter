// 生成 GitHub 主页动画卡片：assets/profile.svg（宽版）和 assets/profile-mobile.svg（手机版）
// 用法：node scripts/build.mjs   （需要已登录的 gh 来读取主页贡献日历）
import { execSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

// Use only public repositories for the language breakdown.
const repoLangs = JSON.parse(
  execSync(
    'gh repo list sovaimhunter --source --visibility public --limit 200 --json name,primaryLanguage'
  ).toString()
)
  .filter((r) => r.name !== 'sovaimhunter') // 主页仓库本身不算
  .map((r) => r.primaryLanguage?.name)
  .filter(Boolean)
const langCount = {}
for (const l of repoLangs) langCount[l] = (langCount[l] ?? 0) + 1
const languages = Object.entries(langCount).sort((a, b) => b[1] - a[1])
const LANG_COLOR = {
  Python: '#3572A5',
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Go: '#00ADD8',
  Java: '#b07219',
  HTML: '#e34c26',
  CSS: '#663399',
  MDX: '#fcb32c',
}

const CHIP_ICON = {
  Python: ['Py', '#3572A5'],
  TypeScript: ['TS', '#3178c6'],
  React: ['⚛', '#149eca'],
  LangGraph: ['LG', '#2f6f63'],
  'Node.js': ['N', '#5fa04e'],
}

// 贡献数据：含私有仓库（主页已打开 Private contributions，和主页上显示的口径一致）
const viewer = JSON.parse(
  execSync(
    `gh api graphql -f query='{viewer{login contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount}}}}}}'`
  ).toString()
).data.viewer
if (viewer.login !== 'sovaimhunter') throw new Error('Sign in to gh as sovaimhunter before rebuilding.')
const calendar = viewer.contributionsCollection.contributionCalendar
const activity = {
  total: calendar.totalContributions,
  // 只取完整的周（7 天），最近 16 周
  weeks: calendar.weeks
    .map((wk) => wk.contributionDays.map((d) => d.contributionCount))
    .filter((wk) => wk.length === 7)
    .slice(-16),
}
const data = {
  name: 'Vale',
  site: 'wentaoqi.cn',
  headline: 'Full-stack → AI Agent & RAG',
  meta: [
    'Master of IT @ The University of Melbourne · 2027 (expected)',
    'B.Eng. CS @ Guangdong University of Technology',
  ],
  chips: ['Python', 'TypeScript', 'React', 'LangGraph', 'Node.js'],
}

const C = {
  bg: '#faf8f0',
  border: '#e8dfcc',
  panel: '#f5f0e2',
  ink: '#163c38',
  muted: '#4b6560',
  accent: '#216b60',
  chip: '#efe6d3',
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
// 粗略估算文字宽度：中日韩字符按 1em，其余按 0.58em
const textWidth = (s, size) =>
  [...s].reduce((w, ch) => w + (/[　-鿿＀-￯]/.test(ch) ? size : size * 0.53), 0)

function wrap(s, size, maxWidth) {
  const lines = []
  let line = ''
  for (const word of s.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && textWidth(next, size) > maxWidth) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

function build(W, mobile) {
  const pad = mobile ? 24 : 40
  const inner = W - pad * 2
  const out = []
  let y = 0
  let step = 0 // 入场动画依次延迟
  const enter = () => `class="in" style="animation-delay:${(step++ * 0.023).toFixed(2)}s"`

  // 名字
  y = 52
  out.push(`<text x="${pad}" y="${y}" font-size="34" font-weight="700" ${enter()}>${data.name}</text>`)
  // 右上角博客链接（整张卡片在 README 里包了一层 <a>，点击跳到博客）
  out.push(`<text x="${W - pad}" y="${y - 8}" font-size="14" text-anchor="end" fill="${C.accent}">${data.site} ↗</text>`)

  // Keep the role visible on first paint, including when animation is disabled.
  y += 30
  out.push(`<text x="${pad}" y="${y}" class="mono" font-size="16" font-weight="600" fill="${C.accent}">${esc(data.headline)}</text>`)

  // 学校与实习
  y += 14
  for (const m of data.meta) {
    for (const line of wrap(m, 13, inner)) {
      y += 21
      out.push(`<text x="${pad}" y="${y}" font-size="13" fill="${C.muted}" ${enter()}>${esc(line)}</text>`)
    }
  }

  // 技术标签：左边一个带缩写的彩色小方块
  y += 16
  let x = pad
  const chipH = 28
  for (const c of data.chips) {
    const [abbr, color] = CHIP_ICON[c] ?? [c[0], '#9ca3af']
    const w = textWidth(c, 12) + 44
    if (x + w > pad + inner) {
      x = pad
      y += chipH + 8
    }
    out.push(`<g ${enter()}><rect x="${x}" y="${y}" width="${w.toFixed(1)}" height="${chipH}" rx="7" fill="${C.chip}" stroke="${C.border}"/>
<rect x="${x + 6}" y="${y + 5}" width="18" height="18" rx="4" fill="${color}"/>
<text x="${x + 15}" y="${y + 17.5}" font-size="${abbr.length > 1 ? 8.5 : 11}" font-weight="700" text-anchor="middle" fill="#fff">${esc(abbr)}</text>
<text x="${x + 31}" y="${y + 18}" font-size="12">${esc(c)}</text></g>`)
    x += w + 8
  }
  y += chipH + 16

  // Projects are native links in the README. The banner contains only the introduction and charts.
  const gap = 16
  const pw = mobile ? inner : (inner - gap) / 2
  const ph = 116
  const panels = [languagesPanel, activityPanel]
  panels.forEach((fn, i) => {
    const col = mobile ? 0 : i % 2
    const row = mobile ? i : Math.floor(i / 2)
    const px = pad + col * (pw + gap)
    const py = y + row * (ph + gap)
    const delay = step * 0.023
    out.push(`<g ${enter()}><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="12" fill="${C.panel}" stroke="${C.border}"/>
${fn(px + 18, py, pw - 36, delay)}</g>`)
  })
  const rows = mobile ? panels.length : panels.length / 2
  y += rows * ph + (rows - 1) * gap
  const H = y + 28

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
<title id="t">${data.name} · ${esc(data.headline)}</title>
<desc id="d">${esc(data.meta.join('. '))}. Main languages in public repositories and GitHub activity.</desc>
<style>
text{font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Noto Sans CJK SC",Arial,sans-serif}text:not([fill]){fill:${C.ink}}
text.muted,tspan.muted{fill:${C.muted}}.mono{font-family:"SF Mono",Menlo,Consolas,"DejaVu Sans Mono",monospace}
text.label{font-size:10.5px;letter-spacing:1.2px;font-weight:600;fill:${C.accent}}
.in{animation:in .45s ease-out both}
@keyframes in{from{opacity:.86;transform:translateY(3px)}to{opacity:1;transform:none}}
.fade{animation:fadeIn .5s ease-out both}@keyframes fadeIn{to{opacity:1}}
.grow{transform-box:fill-box;transform-origin:left;animation:grow .7s ease-out both}
@keyframes grow{from{transform:scaleX(.8)}to{transform:scaleX(1)}}
@media (prefers-reduced-motion:reduce){.in,.grow,.fade{animation:none;opacity:1}}
</style>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="16" fill="${C.bg}" stroke="${C.border}"/>
${out.join('\n')}
</svg>
`
}

// 语言比例：分段条从左往右依次长出来，图例跟着淡入
function languagesPanel(x, y, w, delay) {
  const total = repoLangs.length
  const out = [
    `<text x="${x}" y="${y + 26}" class="label">PRIMARY LANGUAGES</text>`,
    `<text x="${x + w}" y="${y + 26}" font-size="11" text-anchor="end" fill="${C.muted}">${total} public repos</text>`,
  ]
  let bx = x
  languages.forEach(([lang, n], i) => {
    const bw = (w * n) / total
    out.push(
      `<rect x="${bx.toFixed(1)}" y="${y + 40}" width="${Math.max(bw - 3, 2).toFixed(1)}" height="10" rx="3" fill="${LANG_COLOR[lang] ?? '#9ca3af'}" class="grow" style="animation-delay:${(delay + i * 0.06).toFixed(2)}s"/>`
    )
    bx += bw
  })
  const perRow = 3
  languages.slice(0, 6).forEach(([lang, n], i) => {
    const lx = x + (i % perRow) * (w / perRow)
    const ly = y + 76 + Math.floor(i / perRow) * 22
    out.push(`<g class="fade" style="animation-delay:${(delay + i * 0.06).toFixed(2)}s">
<circle cx="${lx + 4}" cy="${ly - 4}" r="4" fill="${LANG_COLOR[lang] ?? '#9ca3af'}"/>
<text x="${lx + 13}" y="${ly}" font-size="12">${lang} <tspan font-weight="700">${n}</tspan></text></g>`)
  })
  return out.join('\n')
}

// Totals follow the profile contribution calendar. The trend uses complete weeks.
function activityPanel(x, y, w) {
  const counts = activity.weeks.map((week) => week.reduce((sum, count) => sum + count, 0))
  const peak = Math.max(1, ...counts)
  const baseline = y + 96
  const points = counts.map((count, index) => [
    x + index * w / Math.max(1, counts.length - 1),
    baseline - 31 * count / peak,
  ])
  const line = points.map(([px, py]) => `${px.toFixed(2)} ${py.toFixed(2)}`).join(' L ')
  const plot = points.length > 1 ? `
    <path d="M ${line} L ${x + w} ${baseline} H ${x} Z" fill="#d6e8da"/>
    <path d="M ${line}" fill="none" stroke="${C.accent}" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="${points.at(-1)[0]}" cy="${points.at(-1)[1]}" r="2.7" fill="#a46a21"/>` : ''
  return `<text x="${x}" y="${y + 26}" class="label">GITHUB ACTIVITY</text>
    <text x="${x + w}" y="${y + 26}" font-size="11" text-anchor="end" fill="${C.muted}">${counts.length} full weeks</text>
    <text x="${x}" y="${y + 48}" font-size="13" font-weight="600">${activity.total} contributions <tspan fill="${C.muted}" font-weight="400">· past year</tspan></text>
    <path d="M ${x} ${baseline} H ${x + w}" stroke="${C.border}"/>${plot}`
}

writeFileSync(new URL('../assets/profile.svg', import.meta.url), build(800, false))
writeFileSync(new URL('../assets/profile-mobile.svg', import.meta.url), build(420, true))
