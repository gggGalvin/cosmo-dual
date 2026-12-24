<p align="center">
  <img src="assets/screenshots/01-hero-cover.png" alt="Cosmo Dual — 深空星渊 × 白夜星云" width="100%" />
</p>

<h1 align="center">Cosmo Dual</h1>

<p align="center">
  <strong>Antigravity 桌面客户端独立双宇宙美学主题插件（macOS &amp; Windows）</strong><br />
  深空星渊（Dark Cosmos）× 白夜星云（Light Nebula）· 九语界面 · 流光推理滑杆 · 真实用量与配额看板
</p>

<p align="center">
  <img src="https://img.shields.io/badge/macOS-v0.2.15-1f2328?style=flat-square&logo=apple" alt="macOS v0.2.15" />
  <img src="https://img.shields.io/badge/Windows-v0.2.21-0078d4?style=flat-square&logo=windows" alt="Windows v0.2.21" />
  <img src="https://img.shields.io/badge/Antigravity-2.36.0-6366f1?style=flat-square" alt="Antigravity 2.36.0" />
  <img src="https://img.shields.io/badge/Node.js-22%2B%20(Zero%20Deps)-339933?style=flat-square&logo=node.js" alt="Node.js 22+ Zero Dependencies" />
  <img src="https://img.shields.io/badge/License-MIT-8b5cf6?style=flat-square" alt="MIT License" />
</p>

---

## 视觉预览

### 双宇宙 60fps 开屏动效
冷启动时播放 5 秒粒子汇聚与星环品牌动画（附合成音效，单击或按 `Esc` 可跳过），随后在同一个宇宙场景中平滑渐入主页或已恢复的会话。

![双宇宙开屏动效](assets/screenshots/02-dual-splash.png)

### 深空星渊（Dark Cosmos）× 白夜星云（Light Nebula）
支持自动跟随 Antigravity 深色 / 浅色模式切换，并在顶部标题栏提供太阳 / 月亮一键切换按钮。内置 WebGL 动态星系、星环星球、流星、代码雨与鼠标视差；WebGL 不可用时自动无缝回退至 Canvas 2D。

| 深空星渊 · Dark Cosmos | 白夜星云 · Light Nebula |
| :---: | :---: |
| ![深空星渊主页](assets/screenshots/03-dark-cosmos-home.png) | ![白夜星云主页](assets/screenshots/04-light-nebula-home.png) |

### 真实用量、活跃热力矩阵与模型配额看板
主页集成「模型配额」「概览」「模型」三大视图：实时呈现 Gemini、Claude / GPT 的 5 小时窗口与周配额、Token 总量、缓存命中率与每日活跃热力矩阵。白夜星云配额条升级柔和连续渐变与内部晶体高光，跨窗口共享 5 分钟本地缓存，内置手动刷新冷却与限流退避保护。

![真实用量与配额看板双主题对照](assets/screenshots/05-dashboard-dual.png)

### 流光多档推理滑杆
模型主菜单顶部提供无级渐变推理强度滑杆：普通档以主题微光与漂浮微粒呈现，切换至最高档（Extra High）时隐藏刻度并绽放蓝紫极光高速拖尾；严格遵守宿主套餐与可用性标记。

![流光多档推理滑杆双主题对照](assets/screenshots/06-effort-slider-dual.png)

### 沉浸对话与对话级实时遥测
完整保留宿主 Markdown、表格、代码块与原生输入交互，底部输入区实时展示生成速率（`tok/s`）、缓存命中率、上下文占比环与 5h 与周配额双环微件（悬停弹出详情气泡）；侧边栏运行中会话自动以侧边栏 5×5 脉冲点阵思考动效替换原生 2×2 圆点（不遮挡悬停按钮）。

![沉浸对话与实时遥测双主题对照](assets/screenshots/07-chat-telemetry-dual.png)

---

## 核心特性

