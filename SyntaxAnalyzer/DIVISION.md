# 语法分析器｜LR (0) TODO 清单

> `[x]` 已完成，`[ ]` 待做；交互路径上的空按钮优先于其他工作
> 当前流程：拖入 JSON → `src/common/grammar.ts` 校验 → `parseRawGrammar()` 得到增广 `Grammar` → `buildAnalysisTable(grammar)`(内部先 `buildAutomaton()` 再 `buildTableFromAutomaton()`)→ `getOverview()` / `analyze()`
> 算法：LR (0)；核心 (项目集规范族、分析表、解析驱动、概览) 已完成，下一步目标：把核心接入 `Detail.svelte`，实现概览 / ACTION/GOTO/ 解析过程三个 Tab
> 最后核对：2026-12-18，对照 `src/common/**` 与 `tests/common/**`

## 0. 已完成基线

- [x] Svelte 5 + Vite + Tailwind 4 + shadcn-svelte 前端壳，`@ → src`、`$lib → src/lib` 别名
- [x] 首页拖拽 / 选择 `.json`，扩展名校验与拖入高亮
- [x] 语法 JSON 结构校验：符号数组、重复 / 冲突符号、保留符号、`start` 归属、产生式左右部声明
- [x] `parseRawGrammar()`：终结符补 `__end__`、非终结符补 `__start__`、增广产生式 `-1`、枚举全部带点项目
- [x] LR (0) 规范项目集族：`processLut()` / `computeClosure()` / `computeGoto()` / `buildStates()` / `buildTransitions()` / `buildAutomaton()`
- [x] ACTION / GOTO 表构建与冲突记录：`buildTableFromAutomaton()`；统一入口 `buildAnalysisTable(grammar)`
- [x] 解析驱动 `analyze()`；概览统计 `getOverview()`
- [x] 「源代码」Tab + 关闭返回；错误页 + 返回首页
- [x] `samples/grammar.json` (表达式文法 E/T/F)
- [x] 核心测试 48 个用例 (`lr` 5 / `table` 13 / `analyze` 18 / `overview` 4 / `integration` 8)，`vitest` + `tsconfig.test.json`
- [x] Tauri 2 打包配置与 `exe` / `exe:setup` 脚本
- [x] README 初版；check /lint/build 通过

## 1. 当前断点 (读代码确认)

- 核心链路已齐：`parseRawGrammar()` → `buildAnalysisTable(grammar)`(内部 `buildAutomaton()` → `buildTableFromAutomaton()`)→ `getOverview()` / `analyze()`
- `Detail.svelte` 仍只接收 `raw: RawGrammar`，没有调用 `parseRawGrammar()` 与 `src/common/**` 的核心函数
- 四个 Tab 中只有「源代码」有真实内容 (展示格式化后的 `RawGrammar` JSON)；「概览」「ACTION/GOTO」「解析过程」仍是 `construction` 占位
- `Detail.svelte:17-31` 的 `construction` snippet 与 5 处 `PLACEHOLDER` / `TODO` 注释尚未删除
- `analyze()` 接受 `tokens: string[]`，尚未实现「解析」Tab 的输入字符串 → token 数组拆分 (空格分隔、多字符终结符、空串 ε)
- 冲突单元格高亮、失败位置 / 当前 token / 期望 token 集展示尚未实现
- README 仍写着「施工中 / 开发中」，需要与核心完成度同步
- 核心测试已覆盖 48 个用例；运行 `npm test` / `npm run check` 前需 `npm install` 安装新增的 `vitest` 依赖

## 2. 硬规则

- [x] 交互路径上不允许假按钮、空函数、TODO 占位
- [x] 所有界面数据必须来自真实计算，禁止写死 ACTION / GOTO / 解析步骤
- [x] 核心算法只存在于 `src/common/**`，页面不得复制一份算法
- [x] 页面保持 `max-w-*` + `mx-auto`，长列表 / 长表只用原生 `overflow-auto`
- [x] 界面中文；代码注释英文；`table.ts` 的结构性错误信息使用英文并带状态 / 符号或产生式编号，`analyze()` 返回给界面的错误信息使用中文并带位置与期望 token
- [x] 不用 Badge 堆状态；状态用按钮变体、图标或纯文本
- [x] `npm run check` / `lint` / `build` 必须保持通过

## 3. LR (0) 核心

