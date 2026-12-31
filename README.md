<div align="center">

<img src="docs/banner.svg" width="100%" alt="LuckyDraw Banner" />

# 🎉 LuckyDraw 幸运抽奖

**为年会 / 晚会大屏而生的双玩法抽奖舞台：主题开场秀 + 全员入圈碰撞抽人 + 幸运大转盘抽礼**

三主题专属开场秀（支持自定义视频替换）、中奖者放大特写、本轮奖项小名单汇总、主持人控场节奏、3D 水晶礼盒待机；纯前端零后端，所有数据只留在现场电脑的浏览器里。

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![Vue 3.5](https://img.shields.io/badge/Vue-3.5-42b883?style=for-the-badge&logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![Vite 6](https://img.shields.io/badge/Vite-6-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PWA Ready](https://img.shields.io/badge/PWA-ready-5a0fc8?style=for-the-badge)](https://web.dev/progressive-web-apps/)
[![No Backend](https://img.shields.io/badge/backend-none-success?style=for-the-badge)]()
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=for-the-badge)](CONTRIBUTING.md)

### 🚀 [在线体验](https://zcs44944.github.io/lucky-draw/) · [开场秀演示](https://zcs44944.github.io/lucky-draw/?demo=1&intro=1) · [名单演示](https://zcs44944.github.io/lucky-draw/?demo=1) · [转盘演示](https://zcs44944.github.io/lucky-draw/?demo=1&mode=wheel) · [部署](#-部署)

</div>

---

## 🖼️ 界面轮播预览

<div align="center">
  <img src="docs/carousel.gif" width="100%" alt="LuckyDraw 大屏轮播：主题开场秀 / 水晶礼盒待机 / 全员入圈碰撞 / 圈中锁定 / 中奖特写 / 本轮汇总 / 幸运大转盘 / 中奖总榜" />
  <br/><br/>
  <strong>真实大屏界面截图（名单均为张三、李四等通用假名演示数据）</strong>
</div>

<details>
<summary>📂 点击展开高清截图预览（默认收起）</summary>

| 场景 | 预览 |
| --- | --- |
| 🎬 主题开场秀 · 星际深空（大 Logo / 活动 Logo 与「开启年度盛典」） | <img src="docs/preview-intro.png" width="480" alt="星际深空开场秀" /> |
| 🎬 主题开场秀 · 盛典金红（红幕拉开 + 双聚光灯） | <img src="docs/preview-intro-festive.png" width="480" alt="盛典金红开场秀" /> |
| 🎬 主题开场秀 · 极简白昼（柔光几何与白卡片徽标） | <img src="docs/preview-intro-minimal.png" width="480" alt="极简白昼开场秀" /> |
| 💎 3D 水晶礼盒待机（深空地平线弧光） | <img src="docs/preview-draw.png" width="480" alt="水晶礼盒待机" /> |
| 🌐 全员名单入圈碰撞（刻度能量环 + 碰撞闪光） | <img src="docs/preview-rolling.png" width="480" alt="全员入圈碰撞" /> |
| 🎯 圈中金色锁定下一位（星芒光环，席位不露名字） | <img src="docs/preview-spotlight.png" width="480" alt="圈中金色锁定" /> |
| ✨ 落位弹出 + 圈内名字同步消失（显示部门与工号） | <img src="docs/preview-reveal.png" width="480" alt="落位弹出与圈内同步消失" /> |
| 🔍 中奖者单人放大特写（姓名 / 部门 / 工号） | <img src="docs/preview-closeup.png" width="480" alt="中奖者放大特写" /> |
| 📋 本轮奖项小名单汇总（可单独导出本轮 Excel / CSV） | <img src="docs/preview-summary.png" width="480" alt="本轮奖项汇总" /> |
| 🎡 幸运大转盘（直接抽礼物，抽空自动锁定） | <img src="docs/preview-wheel.png" width="480" alt="幸运大转盘" /> |
| 🏆 按奖项排名总榜（主要导出入口：Excel / CSV） | <img src="docs/preview-final.png" width="480" alt="中奖名单总榜" /> |
| 🏮 盛典金红风格（鎏金红礼盒 + 独立舞台光效） | <img src="docs/preview-festive.png" width="480" alt="盛典金红" /> |
| ◻️ 极简白昼风格 | <img src="docs/preview-minimal.png" width="480" alt="极简白昼" /> |
| ⚙️ 分组极简设置页（统一开关与弹窗） | <img src="docs/preview-settings.png" width="480" alt="设置页" /> |
| ✨ 外观与配音（主题、Logo、开场秀视频上传） | <img src="docs/preview-settings-appearance.png" width="480" alt="外观与开场视频设置" /> |
| 📊 「结果与数据」标签（名单与转盘的结果导出、清空分开管理） | <img src="docs/preview-data-settings.png" width="480" alt="结果与数据标签" /> |

</details>

---

## 🎯 两套玩法，一台电脑全搞定

主界面顶部只有一个极窄胶囊切换：`名单抽奖` ｜ `幸运大转盘`，其余配置都在右上角「⚙ 设置」里提前完成。

### 🎬 开场秀：先来一场大屏仪式感

- **三套主题各有专属开场**：不是同一套动画换颜色，科技星空能量环 + 斜体流光标题、金红幕布拉开 + 双聚光灯、极简柔光几何各有独立构图与动效
- **大 Logo 登场**：上传的活动 Logo 会出现在开场中心徽标位；未上传时显示主题专属徽标，随后带出活动名称
- **自定义视频替换**：在「设置 → 外观与配音」上传 MP4 / WebM 开场视频（单个不超过 80MB，保存在本机 IndexedDB，不上传服务器），下次启动自动替换内置开场
- **开启年度盛典才进场**：内置开场动画结束后（或视频播放结束后）才出现发光胶囊「开启年度盛典」，点击后舞台转场进入主抽奖页；右上角「跳过开场」可随时直接呼出按钮，偏好里也可关闭开场秀

### 玩法一：名单抽奖（抽人）

1. **导入名单**（支持手输一人、逗号/顿号/空格/跨行批量粘贴自动去重、CSV、`.xlsx / .xls` 表格预览导入）
2. **编排奖项**：按排名从上到下抽取（如先三等奖后特等奖，也可自行排序），拖拽或 ↑↓ 调整
3. **开始抽奖**：
   - 待机画面：发光水晶礼盒 / 红金礼盒悬浮，星环围绕旋转，胶囊「开始抽奖」按钮
   - 按下开始：所有候选人名字真实进入圆形能量场**相互碰撞**（不是与结果无关的假滚动）
   - 抽出中奖者：圈中对应名字先**金色点亮锁定**，随后名字光牌沿弧线从圈中实时位置飞出，**圈内该名字同步消失**，光牌落到席位瞬间弹出大奖卡
   - **每位中奖者单人特写**：落位后立即全屏放大展示该员工的 **姓名 · 部门 · 工号**（大字号居中 + 光环彩带），随后归位到右侧席位卡
   - 同奖项内点击「继续抽奖」后，圈内会先做一次冲刺碰撞滚动再锁定下一位，绝不按下就直接蹦名字
4. **本轮汇总小名单**：同一个奖项的中奖者全部抽完（例如二等奖 5 人全部揭晓）后，右侧会切换为**本轮该奖项小名单汇总**，可炫一下也可单独导出本轮 Excel / CSV；整场结束后仍以按奖项排名的大总榜作为主要展示与整场导出入口
5. **主持人控场（核心机制）**：
   - **每个奖项抽完必停**：例如特等奖只有 1 人，弹出后就停在大屏给主持人串词，按下「继续抽奖」才开始下一项
   - **同一奖项多人是否逐个等待**：后台开关「多人中奖时，每出一个都等我按继续」
     - **开（默认）**：每弹出 1 位就暂停，按一次「继续抽奖」（或空格）再出下一位，避免惊喜一次性全放完
     - **关**：同一奖项内按设定间隔自动接连弹出；但奖项之间仍暂停等主持人
   - 最后一个奖项也会定格展示，主持人按「查看中奖名单」进入总榜
6. **总榜与导出**：按奖项排名完整呈现（姓名、部门、工号、奖项、时间等），一键导出 **Excel(.xlsx)** / **CSV**

### 玩法二：幸运大转盘（直接抽礼物）

适合**让同事轮流上台亲手抽礼品**、盲盒环节、阳光普照暖场，或给特定环节发特殊奖励：

- **抽的是礼物不是人名**：转盘扇区是耳机、充电宝、保温杯等礼物图标与名称，抽完弹出精美礼物卡
- **份数 = 格数（不用懂权重百分比）**：某礼物有几份就占几格；抽中 1 份库存减 1，抽空自动下盘，多几份就更容易中
- **「谢谢参与」兜底**：可开关，开启后额外多 1 格谢谢参与（只占 1 格，不过度稀释奖品）
- **记录上台人（选填开关，默认关）**：开启后转盘下方可输入上台同事姓名，或点「🎲 随机请一位」从名单抽一位上台人，抽完自动记录「谁中了什么」
- **真实物理手感**：外圈带分格拨柱，指针摆幅与转盘实时角速度联动（快转大摆、慢转小拨、停稳即停不空抖）；停稳后转盘保持在落点位置不动，下次开转才从当前位置继续加速
- **奖池抽空自动锁定**：全部礼物抽完后，中心按钮与转动按钮会一起禁用并显示「奖池已抽空」，**不再产生任何中奖记录（包括谢谢参与）**；到「结果与数据」补满库存后自动恢复
- **活动 Logo 全舞台联动**：上传活动 Logo 后自动展示在开场秀中心、大屏左上角、待机标题区与中奖总榜（支持移除，等比不裁切）
- **完全独立不冲突**：转盘礼物、库存、领奖记录使用独立的本地存储键，**不占用名单抽奖的「不重复」名额，也不混入名单中奖总榜**
- **独立导出与重置**：一键导出转盘领奖 Excel / CSV（方便行政按名单发礼品）、补满库存、重置库存并清空转盘记录（保留确认弹窗）

## 🕹️ 舞台特效与年会现场贴心细节

- **全员入圈碰撞的精致特效**：外圈刻度能量环、旋转光弧、名字药丸顶部柔光，名字互相撞击瞬间有扩散闪光；锁定目标时配星芒光环与旋转虚线环，中奖大卡落地时带光圈、彩带与高亮
- **全屏单人特写 + 本轮汇总**：每位中奖者都有独立放大的姓名 / 部门 / 工号特写，单个奖项抽完后再出现本轮小名单（支持单独导出本轮 Excel / CSV），总榜完整保留供整场导出
- **三个听得懂的规则开关**：`每人最多中奖一次`、`启用内定名单（必抽人员）`、`多人中奖时每出一个都等我按继续` —— 没有任何黑话术语
- **彩排后一键恢复**：设置页「清空已抽记录（保留全部名单）」只清中奖历史释放名额，防止彩排抽过的人正式抽不能再中
- **内定对应奖项**：默认关闭；开启后配置「某人 → 必中某奖项」，中奖卡与总榜如实标注「内定」快照
- **灵活节奏设置**：可调圈内碰撞滚动秒数、自动接连弹出间隔秒数（开启逐个等待时无需纠结间隔）
- **全屏投屏 + 键盘控场**：右上角一键全屏（Esc 退出）；`Space` 开始 / 继续 / 转动转盘，`Esc` 关闭弹窗
- **MP3 配音**：支持上传 5MB 以内 `.mp3` 作为抽奖背景配音（存 IndexedDB），未上传时使用 Web Audio 程序合成提示音
- **数据安全**：所有弹窗统一风格、支持 `Esc` 关闭；危险清除需二次确认（清除全部数据需手动输入「清除」），不影响同域其他网站数据

## 🎨 三套独立风格（不是简单换色）

| 风格 | 背景与舞台装饰 | 礼盒、转盘与开场秀 | 字体气质 |
| --- | --- | --- | --- |
| 🌌 **星际深空**（默认） | 深空蓝渐变、星轨透视网格、地平线双弧光带、全息光环 | 冰蓝水晶礼盒 + 星环；霓虹发光科技转盘；星空能量环 + 斜体流光标题开场 | 等宽数字 + 科技无衬线 |
| 🏮 **盛典金红** | 红金天鹅绒光幕、双侧聚光灯束、金箔飘落、雕花金框 | 红金鎏金礼盒 + 金环；金边彩灯庙会展销转盘；红幕拉开 + 双聚光灯开场 | 典雅衬线 |
| ◻️ **极简白昼** | 明亮留白、柔和渐变光斑、细线同心圆 | 清透水晶礼盒 + 柔蓝光环；奶油色柔光转盘；柔光几何 + 白卡片徽标开场 | 克制无衬线 |

所有动画只使用 `transform / opacity` 或 Canvas 变换，并兼容系统「减少动态效果」（`prefers-reduced-motion`）设置。

## ✨ 特性对比

| 对比项 | LuckyDraw | 常见在线抽奖工具 |
| --- | --- | --- |
| 抽奖模式 | ✅ 全员入圈碰撞抽人 + 独立大转盘抽礼物双模式 | ⚠️ 通常只有单一模式 |
| 开场仪式感 | ✅ 三主题专属开场秀，支持上传自定义视频替换 | ⚠️ 通常直接进入主界面或固定片头 |
| 名单与结果关联 | ✅ 抽中者从圈内自己的实时位置飞出落位，并单人放大特写 | ⚠️ 常见假滚动后硬切名字 |
| 奖项展示 | ✅ 每位中奖者大特写 + 单奖项本轮小名单 + 整场总榜 | ⚠️ 通常只有最终列表 |
| 主持人控场 | ✅ 奖项间必停，奖项内逐个等待可开关 | ⚠️ 一键自动放完或只能手动下一页 |
| 数据归属 | ✅ 只在你自己的电脑浏览器里 | ⚠️ 上传到别人服务器 |
| 断网可用 | ✅ PWA 离线可跑 / 本地静态服务运行 | ❌ 依赖网络 |
| 随机算法 | ✅ 开源、`crypto` 随机 + 无偏拒绝采样 | ❌ 黑盒，无法验证 |
| 导入导出 | ✅ 手输 / 分隔符 / Excel 导入；名单与领奖双 Excel 导出 | ⚠️ 格式受限 |
| 费用 | ✅ 免费、MIT | ⚠️ 常需付费解锁 |

## 🧩 快速开始

```bash
git clone https://github.com/zcs44944/lucky-draw.git
cd lucky-draw

# 为项目单独配置匿名提交身份
git config user.name "LuckyDraw Contributors"
git config user.email "contributors@luckydraw.local"

pnpm install
pnpm dev          # 本地开发
pnpm typecheck    # TypeScript strict 类型检查
pnpm lint         # ESLint（拦截 Math.random）
pnpm test         # 单元测试
pnpm test:stat    # 手动运行统计分布检验
pnpm build        # 构建到 dist/（默认 base 为 /lucky-draw/）
```

> 💡 预览参数（仅在带 `demo=1` 时生效，注入通用假名，不会污染正常首次使用）：
> - `?demo=1`：注入 34 位假名与 4 个奖项
> - `&theme=tech` / `festive` / `minimal`：切换主题
> - `&preview=rolling` / `spotlight` / `reveal` / `pause-winner` / `closeup` / `pause-prize` / `prize-summary` / `final`：直接预览对应大屏状态
> - `&mode=wheel`：直接进入幸运大转盘；`&mode=wheel&preview=wheel-result`：预览转盘抽中礼物卡
> - `&intro=1`：强制预览当前主题开场秀（可配合 `&theme=` 查看三套主题不同开场）

## 🌐 部署

### GitHub Pages

本仓库已配置 `.github/workflows/deploy.yml`：推送 `main` 自动跑 CI 并发布到 Pages。

1. `vite.config.ts` 默认 `base: '/lucky-draw/'`（Fork 到其他仓库名时请同步修改）
2. 仓库 **Settings → Pages → Build and deployment** 选择 **GitHub Actions**
3. 推送 `main`，部署完成后访问 `https://<username>.github.io/<repo-name>/`

### 离线局域网 / 现场无网使用

`vite build` 默认产物使用 `/lucky-draw/` 绝对路径；**本地直接静态服务离线包请用相对路径构建**：

```bash
pnpm install
pnpm exec vite build --base=./
```

然后将 `dist/` 与 [`docs/打开方式.txt`](docs/打开方式.txt) 打包为 `lucky-draw-offline.zip` 拷到现场电脑，解压后运行：

```bash
npx serve dist
# 或进入 dist 目录后：python -m http.server 3000
```

> ⚠️ 直接双击 `index.html` 会受浏览器本地文件 CORS 与自动播放策略限制，请用静态服务打开。
>
> 📌 **PWA 边界**：Service Worker 仅在 **HTTPS 或 `localhost`** 生效；用局域网 IP（如 `http://192.168.x.x:3000`）打开时抽奖功能正常，但无法安装 PWA 与离线缓存。

## ⚖️ 公平性说明

- 随机源统一 `crypto.getRandomValues()`，不使用 `Math.random()`（ESLint 配置强制拦截）
- 抽样用**拒绝采样**消除取模偏差，洗牌用 **Fisher–Yates**，均为无偏算法
- 名单抽奖核心位于 [`src/utils/drawCore.ts`](src/utils/drawCore.ts)，转盘抽奖核心位于 [`src/utils/wheelCore.ts`](src/utils/wheelCore.ts)，随机源位于 [`src/composables/useRandom.ts`](src/composables/useRandom.ts)，全部为不读写 store 的纯函数，可逐行审计
- 转盘用「先无偏随机选中扇区下标 → 再计算旋转目标角度停在该扇区内部」的方式，动画结果与随机结果严格一致
- 配套单元测试覆盖抽样均匀性、碰撞与旋转停点落区、主持人控场状态机、转盘库存扣减与一键清除边界（`pnpm test:stat` 可手动跑统计分布测试）
- 状态锁 `drawStore.isDrawing` 统一管理（含主持人暂停期间），内存级锁刷新即释放，抽奖中不建议刷新页面
- 碰撞动画初始位置使用黄金角与确定性三角函数排布，同样不使用 `Math.random()`

## 🕵️ 关于「内定 / 必抽人员」透明声明

- 默认关闭，在设置页手动开启并指定「某人 → 必中某奖项」
- 内定开关关闭时，算法层直接丢弃内定表（等价空对象）；开启时优先满足内定名额，再随机补足剩余名额并洗牌，避免从顺序看出内定
- 「每人最多中奖一次」开启时，已在前面奖项中过奖的内定人员不会再次抽中
- 中奖结果带有当时的 `isFixed` 布尔快照（UI 显示「内定」标签），后续修改内定表**不会回溯改写**已产生的历史记录
- 内定变更会写入本地自查日志（`AdminLog`），但日志仅保存在本地、**无防篡改**，不构成强证据；本工具不设密钥门槛。**透明比隐藏更值得信任。**

## 🔐 隐私

- 无后端，无统计埋点，无第三方上报
- 所有名单、奖项、转盘配置与记录、MP3、Logo 与自定义开场视频均保存在当前浏览器的 `localStorage` 与 IndexedDB
- 设置页「清除全部数据」严格限定删除 `luckydraw:` 前缀 key 与 `luckydraw-assets` / `luckydraw-snapshots` 两个指定 IndexedDB（带 5 秒超时兜底），绝不调用 `localStorage.clear()`，不碰同域其他应用数据

## 🤝 参与贡献

欢迎 Issue、PR 与主题投稿。请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)，并遵循 Conventional Commits；所有提交统一使用匿名署名 `LuckyDraw Contributors`。

## 📄 License

MIT © LuckyDraw Contributors

---

<div align="center">

### ☕ 赞赏码

如果这个项目帮到了你，欢迎请我喝杯咖啡～

<img src="docs/reward-code.png" width="260" alt="赞赏码" />

<br/>
<sub>编码不易 · 感谢每一份支持 ✨</sub>

</div>
