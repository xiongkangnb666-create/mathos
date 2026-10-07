# MathOS · 考研数学一高等数学

以理解、题型识别、独立作答和间隔复习为核心的学习工作台。当前第一版重点是极限与连续：14 个知识点、每课 22 个教学块、42 道原创代表题、11 种题型、14 组公式。后续章节保存了扩展结构，尚未制作课程，不标称已完成全部高数。

源码仓库：https://github.com/xiongkangnb666-create/mathos （私有）。

## 当前交付状态

- 可在本机注册、登录、学习、答题、诊断错题、复习、看掌握度和统计，退出或重启服务后数据保留。
- Supabase Auth、PostgreSQL、RLS、事务保存、管理权限、恢复邮件接入代码与 migration/seed 已提供。
- 数据库迁移与用户隔离使用真实 PostgreSQL 引擎 PGlite 测试；这不等同于云端 Supabase 验收。
- Vercel 配置和 GitHub CI 已提供。云端登录、邮件投递、跨设备同步与线上部署须在实际 Supabase/Vercel 账号配置后再验收。
- 本地 SQLite 账号与云端 Supabase 账号属于不同身份库；切换存储模式不会自动迁移账号或密码。

## 技术栈

Next.js 16 App Router、React 19、TypeScript、KaTeX、Lucide、语义化表单、独立响应式样式系统；Supabase Auth/PostgreSQL；Node.js 24 内置 SQLite 作为本机持久模式。没有 AI API 依赖。版本由 pnpm-lock.yaml 固定。

## 本地启动

要求 Node.js 24+ 与 pnpm 11。在项目目录执行：

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开 http://localhost:3000，注册自己的账号。没有预设的真实用户或管理员密码。

Windows 已安装依赖的交付目录可双击 `启动MathOS.cmd`。脚本优先使用系统 Node，也兼容 Codex 自带的 Node 路径；它先检测服务：已运行则直接打开页面，未运行则在后台启动并等待就绪，再打开默认浏览器。支持重复点击，不需要保留命令窗口；电脑重启后再次双击即可。学习数据继续保留。

本地生产运行：`pnpm build` 后执行 `pnpm start`。若 3000 已占用，可执行 `pnpm exec next dev --port 3001`。

## 环境变量

将 `.env.example` 复制为 `.env.local`：

| 变量                            | 含义                                              |
| ------------------------------- | ------------------------------------------------- |
| `MATHOS_STORAGE`                | `local` 或 `supabase`；Vercel 必须为后者          |
| `MATHOS_DATA_DIR`               | 本地 SQLite 目录，默认 `./data`                   |
| `NEXT_PUBLIC_SUPABASE_URL`      | Supabase 项目 URL                                 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key（或兼容的 publishable key），受 RLS 约束 |
| `NEXT_PUBLIC_APP_URL`           | 本地或线上网站的完整来源地址，用于恢复邮件        |

无需 service_role key。禁止提交 `.env.local`、数据库密码、用户数据库或任何秘密。`.gitignore` 排除了这些文件、构建缓存、依赖与测试运行数据。

## Supabase 配置、Migration 与 Seed

1. 在 Supabase 选择独立项目，保管好数据库密码。
2. 在 SQL Editor 依次运行 `supabase/migrations/202610070001_mathos.sql`、`supabase/seed.sql`。迁移只执行一次；Seed 可重复执行，仅导入课程内容。
3. 或使用 Supabase CLI：`supabase login`、`supabase link --project-ref YOUR_REF`、`supabase db push --include-seed`。不要把数据库密码写入仓库。
4. 配置环境变量，将 `MATHOS_STORAGE` 设置为 `supabase`。
5. Auth → URL Configuration 设置 Site URL 为网站地址，并把该地址和本地开发地址加入 Redirect URLs。恢复链接回到 `/?recovery=1`，前端验证回调令牌后显示新密码表单。
6. Auth → Email 启用所需邮箱确认策略，为长期使用配置自己的 SMTP。默认邮件额度与实际投递需要在部署时确认。
7. 本地重启服务；Vercel 环境变量变更后重新部署。

