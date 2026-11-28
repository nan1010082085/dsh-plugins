# AIGC Suite Skills 流程与交接

套件包含 20 个 Skill，分为 10 个工作流 Skill 和 10 个风格 Skill。按当前任务直接读取相应的 `SKILL.md`，再打开它指定的参考文件。已有锁版分镜或剪辑表和验收素材时，可直接进入整集剪辑。见[加载契约](../shared/skill-load.md)与[风格索引](../shared/style-library.md)。

## 一、端到端调用图

原创和改编都按故事单元分集。正片时长由节拍成型，至少 60 秒且不设上限，短于 60 秒的内容用于引流切片。小说改编按故事单元重新组织章节。全剧锁一种视觉风格，现代都市题材未指定时路由到真人实拍质感。国风和新中式服饰按题材取用，根据参考图的脸部比例和渲染观感选择风格。

```mermaid
flowchart TD
    Idea["想法或 1 句话"] --> I["idea-to-drama<br/>原创剧本与产卡"]
    Novel["小说链接或文本"] --> N["novel-to-drama<br/>抽正文、改编与拆卡"]
    I --> Script["本地剧本条目与视觉化标注"]
    N --> Script
    I --> Bio["characters/<br/>全卡、简卡与状态时间轴"]
    N --> Bio
    Script --> Assets["人物、场景、道具素材"]
    Bio -->|"外貌、装备与状态"| Assets
    Style["style-*<br/>锁定剧目风格"] --> Assets
    Style --> Director
    Script --> Director["storyboard-director<br/>分镜锁版、逐镜矩阵与小传注记"]
    Bio -->|"逐镜状态、发育场景与说话方式"| Director
    Assets -->|"验收资产编号、资源映射"| Director
    Director --> Gate["shot-qa<br/>检查、报价、用户批准本批"]
    Gate -->|"通过并获批"| Producer["video-producer<br/>按生成包执行并验真"]
    Producer --> ClipQA["clip-review<br/>逐镜核验"]
    ClipQA -->|"通过，交镜号、路径和版本"| Editor["episode-editor<br/>整集合片与本地审片页"]
    Existing["已有素材<br/>验收镜头加剪辑表，或已对时旁白与画面"] --> Editor
    Editor --> FinalQA["clip-review<br/>整集播放核验"]
    FinalQA -->|"通过，完成 AI 标识检查"| Delivery["交付 MP4、剪辑项目、报告与审片页"]
    FinalQA -.->|"剪辑缺陷"| Editor
    ClipQA -.->|"源镜失败"| Fix["按时间码和镜号归因"]
    FinalQA -.->|"源镜缺陷"| Fix
    Fix -.->|"素材问题"| Assets
    Fix -.->|"导演指令问题"| Director
    Fix -.->|"调整出片方案后重新检查"| Gate
```

## 二、素材分流与验收

人物小传管人设与状态，剧本管事件与台词，素材台账和注册表管视觉锚与可挂载资源。三类素材各用自己的验收办法，统一用资产编号交接。

```mermaid
flowchart TD
    Input["剧本素材清单与本剧风格<br/>人物和专属道具取小传字段"] --> C
    Input --> S
    Input --> P

    subgraph Characters["character-studio · 人物"]
        C["按 1.1 完整骨架编写 16:9 七格卡<br/>左三全身正、背、纯侧<br/>右四头部正、纯侧、后脑、眼部"] --> C1["结构与正文预检<br/>小传注记校验"]
        C1 --> C2["文生图单张 → 逐格验收 → 锁 REF"]
        C2 --> C3["挂本角已锁卡图生一张九宫格<br/>验同脸与九槽后裁切 EXP"]
        C2 --> C4["按需补维与换装<br/>挂已锁 REF 或适用 EXP 图生"]
    end

    subgraph Scenes["scene-studio · 场景"]
        S["场景设定卡<br/>固定物件、空间分层、机位与光影"] --> S1["文生无人空镜主图<br/>按需补视角或剧情变体"]
        S1 --> S2["验无人、可行动空间、光影<br/>核对门向与道具连续性"]
    end

    subgraph Props["prop-studio · 道具"]
        P["拆剧本并判断道具用途"] --> P1["关键且需单独挂载<br/>主视图与造型锁"]
        P --> P2["固定装饰并入空镜<br/>普通物件用镜头文字交代"]
        P1 --> P3["专属道具附小传注记<br/>状态变体挂主图图生"]
        P3 --> P4["验比例、状态、光影与试嵌入<br/>交分层 PNG 和镜距版本"]
    end

    C2 --> Register["assets.json 与 asset_registry.json<br/>分镜按编号选验收版本"]
    C3 --> Register
    C4 --> Register
    S2 --> Register
    P2 -.-> S
    P4 --> Register
```