- **双宇宙实时渲染**：深空星渊 + 白夜星云双主题，提供「静态 / 均衡 / 沉浸」三档动态画质预算，持续低帧率自动降载，窗口隐藏时自动暂停绘制。
- **九语界面与自动礼让汉化**：支持简体中文、繁體中文、English、日本語、한국어、Español、Français、Deutsch、Türkçe；简体中文同时覆盖宿主常用导航、输入区与设置，并具备自动礼让机制避免与其他汉化插件冲突。
- **真实用量与配额看板**：直接读取当前宿主提供的本地运行与配额元数据，按工作区与时间段（7 / 30 / 90 天）筛选，零外部统计上报。
- **零第三方依赖、纯原生开源**：无 `package.json`、无 npm 依赖、无混淆编译产物，全部基于 Node.js 22+ 原生 ESM 与内置 `WebSocket`。
- **无侵入独立安装**：不修改 `Antigravity` 应用安装包，不占用官方 `~/.gemini/config/plugins` 目录，随时一键卸载并立即恢复原界面。

---

## 快速安装与使用

### 环境要求
- **Antigravity 桌面客户端**（兼容基线 `2.36.0`）
- **Node.js 22 或更新版本**（macOS 可自动复用 `ChatGPT.app` 内置的 Node；Windows 安装脚本支持通过 `winget` 自动安装）

---

### macOS 安装与使用

#### 1. 一键安装
下载并解压本仓库后，直接**双击**根目录的 `cosmo-dual.command`，或在终端运行：

```sh
./cosmo-dual.command install
./cosmo-dual.command open
```

#### 2. 日常启动（直接点原图标）
- 安装一次后，用户级后台服务（LaunchAgent `io.cosmo-dual.antigravity`）会随登录自动常驻。
- 以后直接从 Dock、访达或「应用程序」点击 **Antigravity 原图标**即可自动挂载。
  - 从原图标冷启动时，后台会在前 5 秒内请求应用正常退出一次并用本机桥接参数（`--remote-debugging-port=0`）重新拉起，窗口或 Dock 图标可能短暂闪动一次。
  - 若希望零闪动直启，也可以直接使用安装时创建的 `~/Applications/Cosmo Dual.app`（可固定到 Dock）。
- 如果安装时 Antigravity 已经在运行，先保存工作，完全退出（`Cmd+Q`）后重开，或运行 `./cosmo-dual.command restart`。

#### 3. 常用命令
```sh
./cosmo-dual.command install     # 安装 / 覆盖升级并启动后台监视服务
./cosmo-dual.command open        # 带本机桥接打开 Antigravity
./cosmo-dual.command restart     # 请求正常退出并带桥接重启
./cosmo-dual.command status      # 查看安装、后台服务与窗口挂载状态
./cosmo-dual.command uninstall   # 卸载并立即恢复原界面
```

---

### Windows 安装与使用

#### 1. 一键安装
将仓库完整解压到固定目录后，进入 `windows/` 目录，**双击 `install.cmd`**（或使用 PowerShell）：

```powershell
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\windows\run-windows.ps1 -Action install -InstallNode
```

#### 2. 日常启动（原图标零重开直启）
- 安装器会自动为桌面、开始菜单和任务栏固定区现有的原版 `Antigravity` 快捷方式补上 `--remote-debugging-port=0`（不触碰安装目录文件，卸载时 100% 自动还原）。
- 日常直接点击**原版 Antigravity 图标**即可一次启动、毫秒级挂载并播放开屏动画；同时桌面也提供 `Cosmo Dual` 快捷方式作为备用入口。

#### 3. 常用命令与详细文档
- 双击 `windows/` 目录下的 `status.cmd` / `restart.cmd` / `open.cmd` / `uninstall.cmd`
- 详细说明见 [windows/README-WINDOWS.md](windows/README-WINDOWS.md)
- AI Agent 自动化安装指南见 [windows/AGENT-INSTALL.md](windows/AGENT-INSTALL.md)

---

