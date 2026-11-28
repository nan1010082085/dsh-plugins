# 剪辑项目

套件内置 FFmpeg 剪辑脚本，宿主安装 Python 3.10+、FFmpeg/ffprobe 6.1+。素材路径相对项目文件或使用本地绝对路径。工程文件放在项目侧，和锁版分镜一起保存。

~~~json
{
  "output": "E01-v1.mp4",
  "frame": {"width": 1280, "height": 720, "fps": 24, "fit": "pad"},
  "clips": [
    {"src": "shots/S01-v2.mp4", "in": 0.5, "out": 2.5},
    {"src": "shots/S02-v1.mp4", "in": 0, "out": 3}
  ],
  "transition": {"type": "none"},
  "captions": {"srt": "E01-v1.srt", "font": "Noto Sans CJK SC"},
  "check": {"content": true}
}
~~~

- `clips` 数组顺序就是剪辑顺序。`in` 和 `out` 是源视频时间，单位为秒。用可识别镜号和版本的路径登记素材。示例的 `none` 用于连续场景。跨场过渡照锁版执行。
- 字幕使用最终成片时间轴。使用分段字幕时，先扣各段裁剪入点，再加上成片中该段实际起点。遇到混合帧率或叠化，先出无字幕审片版核实际切点，再合字幕。字体选宿主已安装的中文字体。硬字幕需要带 `subtitles` 滤镜的 FFmpeg。要交软字幕时省去 `captions`，渲染时加 `--soft-srt <整集字幕路径>`，生成带可开关字幕轨的 MP4。
- 要在口播素材上合音轨，可以用 `audio.replace` 指向已对时的整集旁白。配乐获确认后，使用 `audio.music`、`audio.music_volume`（dB）与 `audio.duck`，并听审台词清晰度。需要全片响度目标时设置 `loudness.lufs` 和 `loudness.tp`。
- 平台定向导出和剪辑工程交换见套件内渲染工具帮助。输出剪辑工程前查看 `not_exported` 字段，确认能交给目标剪辑软件的轨道。
- 按需开启阶段缓存，例如 `python3 tools/episode_edit.py <项目路径> --cache <缓存目录>`。审片页与成片保存在同一项目目录，移动文件后可重新生成审片页。
