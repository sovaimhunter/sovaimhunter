// 生成 GitHub 主页动画卡片：assets/profile.svg（宽版）和 assets/profile-mobile.svg（手机版）
// 用法：node scripts/build.mjs   （需要已登录的 gh，用来取 orca 的星数）
import { execSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const starsRaw = Number(execSync('gh api repos/stablyai/orca --jq .stargazers_count').toString())
const stars = `${Math.floor(starsRaw / 1000)}k`

// 语言比例：按自己的（非 fork）仓库主语言计数，含私有仓库，卡片上写明口径
const repoLangs = JSON.parse(
  execSync(
    'gh repo list sovaimhunter --source --limit 200 --json name,primaryLanguage'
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
  Milvus: ['Mv', '#0ea5e9'],
  'Node.js': ['N', '#5fa04e'],
}

// 贡献数据：含私有仓库（主页已打开 Private contributions，和主页上显示的口径一致）
const calendar = JSON.parse(
  execSync(
    `gh api graphql -f query='{viewer{contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount}}}}}}'`
  ).toString()
).data.viewer.contributionsCollection.contributionCalendar
const allDays = calendar.weeks.flatMap((wk) => wk.contributionDays.map((d) => d.contributionCount))
const activity = {
  total: calendar.totalContributions,
  activeDays: allDays.filter((c) => c > 0).length,
  // 只取完整的周（7 天），最近 16 周
  weeks: calendar.weeks
    .map((wk) => wk.contributionDays.map((d) => d.contributionCount))
    .filter((wk) => wk.length === 7)
    .slice(-16),
}
const heat = (c) =>
  c === 0 ? '#ebe2cf' : c < 3 ? '#f5c77e' : c < 6 ? '#e9a23b' : c < 12 ? '#c97a12' : '#92520b'

const data = {
  name: 'Vale',
  headline: 'Full-stack → AI Agent & RAG',
  meta: [
    'Master of IT @ The University of Melbourne · 2027 (expected)',
    'ex-Full-stack Intern @ 龙腾科技 · React · Node.js · MongoDB',
  ],
  chips: ['Python', 'TypeScript', 'React', 'LangGraph', 'Milvus', 'Node.js'],
  pr: {
    repo: 'stablyai/orca',
    stars,
    number: '#62672',
    title:
      'fix(network): treat the IPv6 range 2001:2::/48 as non-public so MCP sign-in works under TUN Fake-IP',
  },
  project: {
    name: 'InferAgent · 玄鉴',
    desc: 'Reading agent for a long web novel: agent-written wiki, cited Q&A, reasoning evals.',
    stats: [
      ['1,665', 'chapters'],
      ['42,666', 'notes'],
      ['50', 'bios'],
    ],
  },
}

const C = {
  bg: '#fbf8f1',
  border: '#e8dfcc',
  panel: '#f4eee1',
  ink: '#1f2a37',
  muted: '#6b7280',
  accent: '#b45309',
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
  const enter = () => `class="in" style="animation-delay:${(0.25 + step++ * 0.12).toFixed(2)}s"`

  // 名字
  y = 58
  out.push(`<text x="${pad}" y="${y}" font-size="34" font-weight="700" ${enter()}>${data.name}</text>`)

  // 打字机效果的定位语：用裁剪矩形逐字露出，光标跟着走，12 秒一轮
  y += 36
  const mono = 17
  const cw = mono * 0.6
  const n = [...data.headline].length
  const typeEnd = n * 0.09
  const T = 12
  const times = []
  const widths = []
  for (let i = 0; i <= n; i++) {
    times.push((0.6 + i * 0.09) / T)
    widths.push(i * cw)
  }
  times.push((T - 1.2) / T, (T - 0.6) / T)
  widths.push(n * cw, 0)
  const kt = ['0', ...times.map((t) => t.toFixed(4))].join(';')
  const vals = ['0', ...widths.map((w) => w.toFixed(1))].join(';')
  const xs = ['0', ...widths.map((w) => (pad + w + 2).toFixed(1))].join(';')
  out.push(`<clipPath id="type"><rect x="${pad}" y="${y - mono}" height="${mono + 6}" width="0">
<animate attributeName="width" dur="${T}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${kt}" values="${vals}"/></rect></clipPath>`)
  out.push(
    `<text x="${pad}" y="${y}" class="mono" font-size="${mono}" fill="${C.accent}" textLength="${(n * cw).toFixed(1)}" clip-path="url(#type)">${esc(data.headline)}</text>`
  )
  out.push(`<rect y="${y - mono + 2}" width="2" height="${mono + 2}" fill="${C.accent}" class="cursor" x="${pad}">
<animate attributeName="x" dur="${T}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${kt}" values="${xs.replace(/^0;/, `${pad};`)}"/></rect>`)
  void typeEnd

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
  y += chipH + 20

  // 四张面板，宽版两两并排，手机版上下排：语言比例、近期活跃、开源贡献、在做的项目
  const gap = 16
  const pw = mobile ? inner : (inner - gap) / 2
  const ph = 128
  const panels = [languagesPanel, activityPanel, prPanel, projectPanel]
  panels.forEach((fn, i) => {
    const col = mobile ? 0 : i % 2
    const row = mobile ? i : Math.floor(i / 2)
    const px = pad + col * (pw + gap)
    const py = y + row * (ph + gap)
    const delay = 0.25 + step * 0.12
    out.push(`<g ${enter()}><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="12" fill="${C.panel}" stroke="${C.border}"/>
${fn(px + 18, py, pw - 36, delay + 0.3)}</g>`)
  })
  const rows = mobile ? panels.length : panels.length / 2
  y += rows * ph + (rows - 1) * gap
  const H = y + 28

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
<title id="t">${data.name} · ${esc(data.headline)}</title>
<desc id="d">${esc(data.meta.join('. '))}. Merged PR ${data.pr.number} to ${data.pr.repo}. Building ${esc(data.project.name)}.</desc>
<style>
text{font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Noto Sans CJK SC",Arial,sans-serif}text:not([fill]){fill:${C.ink}}
text.muted,tspan.muted{fill:${C.muted}}.mono{font-family:"SF Mono",Menlo,Consolas,"DejaVu Sans Mono",monospace}
text.label{font-size:10.5px;letter-spacing:1.2px;font-weight:600;fill:${C.accent}}
.in{opacity:0;animation:in .6s ease-out both}
@keyframes in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.fade{opacity:0;animation:fadeIn .5s ease-out both}@keyframes fadeIn{to{opacity:1}}
.pop{transform-box:fill-box;transform-origin:center;animation:pop .35s ease-out both}
@keyframes pop{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:none}}
.grow{transform-box:fill-box;transform-origin:left;animation:grow .7s ease-out both}
@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.cursor{animation:blink 1s steps(1) infinite}@keyframes blink{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){.in,.grow,.fade,.pop,.cursor{animation:none;opacity:1}}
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
    `<text x="${x + w}" y="${y + 26}" font-size="11" text-anchor="end" fill="${C.muted}">${total} repos · incl. private</text>`,
  ]
  let bx = x
  languages.forEach(([lang, n], i) => {
    const bw = (w * n) / total
    out.push(
      `<rect x="${bx.toFixed(1)}" y="${y + 40}" width="${Math.max(bw - 3, 2).toFixed(1)}" height="10" rx="3" fill="${LANG_COLOR[lang] ?? '#9ca3af'}" class="grow" style="animation-delay:${(delay + i * 0.15).toFixed(2)}s"/>`
    )
    bx += bw
  })
  const perRow = 3
  languages.forEach(([lang, n], i) => {
    const lx = x + (i % perRow) * (w / perRow)
    const ly = y + 76 + Math.floor(i / perRow) * 22
    out.push(`<g class="fade" style="animation-delay:${(delay + 0.4 + i * 0.1).toFixed(2)}s">
<circle cx="${lx + 4}" cy="${ly - 4}" r="4" fill="${LANG_COLOR[lang] ?? '#9ca3af'}"/>
<text x="${lx + 13}" y="${ly}" font-size="12">${lang} <tspan font-weight="700">${n}</tspan></text></g>`)
  })
  return out.join('\n')
}

// 近期活跃：左边两个数字，右边最近 16 周的小热力图，格子按列从左往右亮起
function activityPanel(x, y, w, delay) {
  const cell = 9
  const g = 3
  const gridW = activity.weeks.length * (cell + g) - g
  const gx = x + w - gridW
  const gy = y + 36
  const out = [
    `<text x="${x}" y="${y + 26}" class="label">ACTIVITY</text>`,
    `<text x="${x}" y="${y + 66}" font-size="24" font-weight="700">${activity.total}</text>`,
    `<text x="${x}" y="${y + 82}" font-size="11" fill="${C.muted}">contributions / year</text>`,
    `<text x="${x}" y="${y + 108}" font-size="16" font-weight="700">${activity.activeDays}<tspan font-size="11" font-weight="400" fill="${C.muted}"> active days</tspan></text>`,
    `<text x="${gx + gridW}" y="${y + 26}" font-size="11" text-anchor="end" fill="${C.muted}">last 16 weeks</text>`,
  ]
  activity.weeks.forEach((week, col) => {
    week.forEach((count, row) => {
      out.push(
        `<rect x="${gx + col * (cell + g)}" y="${gy + row * (cell + g)}" width="${cell}" height="${cell}" rx="2" fill="${heat(count)}" class="pop" style="animation-delay:${(delay + col * 0.06).toFixed(2)}s"/>`
      )
    })
  })
  return out.join('\n')
}

function prPanel(x, y, w) {
  const p = data.pr
  const lines = wrap(p.title, 12, w).slice(0, 3)
  return [
    `<text x="${x}" y="${y + 26}" class="label">OPEN SOURCE · MERGED</text>`,
    `<text x="${x}" y="${y + 50}" font-size="16" font-weight="700">${p.repo}</text>`,
    `<text x="${x + w}" y="${y + 50}" font-size="13" text-anchor="end" class="muted">★ ${p.stars}  ${p.number}</text>`,
    ...lines.map(
      (l, i) => `<text x="${x}" y="${y + 74 + i * 17}" font-size="12" class="muted">${esc(l)}</text>`
    ),
  ].join('\n')
}

function projectPanel(x, y, w) {
  const p = data.project
  const desc = wrap(p.desc, 12, w).slice(0, 2)
  const sw = w / p.stats.length
  return [
    `<text x="${x}" y="${y + 26}" class="label">BUILDING · LIVE DEMO</text>`,
    `<text x="${x}" y="${y + 50}" font-size="16" font-weight="700">${esc(p.name)}</text>`,
    ...desc.map(
      (l, i) => `<text x="${x}" y="${y + 70 + i * 16}" font-size="12" class="muted">${esc(l)}</text>`
    ),
    ...p.stats.map(
      ([num, unit], i) =>
        `<text x="${x + i * sw}" y="${y + 114}" font-size="17" font-weight="700">${num}<tspan font-size="11" font-weight="400" class="muted"> ${unit}</tspan></text>`
    ),
  ].join('\n')
}

const root = new URL('..', import.meta.url).pathname
writeFileSync(`${root}assets/profile.svg`, build(800, false))
writeFileSync(`${root}assets/profile-mobile.svg`, build(420, true))
console.log('ok, orca stars', starsRaw)