课程内容可以公开阅读；题目与解析不包含私人数据。学习记录、错题、复习、设置和用户资料均启用基于 `auth.uid()` 的 RLS。只有服务端校验通过的管理员可调用内容发布函数。`profiles.is_admin` 没有普通用户写权限。

题目答案不会随应用的公开题库接口发送；提交答案或逐层使用三次提示后才在学习界面揭示。数据库中的公开课程数据可通过 Supabase Data API 读取，因此本版不承担付费题库的答案保密或考试防作弊要求。

## 学习闭环与算法

- 课程按块推进，练习块要求实际提交题目，主动回忆单独记录自评结果。
- 前置知识达到 70% 掌握度解锁课程；已经进入的课程保留访问权，方便回看。
- 答题先选择方法，再提交数值/分数或概念选项。三层提示与答案揭示在服务器保存，不能靠刷新清零。
- 答错自动进入错题医院，记录用户答案、错误次数、诊断类别与时间；可重做或做同型变式。三次无提示、未揭示答案且方法正确的答对后标记已掌握。
- 独立答对的复习间隔为 1、3、7、14、30、60 天；答错、方法判断错误或揭示答案后 10 分钟重试；提示辅助答对安排 1 天。已掌握题目仍会继续复习。
- 规则推荐顺序：到期复习 → 已尝试的薄弱点 → 可学习的新课 → 未达标的已学课专项训练。
- 20/30/60 天或自定义计划控制每日投入和题量。它们是极限模块的节奏，不代表整个高数课程已经覆盖。

掌握度权重：课程 18、主动回忆 8、基础题独立正确 14、Level 4+ 题独立正确 14、第一反应 18、首次独立正确 16、复习独立正确 12。每次提示降低独立性权重，揭示答案没有独立作答信用。按最近学习间隔衰减；不足两道不同题的独立正确证据时，最多 69%。分数用于推荐，不承诺考试成绩。

完整答题历史存入 PostgreSQL `question_attempts` 或本地 SQLite 同名归档表。工作状态保留最近 500 条以及各知识点最近 20 条记录；累计统计与每日统计单独保存，不随截断丢失。学习时间按天聚合，页面可见且有近期操作时每 30 秒记录。30 天图表使用每日累计数据。

## 数据库设计

课程：`chapters`、`knowledge_points`、`knowledge_dependencies`、`lessons`、`lesson_blocks`、`question_types`、`questions`、`question_options`、`question_hints`、`question_solutions`、`formulas`、`content_catalog`。

用户：`profiles`、`lesson_progress`、`question_attempts`、`mistakes`、`mistake_reviews`、`mastery_scores`、`review_items`、`review_history`、`study_sessions`、`study_plans`、`daily_tasks`、`favorites`、`user_settings`、`learning_state`。

`learning_state` 是带版本号的学习聚合，RPC 在事务内更新聚合与关系表投影。写入使用版本检查、行锁与冲突重试，避免多个设备覆盖旧状态。UUID 标识答题事件以减少重复提交；SQL 建有外键、唯一约束、值域检查和用户/时间/到期索引。掌握度界面按时间即时衰减，关系表的评分为最近一次动作时的快照。

## 管理员

先注册一个自己的账号，再由项目所有者授权。

本地：`pnpm admin your@email.com`。云端：由数据库项目所有者在 SQL Editor 执行：

```sql
update public.profiles set is_admin = true
where id = (select id from auth.users where email = 'your@email.com');
```

重新登录后进入「内容管理」。表单支持新增与修改章节、知识点和依赖、教学块、题目、难度、选项、三层 Hint、完整解析、题型和公式。复杂数组通过 JSON 数据编辑器维护，无需修改 React 源码；新增课程时须使用新的块 ID，并引用存在的题目。发布时检查结构、关联、数值答案与依赖循环，事务失败不会留下半套内容。现有实体 ID 应保持稳定，避免破坏历史学习记录。

