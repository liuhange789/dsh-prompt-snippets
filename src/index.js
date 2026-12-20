import { createLogger, registerCommand, registerTool, workspacePath } from './kit/host.js'
import {
  deleteSnippet,
  exportSnippets,
  fillSnippet,
  findSnippet,
  importSnippets,
  loadStore,
  parseVars,
  placeholders,
  renderList,
  saveStore,
  searchSnippets,
  seedDefaults,
  upsertSnippet,
} from './core/snippets.js'

export const name = 'dsh-prompt-snippets'
export const inject = ['commands', 'tools']

async function withStore(workspace, mutator) {
  const store = await loadStore(workspace)
  if (!store.builtinsSeeded) seedDefaults(store)
  const result = await mutator(store)
  await saveStore(workspace, store)
  return result
}

export function apply(ctx) {
  const log = createLogger(ctx, name)
  const disposers = []

  disposers.push(
    registerTool(ctx, {
      name: 'snippets_list',
      description: 'List or search reusable prompt snippets stored in <workspace>/.dsh/prompt-snippets/snippets.json. The 10 built-in templates (summarize, translate, code review, weekly report, meeting notes, JSON extract, polish, proofread, explain, commit message) are seeded on first use.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          query: { type: 'string', description: 'Keyword matched against title, tags, id and body' },
          category: { type: 'string', description: 'Filter by category, e.g. code, work, writing' },
        },
      },
      async execute(args, exec) {
        const ws = workspacePath(exec)
        return withStore(ws, (store) => renderList(searchSnippets(store, args.query ?? '', args.category ?? '')))
      },
    }),
  )

  disposers.push(
    registerTool(ctx, {
      name: 'snippets_save',
      description: 'Create or update a prompt snippet. Body may contain {{placeholder}} variables filled later at insert time.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'body'],
        properties: {
          id: { type: 'string', description: 'Existing snippet id to update; omit to create a new one' },
          title: { type: 'string', description: 'Short snippet title' },
          body: { type: 'string', description: 'Prompt text, may contain {{placeholders}}' },
          category: { type: 'string', description: 'Category label (default custom)' },
          tags: { type: 'array', items: { type: 'string' }, description: 'Search tags' },
        },
      },
      async execute(args, exec) {
        const ws = workspacePath(exec)
        return withStore(ws, (store) => {
          const snippet = upsertSnippet(store, args)
          log.info(`snippets_save ${snippet.id}`)
          return `Saved snippet \`${snippet.id}\` — ${snippet.title} [${snippet.category}]${placeholders(snippet.body).length ? ` · placeholders: ${placeholders(snippet.body).join(', ')}` : ''}`
        })
      },
    }),
  )

  disposers.push(
    registerTool(ctx, {
      name: 'snippets_get',
      description: 'Get one snippet by id (or unique id prefix) and fill its {{placeholders}} from vars. Without vars, returns the template with the placeholder list so you can copy or insert it.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['id'],
        properties: {
          id: { type: 'string', description: 'Snippet id or unique prefix' },
          vars: { type: 'string', description: 'Values for placeholders: JSON object or "name=value" lines' },
        },
      },
      async execute(args, exec) {
        const ws = workspacePath(exec)
        const store = await loadStore(ws)
        const snippet = findSnippet(store, args.id)
        if (!snippet) throw new Error(`snippet not found: ${args.id}`)
        const names = placeholders(snippet.body)
        const vars = parseVars(args.vars)
        if (!names.length) return snippet.body
        if (!Object.keys(vars).length) {
          return [`# ${snippet.title} (${snippet.id})`, `Placeholders: ${names.map((n) => `{{${n}}}`).join(', ')}`, '', snippet.body].join('\n')
        }
        const { text, missing } = fillSnippet(snippet.body, vars)
        return missing.length ? `${text}\n\n[unfilled: ${missing.join(', ')}]` : text
      },
    }),
  )

  disposers.push(
    registerTool(ctx, {
      name: 'snippets_delete',
      description: 'Delete a prompt snippet by id (or unique id prefix).',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['id'],
        properties: { id: { type: 'string', description: 'Snippet id' } },
      },
      async execute(args, exec) {
        const ws = workspacePath(exec)
        return withStore(ws, (store) => (deleteSnippet(store, args.id) ? `Deleted snippet ${args.id}.` : `Snippet not found: ${args.id}`))
      },
    }),
  )

  disposers.push(
    registerTool(ctx, {
      name: 'snippets_export',
      description: 'Export all prompt snippets as JSON, ready to share or re-import on another machine.',
      parameters: { type: 'object', additionalProperties: false, properties: {} },
      async execute(_args, exec) {
        const store = await loadStore(workspacePath(exec))
        return exportSnippets(store)
      },
    }),
  )

  disposers.push(
    registerTool(ctx, {
      name: 'snippets_import',
      description: 'Import prompt snippets from exported JSON. Duplicate ids are updated unless merge is "skip".',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['json'],
        properties: {
          json: { type: 'string', description: 'JSON array of snippets or an object with a snippets array' },
          merge: { type: 'string', enum: ['update', 'skip'], description: 'What to do with duplicate ids (default update)' },
        },
      },
      async execute(args, exec) {
        const ws = workspacePath(exec)
        return withStore(ws, (store) => {
          const r = importSnippets(store, args.json, { merge: args.merge ?? 'update' })
          return `Imported ${r.added} new, updated ${r.updated}; total ${r.total} snippet(s).`
        })
      },
    }),
  )

  disposers.push(
    registerCommand(ctx, {
      name: 'snippets',
      description: 'Prompt snippets: /snippets [list|search <q>|get <id>|save <title> <body>|delete <id>|export]',
      input: '[list|search|get|save|delete|export] ...',
      handler: async (raw, invocation) => {
        const ws = workspacePath(invocation)
        const text = String(raw ?? '').trim()
        const [cmd = 'list', ...rest] = text.split(/\s+/)
        const tail = text.slice(cmd.length).trim()
        if (cmd === 'list') return withStore(ws, (store) => renderList(searchSnippets(store, '', tail)))
        if (cmd === 'search') return withStore(ws, (store) => renderList(searchSnippets(store, tail, '')))
        if (cmd === 'get') {
          const store = await loadStore(ws)
          const snippet = findSnippet(store, rest[0])
          return snippet ? `${snippet.title} (${snippet.id})\n\n${snippet.body}` : `Snippet not found: ${rest[0] ?? ''}`
        }
        if (cmd === 'save') {
          const firstLine = tail.split('\n')[0]
          const body = tail.slice(firstLine.length).trim()
          const title = firstLine.trim()
          if (!title || !body) return 'Usage: /snippets save <title>\\n<body>'
          return withStore(ws, (store) => `Saved snippet ${upsertSnippet(store, { title, body }).id}.`)
        }
        if (cmd === 'delete') return withStore(ws, (store) => (deleteSnippet(store, rest[0]) ? 'Deleted.' : 'Not found.'))
        if (cmd === 'export') return exportSnippets(await loadStore(ws))
        return 'Usage: /snippets [list|search <q>|get <id>|save <title>\\n<body>|delete <id>|export]'
      },
    }),
  )

  return () => {
    for (const dispose of disposers) {
      try {
        dispose?.()
      } catch {
        // best effort
      }
    }
  }
}