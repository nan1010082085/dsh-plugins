#!/usr/bin/env python3
"""Render a local episode project using the vendored ffmpeg-skill."""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path


SCRIPTS = Path(__file__).resolve().parents[1] / "vendor" / "ffmpeg-skill" / "scripts"


def invoke(tool: str, args: list[str | Path], cwd: Path) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, str(SCRIPTS / tool), *(str(arg) for arg in args)],
        cwd=cwd, stdout=subprocess.PIPE, text=True, encoding="utf-8", check=False,
    )


def result(process: subprocess.CompletedProcess[str], stage: str) -> dict:
    try:
        document = json.loads(process.stdout)
    except ValueError as exc:
        raise ValueError(f"{stage} 未返回可读的 JSON（退出码 {process.returncode}）") from exc
    if not isinstance(document, dict):
        raise ValueError(f"{stage} 返回的 JSON 不是对象")
    return document


def require_verified(process: subprocess.CompletedProcess[str], document: dict, stage: str) -> None:
    if process.returncode or document.get("status") != "completed" or document.get("verified") is not True:
        raise ValueError(f"{stage} 未通过验证，详见渲染报告和工具输出")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", type=Path, help="本地剪辑项目 JSON")
    parser.add_argument("--plan", action="store_true", help="检查本地素材和渲染步骤，输出 JSON")
    parser.add_argument("--soft-srt", type=Path, help="按最终时间轴制作的 SRT，另导出软字幕 MP4")
    parser.add_argument("--cache", type=Path, help="可选的跨版本阶段缓存目录")
    args = parser.parse_args()

    try:
        project = args.project.resolve(strict=True)
        spec = json.loads(project.read_text(encoding="utf-8-sig"))
        if not isinstance(spec, dict) or "plan_version" in spec:
            raise ValueError("输入须为声明式剪辑项目 JSON")
        name = spec.get("output")
        if not isinstance(name, str) or Path(name).name != name or Path(name).suffix.lower() != ".mp4":
            raise ValueError("output 须为项目文件同目录下的 MP4 文件名")

        cwd = project.parent
        output = cwd / name
        report = output.with_suffix(".render.json")
        review = output.with_suffix(".review")
        render_args = [project, "--json"]
        if args.cache is not None:
            render_args += ["--cache", args.cache.resolve()]
        if args.plan:
            if args.soft_srt is not None:
                raise ValueError("--plan 验证主片剪辑项目，软字幕可在渲染时另导出")
            process = invoke("render.py", [*render_args, "--dry-run"], cwd)
            sys.stdout.write(process.stdout)
            return process.returncode

        soft_srt = None
        soft_output = output.with_name(f"{output.stem}.subtitled.mp4")
        mux_report = soft_output.with_suffix(".render.json")
        if args.soft_srt is not None:
            if spec.get("captions"):
                raise ValueError("选择软字幕时，请移除项目中的硬字幕配置 captions")
            soft_srt = args.soft_srt.resolve(strict=True)
            if not soft_srt.is_file() or soft_srt.suffix.lower() != ".srt":
                raise ValueError("--soft-srt 需要本地 SRT 文件")

        targets = [output, report, review]
        if soft_srt is not None:
            targets.extend([soft_output, mux_report])
        for target in targets:
            if target.exists() or target.is_symlink():
                raise ValueError(f"交付路径已存在，请更换项目的 output 版本名：{target}")

        # Exclusive creation prevents two launches from writing the same delivery.
        with report.open("x", encoding="utf-8") as file:
            render = invoke("render.py", render_args, cwd)
            document = result(render, "渲染")
            file.write(json.dumps(document, ensure_ascii=False, indent=2) + "\n")
        require_verified(render, document, "渲染")

        review_result = report
        if soft_srt is not None:
            mux = invoke("caption.py", [output, "--mode", "mux", "--srt", soft_srt,
                                       "-o", soft_output, "--json"], cwd)
            with mux_report.open("x", encoding="utf-8") as file:
                mux_document = result(mux, "软字幕")
                mux_document["caption_srt"] = str(soft_srt)
                mux_document["stages"] = [*document.get("stages", []), "soft subtitles"]
                mux_document["check"] = document.get("check")
                file.write(json.dumps(mux_document, ensure_ascii=False, indent=2) + "\n")
            require_verified(mux, mux_document, "软字幕")
            review_result = mux_report

        page = invoke("_review.py", [project, "--result", review_result, "-o", review], cwd)
        if page.returncode or not (review / "index.html").is_file():
            raise ValueError(f"渲染报告已保存，审片页生成失败：{report}")
        print(json.dumps({"video": str(soft_output if soft_srt is not None else output),
                          "report": str(report), "review": str(review / "index.html"),
                          "subtitle_report": str(review_result) if soft_srt is not None else None},
                         ensure_ascii=False))
        return 0
    except (OSError, ValueError) as exc:
        print(f"episode_edit: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
