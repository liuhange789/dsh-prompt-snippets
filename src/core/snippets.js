import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

export const STORE_REL = path.join('.dsh', 'prompt-snippets', 'snippets.json')

export const DEFAULT_SNIPPETS = [
  { id: 'summarize-table', title: '表格总结', category: 'summary', tags: ['table', '总结'], body: '请把以下内容总结成一张表格，列为：要点｜依据｜备注。只保留关键信息，不要编造。\n\n{{content}}' },
  { id: 'translate-zh-en', title: '中英互译', category: 'translate', tags: ['translate', '翻译'], body: '请把下面的内容翻译成{{target}}，保持原文格式与术语一致，只输出译文：\n\n{{content}}' },
  { id: 'code-review', title: '代码审查', category: 'code', tags: ['review', '代码'], body: '请审查下面的代码，按严重级别列出问题（正确性 / 安全 / 性能 / 可读性），每条给出 file:line 与修改建议：\n\n```\n{{code}}\n```' },
  { id: 'weekly-report', title: '周报生成', category: 'work', tags: ['weekly', '周报'], body: '请根据以下工作记录生成周报，结构为：本周完成｜关键数据｜风险与阻塞｜下周计划。语言简洁：\n\n{{content}}' },
  { id: 'meeting-notes', title: '会议纪要', category: 'work', tags: ['meeting', '纪要'], body: '请把下面的会议记录整理成纪要：结论｜待办（负责人 / 截止时间）｜待定问题：\n\n{{content}}' },
  { id: 'extract-json', title: '抽取 JSON', category: 'data', tags: ['json', '抽取'], body: '请从下面的文本中抽取字段，只输出合法 JSON，不要解释。字段：{{fields}}\n\n{{content}}' },
  { id: 'polish', title: '文字润色', category: 'writing', tags: ['polish', '润色'], body: '请润色下面的文字，保持原意，去掉口语和重复，语气正式：\n\n{{content}}' },
  { id: 'proofread', title: '校对纠错', category: 'writing', tags: ['proofread', '校对'], body: '请校对下面的文字，只列出错误与修改（原文 → 修改），不要重写全文：\n\n{{content}}' },
  { id: 'explain-simple', title: '通俗解释', category: 'learning', tags: ['explain', '解释'], body: '请用 10 岁能听懂的话解释下面的概念，给一个生活类比和一个例子：\n\n{{content}}' },
  { id: 'commit-message', title: '提交信息', category: 'code', tags: ['git', 'commit'], body: '请根据下面的改动生成一条 Conventional Commits 风格的提交信息（英文，≤72 字符），并给出一段正文说明：\n\n{{diff}}' },
]

export function storePath(workspace) {
  return path.join(workspace, STORE_REL)
}

export async function loadStore(workspace) {
  try {
    const raw = await readFile(storePath(workspace), 'utf8')
    const parsed = JSON.parse(raw)
    return { snippets: Array.isArray(parsed.snippets) ? parsed.snippets : [], builtinsSeeded: Boolean(parsed.builtinsSeeded) }
  } catch {
    return { snippets: [], builtinsSeeded: false }
  }
}

