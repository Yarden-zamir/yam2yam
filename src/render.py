"""Render src/body.html from content.yaml. Imported by build.py; also runnable on its own.

content.yaml holds the page text per language with no markup structure to get wrong. The renderer
emits the exact HTML the app depends on (day cards with data-day/data-date, the map block, tables with
captions, the language toggle). Inline <b>, <i>, <a> and <br> in text fields are passed through.
"""
import json
import re
import unicodedata
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
LANG_META = {
    "en": {"dir": "ltr", "button": "עברית", "toc": ["Plan", "Maps", "Rules & water", "Technical", "Practical", "Links"], "gpx": "Download the GPX ↓",
           "snapshot": "Where am I", "snapshot_hint": "The round button at the bottom left takes one position fix, no tracking: it shows you on the map and on the profile, marks finished days done and fills in today's distance, ascent left and arrival estimate. Long-press it to pick your position on the map instead. Each day has Plan, Map and Weather tabs; tap a day title to open its map.",
           "tabs": ["Plan", "Map", "Weather"], "show_map": "Show the map here", "show_all": "Show the whole route here",
           "maps_h": "Maps and profile", "static_maps": "Annotated section maps, for printing or offline", "profile_cap": "Elevation profile from the GPX; the nights are marked.",
           "rules_h": "Rules and water", "tech_h": "Technical options", "practical_h": "Practical", "links_h": "Links", "reports_h": "Trip reports", "official_h": "Official",
           "map_intro": "This map is drawn live from the same GPX file you can download here, for any map app that reads GPX. Each day's Map tab shows its own stretch and profile; this is the whole route. Tap any line or dot for its note. The layers button toggles each track and kind of waypoint; twist with two fingers or use the arrows to rotate, the compass resets north. The button at the bottom left shows your position on the map and the profile. \"Save whole route offline\" stores the map tiles; the page and GPX are stored automatically, so the site keeps working without signal."},
    "he": {"dir": "rtl", "button": "English", "toc": ["התוכנית", "מפות", "חוקים ומים", "טכני", "פרקטי", "קישורים"], "gpx": "הורדת ה-GPX ↓",
           "snapshot": "איפה אני", "snapshot_hint": "הכפתור העגול בפינה השמאלית התחתונה קורא מיקום אחד, בלי מעקב: הוא מציג אתכם במפה ובפרופיל, מסמן ימים שהסתיימו כהושלמו וממלא את המרחק, העלייה שנותרה והערכת ההגעה להיום. לחיצה ארוכה עליו בוחרת את המיקום במפה במקום GPS. לכל יום יש לשוניות תוכנית, מפה ומזג אוויר; לחצו על כותרת יום כדי לפתוח את המפה שלו.",
           "tabs": ["תוכנית", "מפה", "מזג אוויר"], "show_map": "הצג את המפה כאן", "show_all": "הצג את כל המסלול כאן",
           "maps_h": "מפות ופרופיל", "static_maps": "מפות מקטעים עם סימונים, להדפסה או לאופליין", "profile_cap": "פרופיל גבהים מה-GPX; הלילות מסומנים.",
           "rules_h": "חוקים ומים", "tech_h": "אופציות טכניות", "practical_h": "פרקטי", "links_h": "קישורים", "reports_h": "דוחות טיולים", "official_h": "רשמי",
           "map_intro": "המפה הזו מצוירת ישירות מאותו קובץ GPX שאפשר להוריד כאן, לכל אפליקציית מפות שקוראת GPX. לשונית המפה של כל יום מציגה את הקטע והפרופיל שלו; כאן כל המסלול. לחצו על כל קו או נקודה כדי לראות את ההערה. כפתור השכבות מדליק ומכבה כל מסלול וכל סוג נקודה; סובבו בשתי אצבעות או עם החצים, והמצפן מחזיר לצפון. הכפתור בפינה השמאלית התחתונה מציג את המיקום שלכם במפה ובפרופיל. \"שמור את כל המסלול לאופליין\" שומר את אריחי המפה; הדף וה-GPX נשמרים אוטומטית, כך שהאתר ממשיך לעבוד בלי קליטה."},
}


