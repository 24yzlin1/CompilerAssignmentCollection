# Subtitle

一个在浏览器本地解析与微调字幕 (.srt) 文件的工具，使用 Svelte 5 + TypeScript + Tailwind CSS 构建

## 特性

- **本地解析** — 文件只在浏览器内读取，不会上传到任何服务器
- **拖拽载入** — 支持拖拽 `.srt` 文件到页面，或从本地选择文件
- **双视图查看** — 在「解析」中按条目浏览时间轴与文本，在「代码」中查看原始 SRT 内容
- **时间轴平移** — 整体提前或延后字幕，范围 ±25 秒，步进 0.1 秒，可一键归零
- **自动整理** — 按起始时间排序并重新编号
- **导出下载** — 将处理后的字幕重新生成标准 SRT 并保存到本地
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
- [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) — 等宽字体

## 快速开始

### 前置要求

- Node.js ≥ 20.19.0
- npm / pnpm / yarn

### 安装

```bash
git clone https://github.com/24yzlin1/CompilerAssignmentCollection.git
cd CompilerAssignmentCollection
cd Subtitle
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

## 项目结构

```
Subtitle/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── common/
│   │   └── srt.ts           # SRT 分词、解析、格式化与时间偏移
│   ├── lib/
│   │   ├── components/ui/   # shadcn-svelte UI 组件
│   │   └── utils.ts         # 工具函数 (cn 等)
│   ├── pages/
│   │   ├── Home.svelte      # 载入页
│   │   ├── Detail.svelte    # 解析 / 代码视图与工具栏
│   │   └── Error.svelte     # 解析失败提示
│   ├── App.svelte           # 主应用与视图切换
│   ├── app.css              # 全局样式 (Tailwind + shadcn)
│   └── main.ts              # 应用入口
├── index.html               # HTML 模板
├── vite.config.ts           # Vite 配置
├── svelte.config.js         # Svelte 配置
├── tsconfig.json            # TypeScript 配置
├── components.json          # shadcn-svelte 配置
└── package.json             # 项目依赖
```

## 使用说明

- 打开应用后，将 `.srt` 文件拖拽到虚线区域，或点击「选择文件」从本地选择
- 解析成功后进入详情页，顶部显示当前文件名
- 在「解析」标签中按条目查看字幕文本与起止时间，在「代码」标签中查看完整 SRT 源码
- 点击计时器图标打开偏移面板，通过滑块整体提前或延后字幕，按钮上的徽标显示当前偏移量
- 点击排序图标按起始时间整理全部条目并重新编号
- 点击保存图标导出当前结果，浏览器会下载处理后的 `.srt` 文件
- 点击关闭图标返回载入页，重新选择文件

## 文法描述

应用使用一个 LL (1) 文法描述 SRT 文件的结构；为贴近教科书写法，非终结符用大写单字母表示，终结符用小写单字母表示

- VN = {S, B, R, T}，其中 S 为开始符号
- VT = { a, b, c, d, e }

各符号与词法单元的对应关系：

| 符号 | 词法单元    | 含义       |
| ---- | ----------- | ---------- |
| `S`  | `SRT`       | 字幕文件   |
| `B`  | `BLOCK`     | 字幕块     |
| `R`  | `TIMERANGE` | 时间范围   |
| `T`  | `TEXTS`     | 文本序列   |
| `a`  | `INDEX`     | 序号       |
| `b`  | `TIMECODE`  | 时间码     |
| `c`  | `ARROW`     | 箭头 `-->` |
| `d`  | `TEXT`      | 字幕文本   |
| `e`  | `NL`        | 换行       |

产生式如下：

```
S → B S | ε
B → a e R T
R → b c b e
T → d T | ε
```

其中 ε 表示空串 (代码中以 `ESP` 标记)，`#` 表示输入结束符

## 解析说明

解析器按行读取内容并跳过空行，分别识别序号行、包含 `-->` 的时间码行和文本行；时间码支持逗号或点号作为毫秒分隔符，内部统一转换为毫秒整数，导出时再格式化回 `HH:MM:SS,mmm`；若文件结构异常或没有可解析的条目，应用会展示错误页并说明原因

## 贡献

欢迎提交 Issue 和 Pull Request！

## 许可证

[MIT](../LICENSE)

## 致谢

- 图标来自 [RemixIcon](https://remixicon.com/)
- UI 组件基于 [shadcn-svelte](https://shadcn-svelte.com/)
