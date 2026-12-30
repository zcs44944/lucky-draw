# 参与贡献

感谢你愿意让 LuckyDraw 变得更好！

## 开发前准备

```bash
git config user.name "LuckyDraw Contributors"
git config user.email "contributors@luckydraw.local"
pnpm install
pnpm dev
```

## 提交前检查

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## 规范

- 提交信息遵循 [Conventional Commits](https://www.conventionalcommits.org/)：`feat:` / `fix:` / `docs:` / `test:` / `chore:` / `ci:`
- 所有随机源统一 `crypto.getRandomValues`，**禁止 `Math.random()`**
- `src/utils/drawCore.ts`（名单抽奖）与 `src/utils/wheelCore.ts`（转盘抽礼物）保持纯函数，不 import store 或 storage；名单规则不引入权重概念，转盘用「份数 = 格数」保持规则直白
- 任何导入数据先过 Zod Schema 校验，失败给出字段级提示
- 所有文件与提交中不得出现个人真实姓名、昵称、邮箱或联系方式；统一署名 `LuckyDraw Contributors`
- 示例数据使用通用假名（张三 / 李四 / 王五 或 Alice / Bob / Carol）
- 统计分布检验默认跳过，本地可用 `pnpm test:stat` 手动运行

## PR 流程

1. Fork 仓库并新建分支
2. 按阶段小步提交，便于回滚
3. 补充必要的单元测试
4. 发起 Pull Request 并说明改动动机与验证方式

欢迎主题投稿、文档改进与 Issue 反馈 🎉
