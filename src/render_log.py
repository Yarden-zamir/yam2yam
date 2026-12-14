"""Render a trip log page (site/log/<user>/index.html) from log/<user>/log.yaml. Imported by build.py.

The log is the trek as it happened: an intro, then one card per day with Log, Pictures, Map and
Weather tabs (the log opens first). Pictures come from photos/index.json and the site's kitshn uploads at runtime (log.js); the text may carry
[[map:QUERY|label]] links to the map and [[photo:ID]] pictures placed inline.
"""
import json
import re
from pathlib import Path
from urllib.parse import quote

import yaml

import render as render_mod  # the module: this file has its own render() below
from render import LANG_META, esc, txt

LOG_META = {
    "en": {"tabs": ["Log", "Pictures", "Map", "Weather", "Tips"], "days_h": "Days", "map_h": "Whole route", "upload_h": "Upload pictures",
           "upload_hint": "Choose pictures, videos or a Google Photos ZIP. The log uses the date and location in each file. Long-press a picture to add a caption or set its location.",
           "pick": "Choose pictures", "undated": "Undated pictures", "eyebrow": "Trip log", "show_all": "Show the whole route here", "show_map": "Show the map here", "outro_h": "Wrap-up", "day": "Day", "edit": "Edit"},
    "he": {"tabs": ["יומן", "תמונות", "מפה", "מזג אוויר", "טיפים"], "days_h": "הימים", "map_h": "כל המסלול", "upload_h": "העלאת תמונות",
           "upload_hint": "בחרו תמונות, סרטונים או קובץ ZIP מ-Google Photos. היומן משתמש בתאריך ובמיקום שבקובץ. לחצו לחיצה ארוכה על תמונה כדי להוסיף כיתוב או לקבוע מיקום.",
           "pick": "בחרו תמונות", "undated": "תמונות בלי תאריך", "eyebrow": "יומן מסע", "show_all": "הצג את כל המסלול כאן", "show_map": "הצג את המפה כאן", "outro_h": "לסיכום", "day": "יום", "edit": "עריכה"},
}
_TOKEN = re.compile(r"\[\[(map|photo|photos|gmaps|url):([^\]|]+)(?:\|([^\]]*))?\]\]")
GMAPS = "https://www.google.com/maps/search/?api=1&query="
LINK_KINDS = ("map", "gmaps", "url")


def link_specs(kind: str, arg: str) -> list:
    """[[map:Q;gmaps:Q2;url:U|label]] → [(kind, query), ...]: a place that is also a business, or has a site."""
    out = []
    for i, part in enumerate(arg.split(";")):
        part = part.strip()
        m = re.match(r"^(map|gmaps|url):(.+)$", part)
        k, q = (m.group(1), m.group(2).strip()) if m else (kind if i == 0 else None, part)
        if k and q:
            out.append((k, q))
    return out


def link_href(k: str, q: str) -> str:
    return f"?map={esc(q)}" if k == "map" else GMAPS + quote(q) if k == "gmaps" else esc(q)


def link_html(specs: list, label: str) -> str:
    """A chip with an icon per kind; several kinds make one chip that opens a chooser (log.js)."""
    icons = "".join(f'<i class="ic-{k}"></i>' for k, _ in specs)
    k0, q0 = specs[0]
    if len(specs) == 1:
        if k0 == "map":
            return f'<a href="?map={esc(q0)}" class="lk k-map focus" data-focus="{esc(q0)}">{icons}{txt(label or q0)}</a>'
        return f'<a href="{link_href(k0, q0)}" class="lk k-{k0}" target="_blank" rel="noopener">{icons}{txt(label or q0)}</a>'
    data = json.dumps([{"k": k, "q": q} for k, q in specs], ensure_ascii=False).replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;")
    return f'<a href="{link_href(k0, q0)}" class="lk multi" data-links="{data}">{icons}{txt(label or q0)}</a>'


