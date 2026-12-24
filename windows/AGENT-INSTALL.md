# 给 Windows 安装 Agent 的任务说明（Cosmo Dual）

你需要在用户的 Windows 10/11 电脑上自动安装并验收 `Cosmo Dual`（Windows 版 `0.2.21`）Antigravity 主题插件。插件包含深空 / 白夜星云动态主题、冷启动动画与音效、九语界面（默认自动礼让防冲突）、推理强度滑杆、本地用量 / 配额看板（完整展示 5h 与周配额）、跨重启偏好持久化，以及自动为现有原版 Antigravity 快捷方式补加 `--remote-debugging-port=0`（点击原图标一步启动即挂载，卸载时完整还原）。

**执行原则**：全流程尽量自动完成，无需向用户反复确认；只有在检测到 Antigravity 已在运行且无本地桥接、需要用户先保存工作再重启时，才提示用户确认。

---

## 第一步：准备安装目录

1. 确认你已经拿到安装包 `cosmo-dual-windows-0.2.21.zip`（或已解压的插件文件夹）。
2. 如果拿到的是 `.zip` 压缩包，先完整解压到一个固定目录（不要直接在压缩包内运行，也不要解压到马上会清空的临时目录）。例如解压到 `%LOCALAPPDATA%\Cosmo Dual\package`：

```powershell
$zipPath = "<替换为压缩包的实际完整路径>\cosmo-dual-windows-0.2.21.zip"
$extractDir = Join-Path $env:LOCALAPPDATA "Cosmo Dual\package"
if (Test-Path $extractDir) { Remove-Item -Recurse -Force $extractDir }
Expand-Archive -Path $zipPath -DestinationPath $extractDir -Force
Set-Location $extractDir
```

> 如果解压后目录内多了一层 `cosmo-dual-windows-0.2.21` 子目录，请 `Set-Location` 进入包含 `run-windows.ps1` 和 `cosmo-dual-windows.mjs` 的那一层目录。

---

## 第二步：执行安装（支持直接覆盖升级旧版本）

**升级说明**：如果电脑上已经安装过旧版 `Cosmo Dual`（或更早的 `Cosmic Origin`），**无需先执行卸载**，直接运行下方安装命令即可自动覆盖升级：
- 自动卸载当前窗口中的旧版挂载并停止旧版后台监视进程；
- 自动将旧版目录备份到 `%LOCALAPPDATA%\Cosmo Dual\backup-*`（并迁出旧版 `Cosmic Origin` 及 `.gemini\config\plugins\cosmic-origin`），绝不删除备份；
- 自动保留原有 `%LOCALAPPDATA%\Cosmo Dual\config.json`（动态效果模式、语言、开机动画等已保存偏好不会丢失）；
- 自动替换为 `0.2.21` 新文件、为桌面 / 开始菜单 / 任务栏现有的原版 Antigravity 快捷方式补加 `--remote-debugging-port=0`（卸载时完整还原）、更新 `Cosmo Dual` 快捷方式和开机自启并启动新版后台进程；如果 Antigravity 已带着本地桥接打开，新版监视器会自动将新版本挂载到窗口中（若提示当前窗口无桥接，按第三步处理即可）。

**注意**：不要调用 `install.cmd` / `status.cmd` 等 `.cmd` 包装器（它们末尾带 `pause`，会阻塞自动化终端）。直接调用 `run-windows.ps1`：

```powershell
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1 -Action install -InstallNode
```

说明：
- 脚本会自动检测系统中已有的 Node.js 22+（支持 PATH、Program Files、nvm、Volta、Scoop、fnm 等常见路径）并验证内置 `WebSocket`。
- 若未找到 Node.js 22+，`-InstallNode` 会自动调用 `winget` 静默安装 Node.js LTS。
- 安装过程会自动校验脚本语法、安装到 `%LOCALAPPDATA%\Cosmo Dual\runtime`，并在 Antigravity 未运行时直接以本机随机环回桥接模式拉起它。

---

## 第三步：如果 Antigravity 安装前已打开且未启用桥接

如果安装输出提示 `Antigravity is already open without the local bridge`：

1. **禁止使用 `taskkill /F` 或 `Stop-Process -Force` 强杀 Antigravity**。
2. 先询问用户是否已保存 Antigravity 中的所有任务。
3. 得到用户确认后，执行优雅重启命令（向窗口发送正常关闭消息并重新以桥接模式启动）：

```powershell
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1 -Action restart
```

如果窗口因未保存弹窗未能自动关闭，请让用户手动关闭 Antigravity 后再次执行同一条 `restart` 命令。

---

## 第四步：验收检查

运行状态检查命令：

```powershell
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1 -Action status
```

### 必须满足的成功标准

检查返回的 JSON，确认以下字段全部达标：

1. `"installed": true`
2. `"watcher": true`
3. `"bridgeReady": true`
4. `"appPath"` 指向真实存在的 `Antigravity.exe`
5. `"windows"` 数组至少包含 1 项，且 `windows[0]` 满足：
   - `"version"` 为 `"0.2.21"`（与包内 `plugin.json` 一致）
   - `"renderer"` 为 `"webgl"` 或 `"fallback"`（优先 `"webgl"`，无独立 GPU 或远程桌面时 `"fallback"` 也可正常运行全部 Canvas 动画）
   - `"page"` 有值（如 `"home"` 或 `"chat"`）
