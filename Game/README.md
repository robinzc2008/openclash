# Game 游戏分流
`rewrite.yaml` 中的 `🎮 Game` 与 Steam、Google 同级，默认选择 `直连`。日常保持规则模式，玩游戏时启动雷神加速对应游戏；需要临时使用机场时，也可在 Game 组手动切换。
## 覆盖范围
来源为 [MetaCubeX/meta-rules-dat](https://github.com/MetaCubeX/meta-rules-dat/tree/meta/geo/geosite) 的以下域名集：
- `ea`：EA / Origin 及相关游戏，165 条。
- `ubisoft`：育碧 / Uplay / Ubisoft Connect，31 条。
- `rockstar`：R 星，7 条。
- `activision-blizzard`：动视暴雪 / Battle.net，52 条。
- `category-game-accelerator-cn`：仅提取雷神的 `leigod.com`、`leigod.cn`、`leigodjsq.com`，3 条。
初次合并共 258 条输入，Mihomo 去除冗余后为 256 条有效规则。准确来源提交、校验值和最新数量见 [sources.json](sources.json)。同时包含官网、登录、下载/CDN 等域名，无法仅凭厂商域名区分游戏对局流量。
## 文件与维护
- [Game.mrs](Game.mrs)：覆写实际使用的单一域名 MRS。
- [Game.list](Game.list)：可读的 `behavior: domain` 输入；裸域名表示精确匹配，`+.` 表示域名及子域名。
- [update_game_rules.py](update_game_rules.py)：下载、合并、去重并调用 Mihomo 编译、回读验证；只在全部校验成功后更新产物。
在本仓库本地副本中运行（需要 Python 3 和现有 Mihomo）：
```powershell
python -X utf8 Game/update_game_rules.py --mihomo "C:\Program Files\Sparkle\resources\sidecar\mihomo.exe"
```
脚本默认读取上游 `meta` 最新提交；如需复现某一版本，追加 `--ref <sources.json 中的 upstream_commit>`。更新后将 `Game.list`、`Game.mrs`、`sources.json` 一并提交，数量以上次生成结果为准。新增厂商时，在脚本 `PUBLISHERS` 中加入已核实存在的上游集合名并重新生成。
Sparkle 每 86400 秒检查本仓库的 MRS；这只会下载仓库中已有产物，不会自动运行生成脚本。更新远程覆写并应用后，Game 组保持“直连”。
## 匹配顺序与边界
`私有网络 → Steam 社区 → Steam 国内直连 → Steam 原分组 → Game → 其余原规则`。社区页面和社区专用静态资源进入 `🧩 Steam 社区`。默认的 `♻️ 日本-社区自动` 直接探测 `https://steamcommunity.com/`，按探测结果在日本节点之间切换。商店、客户端更新和游戏下载仍走原有 Steam 分流。游戏发布商域名继续进入 Game。
[Mihomo 官方文档](https://wiki.metacubex.one/config/rule-providers/)说明 MRS 只支持单一 `domain` 或 `ipcidr` 行为，无法将域名与 IP 混在一份 MRS 中。此次核查的 MetaCubeX `geo/geoip` 目录没有上述厂商的专属 IP 集合，因此没有添加猜测的 IP、宽泛端口或共享云服务网段。
这份域名规则不能保证识别裸 IP、无法关联域名的 UDP 或动态游戏服务器连接。`直连` 表示 Mihomo 不使用机场出站；雷神能否接管，还取决于雷神所选游戏及其与 TUN 的兼容情况。验收时请查看 Sparkle 连接：有域名的厂商连接应命中 `game_domain` 并走 `🎮 Game → 直连`；裸 IP 连接若仍进入机场，应先记录实际进程与目标地址，再针对性补规则。
仓库原有的 EA、Epic、Rockstar、Ubisoft、Steam、game_all 等旧 `.list` 保留，避免影响其他配置；本次 `rewrite.yaml` 新增的 Game provider 仅引用 `Game/Game.mrs`。
