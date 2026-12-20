# Prompt Snippets — reusable prompt templates with {{placeholders}}

No config. No API key. Offline. Zero dependencies.

- 10 built-in templates ready on first run: summary table, translate, code review, weekly report, meeting notes, JSON extract, polish, proofread, explain, commit message
- Save your own snippets with {{placeholder}} variables and fill them in one call
- Categories, tags, keyword search, JSON export / import — stored in `<workspace>/.dsh/prompt-snippets/snippets.json`

DSH ≥ 0.2.0 · any model · works offline

## Install

```bash
dsh plugin --profile web add @liuhange/dsh-prompt-snippets
```

Then ask "use my weekly-report snippet" or run:

```text
/snippets search 周报
/snippets get weekly-report
```

## Tools

| Tool | What it does |
| --- | --- |
| `snippets_list` | list / search snippets; seeds the 10 built-ins on first use |
| `snippets_save` | create or update a snippet (`title`, `body`, `category`, `tags`) |
| `snippets_get` | get one snippet and fill {{placeholders}} from `vars` |
| `snippets_delete` | delete by id |
| `snippets_export` | dump all snippets as JSON |
| `snippets_import` | import JSON, duplicate ids updated or skipped |

## Commands

| Command | What it does |
| --- | --- |
| `/snippets [list\|search <q>\|get <id>\|save <title>\|delete <id>\|export]` | manage snippets from the command line |

## Compatibility

- `dsh` >= 0.2.2-rc.5 < 0.3.0, Node >= 20, MIT
- Zero dependencies, no network; snippets never leave your machine

## Limits

Placeholders are `{{name}}`. Unfilled placeholders are reported, never silently dropped.

---

If Prompt Snippets saved you from retyping the same prompt, a ⭐ on [github.com/liuhange789/dsh-prompt-snippets](https://github.com/liuhange789/dsh-prompt-snippets) helps others find it.

[中文说明](./README.zh.md)