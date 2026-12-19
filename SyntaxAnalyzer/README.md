# SyntaxAnalyzer

一个在浏览器本地校验与预览 LR (0) 语法文件 (JSON) 的工具，使用 Svelte 5 + TypeScript + Tailwind CSS 构建

## 特性

- **本地校验** — 语法文件只在浏览器内读取，不会上传到任何服务器
- **拖拽载入** — 支持拖拽 `.json` 语法文件到页面，或从本地选择文件
- **结构校验** — 校验终结符、非终结符、起始符号与产生式声明，错误信息带具体位置与原因
- **四标签详情页** — 「概览」展示文法统计与 ε 产生式，「ACTION/GOTO」展示 LR (0) 分析表并高亮冲突，「解析过程」输入符号串并逐步回看，「源代码」查看原始 JSON 与内部结构
- **错误页** — 校验失败时展示具体错误原因，支持返回重新选择
- **响应式布局** — 适配桌面与移动设备

## 截图

![](./splash.png)

## 技术栈

- [Svelte 5](https://svelte.dev/) — 响应式前端框架
- [TypeScript](https://www.typescriptlang.org/) — 类型安全
- [Vite](https://vite.dev/) — 极速构建工具
- [Tailwind CSS 4](https://tailwindcss.com/) — 原子化 CSS 框架
- [shadcn-svelte](https://shadcn-svelte.com/) — 高质量 UI 组件库
- [bits-ui](https://bits-ui.com/) — 无样式 UI 原语
- [RemixIcon](https://remixicon.com/) — 图标
- [Tauri 2](https://tauri.app/) — 桌面端打包 (Windows x64 exe)

## 快速开始

### 前置要求

- Node.js ≥ 20.19.0
- npm / pnpm / yarn

### 安装

```bash
git clone https://github.com/24yzlin1/CompilerAssignmentCollection.git
cd CompilerAssignmentCollection
cd SyntaxAnalyzer
npm install
```

### 开发

```bash
npm run dev
```

访问终端输出的本地地址 (默认为 http://localhost:5173)

### 构建

```bash
npm run build
```

### 预览生产构建

```bash
npm run preview
```

### 类型检查

```bash
npm run check
```

### 代码检查与格式化

```bash
npm run lint
npm run format
```

### 打包为可执行文件

桌面端使用 Tauri 2 打包，前端源码保持不变，打包配置位于 `src-tauri/`

打包需要：

- [Rust](https://www.rust-lang.org/) 工具链 (含 `x86_64-pc-windows-msvc` 目标)
- Visual Studio C++ 生成工具
- WebView2 运行时 (Windows 10/11 通常已自带，安装包会自动处理)

```bash
# 桌面端开发调试
npm run tauri dev

# 生成 x64 独立可执行文件 (免安装)
npm run exe

# 生成 x64 可执行文件与 NSIS 安装包
npm run exe:setup
```

产物位置：

- 独立可执行文件：`src-tauri/target/x86_64-pc-windows-msvc/release/syntax-analyzer.exe`
- 安装包：`src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/SyntaxAnalyzer_0.0.0_x64-setup.exe`

说明：打包脚本固定使用 `x86_64-pc-windows-msvc` 目标以兼容 x64 Windows；`src-tauri/tauri.conf.json` 中设置了 `"dragDropEnabled": false`，保证页面内的 HTML5 文件拖拽继续生效

## 项目结构

```
SyntaxAnalyzer/
├── public/
│   └── favicon.svg
├── samples/
│   └── grammar.json         # 示例语法 (LR(0) 表达式文法)
├── src/
│   ├── common/
│   │   ├── analyze.ts       # 分析主循环与 ParseResult
│   │   ├── grammar.ts       # 语法 JSON 校验与中文错误信息
│   │   ├── lr.ts            # LR(0) 闭包 / GOTO / 项目集族
│   │   ├── overview.ts      # 文法概览统计
│   │   ├── table.ts         # ACTION/GOTO 表与冲突收集
│   │   └── types.ts         # 文法模型与冻结契约类型
│   ├── lib/
│   │   ├── components/      # 概览 / ACTION-GOTO / 解析 / 源代码面板
│   │   ├── components/ui/   # shadcn-svelte UI 组件
│   │   └── utils.ts         # 工具函数 (cn 等)
│   ├── pages/
│   │   ├── Home.svelte      # 载入页
│   │   ├── Detail.svelte    # 四标签视图与工具栏
│   │   └── Error.svelte     # 校验失败提示
│   ├── App.svelte           # 主应用与视图切换
│   ├── app.css              # 全局样式 (Tailwind + shadcn)
│   └── main.ts              # 应用入口
├── tests/
│   └── common/              # LR(0) 核心、分析表、主循环与概览测试
├── src-tauri/               # Tauri 桌面端打包配置
│   ├── src/main.rs          # 桌面窗口入口
│   ├── tauri.conf.json      # 窗口与打包配置
│   ├── capabilities/        # 权限能力配置
│   ├── icons/               # 应用图标
│   ├── Cargo.toml
│   └── build.rs
├── index.html               # HTML 模板
├── vite.config.ts           # Vite 配置
├── svelte.config.js         # Svelte 配置
├── tsconfig.json            # TypeScript 配置
├── components.json          # shadcn-svelte 配置
└── package.json             # 项目依赖
```

## 使用说明

- 打开应用后，将 `.json` 语法文件拖拽到虚线区域，或点击「选择文件」从本地选择
- 校验成功后进入详情页，顶部显示当前文件名
- 默认进入「概览」标签，展示文件元信息、文法统计、符号列表与 ε 产生式
- 「ACTION/GOTO」按状态展示 ACTION 与 GOTO 表，LR (0) 冲突单元格高亮
- 「解析过程」输入空格分隔的符号串 (如 `id + id * id`)，点击「开始分析」后逐步查看状态栈、符号栈、剩余输入与动作；可用上一步 / 下一步回看，接受或拒绝结果会醒目展示
- 「源代码」可在原始 JSON 与内部结构之间切换，内部结构会标注增广产生式与内部符号
- 校验失败时进入错误页，页面显示具体错误信息，点击「返回」回到载入页
- 点击关闭图标返回载入页，重新选择文件

## 输入格式

详情页读取的语法文件是一个 JSON 对象，示例见 `samples/grammar.json`：

```json
{
  "terminals": ["id", "+", "*", "(", ")"],
  "nonterminals": ["E", "T", "F"],
  "start": "E",
  "productions": [
    { "left": "E", "right": ["E", "+", "T"] },
    { "left": "E", "right": ["T"] },
    { "left": "T", "right": ["T", "*", "F"] },
    { "left": "T", "right": ["F"] },
    { "left": "F", "right": ["(", "E", ")"] },
    { "left": "F", "right": ["id"] }
  ]
}
```

字段说明：

| 字段           | 类型                                  | 含义                     |
| -------------- | ------------------------------------- | ------------------------ |
| `terminals`    | `string[]`                            | 终结符列表               |
| `nonterminals` | `string[]`                            | 非终结符列表             |
| `start`        | `string`                              | 起始符号，必须是非终结符 |
| `productions`  | `{ left: string; right: string[] }[]` | 产生式列表               |

约束：

- 符号不能为空字符串，不能重复，终结符与非终结符不能重名
- 起始符号必须出现在 `nonterminals` 中
- 产生式左部必须是非终结符，右部每个符号必须已在终结符或非终结符中声明
- `right` 为空数组表示 ε 产生式
- `__start__`、`__end__`、`__epsilon__` 为保留符号，不能出现在输入中

符号串输入：

- 解析过程标签中的符号串以空格分隔，支持多字符终结符，例如 `id + id * id`
- `__end__`(输入结束符) 由分析器自动补齐，不需要用户输入
- ε 产生式统一使用 `right: []` 表示，不显式书写 `__epsilon__`

## 分析说明

`grammar.ts` 负责 JSON 校验并在出错时给出带位置的中文提示；`parseRawGrammar()` 为文法补充增广产生式 `__start__ → S` 与结束符 `__end__`，并枚举全部带点项目

LR (0) 核心与前端只通过 `src/common` 中的纯函数交互：

- `lr.ts`：`buildAutomaton(grammar)` 构建规范项目集族与转移
- `table.ts`：`buildAnalysisTable(grammar)` 统一入口，底层 `buildTableFromAutomaton(grammar, automaton)` 构建 ACTION/GOTO 表并保留冲突
- `analyze.ts`：`analyze(table, tokens)` 返回 `ParseResult` (步骤、接受状态、错误信息)
- `overview.ts`：`getOverview(grammar, table)` 汇总文法统计

已知限制：LR (0) 冲突单元格会保留全部动作并高亮；解析过程遇到冲突单元格时拒绝继续，并在结果区给出失败位置、当前 token 与期望 token

## 贡献

欢迎提交 Issue 和 Pull Request

## 许可证

[MIT](../LICENSE)

## 致谢

- 图标来自 [RemixIcon](https://remixicon.com/)
- UI 组件基于 [shadcn-svelte](https://shadcn-svelte.com/)
- 前端结构参考同仓库的 [Subtitle](../Subtitle/README.md)