def cover_of(spec, user: str | None = None) -> dict | None:
    """The cover picture behind a page header: `cover:` in log.yaml is a picture id or {photo: id, y: 40%},
    `cover` in trek.json is {src: /path.jpg, y: 40%}; y is where the crop centres. Returns {src, y, photo}."""
    if not spec:
        return None
    if isinstance(spec, str):
        spec = {"photo": spec}
    src = spec.get("src")
    if not src and spec.get("photo") and user:
        src = f"/log/{user}/photos/{spec['photo']}.jpg"
    if not src:
        return None
    cover = {"src": src, "y": str(spec.get("y") or "50%"), "photo": spec.get("photo")}
    if spec.get("thumb"):
        cover["thumb"] = spec["thumb"]
    return cover


def cover_html(cover: dict | None) -> tuple[str, str, str]:
    """(header tag, masthead opening, masthead closing): with a cover the eyebrow and title sit in a
    masthead over the picture, and the rest of the header follows below it; without one, a plain header."""
    if not cover:
        return "<header>", "", ""
    # a log picture has an 800 px version beside it (<id>.t.jpg): screens up to about 1.9x take it; the rest take the full one
    srcset = (f' srcset="{esc(cover["src"][:-4])}.t.jpg 800w, {esc(cover["src"])} 1500w" sizes="100vw"'
              if cover.get("photo") and cover["src"].endswith(f'/{cover["photo"]}.jpg') else "")
    if cover.get("thumb"):
        srcset = f' srcset="{esc(cover["thumb"])} 800w, {esc(cover["src"])} 2000w" sizes="100vw"'
    return ('<header class="cover">',
            f'  <div class="mast" style="--cover-y:{esc(cover["y"])}"><img class="coverimg" src="{esc(cover["src"])}"{srcset} alt="" fetchpriority="high" decoding="async">',
            "  </div>")


def esc(s) -> str:
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;") if s is not None else ""


RTL = False  # set by render_lang while a right-to-left language is rendered


def default_lang(trek: dict) -> str:
    """The language a first visit opens in: trek.json "defaultLanguage", else the first listed (which also owns the unprefixed ids)."""
    return trek.get("defaultLanguage", trek["languages"][0])


def arrows(s: str) -> str:
    """In a right-to-left text "A → B" must point left, unless both neighbours are Latin words, which
    the browser lays out left to right as one run (bidi rule N1: numbers count as right-to-left)."""
    def strong(chars):
        for ch in chars:
            b = unicodedata.bidirectional(ch)
            if b == "L":
                return "L"
            if b in ("R", "AL", "EN", "AN"):
                return "R"
        return None
    out = list(s)
    for i, ch in enumerate(out):
        if ch == "→" and not (strong(reversed(s[:i])) == "L" and strong(s[i + 1:]) == "L"):
            out[i] = "←"
    return "".join(out)


def txt(s) -> str:
    """Text fields: keep inline <b>, <i>, <a>, <br>, <span>; escape everything else."""
    s = "" if s is None else str(s)
    if RTL and "→" in s:
        s = arrows(s)
    keep = re.compile(r"</?(b|i|a|br|span|em|strong)(\s[^>]*)?>")
    out, pos = [], 0
    for m in keep.finditer(s):
        out.append(esc(s[pos:m.start()]))
        out.append(m.group(0))
        pos = m.end()
    out.append(esc(s[pos:]))
    return "".join(out)


def table(t: dict) -> str:
    rows = [f"  <tr>{''.join(f'<th>{txt(c)}</th>' for c in t['columns'])}</tr>"]
    for r in t.get("rows", []):
        cells = "".join(f'<td class="n">{txt(c)}</td>' if isinstance(c, str) and re.match(r"^[\d,.\s]+(m|km|h|€|₪|%)?", c or "") and len(c) < 14 else f"<td>{txt(c)}</td>" for c in r)
        rows.append(f"  <tr>{cells}</tr>")
    return f'<div class="scroll"><table>\n  <caption>{txt(t["caption"])}</caption>\n' + "\n".join(rows) + "\n</table></div>"


def ul(items) -> str:
    return "<ul>" + "".join(f"<li>{txt(i)}</li>" for i in (items or [])) + "</ul>"


