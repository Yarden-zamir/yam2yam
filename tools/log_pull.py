# /// script
# requires-python = ">=3.11"
# dependencies = ["requests", "ruamel.yaml"]
# ///
"""Fold the edits made on the live log page into log/<user>/log.yaml.

  uv run tools/log_pull.py [--user yarden-zamir] [--url https://host]

The page keeps its edits (a day's text per language, a picture's caption, hidden pictures, the cover) in the shared
key edits.<user> of the site's kitshn Active Site (/_kitshn/kv/edits.<user>), laid over the static
/log/<user>/photos/edits.json of a frozen log. This reads both and writes the same values into the yaml, keeping
comments and order, so git and the page agree again. Run src/build.py after. The key is readable without a sign-in
only when the site is public (an `everyone` Wire with `view`).
"""
import argparse
import json
import sys
from pathlib import Path

import requests
from ruamel.yaml import YAML
from ruamel.yaml.comments import CommentedMap
from ruamel.yaml.scalarstring import DoubleQuotedScalarString as DQ

ROOT = Path(__file__).resolve().parent.parent
TREK = json.loads((ROOT / "trek.json").read_text())
ap = argparse.ArgumentParser()
ap.add_argument("--user", help="the log's GitHub user (default: the only log/*/ folder)")
ap.add_argument("--url", help="site root (default: https://<hostname> from trek.json)")
a = ap.parse_args()
logs = sorted(p.parent.name for p in (ROOT / "log").glob("*/log.yaml"))
user = a.user or (logs[0] if len(logs) == 1 else None)
if not user:
    sys.exit(f"which log? --user one of {logs}")
root = (a.url or "https://" + TREK["hostname"]).rstrip("/")


def merged(base, patch):
    """RFC 7396, as kitshn applies a patch to a key: objects merge, None removes, anything else replaces."""
    if not isinstance(patch, dict):
        return patch
    out = dict(base) if isinstance(base, dict) else {}
    for k, v in patch.items():
        if v is None:
            out.pop(k, None)
        else:
            out[k] = merged(out.get(k), v)
    return out


r = requests.get(f"{root}/log/{user}/photos/edits.json", timeout=30)
frozen = r.json() if r.status_code == 200 else {}
r = requests.get(f"{root}/_kitshn/kv/edits.{user}", timeout=30, allow_redirects=False)
if r.status_code not in (200, 404):
    sys.exit(f"{root}/_kitshn/kv/edits.{user} answered {r.status_code}: the site is not public, or not an Active Site")
live = r.json().get("value") if r.status_code == 200 else None
edits = merged(frozen, live or {})
if not frozen and not live:
    sys.exit("no edits on the page yet")
url = root
yaml = YAML()
yaml.preserve_quotes = True
yaml.width = 4096
yaml.indent(mapping=2, sequence=4, offset=2)  # the layout the files use, so the diff shows only the edits
path = ROOT / "log" / user / "log.yaml"
doc = yaml.load(path.read_text(encoding="utf-8"))
changed = 0
by_n = {int(d["n"]): d for d in doc["days"]}
for n, d in (edits.get("days") or {}).items():
    day = by_n.get(int(n))
    if not day:
        print(f"day {n}: not in the yaml, skipped", file=sys.stderr)
        continue
    for field in ("text", "tips"):
        for lang, paras in (d.get(field) or {}).items():
            if not isinstance(day.get(field), dict):
                day[field] = {}
            day[field][lang] = [DQ(p) for p in paras]
            changed += 1
if "cover" in edits:  # the cover picture: an id, or null or "" when it was removed on the page
    cur = doc.get("cover")
    cur_id = cur.get("photo") if isinstance(cur, dict) else cur
    if edits["cover"] and edits["cover"] != cur_id:
        m = CommentedMap([("photo", edits["cover"]), ("y", (cur.get("y") if isinstance(cur, dict) else None) or "50%")])
        # The plan and link previews also need a real cover URL before the browser loads the index.
        row = requests.get(f"{root}/_kitshn/data/photos/{user}-{edits['cover']}", timeout=30, allow_redirects=False)
        if row.status_code == 200:
            photo = row.json()["data"]
            m["src"] = photo.get("poster") or photo["file"]
            m["thumb"] = photo["thumb"]
        elif row.status_code != 404:
            sys.exit(f"Could not read the cover row (HTTP {row.status_code})")
        m.fa.set_flow_style()
        if "cover" in doc:
            doc["cover"] = m
        else:
            doc.insert(list(doc.keys()).index("days"), "cover", m)
        changed += 1
    elif not edits["cover"] and "cover" in doc:
        del doc["cover"]
        changed += 1
for kind in ("intro", "outro"):
    for lang, paras in (edits.get(kind) or {}).items():
        if not isinstance(doc.get(kind), dict):
            doc[kind] = {}
        doc[kind][lang] = [DQ(p) for p in paras]
        changed += 1
by_key = {s.get("key"): s for s in doc.get("sections") or []}
for key, langs in (edits.get("sections") or {}).items():
    sec = by_key.get(key)
    if not sec:
        print(f"section {key}: not in the yaml, skipped", file=sys.stderr)
        continue
    for lang, paras in langs.items():
        if not isinstance(sec.get("text"), dict):
            sec["text"] = {}
        sec["text"][lang] = [DQ(p) for p in paras]
        changed += 1
photos = doc.setdefault("photos", {})
for pid, e in (edits.get("photos") or {}).items():
    rec = photos.get(pid) if pid in photos else photos.get(int(pid)) if pid.isdigit() else None
    key = pid if pid in photos or not (pid.isdigit() and int(pid) in photos) else int(pid)
    if rec is None:
        rec = photos[key] = {}
    if "hide" in e:
        if e["hide"]:
            rec["hide"] = True
        else:
            rec.pop("hide", None)
        changed += 1
    if e.get("caption"):
        cap = rec.get("caption")
        if not isinstance(cap, dict):
            cap = {lang: cap for lang in TREK["languages"]} if cap else {}
        cap.update(e["caption"])
        rec["caption"] = cap
        changed += 1
    if e.get("lat") is not None and e.get("lon") is not None:  # a place set on the map
        rec["lat"], rec["lon"] = e["lat"], e["lon"]
        changed += 1
yaml.dump(doc, path.open("w", encoding="utf-8"))
print(f"{changed} values from {url} folded into {path.relative_to(ROOT)}; run src/build.py", file=sys.stderr)