def logtxt(s) -> str:
    """Text with the log tokens: [[map:QUERY|label]] → map link, [[gmaps:PLACE|label]] → Google Maps link,
    [[url:URL|label]] → a site; kinds joined with ";" make one chip that offers each; [[photo:ID]] → picture."""
    out, pos = [], 0
    s = "" if s is None else str(s)
    for m in _TOKEN.finditer(s):
        out.append(txt(s[pos:m.start()]))
        kind, arg, label = m.group(1), m.group(2).strip(), (m.group(3) or "").strip()
        if kind in LINK_KINDS:
            out.append(link_html(link_specs(kind, arg), label))
        else:
            out.append("".join(f'<span class="photoref" data-photo="{esc(i.strip())}"></span>' for i in arg.split(",")))
        pos = m.end()
    out.append(txt(s[pos:]))
    html = "".join(out)
    return re.sub(r'((?:<span class="photoref"[^>]*></span>\s*){2,})', r'<span class="photos">\1</span>', html)


_PHOTO_RUN = re.compile(r"(?:[ \t]*\[\[photos?:[^\]]+\]\])+[ \t]*")  # pictures on one line side by side; a line break starts a new row, as in markdown


def blocks(paragraph) -> str:
    """A paragraph with pictures becomes text paragraphs and picture blocks side by side, so a
    picture is never trapped inside the paragraph's measure and can span the whole card.
    (log.js renders an edited paragraph the same way.)"""
    s, out, pos = ("" if paragraph is None else str(paragraph)), [], 0
    for m in _PHOTO_RUN.finditer(s):
        text = s[pos:m.start()].strip()
        if text:
            out.append(f"      <p>{logtxt(text)}</p>")
        ids = [i.strip() for x in re.findall(r"\[\[photos?:([^\]|]+)", m.group(0)) for i in x.split(",") if i.strip()]
        if len(ids) > 1:
            out.append('      <div class="photos">' + "".join(f'<span class="photoref" data-photo="{esc(i)}"></span>' for i in ids) + "</div>")
        elif ids:
            out.append(f'      <div class="photoref" data-photo="{esc(ids[0])}"></div>')
        pos = m.end()
    tail = s[pos:].strip()
    if tail:
        out.append(f"      <p>{logtxt(tail)}</p>")
    return "\n".join(out)


def _lang(v, lang):
    return v.get(lang) if isinstance(v, dict) else v