付费出图先通过适用的预检，再报价、取得本批批准并单次提交。逐格验收检查实际产图。表情整板供生产与审阅，出片挂裁切后的单张 EXP。七格卡创作按剧目风格与角色填写。见[人物模板 §1.1、§1.3 与 §4](../skills/character-studio/references/character-prompts.md)、[场景验收](../skills/scene-studio/SKILL.md)、[道具验收](../skills/prop-studio/SKILL.md)与[硬闸](../shared/hard-gates.md)。

## 三、锁版至生成时序

```mermaid
sequenceDiagram
    actor U as 用户
    participant D as storyboard-director
    participant P as 项目本地文件
    participant Q as shot-qa
    participant V as video-producer
    participant B as 项目选定生成后端
    participant R as clip-review

    D->>P: 读取剧本、小传与资产版本
    D->>D: 写逐镜导演指令并运行 prompt_selfcheck
    D->>P: 交锁版正文、逐镜矩阵与 bio-refs 注记
    D->>D: 用 pre_gen_gate 核对矩阵及小传注记
    D->>Q: 提交锁版与素材映射
    Q->>P: 核验正文 SHA、挂载资源、注记与本地放行状态
    Note over P,Q: 小传注记按镜号逐人查字段<br/>画外叙事角色仍核验，纯背景路人豁免
    Q->>Q: 执行 prompt_selfcheck、shot_gate 及适用的品牌检查
    break 任一适用检查失败
        Q-->>D: 退回责任层，修正后重新检查
    end
    Q->>B: 报价并核对模型档、参数与费用
    B-->>Q: 本批报价
    Q-->>U: 提交本批账单及费用上限
    break 未取得本批批准
        Q->>Q: 停在报价阶段
    end
    U-->>Q: 批准本批账单
    Q->>V: 移交检查记录、锁版输入与批准
    V->>B: 原样传正文，资产通过参考图参数绑定
    B-->>V: 本次提交及生成资源
    V->>P: 验真并登记新产物、镜号和版本
    V->>R: 提交按镜产物
```

本地小传注记只供交付和核验，生成正文保留可执行的视听描述。轻量正文机检、批量矩阵检查与逐镜资源核验各自有独立输入。见[小传注记与矩阵](../shared/character-bio-card.md#五落盘与引用约定)及[出片检查](../skills/shot-qa/SKILL.md)。

## 四、实际调用示例

- **已有验收镜头**。交付锁版分镜或剪辑表、按镜编号的视频路径及字幕，指定 `episode-editor` 先预检，再生成 MP4 和审片页。
- **已有完整旁白**。按实测语音时长安排画面与字幕。对时完成后，用 `audio.replace` 载入旁白并本地合片。
- **从一句话做短剧**。从 `idea-to-drama` 开始，交剧本和人物小传，再依次生成素材、锁分镜、通过机检与审批、逐镜验收和整集合片。
- **只做角色设定卡**。先锁本剧风格，按 `character-studio` 的完整七格骨架写人物、服装和逐格可见性。卡验收锁定后，挂卡生成表情九宫格。见[设定卡骨架](../skills/character-studio/references/character-prompts.md)。

## 五、整集剪辑时序

```mermaid
sequenceDiagram
    participant E as episode-editor
    participant C as episode_edit.py
    participant F as 内置 ffmpeg-skill
    participant Q as clip-review

    E->>E: 保存版本化 edit.json，登记镜头版本、入出点、画幅、字幕与音轨
    E->>C: episode_edit.py edit.json --plan
    C->>F: render.py --dry-run --json
    F-->>C: 返回预检计划与退出码
    C-->>E: 输出预检结果
    break 预检未通过
        E->>E: 修正素材路径、项目配置或宿主环境后重检
    end
    E->>C: episode_edit.py edit.json，可选 --cache
    C->>C: 校验新输出版本与字幕选项
    C->>F: render.py --json
    F-->>C: 裁切、拼接、画幅、音轨及可选烧录字幕的结果
    C->>C: 保存主片报告并检查 verified
    break 主片渲染或验证失败
        C-->>E: 返回失败与诊断
    end
    opt 指定 --soft-srt
        C->>F: caption.py --mode mux
        F-->>C: 带可开关字幕轨的 MP4 与结果
        C->>C: 保存软字幕报告并检查 verified
        break 软字幕导出或验证失败
            C-->>E: 返回失败与诊断
        end
    end
    C->>F: _review.py 读取项目和对应的渲染报告
    F-->>C: 本地 HTML 审片页
    C-->>E: 返回成片、报告和审片页路径
    E->>Q: 整集播放，核对切点、音画、字幕与开场结尾
    Q-->>E: 交审片结论和问题时间码
```

主片、软字幕或审片页步骤失败时，CLI 返回失败。换镜时更新对应素材路径与入出点，重新对齐受影响的字幕，换用新的输出版本名并复用原缓存目录。硬字幕写入 `captions`，软字幕使用 `--soft-srt`。技术校验与人工播放核验分别记录。见[整集剪辑 Skill](../skills/episode-editor/SKILL.md)、[项目字段](../skills/episode-editor/references/edit-project.md)及[剪辑 CLI](../tools/episode_edit.py)。