- [x] `lr.ts` 导出 `processLut` / `computeClosure` / `computeGoto` / `buildStates` / `buildTransitions` / `buildAutomaton`
- [x] `buildStates()`：初始项 `[__start__ → · S]` 闭包、按「点后符号」首次出现序做 GOTO、按项目集签名去重、BFS 编号 (样例文法 12 状态 / 22 转移)
- [x] `buildTransitions()` / `buildAutomaton()`：导出 `(from, symbol, to)` 转移与规范化 `LR0Automaton`
- [x] 修正 `AnalysisTable` 类型：`action[state][symbol]: Action[]`、`goto[state][nonterminal]: number`，并新增 `conflicts: Conflict[]` 与 `ConflictKind`
- [x] 构建 ACTION / GOTO 表 (`table.ts` `buildTableFromAutomaton`)：移进 (终结符)、归约 (完成项)、接受 (`__start__` 完成项在 `__end__`)、GOTO (非终结符)
- [x] LR (0) 冲突处理：移进 - 归约、归约 - 归约、接受 - 归约；同一格保留全部动作并输出 `conflicts`，不静默覆盖
- [x] 分析主循环 (`analyze.ts` `analyze`)：状态栈 + 符号栈 + 输入指针；每步输出状态栈、符号栈、剩余输入、动作、产生式编号
- [x] 定义逐步解析结果类型：`ParseStep` / `ParseResult` / `ParseError` / `ParseErrorKind`
- [x] 约定符号串以 `tokens: string[]` 传入 (由调用方按空格等分隔符拆成 token，支持多字符终结符；`__end__` 由 `analyze()` 自动追加)
- [x] 错误处理 v1：`illegal-token` / `table-entry` / `stack-underflow` / `conflict` / `step-limit`；给出失败位置 (0-based，含内部 `__end__`)、当前 token、期望 token 集合与中文信息
- [x] ε 产生式统一为 `right: []`：作为完成项不展开、不出边，对全部终结符归约；`__epsilon__` 仍作为保留符号被校验拒绝
- [x] 纯函数 API 已提供：`buildAnalysisTable(grammar)`(统一入口，内部组合 `buildAutomaton(grammar)` 与 `buildTableFromAutomaton(grammar, automaton)`)、`analyze(table, tokens)`、`getOverview(grammar, table)`
- [x] 核心完成后移除 `eslint.config.js` 对 `src/common/lr.ts` 的忽略
- [x] 新增核心测试：`tests/common/{lr,table,analyze,overview,integration}.test.ts` + `fixtures.ts` (48 个用例，含真实样例文法、冲突、错误与 ε 全链路)

## 4. 前端交互

- [x] 源代码页：展示 `RawGrammar` 的格式化 JSON (`JSON.stringify(raw, null, 2)`)，不显示 `__start__` / `-1` 增广产生式 /items/ Set
- [x] `Detail.svelte` 接入核心：`parseRawGrammar(raw)` → `buildAutomaton()` → `buildTableFromAutomaton()` → `getOverview()`，并在解析时调用 `analyze()`
- [x] 概览 Tab：展示终结符 / 非终结符 / 产生式 / 状态数 / 冲突数 (`getOverview`) 及 ε 产生式列表；可补充原始符号表与产生式列表
- [x] 新增「ACTION / GOTO」Tab：ACTION 行是状态、列是终结符 (含 `__end__`)；GOTO 行是状态、列是非终结符
- [x] 表格单元格显示 `s5` / `r2` / `acc` / 空；LR (0) 冲突单元格高亮 (同一格多个动作 / 对照 `table.conflicts`)
- [x] 「解析过程」Tab：符号串输入框 + 开始分析按钮；按空白拆成 token 数组，支持多字符终结符；空输入允许用于 ε 文法
- [x] 解析步骤表：步骤号、状态栈、符号栈、剩余输入、动作 (归约显示产生式)；上一步 / 下一步可回看
- [x] 接受 / 拒绝结果醒目展示；拒绝时显示失败位置、当前 token、期望 token 集
- [x] 切换文件 / 返回首页时清空输入与解析结果，避免脏状态 (组件卸载重建时验证)
- [x] 长表 / 长符号串滚动、空状态、超长符号截断
- [x] 交互路径上的每个按钮都有真实行为；删除 `construction` snippet 与所有 `PLACEHOLDER` / `TODO` 占位注释

## 5. 优先级

- [x] P0：`Detail.svelte` 接入核心链路 + 概览 Tab
- [x] P0：ACTION / GOTO Tab 与冲突高亮
- [x] P0：「解析过程」Tab：输入拆分 + 步骤表 + 接受 / 失败展示
- [x] P1：错误信息完善 (失败位置 / 当前 token / 期望 token 集)、空串 ε 输入、长表滚动与截断
- [x] P1：README 更新 (Tab、输入格式、限制) 与命名统一
- [x] P2：清理占位代码与注释，补充界面验证 / 截图

## 6. 目标交互流程

```text
拖入 samples/grammar.json
→ 概览 (终结符 / 非终结符 / 产生式 / 状态数 / 冲突数 / ε 产生式)
→ ACTION / GOTO 表 (冲突高亮)
→ 解析过程：输入符号串 → 开始分析
→ 逐条查看状态栈 / 符号栈 / 剩余输入 / 动作 (归约显示产生式)
→ 接受或失败 (失败显示位置、当前 token 与期望 token 集)
```
