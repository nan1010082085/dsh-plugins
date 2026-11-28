"""Resolve project-local character-bio references in delivery notes."""

import json
import re
from pathlib import Path


REF_PREFIX = "[小传:"
REFERENCE = re.compile(r"\[小传:([^\[\]#/\\\r\n]+)#([^\[\]#/\\\r\n]+)\]")
FIELD = re.compile(r"^## ([^\n]+?)[ \t]*$", re.M)
ITEM_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]*")


def _valid_name(name):
    return (isinstance(name, str) and bool(name) and name == name.strip()
            and name.casefold() not in {".", "..", "index"}
            and re.search(r"[\[\]#/\\\x00-\x1f]", name) is None)


def _read_fields(card):
    fields = {}
    text = card.read_text(encoding="utf-8")
    headings = list(FIELD.finditer(text))
    for index, heading in enumerate(headings):
        name = heading[1]
        end = headings[index + 1].start() if index + 1 < len(headings) else len(text)
        if name in fields:
            raise ValueError(f"重复字段「{name}」")
        fields[name] = text[heading.end():end].strip()
    return fields


def shot_characters(shot, cast):
    """The shot's subjects, including offscreen speakers and excluding pure extras."""
    characters = shot.get("chars_in_shot")
    if not isinstance(characters, list) or not all(_valid_name(name) for name in characters):
        raise ValueError("逐镜矩阵须填写 chars_in_shot 人物名数组，纯空镜填写 []")
    speakers = shot.get("offscreen_speakers", [])
    if not isinstance(speakers, list) or not all(_valid_name(name) for name in speakers):
        raise ValueError("逐镜矩阵的 offscreen_speakers 须填写人物名数组")
    background = {entry["name"] for entry in cast if entry.get("background_extra") is True}
    return (set(characters) - background) | set(speakers)


def check(project_root, item_id, *, expected_characters=None):
    """Validate the note, per-character coverage, and each target card field."""
    if not isinstance(item_id, str) or not ITEM_ID.fullmatch(item_id):
        return [f"无效的镜号或资产编号 {item_id!r}"]
    root = Path(project_root)
    note = root / "bio-refs" / f"{item_id}.json"
    try:
        delivery = json.loads(note.read_text(encoding="utf-8"))
    except FileNotFoundError as exc:
        if expected_characters is not None and not expected_characters:
            return []
        return [f"缺小传交付注记 {note}: {exc}"]
    except (OSError, ValueError) as exc:
        return [f"无法读取小传交付注记 {note}: {exc}"]
    if not isinstance(delivery, dict):
        return [f"{note.name} 须为 JSON 对象"]

    characters, refs = delivery.get("characters"), delivery.get("refs")
    if (not isinstance(characters, list) or not all(_valid_name(name) for name in characters)
            or len(set(characters)) != len(characters)):
        return [f"{note.name} 的 characters 须为无重复的非豁免人物名数组"]
    if not isinstance(refs, list) or not all(isinstance(ref, str) for ref in refs):
        return [f"{note.name} 的 refs 须为小传引用字符串数组"]

    names = set(characters)
    problems = []
    if expected_characters is not None:
        expected = set(expected_characters)
        if names != expected:
            problems.append(f"人物名单与本条指令不一致（漏列 {sorted(expected - names)}，多列 {sorted(names - expected)}）")

    covered = set()
    cards = {}
    for ref in refs:
        match = REFERENCE.fullmatch(ref)
        if not match or not _valid_name(match[1]):
            problems.append(f"无效的小传引用 {ref!r}")
            continue
        name, field = match.groups()
        if name not in names:
            problems.append(f"{ref} 的人物未列入本条指令的 characters")
            continue
        if name not in cards:
            card = root / "characters" / f"{name}.md"
            try:
                cards[name] = _read_fields(card)
            except (OSError, ValueError) as exc:
                problems.append(f"无法读取人物卡 {card}: {exc}")
                cards[name] = None
        if cards[name] is None:
            continue
        if not cards[name].get(field) or cards[name][field] == "原文未明确":
            problems.append(f"{ref} 指向不存在或未填写的字段")
            continue
        covered.add(name)

    for name in sorted(names - covered):
        problems.append(f"「{name}」缺可解析的小传引用")
    return problems
