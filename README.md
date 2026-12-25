# Inkora — macOS 所见即所得 Markdown 编辑器

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Platform: macOS 13+](https://img.shields.io/badge/Platform-macOS%2013%2B-lightgrey?logo=apple)](desktop/Info.plist)
[![Built with: TipTap v3 + Swift](https://img.shields.io/badge/Built%20with-TipTap%20v3%20%2B%20Swift-4b5cf5)](packages/inkora)
[![Landing Page](https://img.shields.io/badge/Landing%20Page-GitHub%20Pages-3f4fe0?logo=githubpages)](https://dzs-embedded.github.io/inkora/)

一款面向 macOS 的**所见即所得（WYSIWYG）Markdown 编辑器**：基于 Tiptap v3 / ProseMirror 的富文本编辑内核，加上一个轻量的 Swift + WKWebView 原生外壳。双击 `.md` 就能像 Typora 一样直接打开、排版和编辑，内置 28 套主题与程序员常用的代码编辑器配色。

> **Inkora** is an open-source WYSIWYG Markdown editor for macOS built with TipTap v3 / ProseMirror and a lightweight Swift/WKWebView shell — a lightweight Typora alternative with 28 themes (VS Code, One Dark, Dracula, Tokyo Night, Catppuccin, Gruvbox, GitHub, Night Owl, Monokai, Nord, Solarized and more).

![Inkora macOS Markdown 编辑器 — One Dark 主题](docs/screenshots/app-one-dark.png)
*One Dark 深色主题*

![Inkora macOS Markdown 编辑器 — One Light 主题](docs/screenshots/app-one-light.png)
*One Light 浅色主题*

## 特性 Features

- **所见即所得 Markdown 编辑**：`/` 斜杠命令、块拖拽手柄、选中文字气泡菜单、表格、图片、视频、YouTube、高亮块、待办列表、代码块、KaTeX 数学公式
- **代码块**：lowlight 语法高亮 + 行号 + 折叠 + 复制，内置 7 套代码主题（VS Code Dark/Light、GitHub Dark、Dracula、Monokai、Solarized Light、Night Owl）并可逐块切换
- **28 套界面主题**（外加"跟随系统"）：
  - 开发者暗色：VS Code Dark+、One Dark、Dracula、Tokyo Night、Catppuccin Mocha、Gruvbox Dark、GitHub Dark、Night Owl、Monokai、Nord、Solarized Dark
  - 开发者浅色：One Light、Catppuccin Latte、Gruvbox Light、Solarized Light、GitHub Light
  - 浅色系：飞书浅色、护眼模式、奶油暖阳、樱花粉、薄荷青、天青蓝、极简黑白
  - 深色系：深色模式、午夜蓝、咖啡棕、极光紫、终端绿
- **阅读与写作体验**：左侧文档大纲、8 档页面宽度、自动保存、打开 / 导出 `.md` 文件
- **macOS 原生外壳**：原生菜单栏（`View → Theme / Page Width / Outline`）、Finder 中双击 `.md` 打开、可设为 `.md` 默认打开程序、ad-hoc 签名本地构建
- **应用图标**：墨蓝渐变圆角方块 + 墨滴与钢笔笔尖造型（`desktop/AppIcon.svg`）

## 项目结构

```
.
├── app/                  # 前端界面（React 18 + Vite）：工作台、主题系统、目录、Markdown 读写
│   ├── src/
│   │   ├── App.jsx
│   │   ├── themes.js     # 28 套主题定义
│   │   ├── index.css
│   │   └── headingAnchors.js
│   └── vendor/inkora-1.0.4.tgz   # 由 packages/inkora 构建出的本地依赖包
├── desktop/              # macOS 原生外壳（Swift / WKWebView）
│   ├── Inkora.swift
│   ├── Info.plist        # 声明 .md / .markdown / .mdown / .mkd 文档类型
│   ├── AppIcon.svg       # 图标源文件
│   ├── AppIcon.icns
│   ├── build.sh          # 编译并打包 Inkora.app
│   └── make-icon.sh      # 由 SVG 重新生成 icns
├── packages/inkora/      # 编辑器组件库（上游 inkora 的修改分支，MIT）
├── docs/                 # GitHub Pages 落地页（https://dzs-embedded.github.io/inkora/）
├── LICENSE
└── README.md
```

三个部分的关系：

1. `packages/inkora/` 是编辑器内核（扩展、工具栏、气泡菜单、块手柄、Markdown 解析等）。它 fork 自 [ishubarman7/inkora](https://github.com/ishubarman7/inkora)，并针对本应用做了修改（中文界面、紧凑工具栏、字体/字号选择、块拖拽手柄重写、斜杠命令中文化、`/` 菜单支持图片/视频/公式弹窗、`hideMenuBar` / `themeVars` / `contentType` 等新属性）。
2. `app/` 是桌面应用的前端界面，通过 `app/vendor/inkora-1.0.4.tgz` 引入编辑器内核，由 Vite 构建为静态资源，在 `127.0.0.1:4173` 提供服务。
3. `desktop/` 是 macOS 原生壳：启动时检测本地 `http://127.0.0.1:4173`，如果没有服务会自动用 `vite preview` 拉起；同时负责窗口、菜单栏、打开/导出 Markdown 文件以及作为 `.md` 的默认程序。

## 环境要求

- macOS 13 及以上
- Xcode Command Line Tools（`xcrun swiftc`）
- Node.js 20+ 与 npm
- 仅重新生成图标时需要：`rsvg-convert`（`brew install librsvg`）

## 快速开始

### 1. 构建前端

```bash
cd app
npm install
npm run build
```

可选：在浏览器里预览

```bash
npm run preview    # http://127.0.0.1:4173/
```

### 2. 构建并安装 macOS App

```bash
cd desktop
./build.sh             # 只构建到 desktop/build/Inkora.app
./build.sh --install   # 构建并安装到 /Applications/Inkora.app
open -a Inkora
```

### 3. 前端目录说明

原生壳默认从 `~/apps/inkora-demo` 加载前端（为了兼容已有安装）。如果仓库克隆在别的位置，任选其一：

```bash
# 方式 A：环境变量指向仓库里的 app 目录
INKORA_APP_DIR="$PWD/app" /Applications/Inkora.app/Contents/MacOS/Inkora

# 方式 B：建立软链接后正常双击启动
mkdir -p ~/apps
ln -s "$PWD/app" ~/apps/inkora-demo
```

可用环境变量：

| 变量 | 说明 | 默认值 |
| --- | --- | --- |
| `INKORA_APP_DIR` | 前端目录（含 `node_modules/vite` 与 `dist/`） | `~/apps/inkora-demo` |
| `INKORA_NODE` | node 可执行文件路径 | 自动在 `/opt/homebrew/bin/node`、`/usr/local/bin/node`、`/usr/bin/node` 中查找 |

### 4. 设置 `.md` 默认打开方式

右键任意 `.md` 文件 → **显示简介** → **打开方式** 选择 **Inkora** → **全部更改…**。

## 修改编辑器内核

`app/` 使用的 `app/vendor/inkora-1.0.4.tgz` 由 `packages/inkora/` 构建而来。修改内核源码后：

```bash
cd packages/inkora
npm ci --legacy-peer-deps
npm run build
npm pack                              # 生成 inkora-1.0.4.tgz
cp inkora-1.0.4.tgz ../../app/vendor/
cd ../../app
npm install
npm run build
```

> `packages/inkora` 的依赖存在 Tiptap 的多版本 peer 冲突，需要 `--legacy-peer-deps`。

## 自定义主题

所有主题定义在 `app/src/themes.js`，每套主题只需要提供：

- 外层页面变量：`pageBg`、`pageInk`、`pageMuted`、`pageBorder`、`dark`
- 编辑器 CSS 变量：`--rte-page`、`--rte-bar`、`--rte-pill`、`--rte-hover`、`--rte-border`、`--rte-table-border`、`--rte-ink`、`--rte-muted`、`--rte-accent`、`--rte-accent-soft`、`--rte-shadow`

新增主题时，同步在 `desktop/Inkora.swift` 的 `themeGroups` 里加入对应菜单项即可在原生菜单中切换。

## 常见问题 FAQ

**Inkora 和 Typora 有什么区别？**
Inkora 是开源（MIT）的 macOS 原生壳 + Web 技术编辑器内核，所见即所得地编辑 Markdown，支持双击 `.md` 打开、28 套主题与开发者常用配色；Typora 是商业闭源软件。两者定位相近，Inkora 的源码和主题都可以自由修改。

**支持 Windows 或 Linux 吗？**
目前只提供 macOS 桌面外壳（Swift + WKWebView）。前端 `app/` 是标准 Web 应用，可在任意系统 `npm run build` 后用浏览器访问，移植其他平台外壳是后续可能的方向。

**怎么让 Inkora 成为 `.md` 的默认程序？**
右键 `.md` 文件 → 显示简介 → 打开方式选 Inkora → 全部更改。

**Is Inkora free and open source?**
Yes — Inkora is released under the MIT License. The editor core in `packages/inkora` is a modified fork of the MIT-licensed [ishubarman7/inkora](https://github.com/ishubarman7/inkora) library.

## 开源协议

本项目以 [MIT License](LICENSE) 开源。

- 编辑器内核 `packages/inkora/` 基于 [ishubarman7/inkora](https://github.com/ishubarman7/inkora)（MIT License，Copyright (c) 2026 tiptap-reach-editor contributors）修改而来，原协议与版权声明见 `packages/inkora/LICENSE`。
- 使用了 [Tiptap](https://tiptap.dev/)、[ProseMirror](https://prosemirror.net/)、[KaTeX](https://katex.org/)、[lowlight](https://github.com/wooorm/lowlight)、[React](https://react.dev/)、[Vite](https://vite.dev/) 等开源项目，感谢各自的作者与贡献者。