def render_lang(lang: str, c: dict, trek: dict, prefix: str) -> str:
    global RTL
    RTL = LANG_META[lang]["dir"] == "rtl"
    L = LANG_META[lang]
    h2 = lambda i, id_, title: f'<h2 id="{prefix}{id_}">{txt(title)}</h2>'
    gpx = "/" + Path(trek["gpx"]).name
    htag, mast_open, mast_close = cover_html(trek.get("_cover"))
    o = [f'<div id="{lang}" lang="{lang}" dir="{L["dir"]}" class="wrap" role="main"{"" if lang == default_lang(trek) else " hidden"}>', htag,
         '  <div class="topo" aria-hidden="true"></div>', mast_open,
         f'  <div class="eyebrow"><span class="balise"></span>{txt(c["eyebrow"])}</div>',
         f'  <h1>{txt(c["title"])}</h1>', mast_close, f'  <p class="lede">{txt(c["lede"])}</p>', '  <div class="facts">']
    o = [x for x in o if x != ""]
    for f in c.get("facts", [])[:6]:
        o.append(f'    <div><b>{txt(f["value"])}</b><span>{txt(f["label"])}</span></div>')
    journal = "Trip log" if lang == "en" else "יומן מסע"
    ids = ["plan", "maps", "rules", "tech", "practical", "links"]
    o += ["  </div>", '  <nav class="toc" aria-label="Sections">' + "".join(f'<a href="#{prefix}{i}">{txt(t)}</a>' for i, t in zip(ids, L["toc"])) + f'<a href="{gpx}" download>{L["gpx"]}</a><a href="/log/{trek["journal"]}/?lang={lang}">{journal}</a></nav>', "</header>", ""]
    # plan
    o += [h2(1, "plan", c.get("plan_title") or ("The plan" if lang == "en" else "התוכנית")), f"<p>{txt(c.get('plan_intro', ''))}</p>",
          f'<p class="planbar"><span class="snapstatus">{txt(c.get("snapshot_hint") or L["snapshot_hint"])}</span></p>']
    for d in c["days"]:
        n = int(d["n"])
        hours = f' data-hours="{d["hours"]}"' if d.get("hours") else ""
        o += [f'<div class="stage" data-day="{n}" data-date="{d["date"]}"{hours}>',
              f'  <div class="d"><a href="#{prefix}maps" data-focus="day:{n}">D{n}<small>{txt(d["label"])}</small></a></div>', "  <div>",
              f'    <h3><a href="#{prefix}maps" class="daylink" data-focus="day:{n}">{txt(d["title"])}</a></h3>',
              '    <div class="stats">' + "".join(f'<span class="st">{txt(s)}</span>' for s in d.get("stats", [])) + "</div>",
              '    <div class="tabs" role="tablist">' + "".join(
                  f'<button type="button" role="tab" data-tab="{key}" class="{"on" if key == "plan" else ""}" aria-selected="{"true" if key == "plan" else "false"}">{txt(name)}'
                  + ('<span class="badge" hidden></span>' if key == "wx" else "") + "</button>" for key, name in zip(("plan", "map", "wx"), L["tabs"])) + "</div>",
              '    <div class="pane" data-pane="plan" role="tabpanel">']
        for p in (d.get("text") if isinstance(d.get("text"), list) else [d.get("text", "")]):
            o.append(f"      <p>{txt(p)}</p>")
        o += ["    </div>",
              f'    <div class="pane" data-pane="map" role="tabpanel" hidden><div class="maphost empty" data-host="{n}"><button type="button" class="mapclaim">{L["show_map"]}</button></div></div>',
              '    <div class="pane" data-pane="wx" role="tabpanel" hidden><div class="wx" aria-live="polite"></div></div>',
              "  </div>", "</div>"]
    if c.get("plan_note"):
        o.append(f'<div class="note"><p>{txt(c["plan_note"])}</p></div>')
    # maps
    o += ["", h2(2, "maps", L["maps_h"]), f"<p>{txt(c.get('maps_intro') or L['map_intro'])}</p>",
          f'<div class="maphost" data-host="all"><button type="button" class="mapclaim">{L["show_all"]}</button>',
          f'<div class="mapbox" data-map="{lang}">', '  <div class="livemap" role="application" aria-label="Map"></div>',
          '  <div class="maptools"><button type="button" data-act="saveroute"></button><span class="mapstatus"></span></div>',
          '  <canvas class="profile" aria-label="Elevation profile"></canvas>', '  <p class="profstats"></p>', "</div></div>"]
    sm = c.get("section_maps") or [{"key": s["key"], "caption": s.get("title", s["key"])} for s in trek.get("sectionMaps", [])]
    if sm:
        o += ['<details class="staticmaps">', f'  <summary>{L["static_maps"]}</summary>']
        o += [f'  <figure>{{{{MAP:{s["key"]}|{esc(s.get("caption", s["key"]))}}}}}<figcaption>{txt(s.get("caption", ""))}</figcaption></figure>' for s in sm]
        o.append("</details>")
    # rules
    o += ["", h2(3, "rules", c.get("rules_title") or L["rules_h"])]
    if c.get("rules"):
        o.append('<div class="note rule">' + "".join(f"<p><b>{txt(r['title'])}</b> {txt(r['text'])}</p>" for r in c["rules"]) + "</div>")
    if c.get("refuges"):
        o.append(table(c["refuges"]))
    if c.get("water_note"):
        o.append(f'<div class="note warn"><p>{txt(c["water_note"])}</p></div>')
    # technical
    o += ["", h2(4, "tech", c.get("tech_title") or L["tech_h"])]
    if c.get("tech_intro"):
        o.append(f"<p>{txt(c['tech_intro'])}</p>")
    if c.get("tech_list"):
        o.append(ul(c["tech_list"]))
    if c.get("tech"):
        o.append(table(c["tech"]))
    # practical
    o += ["", h2(5, "practical", L["practical_h"]), '<div class="two">', "  <div>"]
    for blk in c.get("practical", []):
        o.append(f"    <h3>{txt(blk['title'])}</h3>{ul(blk.get('items'))}")
    o += ["  </div>", "  <div>"]
    for blk in c.get("practical_right", []):
        o.append(f"    <h3>{txt(blk['title'])}</h3>{ul(blk.get('items'))}")
    o += ["  </div>", "</div>"]
    for ex in c.get("extra", []):
        o.append(f'<h3 style="margin-top:36px">{txt(ex["title"])}</h3>')
        if ex.get("intro"):
            o.append(f"<p>{txt(ex['intro'])}</p>")
        if ex.get("table"):
            o.append(table(ex["table"]))
        for p in ex.get("notes", []):
            o.append(f"<p>{txt(p)}</p>")
    # links
    o += ["", h2(6, "links", L["links_h"])]
    lk = c.get("links") or {}
    for key, title in (("reports", lk.get("reports_title") or L["reports_h"]), ("official", lk.get("official_title") or L["official_h"])):
        items = lk.get(key) or []
        if items:
            o.append(f"<h3>{title}</h3>" + ul(items))
    o.append("</div>")
    return "\n".join(o)


