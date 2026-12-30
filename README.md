<div align="center">

<img src="docs/banner.svg" width="100%" alt="LuckyDraw Banner" />

# 🎉 LuckyDraw

**适合公司年会 / 多人活动的大屏抽奖工具：一个按钮开始，全部奖项自动连抽**

多列真实名单滚动、逐个揭晓、按奖项排名出总榜；纯前端零后端，所有数据只留在你的浏览器里。

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![Vue 3.5](https://img.shields.io/badge/Vue-3.5-42b883?style=for-the-badge&logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![Vite 6](https://img.shields.io/badge/Vite-6-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PWA Ready](https://img.shields.io/badge/PWA-ready-5a0fc8?style=for-the-badge)](https://web.dev/progressive-web-apps/)
[![No Backend](https://img.shields.io/badge/backend-none-success?style=for-the-badge)]()
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=for-the-badge)](CONTRIBUTING.md)

### 🚀 [在线体验](https://zcs44944.github.io/lucky-draw/) · [演示数据](https://zcs44944.github.io/lucky-draw/?demo=1) · [滚动演示](https://zcs44944.github.io/lucky-draw/?demo=1&preview=rolling) · [设置说明](#-怎么用) · [部署](#-部署)

</div>

---

## 🖼️ 界面轮播预览

<div align="center">
  <img src="docs/carousel.gif" width="100%" alt="LuckyDraw 大屏自动轮播：待机 / 多列滚动 / 逐个揭晓 / 总榜 / 盛典金红风格" />
  <br/><br/>
  <strong>自动轮播 · 真实大屏界面（名单为通用假名演示数据）</strong>
</div>

<details>
<summary>📂 点击展开单张高清截图</summary>

| 场景 | 预览 |
| --- | --- |
| 🎲 大屏待机（只有一个开始按钮） | <img src="docs/preview-draw.png" width="480" alt="大屏待机" /> |
| 🌊 8 列真实名单滚动 | <img src="docs/preview-rolling.png" width="480" alt="多列滚动" /> |
| ✨ 定格后逐个揭晓 | <img src="docs/preview-reveal.png" width="480" alt="逐个揭晓" /> |
| 🏆 全部结束按奖项排名总榜 | <img src="docs/preview-final.png" width="480" alt="中奖名单总榜" /> |
| 🏮 盛典金红风格 | <img src="docs/preview-festive.png" width="480" alt="盛典金红" /> |
| ◻️ 极简白昼风格 | <img src="docs/preview-minimal.png" width="480" alt="极简白昼" /> |
| ⚙️ 简洁设置页 | <img src="docs/preview-settings.png" width="480" alt="设置页" /> |

</details>

---

## 🎯 怎么用

**大屏上只有一个「开始抽奖」按钮**，其余全部在右上角「⚙️ 设置」里提前配好：

1. **人员名单**：手动一个个输入、粘贴分隔名单（换行/逗号/顿号/空格自动识别去重）、导入 CSV 或 Excel（`.xlsx / .xls`）
2. **奖项编排**：按排名从上到下排列，拖拽或 ↑↓ 调顺序；抽奖时严格按此顺序依次进行
3. **抽奖规则**（只有两个听得懂的开关）：
   - **每人最多中奖一次**：开 = 所有人最多被抽中一次；关 = 纯看运气，同一个人可能中多个奖
   - **启用内定名单（必抽人员）**：默认关闭；开启后可「选择人员 → 必中 → 选择奖项」，中奖名单标注「内定」
   - **抽奖节奏**：设置名字滚动秒数、每位中奖者出现间隔、奖项间停顿，并自动估算整场耗时
4. 回到大屏点 **开始抽奖**：8 列真实名单滚动 → 定格 → 每位中奖者逐个出现 → 自动进入下一个奖项
5. 全部结束后展示 **按奖项排名的完整中奖名单**，一键导出 **Excel(.xlsx)** 或 **CSV**

> 💡 设置页还提供三套**完全不同**的大屏风格、活动 Logo、MP3 配音上传、配置备份和「清除全部数据」。

## 🎨 三套独立风格（不是简单换色）

| 风格 | 背景与装饰 | 字体气质 |
| --- | --- | --- |
| 🌌 **星际深空**（默认） | 深空星点、透视网格地板、旋转全息光环、扫描光束 | 等宽数字 + 科技无衬线 |
| 🏮 **盛典金红** | 红金天鹅绒光幕、双侧舞台聚光灯、金色飘落粒子、雕花边框 | 典雅衬线 |
| ◻️ **极简白昼** | 纯白留白、柔和渐变光斑、细线同心圆 | 克制无衬线 |

## ✨ 特性对比

| 对比项 | LuckyDraw | 常见在线抽奖工具 |
| --- | --- | --- |
| 大屏体验 | ✅ 多列真实队列滚动 + 逐个揭晓 + 全自动化 | ⚠️ 需人工逐个点击 |
| 数据归属 | ✅ 只在你浏览器里 | ⚠️ 上传到别人服务器 |
| 断网可用 | ✅ PWA 离线可跑 | ❌ 依赖网络 |
| 随机算法 | ✅ 开源、`crypto` 随机 + 无偏拒绝采样 | ❌ 黑盒，无法验证 |
| 名单导入 | ✅ 手输 / 分隔符 / 跨行 / CSV / Excel | ⚠️ 格式受限 |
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
pnpm test         # 单元测试
pnpm test:stat    # 手动运行统计分布检验
pnpm build        # 构建产物到 dist/
```

> 💡 打开 `http://localhost:5173/lucky-draw/?demo=1` 载入 34 位通用假名与 4 个奖项的演示数据；加 `&preview=rolling` / `&preview=reveal` / `&preview=final` 可直接预览各阶段效果。

## 🌐 部署

### GitHub Pages

本仓库已配置 `.github/workflows/deploy.yml`：推送 `main` 自动构建并发布。

1. `vite.config.ts` 设置 `base: '/lucky-draw/'`（按仓库名修改）
2. 仓库 **Settings → Pages → Build and deployment** 选择 **GitHub Actions**
3. 推送 `main` 即访问 `https://<username>.github.io/<repo-name>/`

### 离线使用

下载 [v1.0.0 Release](https://github.com/zcs44944/lucky-draw/releases/tag/v1.0.0) 中的离线包，或执行 `pnpm build` 后将 `dist/` 与 `docs/打开方式.txt` 打包为 `lucky-draw-offline.zip`，解压后：

```bash
npx serve dist
```

> ⚠️ 直接双击 `index.html` 会受浏览器本地文件 CORS 与自动播放策略限制，请用静态服务打开。
>
> 📌 **PWA 边界**：Service Worker 仅在 **HTTPS 或 `localhost`** 生效；用局域网 IP（如 `http://192.168.x.x:3000`）打开时抽奖功能正常，但无法安装 PWA 与离线缓存。

## ⚖️ 公平性说明

- 随机源统一 `crypto.getRandomValues()`，不使用 `Math.random()`（ESLint 强制拦截）
- 抽样用**拒绝采样**消除取模偏差，洗牌用 **Fisher–Yates**，均为无偏算法
- 算法位于 [`src/utils/drawCore.ts`](src/utils/drawCore.ts) 与 [`src/composables/useRandom.ts`](src/composables/useRandom.ts)，为纯函数，可逐行审计
- 配套单元测试覆盖分布均匀性、边界条件与配置组合
- 状态锁 `drawStore.isDrawing` 保证连抽期间不重复触发；内存级，刷新自动释放，抽奖中请勿刷新页面
- 内定开关默认关闭，关闭时算法层直接丢弃内定表；开启后中奖结果标注「内定」

## 🕵️ 关于「内定 / 必抽人员」

- 默认关闭，在设置页手动开启，并指定「某人 → 必中某奖项」
- 开启后名单变更写入本地自查日志；中奖结果标注「内定」
- 建议主办方在活动中主动向参与者说明是否启用。**透明比隐藏更值得信任。**
- 日志仅保存在本地、无防篡改，不构成强证据；不设访问密钥，如需更强保护请自行加后端或改用其他方案

## 🔐 隐私

- 无后端，无统计埋点，无第三方上报
- 所有名单、配置、MP3 与图片保存在浏览器本地存储与 IndexedDB
- 设置页「清除全部数据」可一次清空（严格限定 `luckydraw:` 前缀与两个指定 IndexedDB，不影响同域其他数据）

## 🤝 参与贡献

欢迎 Issue、PR、主题投稿。请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)，并遵循 Conventional Commits。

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
