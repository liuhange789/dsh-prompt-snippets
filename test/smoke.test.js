import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { apply, inject, name } from '../src/index.js'
import {
  DEFAULT_SNIPPETS,
  exportSnippets,
  fillSnippet,
  importSnippets,
  loadStore,
  parseVars,
  placeholders,
  saveStore,
  searchSnippets,
  seedDefaults,
  upsertSnippet,
} from '../src/core/snippets.js'

function mockCtx() {
  const tools = new Map()
  const commands = new Map()
  return {
    tools,
    commands,
    ctx: {
      log() {},
      tools: { register: (d) => { tools.set(d.name, d); return () => tools.delete(d.name) } },
      commands: { register: (d) => { commands.set(d.name, d); return () => commands.delete(d.name) } },
    },
  }
}

test('plugin contract: 6 tools + 1 command, disposers release them', () => {
  const { ctx, tools, commands } = mockCtx()
  const dispose = apply(ctx)
  assert.equal(name, 'dsh-prompt-snippets')
  assert.deepEqual([...inject].sort(), ['commands', 'tools'])
  assert.deepEqual([...tools.keys()].sort(), ['snippets_delete', 'snippets_export', 'snippets_get', 'snippets_import', 'snippets_list', 'snippets_save'])
  assert.deepEqual([...commands.keys()], ['snippets'])
  dispose()
  assert.equal(tools.size, 0)
  assert.equal(commands.size, 0)
})

test('seedDefaults adds 10 built-ins once and is idempotent', () => {
  const store = { snippets: [], builtinsSeeded: false }
  assert.equal(DEFAULT_SNIPPETS.length, 10)
  assert.equal(seedDefaults(store), 10)
  assert.equal(seedDefaults(store), 0)
  assert.equal(store.snippets.length, 10)
})

test('upsert, search and placeholder fill', () => {
  const store = { snippets: [] }
  const s = upsertSnippet(store, { title: 'My Template', body: 'Hello {{name}}, do {{task}}', category: 'custom', tags: ['greet'] })
  assert.equal(s.id, 'my-template')
  assert.deepEqual(placeholders(s.body), ['name', 'task'])
  assert.equal(searchSnippets(store, 'greet')[0].id, s.id)
  const filled = fillSnippet(s.body, parseVars('name=Ann ;; task=review'))
  assert.equal(filled.text, 'Hello Ann, do review')
  assert.deepEqual(filled.missing, [])
  assert.deepEqual(fillSnippet(s.body, { name: 'Ann' }).missing, ['task'])
  // update existing
  upsertSnippet(store, { id: 'my-template', title: 'My Template 2', body: 'x' })
  assert.equal(store.snippets.length, 1)
  assert.equal(store.snippets[0].title, 'My Template 2')
})

test('export / import round trip and skip merge', () => {
  const store = { snippets: [] }
  seedDefaults(store)
  const json = exportSnippets(store)
  const target = { snippets: [] }
  const r = importSnippets(target, json)
  assert.equal(r.added, 10)
  assert.equal(r.total, 10)
  const skip = importSnippets(target, json, { merge: 'skip' })
  assert.equal(skip.updated, 0)
  assert.throws(() => importSnippets(target, 'not json'), /invalid JSON/)
})

test('snippets_list seeds built-ins and snippets_save persists', async () => {
  const { ctx, tools } = mockCtx()
  apply(ctx)
  const dir = await mkdtemp(path.join(os.tmpdir(), 'snippets-'))
  try {
    const exec = { agent: { workspace: { path: dir } } }
    const list = await tools.get('snippets_list').execute({}, exec)
    assert.match(list, /10 snippet\(s\)/)
    const saved = await tools.get('snippets_save').execute({ title: 'Daily Standup', body: 'Yesterday: {{y}}\nToday: {{t}}', category: 'work' }, exec)
    assert.match(saved, /Saved snippet/)
    const got = await tools.get('snippets_get').execute({ id: 'daily-standup', vars: '{"y":"A","t":"B"}' }, exec)
    assert.equal(got, 'Yesterday: A\nToday: B')
    const store = await loadStore(dir)
    assert.equal(store.snippets.length, 11)
    await saveStore(dir, store)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('/snippets command: search, get, delete', async () => {
  const { ctx, commands } = mockCtx()
  apply(ctx)
  const dir = await mkdtemp(path.join(os.tmpdir(), 'snippets-cmd-'))
  try {
    const inv = { rawInput: 'list', agent: { workspace: { path: dir } } }
    const listed = await commands.get('snippets').handler(inv)
    assert.equal(listed.kind, 'success')
    assert.match(listed.text, /summarize-table/)
    const found = await commands.get('snippets').handler({ rawInput: 'search 周报', agent: { workspace: { path: dir } } })
    assert.match(found.text, /weekly-report/)
    const missing = await commands.get('snippets').handler({ rawInput: 'get nope', agent: { workspace: { path: dir } } })
    assert.match(missing.text, /not found/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})