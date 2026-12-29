# 折光迷阵 · PRISM RELAY

[English](README.md) · RC3.3 · 2026-12-29 · B2 · #07318 · 中等难度 · 原生 Canvas 2D · 六关解谜

**解压后，双击 [reference/index.html](reference/index.html)，用 Chrome 或 Edge 直接玩。** 游戏可全程断网运行，无需账号、服务器、构建或安装依赖。前两关带你熟悉操作，RC3 重新设计了后四关。想自己解谜的话，先玩完再看攻略和测试记录。

![第一关的天文台、光源、中央镜面和接收器](evidence/screens/01-start.png)

## 怎样操作

点击或轻触镜面所在的方格，每次转 90°。任何光束都能点亮任意接收器。让所有圆环的中心**同时出现星芒**，再按“下一关”。棋盘上方显示当前点亮数、目标总数和本关步数。

每过一关，天文台就恢复一件仪器。先让寻星镜对焦，再让反射镜架归位、穹顶开启、双星仪上的两颗星合相、浑仪的内外环联动，最后用主望远镜连成完整星图。修复成果会保留到后续关卡。撤销通关的那一步，就能看到本关仪器退回修复前的状态。

- “撤销”（`Z`）退回上一步，“重置”（`R`）恢复本关初态。通关后两者仍可用。
- **提示默认关闭。** 点右上角“？”打开“解题提示”，就能用“提示”按钮或 `H` 键查看最优下一步，不会自动转镜。关闭时清除提示圈。切换语言、重置、换关和重玩保留设置，刷新页面后恢复关闭。
- 按 `Tab` 聚焦棋盘，方向键循环选择镜面，空格或回车转镜。用鼠标点过镜面后，保持鼠标不动按回车，会再转同一面。点问号查看图例，按 `Esc` 关闭。浏览器支持时可切换全屏。
- 游戏默认英文，点右上角“中文”或“EN”随时切换，进度保留。开启系统的“减少动态效果”设置，即可用静态画面查看每次操作的结果。
- 第六关完成后显示全程步数。点“再玩一次”从第一关重开，保留当前语言。刷新页面则从英文版第一关重新开始。

## 文件导览

| 用途 | 入口 |
| --- | --- |
| 分发题目 | 只提供 [TASK.zh-CN.md](TASK.zh-CN.md) 和完整的 [starter/](starter/) 目录。[starter/index.html](starter/index.html) 可预览空棋盘和六个静态布局，不含解法。预览页点“中文”或“English”切换语言。参考实现、测试和试玩表请另行保留。 |
| 阅读成品 | [reference/](reference/) 可单独运行。参阅[规则和提示](reference/engine.js)、[关卡](reference/levels.js)、[操作](reference/game.js)、[双语文字](reference/languages.js)、[光学绘制](reference/optics-art.js)、[天文仪器](reference/observatory.js)和[全景](reference/landscape.js)。 |
| 试玩与评分 | [PLAYTEST.zh-CN.md](PLAYTEST.zh-CN.md) 含解法、坐标、每步灯数、反例和 100 分评分表。 |
| 查阅证据 | [ACCEPTANCE.zh-CN.md](ACCEPTANCE.zh-CN.md) 对应 R01–R08，可查[命令和退出码](evidence/commands.log)、[原始日志与截图](evidence/)和[修订与试玩记录](NOTES.zh-CN.md)。 |
| 核验权利与完整性 | [LICENSE.zh-CN.txt](LICENSE.zh-CN.txt) 说明授权对象和使用范围。[SOURCES.csv](SOURCES.csv) 逐文件记录来源和 SHA-256 校验值。 |

## 在解压根目录复测

检查脚本只用 Node.js 内置模块，无需 npm 安装。本次记录使用的环境为 Windows x64、Node.js **22.24.0 LTS**、Chrome **159.0.8154.113** 和 Edge **159.0.4402.78**。

### 必做规则测试

```sh
node -v
node --test
```

预期 21 项通过，失败、取消和跳过均为 0，退出码为 0。[回放与边界测试](tests/optics.test.cjs) 核对每步状态、反例和 1,000 次确定性随机撤销。[穷举测试](tests/exhaustive.test.cjs) 用[独立几何算法](tests/oracle.cjs) 核对 5,002 种朝向组合，并验证 56,730 次合法转镜。六关最少步数从 1 逐关递增到 6。

回放失败时，从本关初态按 [routes.json](tests/routes.json) 重放至日志标明的步数。数字是从 0 开始的镜面索引。穷举失败时，从初态按日志中的 `mask` 转镜，第 i 位为 1 就翻转第 i 面镜子，位号和镜面索引都从 0 起算。若测其他答卷，按[题面](TASK.zh-CN.md) R07 在独立目录操作。

### 参考成品与交付包检查

```sh
node --test qa/hints.cjs
node qa/mutations.cjs
node qa/difficulty.cjs
node qa/verify.cjs
```

- **提示选做，不计分。** 必做套件不调用 `hint`。独立的 7 项测试核对最短下一步、已解局面和无解题。
- 变异检查在临时副本中运行。换回起始工程的提示骨架，必做应全部通过，提示专项应失败。分别改坏反射规则和通关门槛，应触发对应的必做断言。正确识别这些预期失败后，脚本退出码为 0。
- [难度检查](qa/difficulty.cjs)遍历每关的所有朝向和合法转镜，只验证关卡设计，独立于评分。建议通关后再看[验证结果](evidence/difficulty.log)。
- 在未改动的包中核对完整性。脚本检查文件清单、摘要、授权用语、起始与成品关卡一致性、本地资源引用和常见敏感信息模式。清单不包含清单自身与 Git 元数据。请保留 UTF-8 编码及原换行符，新增日志和截图存放在包外。

### 可选的浏览器复测

```sh
node qa/browser.cjs chrome
node qa/browser.cjs edge
node qa/frames.cjs chrome
node qa/frames.cjs edge
```

在装有相应浏览器且允许启动本地进程的 Windows 环境运行。自定义安装位置可通过环境变量 `BROWSER_EXE` 指定对应浏览器的可执行文件。脚本使用独立的临时配置启动无头浏览器，关闭测试页网络，通过进程管道发送输入，结束后清理临时配置。

`browser.cjs` 单独打开起始工程，再分别用鼠标、键盘和模拟触控操作成品副本。预期末尾有 `PASS`，退出码为 0。另存截图时，指定一个包外且尚不存在的目录，例如 `node qa/browser.cjs chrome ../prism-shots`。

`frames.cjs` 在 1440 × 900 窗口中对第一关执行六次转镜和六次撤销，记录每次操作后约 300 毫秒内的动画回调间隔。实际耗时和画面像素因机器而异。模拟触控和回调间隔不能代表实体手机性能。

**复测时的输出目录**　日志里带有 `evidence/screens` 或 `evidence/motion` 的命令只用于首次采集。解压后直接运行上面的命令即可。已有目录不会被覆盖。Edge 测试使用独立的启动参数，无需更改浏览器设置。

### 仪器与回退附测

执行 `node qa/restoration.cjs chrome` 或 `node qa/restoration.cjs edge`。每关在修复中途撤销，对照修复前后的画布取样，检查减弱动态效果时的终态及换关后保留的灯光。需要另存[动作分帧](evidence/motion/instruments.png)时，在最后追加一个包外的新目录。
