# 提示词片段管理 — 可复用的提示词模板，支持 {{占位符}}

零配置 · 零密钥 · 离线可用 · 零依赖

- 首次使用自动内置 10 个模板：表格总结、翻译、代码审查、周报、会议纪要、JSON 抽取、润色、校对、通俗解释、提交信息
- 自建片段支持 {{占位符}} 变量，调用时一次性填好
- 分类、标签、关键词搜索、JSON 导入导出，数据存在 `<工作区>/.dsh/prompt-snippets/snippets.json`

DSH ≥ 0.2.0 · 任意模型 · 离线可用 · MIT

## 安装

```bash
dsh plugin --profile web add @liuhange/dsh-prompt-snippets
```

然后直接说“用我的周报模板”，或输入：

```text
/snippets search 周报
/snippets get weekly-report
```

## 工具与命令

| 工具 | 作用 |
| --- | --- |
| `snippets_list` | 列表 / 搜索片段，首次使用自动写入 10 个内置模板 |
| `snippets_save` | 新建或更新片段（`title`、`body`、`category`、`tags`） |
| `snippets_get` | 取出一条片段并按 `vars` 填充 {{占位符}} |
| `snippets_delete` | 按 id 删除 |
| `snippets_export` | 导出全部片段为 JSON |
| `snippets_import` | 导入 JSON，重复 id 可更新或跳过 |
| `/snippets [list\|search <词>\|get <id>\|save <标题>\|delete <id>\|export]` | 命令行入口 |

## 说明

- `dsh` >= 0.2.2-rc.5 < 0.3.0，Node >= 20，MIT；零依赖、不联网，片段只留在本机
- 占位符写法为 `{{name}}`，未填写的占位符会被明确提示，不会悄悄丢掉

---

如果它让你不用再重复敲同一段提示词，欢迎在 [github.com/liuhange789/dsh-prompt-snippets](https://github.com/liuhange789/dsh-prompt-snippets) 点一个 ⭐。

[English](./README.md)