编辑后台后，内容保存在数据库；`content/curriculum.ts` 是初始内容源，`pnpm seed:sql` 生成可复现 SQL。重复导入 Seed 会覆盖同 ID 内容，发布后先备份数据库再按需要导入。

## 测试与验收

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:integration
```

单元/数据库测试包含课程关联、所有 LaTeX 语法、分数判题、提示记录、掌握度、遗忘、解锁、动态复习、长期统计、PostgreSQL migration/seed、跨用户 RLS 与管理员越权拦截。离线 `pnpm test` 会跳过需要服务的 HTTP 流程；`pnpm test:integration` 启动独立生产服务和临时数据库后验证完整闭环，并清理该临时测试数据库。

HTTP 流程覆盖：注册登录 → 完成数列极限 → 实际答错 → 错题和复习保存 → 独立复习 → 掌握度更新 → 退出 → 重登 → 数据恢复 → 第二账号隔离。浏览器人工操作另验证桌面、390px 手机、课程、Hint、第一反应、搜索、主题与管理界面。结果见 `docs/验收记录.md`。

## GitHub 工作流与 Vercel

使用独立私有仓库 `mathos`。日常开发在 feature branch 中修改，运行检查，通过 PR 合并 main。`.github/workflows/ci.yml` 在推送和 PR 时验证类型、Lint、算法、数据库、Build 和生产服务闭环。

本次交付通过 GitHub 连接器分阶段同步源码。继续开发建议从上述仓库重新 clone，以使用线上提交历史；本地交付目录保留原始开发记录，不应向线上强制推送覆盖历史。学习数据在本机 `data/` 中，clone 不包含这些数据。

Vercel → Add New Project → Import `xiongkangnb666-create/mathos` → Next.js。保留仓库中的安装/构建设置，填写上述四个云端变量（`MATHOS_STORAGE=supabase`、URL、anon key、APP_URL），Node.js 选择 24。首次部署得到域名后，核对 APP_URL 与 Supabase 回调白名单并再部署。

连接 GitHub 后，Push → CI 检查与 Vercel Build → 部署。可在 Vercel Deployment Protection 中按需要控制预览访问。不要使用 SQLite 部署到 Vercel；程序在该错误配置下会明确拒绝运行，防止把临时磁盘误当作持久数据库。

上线前必须使用两个真实云端账号验收邮件确认、恢复、登录、RLS、跨设备数据和整个学习闭环。本地/PGlite 验收不能替代这一步。

## 目录

```text
content/                 初始数据化课程、公式、题型与题目
src/app/                 Next 页面、样式与 API
src/components/          各学习功能及共享交互组件
src/lib/                 类型、判题、掌握度、复习、推荐、累计统计
src/server/              Auth、存储适配、验证、HTTP 安全边界
supabase/migrations/     PostgreSQL Schema、RLS、事务函数
supabase/seed.sql        真实极限教学内容
scripts/                 Seed 生成、本地管理员、独立闭环测试
tests/                   算法、内容、数据库、安全与服务测试
docs/                    验收记录及界面截图
.github/workflows/       CI
```

## 数据备份与后续路线

本地正常停止服务后复制 `data/` 整个目录作为备份；服务运行时需使用 SQLite 备份工具以保证 WAL 一致性。用户数据不在 Git 仓库内。Supabase 使用项目备份或数据库导出，并按需要验证恢复。

下一阶段：给极限内容做独立数学教研复核；增加证明题的步骤反馈与相近变式；逐模块扩展导数、积分、多元函数与级数；引入内容版本、历史查询分页与后台审稿；完成监控、迁移备份和线上负载测试。AI Tutor 保留为可选服务，不能替代基础课程和规则引擎。
