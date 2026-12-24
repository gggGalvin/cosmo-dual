# Cosmo Dual · Windows 版

这是 Antigravity 的独立 Windows 插件，包含与 macOS 版一致的全部动画效果与功能：

- **深空与白夜星云双主题（含标题栏一键切换）**：WebGL 动态宇宙背景（星球、星环、星系、流星、轨道光点、鼠标视差、代码雨与鼠标波纹、输入区边框流光与工作光点），自动跟随 Antigravity 浅色/深色模式切换「白夜星云（Cosmic Dawn）」浅色主题，并在顶部标题栏右侧按钮组左侧提供太阳/月亮一键切换按钮；WebGL 不可用或上下文丢失时自动切换 Canvas 2D 回退
- **冷启动品牌动画与音效**：通过快捷方式冷启动时播放 5 秒 Antigravity 粒子汇聚品牌动画与合成音效，随后平滑渐入主页或会话，单击或按 `Esc` 可跳过
- **九语界面与自动礼让汉化**：支持简体中文、繁體中文、English、日本語、한국어、Español、Français、Deutsch、Türkçe；默认「自动礼让」模式，检测到其他汉化插件或宿主已汉化时自动退避避免冲突，手动指定语言则直接生效
- **推理强度滑杆**：模型主菜单顶部提供无级渐变滑杆，普通档带微粒漂浮，最高档显示蓝紫/白夜极光高速拖尾；不支持推理档位的模型自动显示锁定态
- **本地用量与配额看板**：主页集成「模型配额（完整展示 5 小时配额与周配额，柔和连续渐变与内部晶体高光，并具备实时同步与防覆盖保护）」「概览（6 卡片 + 7/30/90 天活跃热力矩阵）」「模型」看板，以及聊天输入区实时速率 / 缓存命中率 / 上下文占比环 / 5h 与周配额双环悬浮气泡遥测
- **丝滑光感光标与侧边栏 5×5 点阵思考动效**：输入区提供跟手平滑流光光标；侧边栏运行中会话自动以 5×5 脉冲点阵替换原生 2×2 圆点（不遮挡悬停归档/更多按钮），并修复右上角悬浮按钮区浅色白底与输入框巡游光点柔光效果
- **完整设置开关与跨重启记忆**：在「设置 → 外观 → Cosmo Dual」中可随时开关插件、切换界面语言、选择动态效果（静态 / 均衡 / 沉浸）和启停开机动画与启动音效；偏好自动持久化至 `%LOCALAPPDATA%\Cosmo Dual\config.json`，重开 Antigravity（切换新本地端口）后仍继续沿用上次选择的模式；启动动画与动态背景以插件内设置为准，不再被 Windows 系统减动效标志锁死
- **原版 Antigravity 图标直启毫秒级挂载（零重开、完全可逆）**：安装时自动为桌面、开始菜单和任务栏固定区现有的原版 `Antigravity` 快捷方式补上 `--remote-debugging-port=0`（不碰 `app.asar` 或安装目录文件；卸载时 100% 自动还原原参数）；后台监视器直连 `DevToolsActivePort` 浏览器级 CDP WebSocket（`Target.setDiscoverTargets`）并取消热路径 PowerShell 阻塞，点原版图标打开主页瞬间即完成挂载并播放启动动画（无需进入对话才触发）

当前 Windows 版本为 `0.2.21`，适配基线为 Antigravity `2.36.0`（Windows 10 / Windows 11）。

## 最简单的安装与升级方法

> **覆盖升级旧版本**：如果电脑上已装过旧版 `Cosmo Dual` 或 `Cosmic Origin`，**无需先卸载**，直接解压新版并双击 `install.cmd` 即可自动覆盖升级（自动停旧进程、将旧版备份至 `%LOCALAPPDATA%\Cosmo Dual\backup-*`、保留 `config.json` 里的动态模式等偏好设置，并刷新全部快捷方式）。

1. 将整个压缩包完整解压到一个固定目录（不要只在压缩包预览窗口中直接双击）。
2. 双击 `install.cmd`。
3. 如果系统未安装 Node.js 22+，安装脚本会自动尝试通过 `winget` 安装 Node.js LTS（无需管理员权限，如用户级安装不可用会回退标准安装）。
4. 安装完成后，桌面和开始菜单会出现 `Cosmo Dual` 快捷方式，后台挂载服务会自动启动并尝试打开 Antigravity。
5. 日常**直接点击原版桌面 / 开始菜单 / 任务栏固定的 Antigravity 图标**即可一次启动自动挂载并播放启动动画（也可使用桌面 `Cosmo Dual` 快捷方式作为备用入口）。

> 如果想让 Windows 上的 AI Agent 自动帮你安装，直接把压缩包和 `AGENT-INSTALL.md`（或同目录下的 `WINDOWS-AGENT-INSTALL.md`）交给它即可。

## 如果 Antigravity 当时已经打开

安装器不会强制结束正在运行的 Antigravity，避免丢失未保存的任务。