def render_lang(lang: str, log: dict, trek: dict, plan: dict | None, prefix: str) -> str:
    L, M = LANG_META[lang], LOG_META[lang]
    render_mod.RTL = L["dir"] == "rtl"  # txt() flips → for right-to-left text; the plan page leaves it on its last language
    h2 = lambda i, id_, title: f'<h2 id="{prefix}{id_}">{txt(title)}</h2>'
    plan_days = {int(d["n"]): d for d in (plan or {}).get("days", [])}
    intro = _lang(log.get("intro"), lang) or []
    intro = intro if isinstance(intro, list) else [intro]
    htag, mast_open, mast_close = render_mod.cover_html(render_mod.cover_of(log.get("cover"), log["user"]))
    o = [f'<div id="{lang}" lang="{lang}" dir="{L["dir"]}" class="wrap" role="main"{"" if lang == render_mod.default_lang(trek) else " hidden"}>', '<div class="main">', htag,
         '  <div class="topo" aria-hidden="true"></div>', mast_open,
         f'  <div class="eyebrow"><span class="balise"></span>{txt(_lang(log.get("eyebrow"), lang) or M["eyebrow"])} · {esc(log["user"])}</div>',
         f'  <h1>{txt(_lang(log.get("title"), lang) or trek["name"])}</h1>', mast_close]
    o = [x for x in o if x != ""]
    plan_name = "Trip plan" if lang == "en" else "תוכנית הטיול"
    plan_url = "/plan/" if trek.get("story") else "/"
    pencil = f'<button type="button" class="editbtn" data-edit title="{M["edit"]}" aria-label="{M["edit"]}">✎</button>'
    o.append('  <div class="secblock" data-section="intro"><div class="sectext">' + "".join(blocks(p) for p in intro) + '</div>' + pencil + '</div>')
    facts = _lang(log.get("facts"), lang) or []  # the numbers of the trek as walked, as chips under the intro
    if facts:
        o.append('  <div class="facts">' + "".join(f'<div><b>{txt(f["value"])}</b><span>{txt(f["label"])}</span></div>' for f in facts[:6]) + "</div>")
    o += ['  <nav class="toc" aria-label="Days">' + "".join(f'<a href="#{prefix}d{int(d["n"])}">{M["day"]} {int(d["n"])}</a>' for d in log["days"]) + f'<a href="#{prefix}outro">{M["outro_h"]}</a>' + "".join(f'<a href="#{prefix}{esc(s["key"])}">{txt(_lang(s.get("title"), lang) or s["key"])}</a>' for s in log.get("sections") or []) + f'<a href="#{prefix}map">{M["map_h"]}</a><a href="{plan_url}?lang={lang}">{plan_name}</a><a href="#{prefix}upload">{M["upload_h"]}</a></nav>', "</header>", ""]
    o.append(h2(1, "days", M["days_h"]))
    for d in log["days"]:
        n = int(d["n"])
        pd = plan_days.get(n, {})
        label = _lang(d.get("label"), lang) or pd.get("label", "")
        title = _lang(d.get("title"), lang) or pd.get("title", "")
        stats = _lang(d.get("stats"), lang) or []
        text = _lang(d.get("text"), lang) or []
        text = text if isinstance(text, list) else [text]
        tips = _lang(d.get("tips"), lang) or []
        tips = tips if isinstance(tips, list) else [tips]
        o += [f'<div class="stage" id="{prefix}d{n}" data-day="{n}" data-date="{d["date"]}">',
              f'  <div class="d"><a href="?map=day:{n}" data-focus="day:{n}">{M["day"]} {n}<small>{txt(label)}</small></a></div>', "  <div>",
              f'    <h3><a href="?map=day:{n}" class="daylink" data-focus="day:{n}">{txt(title)}</a></h3>',
              '    <div class="stats">' + "".join(f'<span class="st">{logtxt(s)}</span>' for s in stats) + "</div>",
              '    <div class="tabs" role="tablist">' + "".join(
                  f'<button type="button" role="tab" data-tab="{key}" class="{"on" if key == "log" else ""}" aria-selected="{"true" if key == "log" else "false"}"{" hidden" if key == "tips" and not tips else ""}>{txt(name)}'
                  + ('<span class="badge" hidden></span>' if key == "pics" else "") + "</button>" for key, name in zip(("log", "pics", "map", "wx", "tips"), M["tabs"]))
              + f'<button type="button" class="editbtn" data-edit title="{M["edit"]}" aria-label="{M["edit"]}">✎</button></div>',
              '    <div class="pane" data-pane="log" role="tabpanel">']
        o += [blocks(p) for p in text]
        o += ["    </div>",
              f'    <div class="pane" data-pane="pics" role="tabpanel" hidden><div class="gallery" data-day="{n}"></div></div>',
              f'    <div class="pane" data-pane="map" role="tabpanel" hidden><div class="maphost empty" data-host="{n}"><button type="button" class="mapclaim">{M["show_map"]}</button></div></div>',
              f'    <div class="pane" data-pane="wx" role="tabpanel" hidden><div class="wxh" data-day="{n}"></div></div>',
              '    <div class="pane" data-pane="tips" role="tabpanel" hidden>'] + [blocks(p) for p in tips] + ["    </div>",
              "  </div>", "</div>"]
    o += [f'<div class="undated" hidden><h3>{M["undated"]}</h3><div class="gallery" data-day="none"></div></div>']
    sec = 2
    outro = _lang(log.get("outro"), lang) or []
    outro = outro if isinstance(outro, list) else [outro]
    o += ["", h2(sec, "outro", M["outro_h"]), '<div class="secblock" data-section="outro"><div class="sectext">' + "".join(blocks(p) for p in outro) + '</div>' + pencil + '</div>']
    sec += 1
    for s in log.get("sections") or []:  # reference sections after the story: {key, title: {lang}, text: {lang: [paras]}}
        paras = _lang(s.get("text"), lang) or []
        paras = paras if isinstance(paras, list) else [paras]
        o += ["", h2(sec, s["key"], _lang(s.get("title"), lang) or s["key"]), f'<div class="secblock" data-section="{esc(s["key"])}"><div class="sectext">' + "".join(blocks(p) for p in paras) + '</div>' + pencil + '</div>']
        sec += 1
    gpx = "/" + Path(trek["gpx"]).name
    o += ["", h2(sec, "map", M["map_h"]),
          f'<div class="maphost" data-host="all"><button type="button" class="mapclaim">{M["show_all"]}</button>',
          f'<div class="mapbox" data-map="{lang}">', '  <div class="livemap" role="application" aria-label="Map"></div>',
          '  <div class="maptools"><button type="button" data-act="saveroute"></button><span class="mapstatus"></span></div>',
          '  <canvas class="profile" aria-label="Elevation profile"></canvas>', '  <p class="profstats"></p>', "</div></div>",
          f'<p><a href="{gpx}" download>{L["gpx"]}</a></p>']
    o += ["", h2(sec + 1, "upload", M["upload_h"]), f'<p>{M["upload_hint"]}</p>',
          f'<div class="upload"><label class="upbtn">{M["pick"]}<input type="file" accept="image/*,video/*,.heic,.heif,.mp4,.mov,.m4v,.zip,application/zip" multiple hidden></label><div class="uplist"></div></div>']
    o.append('</div><aside class="spine" aria-label="Map"><div class="maphost empty" data-host="spine"></div></aside></div>')  # the map beside the story on wide screens
    return "\n".join(o)