6. 检查动画状态与原快捷方式字段：
   - `"mode"` 应与用户选择一致（首次默认 `"balanced"`，切换 `"immersive"` / `"static"` 后会写入 `config.json` 并在重启后自动保留，不再被 Windows 系统 `reducedMotion` 强制锁成 `"static"`）。
   - `"patchedShortcuts"` 列出已自动补加 `--remote-debugging-port=0` 的原版 Antigravity 快捷方式路径（桌面 / 开始菜单 / 任务栏）。

---

## 全部支持的操作

```powershell
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1 -Action check      # 仅校验脚本打包与语法
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1 -Action install -InstallNode
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1 -Action open       # 打开或唤醒带主题的 Antigravity
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1 -Action restart    # 优雅重启以挂载主题
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1 -Action status     # 输出 JSON 验收状态
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1 -Action uninstall  # 完整卸载并恢复原界面
```

---

## 安装位置参考

- 插件本体：`%LOCALAPPDATA%\Cosmo Dual\runtime`
- 配置、日志、备份：`%LOCALAPPDATA%\Cosmo Dual`
- 开机自启：`%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Cosmo Dual.vbs`（若系统禁用 VBScript，则自动回退为 `Cosmo Dual.lnk`）
- 桌面快捷方式：`桌面\Cosmo Dual.lnk`
- 开始菜单快捷方式：`%APPDATA%\Microsoft\Windows\Start Menu\Programs\Cosmo Dual.lnk`

---

## 故障排查

1. **找不到 `Antigravity.exe`**：
   - 先正常启动一次 Antigravity，让注册表或进程路径可被发现，再重新执行安装命令。
   - 若安装在自定义路径，先定位 `Antigravity.exe` 的完整路径，再在同一 PowerShell 会话中指定环境变量安装：
     ```powershell
     $env:ANTIGRAVITY_EXE = "D:\你的路径\Antigravity.exe"
     powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\run-windows.ps1 -Action install -InstallNode
     ```

2. **Node.js 22+ 安装或检测失败**：
   - 检查 `winget --version` 是否可用；不可用时可安装官方 Node.js 22+ LTS（`https://nodejs.org/`），重启终端确认 `node --version` >= `v22.0.0` 且 `node -e "console.log(typeof WebSocket)"` 输出 `function` 后重新运行安装命令。

3. **`installed: true` 但 `bridgeReady: false`**：
   - 让用户保存 Antigravity 工作并关闭所有 Antigravity 窗口，再运行 `-Action restart`。
   - 检查 `%LOCALAPPDATA%\Cosmo Dual\open.error.log`。

4. **`watcher: false`**：
   - 读取 `%LOCALAPPDATA%\Cosmo Dual\watch.error.log` 定位原因。
   - 若杀毒软件拦截了隐藏启动，确保 `%LOCALAPPDATA%\Cosmo Dual\runtime` 未被隔离，然后运行 `-Action open` 重新拉起后台监视进程。

5. **主题已挂载，但界面无动画或冷启动动画未播放**：
   - 检查 Antigravity「设置 → 外观 → Cosmo Dual」中「动态效果」是否为「均衡」或「沉浸」，以及「开机动画」开关是否已开启（「均衡」在鼠标移动、打字、切换页面时持续绘制，空闲时省电停帧；「沉浸」在窗口聚焦期间持续绘制，且重启后会自动保留上次选择）。
   - 冷启动品牌动画仅在完全关闭 Antigravity 后冷启动时播放（通过 `Cosmo Dual` 快捷方式、`open` / `restart` 命令，或在后台监视器运行时从原版 Antigravity 图标冷启动触发自动桥接）。

6. **配额或用量显示「未返回」**：
   - 属于宿主数据尚未就绪或暂时不可用，不影响主题安装；点击看板内「刷新配额 / 刷新统计」按钮即可重试。

---

## 禁止事项

- 不要删除 `%LOCALAPPDATA%\Cosmo Dual\backup-*` 备份目录
- 不要修改或覆盖 Antigravity 原应用安装目录中的文件
- 不要修改或删除用户的会话、项目及原有插件
- 不要使用 `taskkill /F` 等强制杀进程方式关闭 Antigravity

---

## 完成汇报格式

全部完成并验收通过后，向用户简明汇报：
1. 插件安装路径与版本号（`0.2.21`）
2. `status` 的关键验收结果（`installed`、`watcher`、`bridgeReady`、`renderer`、`theme`、`mode`、`patchedShortcuts`）
3. 告知用户日后**直接点击原有的桌面 / 开始菜单 / 任务栏 Antigravity 图标**即可自动挂载 Cosmo Dual 并播放启动动画（卸载时会自动还原原快捷方式；浅色/深色主题自动跟随、设置位于「设置 → 外观 → Cosmo Dual」且重启后自动记住上次选择的动态模式）
4. 如有仍需用户配合的事项（例如保存后重启），一并清晰提示。
