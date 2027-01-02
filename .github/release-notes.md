# v0.7.1

Android versionCode **83** · iOS buildNumber floor **83** · HarmonyOS versionCode **1000234**

## 中文

### 新功能

- **DS Bot** 支持 Router 模式，可管理 Worker 会话并在手机上接收通知。
- **DSH Grind 课堂** 支持上传 EPUB、搜索备考资料、设置学习要求和随堂追练。中断后可以继续播放。
- **移动端** 新增越南语，可跟随系统语言。手机和平板的设置分类现已统一，平板保留双栏导航。

### 性能与修复

- **会话列表** 分页加载 Harness 会话，按需读取工作区摘要。修复会话较多时部分已登记工作区的会话不显示的问题。
- **文件下载** Codex 和 ACP 支持在授权范围内使用二进制传输。局域网下载可走独立加密通道，TURN 和 Relay 下载可并行处理多个分块。
- **兼容性** 修复 DSH 0.3 工作区文件访问问题，支持自动识别 OpenCode Desktop 内置的命令行工具。
- **交互** 修复 iOS 上从机器人菜单打开附件选择器失败、定时任务列表显示旧数据，以及群聊回复截断时表情符号损坏的问题。

## English

### New features

- **DS Bot** adds Router mode, Worker session management and mobile notifications.
- **DSH Grind** lets you upload EPUB books, search study materials, set learning goals and try follow-up exercises during lessons. You can also resume playback.
- **Mobile** adds Vietnamese and can follow the system language. Phones and tablets now share the same settings categories, with two-pane navigation on tablets.

### Performance and fixes

- **Session lists** now load Harness sessions in pages and fetch workspace summaries on demand. Large session lists no longer hide sessions from registered workspaces.
- **Downloads** support binary transfers within authorized Codex and ACP workspaces. LAN downloads can use a dedicated encrypted channel, and TURN and Relay downloads can keep multiple chunks in flight.
- **Compatibility** restores workspace file access on DSH 0.3 and adds automatic detection of the CLI bundled with OpenCode Desktop.
- **Usability** fixes the attachment picker in the iOS bot menu, stale scheduled task lists and broken emoji in shortened group replies.