def render(log_path: Path, trek: dict, plan_path: Path | None) -> tuple[str, dict]:
    """The page body and the runtime config (window.LOG) for one user's log."""
    log = yaml.safe_load(log_path.read_text())
    plan = yaml.safe_load(plan_path.read_text()) if plan_path and plan_path.exists() else {}
    first = trek["languages"][0]  # owns the unprefixed ids
    parts = [f'<div class="langbar"><button id="langbtn" type="button">{LANG_META[render_mod.default_lang(trek)]["button"]}</button></div>',
             '<button id="backbubble" type="button" hidden></button>',
             '<div id="lightbox" hidden><button type="button" class="lbx" data-lb="close" aria-label="Close">×</button><img alt=""><a class="lbdl" href="#" download aria-label="Download">⤓</a><div class="lbfoot"><div class="lbcap"></div><div class="lbnav"><button type="button" class="lbp" data-lb="prev" aria-label="Previous">‹</button><div class="lbn"></div><button type="button" class="lbp" data-lb="next" aria-label="Next">›</button></div></div></div>', ""]
    for lang in trek["languages"]:
        parts.append(render_lang(lang, log, trek, plan.get(lang), "" if lang == first else lang + "-"))
        parts.append("")
    def paras(d, lang):
        t = _lang(d.get("text"), lang) or []
        return [str(x) for x in (t if isinstance(t, list) else [t])]
    def tips(d, lang):
        t = _lang(d.get("tips"), lang) or []
        return [str(x) for x in (t if isinstance(t, list) else [t])]
    cfg = {"user": log["user"], "days": {int(d["n"]): {"date": d["date"], "anchors": d.get("anchors") or [], "text": {lang: paras(d, lang) for lang in trek["languages"]}, "tips": {lang: tips(d, lang) for lang in trek["languages"]}} for d in log["days"]},
           "sections": {s["key"]: {lang: [str(x) for x in (lambda v: v if isinstance(v, list) else [v] if v else [])(_lang(s.get("text"), lang))] for lang in trek["languages"]} for s in log.get("sections") or []},
           "photos": {str(k): v for k, v in (log.get("photos") or {}).items()}, "cover": render_mod.cover_of(log.get("cover"), log["user"]),
           "titles": log.get("title"), "blurbs": log.get("description"),  # per language; build.py takes them for the page title and the link preview, then drops them
           "places": trek.get("places", {}),
           "intro": {lang: [str(x) for x in (lambda v: v if isinstance(v, list) else [v] if v else [])(_lang(log.get("intro"), lang))] for lang in trek["languages"]},
           "outro": {lang: [str(x) for x in (lambda v: v if isinstance(v, list) else [v] if v else [])(_lang(log.get("outro"), lang))] for lang in trek["languages"]}}  # the page script links these names when it redraws an edited day, as src/build.py does at build time
    return "\n".join(parts), cfg


if __name__ == "__main__":
    import sys

    root = Path(__file__).resolve().parent.parent
    trek = json.loads((root / "trek.json").read_text())
    for p in sorted((root / "log").glob("*/log.yaml")):
        body, cfg = render(p, trek, root / "content.yaml")
        print(p, len(body) // 1024, "KB", json.dumps(cfg)[:80], file=sys.stderr)
