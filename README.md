<div align="center">

<img src="docs/banner.svg" width="100%" alt="LuckyDraw Banner" />

# 🎉 LuckyDraw

**零后端 · 本地优先 · 透明可审计的年会/活动抽奖工具**

开箱即用，所有数据只存在你的浏览器里。

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![Vue 3.5](https://img.shields.io/badge/Vue-3.5-42b883?style=for-the-badge&logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![Vite 6](https://img.shields.io/badge/Vite-6-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Zod](https://img.shields.io/badge/Zod-4-3b82f6?style=for-the-badge)](https://zod.dev/)
[![PWA Ready](https://img.shields.io/badge/PWA-ready-5a0fc8?style=for-the-badge)](https://web.dev/progressive-web-apps/)
[![No Backend](https://img.shields.io/badge/backend-none-success?style=for-the-badge)]()
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=for-the-badge)](CONTRIBUTING.md)

### 🚀 [在线体验](https://zcs44944.github.io/lucky-draw/) · [示例数据体验](https://zcs44944.github.io/lucky-draw/?demo=1) · [离线包说明](docs/打开方式.txt) · [功能特性](#-功能特性) · [部署教程](#-部署)

</div>

---

## 🖼️ 界面轮播预览

<div align="center">
  <img src="docs/carousel.gif" width="100%" alt="LuckyDraw 界面自动轮播预览：抽奖主舞台 / 名单管理 / 科技主题 / 设置中心" />
  <br/><br/>
  <strong>自动轮播 · 4 张真实界面截图（通用假名演示数据）</strong>
</div>

<details>
<summary>📂 点击展开单张高清截图</summary>

| 页面 | 预览 |
| --- | --- |
| 🎲 抽奖主界面 | <img src="docs/preview-draw.png" width="480" alt="抽奖主界面" /> |
| 👥 名单与奖项管理 | <img src="docs/preview-manage.png" width="480" alt="名单管理" /> |
| ⚙️ 设置中心 | <img src="docs/preview-settings.png" width="480" alt="设置中心" /> |
| 🚀 科技蓝紫主题 | <img src="docs/preview-tech.png" width="480" alt="科技蓝紫主题" /> |

</details>

---

## ✨ 为什么选 LuckyDraw

| 对比项 | LuckyDraw | 常见在线抽奖工具 |
| --- | --- | --- |
| 数据归属 | ✅ 只在你浏览器里 | ⚠️ 上传到别人服务器 |
| 断网可用 | ✅ PWA 离线可跑 | ❌ 依赖网络 |
| 随机算法 | ✅ 开源、`crypto` 随机 + 无偏拒绝采样 | ❌ 黑盒，无法验证 |
| 定制能力 | ✅ 主题 / 品牌 / 名单全可控 | ⚠️ 受限模板 |
| 审计透明 | ✅ 定向配置默认关闭，改动留本地日志 | ❌ 不可见 |
| 费用 | ✅ 免费、MIT | ⚠️ 常需付费解锁 |

## 🚀 功能特性

- 👥 **参与者管理**：手动添加、批量粘贴（换行/逗号/顿号）、CSV 导入预览、自动去重、虚拟滚动
- 🏆 **奖项编排**：多奖项顺序抽取、拖拽排序、全局与单奖项独立「不重复中奖」开关
- 🎲 **公平随机**：基于 `crypto.getRandomValues` 的拒绝采样消除取模偏差，Fisher–Yates 洗牌，算法全部开源
- ⚖️ **权重模式**：无放回加权轮盘赌；`0.5` 等合法小数保留相对概率，无效权重兜底为 `1`
- 🎨 **三套主题**：喜庆红金 / 科技蓝紫 / 极简黑白（OKLCH 变量 + `color-mix`），活动名称与 Logo 自定义
- 🎵 **音效音乐**：滚动音、中奖音、背景音乐三类独立开关与音量；默认音效由 Web Audio 程序合成，无版权风险
- 📤 **一键导出**：中奖名单 CSV（带 BOM，Excel 中文不乱码）、配置 JSON 备份、结果页 PNG 截图
- 🕘 **历史记录**：完整保留每次抽奖，支持单条重放、单条删除与清空
- 📸 **活动快照**：最多 5 份，彩排与正式场一键切换；回滚不自动删除历史
- 🧹 **一键清除数据**：严格限定作用域，两步确认 + 输入确认词，一次性清空本地存储与 IndexedDB
- 📱 **PWA 可安装**：预缓存静态资源，断网可用，新版本提示刷新
- ⌨️ **快捷操作**：`Space` 开始抽奖、`Esc` 关闭弹窗、大屏 16:9 模式
- 🔍 **透明可审计**：定向配置模块默认关闭，开启后名单变更写本地审计日志

## 🧩 快速开始

```bash
git clone https://github.com/zcs44944/lucky-draw.git
cd lucky-draw

# 为项目单独配置匿名提交身份（避免真实姓名进入 commit 历史）
git config user.name "LuckyDraw Contributors"
git config user.email "contributors@luckydraw.local"

pnpm install
pnpm dev          # 本地开发
pnpm test         # 运行单元测试（统计分布检验默认跳过）
pnpm test:stat    # 手动运行统计分布检验
pnpm lint         # ESLint（含禁止 Math.random 规则）
pnpm typecheck    # TypeScript strict 检查
pnpm build        # 构建产物到 dist/
```

> 💡 打开 `http://localhost:5173/lucky-draw/?demo=1` 可一键载入通用假名演示数据（张三 / 李四 / 王五…），快速体验完整流程。

## 🌐 部署

### GitHub Pages

本仓库已配置 `.github/workflows/deploy.yml`：推送到 `main` 自动构建并发布到 Pages。

1. `vite.config.ts` 设置 `base: '/lucky-draw/'`（按你的仓库名修改）
2. 在仓库 **Settings → Pages → Build and deployment** 选择 **GitHub Actions**
3. 推送 `main` 即可访问 `https://<username>.github.io/<repo-name>/`

### 离线使用

下载 [v1.0.0 Release](https://github.com/zcs44944/lucky-draw/releases/tag/v1.0.0) 中的离线包，或自行打包：

```bash
pnpm build
# 将 dist/ 与 docs/打开方式.txt 打包为 lucky-draw-offline.zip
```

解压后参考 `docs/打开方式.txt`：

```bash
npx serve dist
# 或 python -m http.server 3000
```

> ⚠️ 直接双击 `index.html` 会因浏览器本地文件 CORS 与自动播放策略导致音频与部分资源受限，请使用任意静态服务打开。
>
> 📌 **PWA 注册边界**：Service Worker 仅在 **HTTPS 或 `localhost`** 下注册。用局域网 IP（如 `http://192.168.x.x:3000`）打开时，安装 PWA 与离线缓存不可用，但抽奖功能正常。SW 只缓存代码与静态资源，抽奖数据始终在本地存储，不涉及同步。

## ⚖️ 公平性说明

- 随机源统一为 `crypto.getRandomValues()`，不使用 `Math.random()`（ESLint 规则强制拦截）
- 抽样采用**拒绝采样**消除取模偏差，洗牌采用 **Fisher–Yates**，均为无偏算法
- 算法代码位于 [`src/utils/drawCore.ts`](src/utils/drawCore.ts) 与 [`src/composables/useRandom.ts`](src/composables/useRandom.ts)，为不依赖 store 与存储的纯函数，可逐行审计
- 配套单元测试覆盖分布均匀性（`pnpm test:stat`）、边界条件与配置组合，共 29 项用例
- 状态锁 `drawStore.isDrawing` 保证动画期间不可重复触发；内存级，刷新自动释放，抽奖中请勿刷新页面
- `weightedSample` 为无放回轮盘赌，复杂度 O(n·k)，人数多且权重差异极大时性能下降属预期内取舍；Alias Method 为【可选优化，本期不做】

## 🕵️ 关于「定向配置」

本工具保留了一个**默认关闭**的定向配置模块（指定必中 / 指定排除），用于活动主办方确有需要的场景：

- 默认关闭，需主动开启并设置访问密钥（`?secret=`、`?demo=1` 不改变此默认值）
- 开启后每次名单变更都会写入本地审计日志
- 中奖结果会为每个人标注是否为预先指定（`isFixed` 为抽奖当时快照，历史不可回溯）
- 排除优先级高于必中；总开关关闭时算法层直接丢弃两张表
- 可以整体删除 `src/components/admin/` 目录并移除设置页入口，彻底移除该能力

> 我们建议主办方在活动中主动向参与者说明是否使用了此能力。**透明比隐藏更值得信任。**
>
> 审计日志仅保存在本地、无防篡改，仅用于活动自查，**不构成强证据，不具备司法凭证效力**。
>
> `adminSecret` 明文存 localStorage，仅简易入口校验，**不是安全机制**；设置页提供「重置为空」按钮一键清空并关闭入口。

## 🔐 隐私

- 无后端，无统计埋点，无第三方上报
- 所有名单与配置保存在浏览器本地存储与 IndexedDB
- 设置页「清除全部数据」可一次性删除全部本地数据（严格限定 `luckydraw:` 前缀与两个指定 IndexedDB，不影响同域其他数据）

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