### 插件内设置
挂载成功后，打开 Antigravity **「设置 → 外观」**，点击带图标的 **「Cosmo Dual」** 即可随时调整：
- 插件总开关
- 界面语言（自动 / 9 种语言）
- 动态效果档位（静态 / 均衡 / 沉浸）
- 开屏动画与启动音效开关

所有偏好自动持久化至本地 `config.json`，重启后自动记忆。

---

## 挂载原理与目录说明

| 平台 | 独立安装目录 | 后台常驻方式 | 挂载机制 |
| :--- | :--- | :--- | :--- |
| **macOS** | `~/Library/Application Support/Cosmo Dual/runtime` | LaunchAgent `io.cosmo-dual.antigravity` | 读取 `DevToolsActivePort` → 环回 `127.0.0.1` CDP 注入 |
| **Windows** | `%LOCALAPPDATA%\Cosmo Dual\runtime` | 开机启动项 `Cosmo Dual.vbs` | 原版快捷方式直带 `--remote-debugging-port=0` → 环回 CDP 注入 |

### 项目结构
```text
.
├── cosmo-dual.mjs          # macOS 主入口（打包、LaunchAgent、CDP 挂载、状态检查）
├── cosmo-dual.command      # macOS 双击启动脚本
├── cosmo-dual.icns         # macOS 应用图标
├── plugin.json             # macOS 元数据与版本号
├── src/                    # 跨平台共享主题、着色器、看板、滑杆与九语源码
│   ├── renderer.js         # 主题装配与卸载清理
│   ├── scene.js            # WebGL / Canvas 2D 宇宙场景与设置面板
│   ├── space.glsl          # 宇宙星球、星环与星云着色器
│   ├── theme.css           # 深空星渊 & 白夜星云样式表
│   ├── dashboard.js        # 配额、概览、模型用量与输入区遥测
│   ├── effort.js           # 模型菜单流光多档推理滑杆
│   ├── language.js         # 九种插件语言词库
│   ├── localization.js     # 简体中文宿主界面翻译与自动礼让
│   ├── splash.js           # 5 秒粒子开屏品牌动画
│   ├── splash-sound.js     # Web Audio 合成启动音效
│   ├── code-rain.js        # 装饰性代码雨（内置样例，不读取本地文件）
│   ├── caret.js            # 输入区光效与光标细节
│   └── sidebar-loader.js   # 侧边栏 5×5 脉冲点阵思考动效
├── windows/                # Windows 安装脚本、守护进程与文档
├── tests/                  # Node.js 内置单元测试
└── assets/screenshots/     # 主题展示截图
```

---

## 本地开发与测试

项目零外部依赖，直接使用 Node.js 22+ 内置测试运行器：

```sh
# 校验脚本打包与语法
node cosmo-dual.mjs check

# 运行全部单元测试
node --test tests/*.test.mjs
```

> 修改 `src/` 下的任意源码后，重新运行一次 `install` 即可热更新到正在运行的 Antigravity 窗口。若新增或重命名 `src/` 文件，请同步更新 `cosmo-dual.mjs` 与 `windows/cosmo-dual-windows.mjs` 中 `bundle()` 的资源列表。

---

## 隐私、安全与独立性声明

- **独立第三方扩展**：Cosmo Dual 为开源社区项目，与 Google 无隶属或官方合作关系。
- **零凭据接触 & 零外联**：不修改 Antigravity 应用包，不读取、存储或外传任何 OAuth Token / 登录凭据，不代理或篡改模型推理请求，不向任何外部服务器发送数据。
- **严格环回隔离**：入口严格校验 `127.0.0.1` 环回地址、页面标题、页面路径和 WebSocket 端点，并在注入层二次校验 `location.origin`（绝不在外部登录/鉴权页面执行脚本）。
- **使用提示**：本机挂载依赖 Electron 的 `--remote-debugging-port=0` 环回随机调试端口，仅建议在你信任的个人设备上使用。

---

## License

本项目基于 [MIT License](LICENSE) 开源。
