# style-kr-webtoon 风格档案（韩漫 / 韩系彩漫）

> 2026-11-29 新风格接入（用户令）。词效标注：本档案风格锁与词组为**经验写法【经验·内部】**，未做社区 A/B 校验；实战翻车点回写本文件「翻车点与对策」。

## 风格定位

韩漫厚涂插画：精致立体五官 × 奶油柔光皮肤 × 厚涂材质明暗 × 韩系彩漫高饱和色彩。与三个邻居划清界限：比 style-anime 更「厚」（无赛璐璐平涂、无粗线稿感），比 style-photoreal 更「插画」（非照片），比 style-3d-anime 更「手绘」（非 3D 渲染）。

## 高效组合（核心词组，中英对照）

| 中文 | English |
|------|---------|
| 韩漫厚涂插画质感 | Korean webtoon painterly illustration |
| 精致立体五官 | refined dimensional facial features |
| 奶油肌柔光 | creamy soft-glow skin |
| 华丽精致妆容 | glamorous refined makeup |
| 身材修长、时尚长身比例 | elongated fashionable proportions |
| 发丝柔顺丝丝分明 | silky individually rendered hair strands |
| 色彩饱满通透 | rich vibrant clean colors |
| 都市时尚 | urban chic |

## 风格锁模板（整段复制）

**中文版**：
韩漫厚涂插画质感，精致立体五官，皮肤奶油般细腻柔光，发丝柔顺有光泽、丝丝分明，服饰材质明暗柔和细腻，金属饰品细腻反光；色彩饱满通透，画面干净精致，韩系彩漫质感。

**英文版**：
Korean webtoon painterly illustration, refined dimensional facial features, creamy soft-glow skin, silky individually rendered hair strands, soft detailed fabric shading, delicate metal highlights; rich vibrant clean colors, polished clean composition, Korean color webtoon aesthetic.

## 光影/运镜偏好

柔和漫射光 + 精致打光（面部柔光为主），厚涂明暗渐变细腻禁糊；景别/机位词用 `shared/camera-dictionary.md`，光影拼装按 `shared/lighting-system.md`。

## 负面词与画质词策略

- 即梦/Seedream 无负面通道：走正向排除句（「无 X、不要 Y」式）；SD 系负面框可放 cel/anime、photorealistic、3d render、plastic skin
- 禁 quality soup（8k/ultra-detailed 堆叠无益）；细节靠「厚涂明暗/奶油肌/丝丝分明」类质感词

## 边界词表（防漂向邻居风格）

- **漂向日漫（style-anime）**：禁赛璐璐 / 平涂 / 干净线稿 / 粗描边 / 发丝成束
- **漂向写实照片（style-photoreal）**：禁 85mm / DSLR / photorealistic / 胶片颗粒 / 机型词
- **漂向 3D（style-3d-anime）**：禁 3D 建模 / 次表面散射 / CG 渲染 / 游戏 CG

## 翻车点与对策

| 翻车点 | 对策 |
|--------|------|
| 漂成日漫赛璐璐 | 风格句写死「厚涂」，排除段明排「赛璐璐/粗线稿」 |
| 漂成网红真人照 | 排除段明排「真人照片质感」；脸部写「插画」 |
| 长身比例漂成 7 头身常人 | 韩漫时尚角色用身材档位表「明星/超模档」或「白领/职场档」 |
| 妆容素净失韩味 | 面部微锚写实妆容（玫瑰调眼影/睫毛浓密卷翘/干枯玫瑰唇） |
