# 风格索引（选风格 → 取风格段 → 沉淀回写）

> 风格知识已按「一种风格一个 skill」深化（2026-10-27）。本文件是**选择器与沉淀路由**，不再存风格正文。

## 一、风格 skill 清单（一部剧锁 1 种，全剧不换）

| 风格 skill | 风格定位 | 适用题材 |
|-----------|---------|---------|
| `skills/style-cg-refined` | **半写实精致 CG 渲染**：设计可风格化、渲染必须写实——PBR 材质/自然光比/胶片颗粒/电影运镜 | 都市、科幻、动作、剧情 |
| `skills/style-3d-anime` | **精致 3D 日漫 CG**：日漫的脸、3D 的质感——剧目锁日漫风才用，**禁作国风默认、禁给新中式角色套日漫大眼** | 日漫、3D 二次元 |
| `skills/style-anime` | 日漫 / 二次元 | 校园、恋爱、热血 |
| `skills/style-kr-webtoon` | 韩漫 / 韩系彩漫（厚涂插画）：精致立体五官×奶油肌×时尚长身比例 | 都市、豪门、恋爱、时尚 |
| `skills/style-pixar` | 皮克斯质感 | 合家欢、温情、萌系 |
| `skills/style-cyberpunk` | 赛博朋克 | 科幻、悬疑、未来都市 |
| `skills/style-photoreal` | **写实摄影 / 真人实拍质感（默认档）**：机型+镜头四件套写实摄影 + 真人实拍质感默认锁（§真人实拍质感默认档） | 都市、职场、言情、悬疑等现代题材（默认）；即梦链路不自动转 cel |

> **默认口径（2026-11-29 用户定）**：风格**随剧本**——一部剧锁 1 种全剧不换；都市现代题材（大部分漫剧）未指定时默认**真人实拍质感**（风格锁唯一出处 `skills/style-photoreal/references/style-profile.md` §真人实拍质感默认档：质感短语+四件材质锚；排除不要大眼动漫脸/不要三渲二/不要赛璐璐平涂粗描边）。**新中式=国风/民族题材专用**（题材触发才用、不做默认——改良旗袍式混搭「都市不都市、古代不古代」，不适配大部分漫剧；词库 `skills/style-3d-anime/references/new-chinese-3d-anime-spec.md`）。无「固定主风格」概念。

## 二、取词规则

1. **风格段**只从所选风格 skill 的 `skills/style-<名>/references/style-profile.md` 取（风格锁模板/高效组合），全剧一字不差复用
2. 画质词/负面段按 `shared/backends.md` 分平台方言（禁统一挂 8k/RAW）
3. cel 系（3d-cel / anime / pixar）**禁止混入写实摄影词**（85mm/DSLR/photorealistic/skin pores）
4. 组装规则见 `shared/prompt-formula.md` §四；光影段见 `shared/lighting-system.md`

## 三、沉淀路由（出图前置调研的落点）

- 调研/实战发现**回写对应风格 skill 的 `style-profile.md`**（翻车点与对策一节优先）
- 新风格接入：按风格 skill 结构新建 `skills/style-<name>/`（SKILL.md 四标题契约 + style-profile.md 七节），在本表加一行
- 跨风格通用发现（公式/一致性/通道）回写 `shared/prompt-formula.md` 或 `shared/backends.md`，不进单一风格

## 风格索引扩充（2026-10-30）
| 风格 | skill | 用途 |
|------|-------|------|
| 漫剧/动漫动画 | style-comic | 漫画分镜感/速度线/网点 |
| 西方玄幻 | style-fantasy | 中世纪史诗/油画质感 |
| 无限流 | style-infinite-flow | 多元宇宙/系统UI/维度裂缝 |
| 朋克家族 | style-cyberpunk | 赛博/蒸汽/柴油三系 |
| 新中式服饰 | 先按目标图选择 style-photoreal、style-cg-refined 或 style-3d-anime，再取对应服饰词 | 服饰题材不能单独确定人物脸部比例与渲染方式；苗疆旗袍参考图的成人脸与自然肤质不得自动套大眼日漫模板 |