def render(content_path: Path, trek: dict) -> str:
    c = yaml.safe_load(content_path.read_text())
    first = default_lang(trek)  # the language a first visit opens in
    labels = " ".join(f'data-label-{lang}="{esc(LANG_META[lang]["snapshot"])}"' for lang in trek["languages"] if lang in LANG_META)
    parts = [f'<div class="langbar"><button id="langbtn" type="button">{LANG_META[first]["button"]}</button></div>',
             f'<div class="locbar"><button id="locfab" type="button" data-act="snapshot" aria-label="{esc(LANG_META[first]["snapshot"])}" title="{esc(LANG_META[first]["snapshot"])}" {labels}>'
             '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></button>'
             '<span id="loctoast" role="status" hidden></span></div>',
             '<button id="backbubble" type="button" hidden></button>', ""]
    for lang in trek["languages"]:
        if lang not in c:
            raise SystemExit(f"content.yaml has no '{lang}' block")
        parts.append(render_lang(lang, c[lang], trek, "" if lang == trek["languages"][0] else lang + "-"))  # the ids stay keyed on the first language, whatever a visit opens in
        parts.append("")
    return "\n".join(parts)


if __name__ == "__main__":
    trek = json.loads((ROOT / "trek.json").read_text())
    html = render(ROOT / "content.yaml", trek)
    (ROOT / "src" / "body.html").write_text(html)
    print(f"rendered src/body.html from content.yaml ({len(html) // 1024} KB)", file=sys.stderr)
