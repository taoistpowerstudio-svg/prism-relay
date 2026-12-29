# 折光迷阵 · 验收对照

[English](ACCEPTANCE.md) · RC3.3 · 2026-12-29 · 本地复测

编号对应 [TASK.zh-CN.md](TASK.zh-CN.md)。下列结论针对参考成品，复测者可用 [PLAYTEST.zh-CN.md](PLAYTEST.zh-CN.md) 独立评分。

实测环境为 Windows x64、Node.js 22.24.0 LTS、Chrome 159.0.8154.113 和 Edge 159.0.4402.78。[命令记录](evidence/commands.log) 列出实际参数、退出码和原始输出文件。所有检查只用 Node 内置模块和相应的本机浏览器。

| 题面 | 检查方法和达标条件 | 本地结果与证据 |
| --- | --- | --- |
| R01 光路 | `tests/optics.test.cjs` 和 `tests/oracle.cjs`。第一关从 (2,0) 向右，在 (2,2) 折向下。点击一次必须折向上至 (0,2)。八种入射与镜面组合、停止位置、闭环和不同方向重访均须正确。 | 通过。[初态](evidence/screens/01-start.png)、[转镜采样](evidence/screens/01-motion.png)、[点亮](evidence/screens/01-lit.png)。两份浏览器日志中上下两格的光束像素读数相应反转。 |
| R02 同时点亮 | `tests/optics.test.cjs` 和 `qa/browser.cjs`。第四关依次转动索引 5、6、7 的镜面。先亮左灯，再熄灭，随后只亮右灯。只有 1/2 时不得前进。同一接收器被重复照射只能计一个。 | 通过。[先亮一灯](evidence/screens/04-trap.png)、[仍锁定](evidence/screens/04-locked.png)、[全亮](evidence/screens/04-binary.png)。可查浏览器日志第四关记录及规则日志中的 “Two hits”。 |
| R03 撤销重置 | `tests/optics.test.cjs`、`qa/browser.cjs`。连点同一镜面两次，撤销一次再重置。每点一次记一步，无效操作不改变状态，重置和换关后清空历史。通关后撤销要恢复原来的过关权限。 | 通过。[首关撤销](evidence/screens/01-undo.png)。规则测试含 1,000 次确定性随机撤销，第五、六关重置分别恢复 [1/2](evidence/screens/05-start.png) 和 [2/3](evidence/screens/06-start.png)。 |
| R04 六关递进 | 按 [routes.json](tests/routes.json) 从固定初态回放。全亮后，第五关试转 (3,1)，第六关分别试转 (1,5)、(3,6)、(5,4)。每次至少两束光脱靶，撤销后再试。 | 通过。[第五关](evidence/screens/05-shared.png) 从 2/2 降至 0/2，[第六关](evidence/screens/06-complete.png) 从 3/3 降至 1/3。`tests/exhaustive.test.cjs` 检查全部 20 种获胜朝向和每关获胜朝向数量。 |
| R05 离线与操控 | `qa/browser.cjs`、`qa/local-browser.cjs`。单独复制成品，断网打开。鼠标、模拟触控各走六关，缩放后点同一格再撤销，检查计数。首次打开时，画布宽度恰好为 300 像素也必须正确反射。第二关用鼠标和回车连续操作同一镜面，应回到原朝向且不能过关。重玩回到第一关。 | [Chrome](evidence/chrome.log) 和 [Edge](evidence/edge.log) 均通过。未发现页面外部请求、加载失败和脚本异常。[竖屏](evidence/screens/06-portrait.png)、[横屏](evidence/screens/06-landscape.png)。 |
| R06 起始工程和接口 | 单独打开起始工程。查看空棋盘及六份预览，核对物件数量。初态函数可用，其余接口保留骨架。成品规则在 Node 和浏览器均可用。 | 通过。[空棋盘](evidence/screens/starter.png)。两份浏览器日志列出资源与七种预览，`qa/verify.cjs` 还检查两份关卡逐字节相同。 |
| R07 复测与评分 | 在根目录执行 `node --test`。六关回放与负例均通过，失败、跳过、取消及退出码均为 0。评分权重为 40、30、15、15 分。 | 通过。[原始 TAP](evidence/node-test.log) 含 21 项测试、5,002 种朝向及 56,730 次合法单步转镜。遇到不可解、卡死或负例误判通关，直接判未通过。 |
| R08 来源与授权 | 逐项检查 [SOURCES.csv](SOURCES.csv)、[许可](LICENSE.zh-CN.txt) 与实际文件。在全新副本运行 `node qa/verify.cjs`。文件须齐全、摘要一致，授权须覆盖 AI 模型训练、评测、改写加工。 | 目录、摘要和文本检查通过。复核未发现打包的第三方素材、私人记录或凭据。清单自身与 Git 元数据除外，新增检查输出请放在包外。 |

## 关卡设计检查

运行 `node qa/difficulty.cjs` 单独[核验关卡设计](evidence/difficulty.log)，不计入评分。每种镜面朝向组合对应一个局面，每次转镜都通向一个相邻局面。脚本逐项遍历限制条件允许的所有走法，绕远路也计入。镜面和接收器索引均从 0 开始。

- [第三关](evidence/screens/03-branch.png)固定 (2,1) 不动，只能到达 64 个局面，均无解。[第四关](evidence/screens/04-trap.png)若先转索引 5 的镜子，再坚持让左灯常亮，只有 4 个局面可达，均无法通关。这个限制针对上述开局。
- 第五、六关若坚持亮灯数不减少，分别只能到达 16、24 个局面。若保留所有已点亮接收器的光路，不转动沿途镜面，则分别只能到达 16、8 个局面。两种限制下均无法通关。两关各有一种获胜朝向，初始已亮的每个接收器都要换一束光来点亮。
- 第六关按 `5, 9, 1, 10, 4, 6` 回放，亮灯数从 2 依次变为 1、1、1、1、2、3。三面共享镜的索引为 1、4、9。与 RC2 的对照见[修订记录](NOTES.zh-CN.md)。

## 参考成品附测

- [解题提示开关](evidence/screens/01-settings.png)默认关闭。浏览器检查覆盖关闭时 H 键无效、清除已有提示、保留步数与撤销以及通关后切换。
- 提示选做。[七项提示检查](evidence/hints.log) 覆盖 4,982 个未解状态、20 个已解状态及一道无解测试题。[变异测试](evidence/mutations.log) 用真实的起始提示骨架替换后，21 项必做仍全过，七项提示如期失败。改坏反射规则，必做失败 13 项。放宽成任一接收器点亮即通关，必做失败 10 项。检查器确认确为预期断言失败后才退出 0。
- 两款浏览器分别在 1440 × 900 和模拟触控 390 × 844 完整通关。另测 1024 × 600、1280 × 720、2560 × 1080、320 × 568、568 × 320、844 × 390、1080 × 2340 的布局和点击。切换语言保留关号、步数、通关权限、提示选择和撤销历史。未用实体手机测量性能。
- [Chrome](evidence/chrome-restoration.log) 与 [Edge](evidence/edge-restoration.log) 均记录到六种仪器及七种夜景。逐关打断修复、撤销或重置，画面可以复原。减弱动态效果时静帧与正常动画终态相同，换关后灯光保留，重玩回到初始画面。见 [分帧图](evidence/motion/instruments.png) 与 [计时边界](NOTES.zh-CN.md)。
