// 自动更新 README 里的开源贡献列表：别人仓库里我提的、已合并的 PR 和全部 Issue
// 用法：node scripts/oss.mjs   （可选环境变量 GITHUB_TOKEN，避免匿名限流）
import { readFileSync, writeFileSync } from 'node:fs'

const USER = 'sovaimhunter'
// 不想展示的条目，写成 "owner/repo#编号"
const EXCLUDE = new Set(['biliup/biliup#875', 'biliup/biliup#876'])

const START = '<!-- OSS:START -->'
const END = '<!-- OSS:END -->'

async function search(q) {
  const url = `https://api.github.com/search/issues?per_page=100&q=${encodeURIComponent(q)}`
  const headers = { Accept: 'application/vnd.github+json' }
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  const res = await fetch(url, { headers })
  if (!res.ok) throw new Error(`GitHub search failed: ${res.status} ${await res.text()}`)
  return (await res.json()).items
}

const toItem = (it) => {
  const repo = it.repository_url.split('/repos/')[1]
  return {
    key: `${repo}#${it.number}`,
    repo,
    number: it.number,
    title: it.title,
    url: it.html_url,
    state: it.state,
    date: (it.pull_request?.merged_at ?? it.created_at).slice(0, 10),
  }
}

const [prs, issues] = await Promise.all([
  search(`author:${USER} -user:${USER} is:pr is:merged`),
  search(`author:${USER} -user:${USER} is:issue`),
])
const keep = (list) =>
  list.map(toItem).filter((i) => !EXCLUDE.has(i.key)).sort((a, b) => b.date.localeCompare(a.date))

const esc = (s) => s.replace(/[[\]|<>]/g, (c) => `\\${c}`)
const line = (i, label) =>
  `- ${label} · [${i.repo}#${i.number}](${i.url}) — ${esc(i.title)} <sub>${i.date}</sub>`
const lines = [
  ...keep(prs).map((i) => line(i, '**Merged PR**')),
  ...keep(issues).map((i) => line(i, i.state === 'open' ? 'Issue (open)' : 'Issue')),
]

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
const s = readme.indexOf(START)
const e = readme.indexOf(END)
if (s === -1 || e === -1) throw new Error('README is missing the OSS markers.')
const next = `${readme.slice(0, s + START.length)}\n${lines.join('\n')}\n${readme.slice(e)}`
if (next !== readme) {
  writeFileSync(new URL('../README.md', import.meta.url), next)
  console.log(`Updated README with ${lines.length} items.`)
} else console.log('README already up to date.')