export async function saveStore(workspace, store) {
  const file = storePath(workspace)
  await mkdir(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.tmp`
  await writeFile(tmp, `${JSON.stringify(store, null, 2)}\n`, 'utf8')
  await rename(tmp, file)
  return store
}

/** Seed built-in templates once; returns how many were added. */
export function seedDefaults(store) {
  const ids = new Set(store.snippets.map((s) => s.id))
  let added = 0
  for (const item of DEFAULT_SNIPPETS) {
    if (!ids.has(item.id)) {
      store.snippets.push({ ...item, builtin: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      added += 1
    }
  }
  store.builtinsSeeded = true
  return added
}

export function slugId(title) {
  const base = String(title ?? '').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32)
  return base || `snippet-${Date.now().toString(36)}`
}

/** Find by exact id, else unique id prefix. */
export function findSnippet(store, id) {
  const key = String(id ?? '').trim()
  if (!key) return null
  const exact = store.snippets.find((s) => s.id === key)
  if (exact) return exact
  const hits = store.snippets.filter((s) => s.id.startsWith(key))
  return hits.length === 1 ? hits[0] : null
}

export function upsertSnippet(store, data) {
  const now = new Date().toISOString()
  const title = String(data.title ?? '').trim()
  const body = String(data.body ?? '').trim()
  if (!title) throw new Error('title is required')
  if (!body) throw new Error('body is required')
  const existing = data.id ? store.snippets.find((s) => s.id === data.id) : null
  if (existing) {
    existing.title = title
    existing.body = body
    if (data.category !== undefined) existing.category = String(data.category || 'custom')
    if (Array.isArray(data.tags)) existing.tags = data.tags.map(String)
    existing.updatedAt = now
    return existing
  }
  let id = String(data.id ?? '').trim() || slugId(title)
  while (store.snippets.some((s) => s.id === id)) id = `${id}-2`
  const snippet = {
    id,
    title,
    body,
    category: String(data.category || 'custom'),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    createdAt: now,
    updatedAt: now,
  }
  store.snippets.push(snippet)
  return snippet
}

export function deleteSnippet(store, id) {
  const snippet = findSnippet(store, id)
  if (!snippet) return false
  store.snippets = store.snippets.filter((s) => s !== snippet)
  return true
}

/** Placeholders are {{name}}; returns unique names in order. */
export function placeholders(body) {
  const names = []
  for (const m of String(body ?? '').matchAll(/\{\{\s*([\w\u4e00-\u9fa5.-]+)\s*\}\}/g)) {
    if (!names.includes(m[1])) names.push(m[1])
  }
  return names
}

/** Parse "content=abc, target=English" or a JSON object into a vars map. */
export function parseVars(input) {
  if (!input) return {}
  if (typeof input === 'object') return input
  const text = String(input).trim()
  if (text.startsWith('{')) {
    try {
      const parsed = JSON.parse(text)
      return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
      return {}
    }
  }
  const vars = {}
  for (const part of text.split(/\n?;;\n?|\n/).filter(Boolean)) {
    const idx = part.indexOf('=')
    if (idx > 0) vars[part.slice(0, idx).trim()] = part.slice(idx + 1).replace(/^\s+/, '').replace(/\s+$/, '')
  }
  return vars
}

/** Fill {{name}} placeholders; reports unfilled names. */
export function fillSnippet(body, vars = {}) {
  const missing = []
  const text = String(body ?? '').replace(/\{\{\s*([\w\u4e00-\u9fa5.-]+)\s*\}\}/g, (_m, name) => {
    const value = vars[name]
    if (value === undefined || value === null || String(value) === '') {
      if (!missing.includes(name)) missing.push(name)
      return `{{${name}}}`
    }
    return String(value)
  })
  return { text, missing }
}

export function searchSnippets(store, query = '', category = '') {
  const q = String(query ?? '').trim().toLowerCase()
  const cat = String(category ?? '').trim().toLowerCase()
  return store.snippets
    .filter((s) => (!cat || String(s.category).toLowerCase() === cat))
    .map((s) => {
      if (!q) return { snippet: s, score: 0 }
      const hay = `${s.title} ${s.id} ${s.category} ${(s.tags ?? []).join(' ')} ${s.body}`.toLowerCase()
      let score = 0
      if (s.title.toLowerCase().includes(q)) score += 10
      if ((s.tags ?? []).some((t) => String(t).toLowerCase().includes(q))) score += 5
      if (s.id.toLowerCase().includes(q)) score += 3
      if (hay.includes(q)) score += 1
      return { snippet: s, score }
    })
    .filter((x) => !q || x.score > 0)
    .sort((a, b) => b.score - a.score || a.snippet.title.localeCompare(b.snippet.title))
    .map((x) => x.snippet)
}

export function exportSnippets(store) {
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), snippets: store.snippets }, null, 2)
}

/** Import a previously exported JSON. merge=true keeps existing ids; default merges and updates duplicates. */
export function importSnippets(store, json, options = {}) {
  const text = typeof json === 'string' ? json : JSON.stringify(json)
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('invalid JSON')
  }
  const incoming = Array.isArray(parsed) ? parsed : parsed?.snippets
  if (!Array.isArray(incoming)) throw new Error('expected an array of snippets or { snippets: [...] }')
  let added = 0
  let updated = 0
  for (const item of incoming) {
    if (!item || !item.title || !item.body) continue
    const existing = item.id ? store.snippets.find((s) => s.id === item.id) : null
    if (existing) {
      if (options.merge === 'skip') continue
      existing.title = String(item.title)
      existing.body = String(item.body)
      if (item.category) existing.category = String(item.category)
      if (Array.isArray(item.tags)) existing.tags = item.tags.map(String)
      existing.updatedAt = new Date().toISOString()
      updated += 1
    } else {
      store.snippets.push({
        id: String(item.id || slugId(item.title)),
        title: String(item.title),
        body: String(item.body),
        category: String(item.category || 'custom'),
        tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      added += 1
    }
  }
  return { added, updated, total: store.snippets.length }
}

export function renderList(snippets) {
  if (!snippets.length) return 'No snippets found. Save one with snippets_save, or run snippets_list with no filter to seed the 10 built-in templates.'
  const rows = snippets.map((s) => `- \`${s.id}\` · **${s.title}** [${s.category}]${(s.tags ?? []).length ? ` · ${s.tags.join(', ')}` : ''}`)
  return [`${snippets.length} snippet(s):`, '', ...rows].join('\n')
}