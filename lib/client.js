// Generated from src/client.js by scripts/build.mjs; do not edit.
;(function () {
  const registry = window.__ModuleLoader__
  if (registry === undefined || typeof registry.load !== 'function') {
    console.error('@liuhange/dsh-prompt-snippets: window.__ModuleLoader__ is unavailable')
    return
  }
  registry.load({
    id: '@liuhange/dsh-prompt-snippets',
    factory: function (require) {
      var module = { exports: {} }
      var exports = module.exports
/**
 * Browser half: a snippet chip on the left of the composer. Built-in prompts
 * plus your own (stored in localStorage), inserted at the caret in one click.
 */
const React = require('react')

const h = React.createElement
const STORE_KEY = 'dsh.prompt-snippets.custom'

const BUILTIN = [
  { id: 'weekly', label: '周报', text: '把本周进展整理成周报：完成事项、遇到的问题、下周计划，分点列出，不写废话。' },
  { id: 'review', label: '代码审查', text: '审查这段代码：先列正确性与安全问题，再列可读性与性能建议，每条给出修改后的代码。' },
  { id: 'summary', label: '总结', text: '把下面的内容压缩成 5 条要点，每条不超过 20 字，保留关键数字。' },
  { id: 'translate', label: '中译英', text: '把下面的内容翻译成地道的商务英文，保持格式，不要增加解释。' },
  { id: 'rewrite', label: '改语气', text: '把下面这段改写得更简洁、更客气，保留全部事实，不要删条件。' },
  { id: 'sql', label: 'SQL 优化', text: '分析这条 SQL 的执行瓶颈，给出索引建议与改写后的 SQL，并说明预期提升。' },
  { id: 'mail', label: '邮件', text: '写一封商务邮件：主题一行，正文不超过 150 字，结尾提出一个明确的下一步。' },
  { id: 'debug', label: '排错', text: '这段报错的根因是什么？给出最小复现、验证步骤和修复补丁，不要猜。' },
]

const chipStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  height: '24px',
  padding: '0 8px',
  borderRadius: '6px',
  border: 'none',
  background: 'transparent',
  color: 'var(--dsw-alias-text-secondary, inherit)',
  fontSize: '12px',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  userSelect: 'none',
}

const panelStyle = {
  position: 'absolute',
  bottom: '34px',
  left: '0',
  zIndex: 40,
  width: '300px',
  maxHeight: '300px',
  overflowY: 'auto',
  padding: '8px',
  borderRadius: '10px',
  border: '1px solid var(--dsw-alias-border, rgba(127,127,127,0.25))',
  background: 'var(--dsw-alias-surface-1, Canvas)',
  boxShadow: '0 10px 28px rgba(0,0,0,0.20)',
}

const rowStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  width: '100%',
  padding: '5px 6px',
  borderRadius: '6px',
  border: 'none',
  background: 'transparent',
  color: 'inherit',
  fontSize: '12px',
  textAlign: 'left',
  cursor: 'pointer',
}

function findComposer() {
  const selectors = ['textarea[data-slot="conversation.input"]', '[data-slot="conversation.input"] textarea', 'textarea', '[contenteditable="true"]']
  for (const selector of selectors) {
    const node = document.querySelector(selector)
    if (node) return node
  }
  return null
}

function fillComposer(text) {
  const node = findComposer()
  if (!node) return false
  node.focus()
  if (node.tagName === 'TEXTAREA' || node.tagName === 'INPUT') {
    const proto = node.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
    const current = node.value ?? ''
    const start = node.selectionStart ?? current.length
    const end = node.selectionEnd ?? current.length
    const next = `${current.slice(0, start)}${text}${current.slice(end)}`
    if (setter) setter.call(node, next)
    else node.value = next
    node.dispatchEvent(new window.Event('input', { bubbles: true }))
    const caret = start + text.length
    node.setSelectionRange?.(caret, caret)
    return true
  }
  node.textContent = `${node.textContent ?? ''}${text}`
  node.dispatchEvent(new window.InputEvent('input', { bubbles: true, data: text }))
  return true
}

function readCustom() {
  try {
    const raw = window.localStorage.getItem(STORE_KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list.filter((item) => item && item.label && item.text) : []
  } catch {
    return []
  }
}

function writeCustom(list) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(list.slice(0, 40)))
  } catch {
    // Storage may be disabled; the built-in list still works.
  }
}

function SnippetChip() {
  const [open, setOpen] = React.useState(false)
  const [custom, setCustom] = React.useState(() => readCustom())
  const [draft, setDraft] = React.useState('')
  const [toast, setToast] = React.useState('')

  React.useEffect(() => {
    if (!open) return undefined
    const close = (event) => {
      if (event.target instanceof Element && event.target.closest('[data-dsh-prompt-snippets]')) return
      setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])
  React.useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(''), 1800)
    return () => clearTimeout(timer)
  }, [toast])

  const use = (snippet) => {
    const ok = fillComposer(snippet.text)
    setToast(ok ? '已填入，回车发送' : '输入框未找到')
    if (ok) setOpen(false)
  }

  const add = () => {
    const text = draft.trim()
    if (!text) return
    const label = text.slice(0, 8)
    const next = [{ id: `c${Date.now()}`, label, text }, ...custom].slice(0, 40)
    setCustom(next)
    writeCustom(next)
    setDraft('')
    setToast('已保存为片段')
  }

  const remove = (id) => {
    const next = custom.filter((item) => item.id !== id)
    setCustom(next)
    writeCustom(next)
  }

  return h('span', { 'data-dsh-prompt-snippets': '', style: { position: 'relative', display: 'inline-flex' } },
    h('button', { type: 'button', title: 'Prompt snippets (提示词片段)', style: chipStyle, onClick: () => setOpen((v) => !v) }, '⚡ 片段'),
    open
      ? h('div', { style: panelStyle },
        h('div', { style: { display: 'flex', gap: '4px', marginBottom: '6px' } },
          h('input', {
            value: draft,
            placeholder: '新增片段：输入提示词后回车',
            onChange: (event) => setDraft(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                add()
              }
            },
            style: {
              flex: '1',
              minWidth: '0',
              padding: '4px 6px',
              borderRadius: '6px',
              border: '1px solid var(--dsw-alias-border, rgba(127,127,127,0.3))',
              background: 'transparent',
              color: 'inherit',
              fontSize: '12px',
            },
          }),
          h('button', { type: 'button', style: { ...rowStyle, width: 'auto' }, onClick: add }, '＋')),
        BUILTIN.map((snippet) => h('button', {
          key: snippet.id,
          type: 'button',
          style: rowStyle,
          title: snippet.text,
          onClick: () => use(snippet),
        }, h('span', { style: { minWidth: '52px', opacity: 0.7 } }, snippet.label), h('span', {
          style: { flex: '1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
        }, snippet.text))),
        custom.length > 0
          ? h('div', { style: { marginTop: '4px', paddingTop: '4px', borderTop: '1px solid var(--dsw-alias-border, rgba(127,127,127,0.2))' } },
            h('div', { style: { padding: '2px 6px', fontSize: '11px', opacity: 0.6 } }, '我的片段'),
            custom.map((snippet) => h('div', { key: snippet.id, style: { display: 'flex', alignItems: 'center' } },
              h('button', { type: 'button', style: rowStyle, title: snippet.text, onClick: () => use(snippet) },
                h('span', { style: { minWidth: '52px', opacity: 0.7 } }, snippet.label),
                h('span', { style: { flex: '1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, snippet.text)),
              h('button', {
                type: 'button',
                title: '删除',
                style: { ...rowStyle, width: '22px', justifyContent: 'center', opacity: 0.6 },
                onClick: () => remove(snippet.id),
              }, '×'))))
          : null)
      : null,
    toast ? h('span', {
      style: {
        position: 'absolute',
        bottom: '30px',
        left: '0',
        padding: '3px 6px',
        borderRadius: '6px',
        background: 'rgba(0,0,0,0.75)',
        color: '#fff',
        fontSize: '11px',
        whiteSpace: 'nowrap',
      },
    }, toast) : null)
}

module.exports = {
  name: 'prompt-snippets',
  inject: ['slots'],
  internals: { findComposer, fillComposer, BUILTIN },
  apply(ctx) {
    ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
      name: 'conversation.input.left',
      id: 'prompt-snippets',
      order: 30,
      inject: () => ({}),
    }, SnippetChip))
  },
}

      return module.exports
    },
  })
})()