1. 先在 Antigravity 中保存当前工作。
2. 正常关闭 Antigravity，或直接双击 `restart.cmd` 让脚本以正常关闭信号重启。
3. 也可以关闭后双击桌面的 `Cosmo Dual`。

> 安装后原版 Antigravity 快捷方式已自带 `--remote-debugging-port=0`（写入 `DevToolsActivePort`），点原图标即可直接挂载；若后续 Antigravity 自动更新重建了原快捷方式，重新运行一次 `install.cmd` 或使用桌面 `Cosmo Dual` 快捷方式即可。

## 验收

双击 `status.cmd`（或用 PowerShell 运行 `.\run-windows.ps1 -Action status`），应看到类似输出：

```json
{
  "installed": true,
  "watcher": true,
  "bridgeReady": true,
  "windows": [
    {
      "version": "0.2.21",
      "page": "home",
      "renderer": "webgl",
      "mode": "balanced",
      "theme": "dark",
      "animating": true,
      "reducedMotion": false,
      "quotaWindows": 6
    }
  ]
}
```

- 如果 `bridgeReady` 为 `false`，保存工作后运行一次 `restart.cmd`。
- 如果想让背景在空闲时也持续流畅动画，可在 Antigravity「设置 → 外观 → Cosmo Dual」中将动态效果切换为「沉浸」，重启后会自动记住该选择。

## 文件位置

- 插件目录：`%LOCALAPPDATA%\Cosmo Dual\runtime`（独立于 Antigravity 官方插件目录；旧版 `Cosmic Origin` 与 `%USERPROFILE%\.gemini\config\plugins\cosmic-origin` 会在升级或卸载时自动迁出）
- 配置、日志和备份：`%LOCALAPPDATA%\Cosmo Dual`
- 开机启动项：`%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Cosmo Dual.vbs`（无 VBScript 环境时自动回退为 `Cosmo Dual.lnk`）
- 桌面启动器：`桌面\Cosmo Dual.lnk`
- 开始菜单启动器：`%APPDATA%\Microsoft\Windows\Start Menu\Programs\Cosmo Dual.lnk`

主要日志：

- `%LOCALAPPDATA%\Cosmo Dual\watch.error.log`
- `%LOCALAPPDATA%\Cosmo Dual\open.error.log`

## 卸载

双击 `uninstall.cmd`（或运行 `.\run-windows.ps1 -Action uninstall`）。它会：

- 立即恢复当前 Antigravity 窗口的原界面
- 停止后台挂载进程
- 自动还原安装时为原版 Antigravity 快捷方式追加的 `--remote-debugging-port=0` 参数
- 删除桌面、开始菜单和开机启动快捷方式
- 将插件目录备份移至 `%LOCALAPPDATA%\Cosmo Dual\removed-*`

不会卸载 Antigravity，也不会修改或删除原有插件、设置、会话或项目。

## 在 Windows 上直接修改源码并生效

本安装包为 **100% 开源明文源码**（无编译二进制、无混淆压缩），解压到任意工作目录即可直接修改：

- **Windows 挂载 / 守护进程 / 快捷方式**：`cosmo-dual-windows.mjs`、`run-windows.ps1`
- **主题样式与浅色白夜星云**：`src/theme.css`
- **动态背景 / 场景 / 设置面板 / 标题栏叠加**：`src/scene.js`、`src/space.glsl`、`src/code-rain.js`
- **冷启动品牌动画与音效**：`src/splash.js`、`src/splash-sound.js`
- **用量与配额看板 / 遥测**：`src/dashboard.js`
- **推理强度滑杆**：`src/effort.js`
- **输入光标与侧边栏 5×5 点阵思考动效**：`src/caret.js`、`src/sidebar-loader.js`
- **九语词条与宿主汉化**：`src/language.js`、`src/localization.js`、`src/renderer.js`

改完任意文件后，在解压目录打开 PowerShell 执行以下两步即可验证并热更新到正在运行的 Antigravity：

```powershell
# 1. 校验语法与打包是否正常（零依赖，只需 Node.js 22+）
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1 -Action check

# 2. 覆盖安装到 %LOCALAPPDATA%\Cosmo Dual\runtime 并重启后台监视器使其立即生效
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1 -Action install
```

> 提示：注入页面的 `src/*.js` 内请保持零 `console.*` 输出，避免污染宿主错误遥测；新增源文件时同步更新 `cosmo-dual-windows.mjs` 中 `bundle()` 的资源列表。

## 独立性与安全说明

Cosmo Dual 为独立第三方外观与本地统计扩展，与 Google 无隶属或官方合作关系。插件不修改 Antigravity 应用安装文件，不读取或外传登录凭据 / OAuth Token，不代理模型请求，也不向任何外部服务器发送数据。配额查询跨窗口共享 5 分钟缓存并内置强制刷新冷却与限流退避；每次通过启动器打开 Antigravity 均使用新的随机 `127.0.0.1` 环回调试端口，仅应在可信个人设备上使用。
