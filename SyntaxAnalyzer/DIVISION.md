# 语法分析器｜LR (0) TODO 清单

> `[x]` 已完成，`[ ]` 待做；交互路径上的空按钮优先于其他工作
> 当前流程：拖入 JSON → `src/common/grammar.ts` 校验 → `parseGrammar()` 得到增广 `Grammar` → 详情页
> 算法：LR (0)；下一步目标：展示 ACTION / GOTO 表，并展示给定符号串的逐步解析过程

## 0. 已完成基线

- [x] Svelte 5 + Vite + Tailwind 4 + shadcn-svelte 前端壳，`@ → src`、`$lib → src/lib` 别名
- [x] 首页拖拽 / 选择 `.json`，扩展名校验与拖入高亮
- [x] 语法 JSON 结构校验：符号数组、重复 / 冲突符号、保留符号、`start` 归属、产生式左右部声明
- [x] `parseGrammar()`：增广产生式 `__start__ → S`、终结符补 `__end__`、枚举全部带点项目
- [x] 「源代码」Tab + 关闭返回；错误页 + 返回首页
- [x] `samples/grammar.json` (表达式文法 E/T/F)
- [x] README 初版；check /lint/build 通过

## 1. 当前断点 (读代码确认)

- `src/common/lr.ts:89` `buildStates()` 是空壳，永远返回 `[]`，项目集族没有真正构建
- `lr.ts` 没有导出任何函数；`processLut` 从未被调用，`computeClosure` / `computeGoto` 仅在文件内部使用
- `types.ts:43` `AnalysisTable.action: Record<number, Action>` 无法表示「状态 + 终结符」二维表，GOTO 同理
- `types.ts:3` `EPSILON_SYMBOL` 只出现在保留字校验里，真正的 ε 产生式约定未落地
- `Detail.svelte:12` 直接 `JSON.stringify(Grammar)`：`Set` 会序列化成 `{}`，页面丢失终结符 / 非终结符内容；同时会显示 `__start__`、`-1` 号增广产生式和全部 items
- 没有 ACTION / GOTO 表、分析主循环、符号串输入和逐步解析展示
- ESLint 目前把 `src/common/lr.ts` 整体忽略；核心完成后必须移除

## 2. 硬规则

- [ ] 交互路径上不允许假按钮、空函数、TODO 占位
- [ ] 所有界面数据必须来自真实计算，禁止写死 ACTION / GOTO / 解析步骤
- [ ] 核心算法只存在于 `src/common/**`，页面不得复制一份算法
- [ ] 页面保持 `max-w-*` + `mx-auto`，长列表 / 长表只用原生 `overflow-auto`
- [ ] 界面中文；代码注释英文；错误信息中文并带位置或产生式编号
- [ ] 不用 Badge 堆状态；状态用按钮变体、图标或纯文本
- [ ] `npm run check` / `lint` / `build` 必须保持通过

## 3. LR (0) 核心

- [ ] `lr.ts` 导出 `processLut` / `computeClosure` / `computeGoto`
- [ ] 实现 `buildStates()`：初始项 `[__start__ → · S]` 闭包、按「点后符号」做 GOTO、按项目集签名去重、记录 `(state, symbol) → nextState`
- [ ] 修正 `AnalysisTable` 类型：ACTION / GOTO 用 `state + symbol` 复合键或嵌套 `Record`；明确空项与显式 `error` 的表示
- [ ] 构建 ACTION / GOTO 表：移进 (终结符)、归约 (完成项)、接受 (`__start__` 完成项)、GOTO (非终结符)
- [ ] LR (0) 冲突处理：移进 - 归约、归约 - 归约；表格中保留冲突信息，不能静默覆盖
- [ ] 分析主循环：状态栈 + 符号栈 + 输入指针；每一步输出状态栈、符号栈、剩余输入、动作、所用产生式
- [ ] 定义逐步解析结果类型：步骤号、状态栈、符号栈、当前输入符号、动作、是否接受
- [ ] 约定符号串输入格式 (建议空格分隔，如 `id + id * id`)，支持多字符终结符
- [ ] 错误处理 v1：非法 token、表项 error、栈下溢；给出失败位置、当前 token、期望 token 集合
- [ ] ε 产生式统一约定：`right: []` 还是 `__epsilon__`；当前校验禁止 `__epsilon__`，需二选一并同步文档
- [ ] 纯函数 API 供前端消费：`buildAnalysisTable(grammar)`、`analyze(table, tokens)`
- [ ] 核心完成后移除 `eslint.config.js` 对 `src/common/lr.ts` 的忽略

## 4. 前端交互

- [ ] 源代码页修复：决定展示 `RawGrammar`、格式化 `Grammar` 还是两者切换；`Set` 不能直接 `JSON.stringify`
- [ ] 源代码页不再无条件展示 `__start__`、`-1` 号产生式和全部 items；至少说明哪些是增广 / 内部数据
- [ ] 新增「ACTION / GOTO」Tab：ACTION 行是状态、列是终结符，GOTO 行是状态、列是非终结符
- [ ] 表格单元格显示 `s5` / `r2` / `acc` / 空；LR (0) 冲突单元格高亮
- [ ] 新增「解析」Tab：符号串输入框 + 开始分析按钮
- [ ] 解析步骤表：步骤号、状态栈、符号栈、剩余输入、动作；上一步 / 下一步可回看
- [ ] 接受 / 拒绝结果醒目展示；拒绝时显示失败位置、当前 token、期望 token 集
- [ ] 切换文件 / 返回首页时清空 ACTION / GOTO 与解析结果，避免脏状态
- [ ] 长表 / 长符号串滚动、空状态、超长符号截断
- [ ] 交互路径上的每个按钮都有真实行为

## 5. 优先级

- [ ] P0：`buildStates()` + ACTION / GOTO 表构建
- [ ] P0：分析主循环与逐步解析步骤数据
- [ ] P0：ACTION / GOTO Tab + 符号串输入 + 步骤表
- [ ] P1：源代码页数据正确 (Set 序列化 / 增广内容处理)
- [ ] P1：冲突高亮、错误位置与期望 token 集、ε 产生式
- [ ] P2：README 更新 (Tab、输入格式、限制) 与命名统一

## 6. 目标交互流程

```text
拖入 samples/grammar.json
→ 源代码(终结符 / 非终结符 / 产生式完整可见)
→ ACTION / GOTO 表
→ 输入符号串 → 开始分析
→ 逐条查看状态栈 / 符号栈 / 剩余输入 / 动作
→ 接受或失败(失败显示位置与期望 token)
```
