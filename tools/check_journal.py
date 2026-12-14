# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright>=1.66"]
# ///
"""Test one disposable kitshn try instance in local Chrome. Accepts only a loopback port."""

import argparse
import base64
import hashlib
import io
import json
import time
import zipfile
from datetime import UTC, datetime
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
TREK = json.loads((ROOT / "trek.json").read_text())
USER = TREK.get("story") or TREK["journal"]
JOURNAL = f"/log/{USER}/"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--port", type=int, required=True)
args = parser.parse_args()
origin = f"http://127.0.0.1:{args.port}"


def check_reads(page, lang):
    # Let identity finish while both reads wait, then release each separately.
    page.add_init_script("""
      const sendRequest = window.fetch;
      window.fetch = async (url, init) => {
        const path = String(url);
        const read = path.includes('/kv/edits.') ? 'edits' : path.includes('/data/photos?') ? 'index' : null;
        if (read && init?.method === 'GET') {
          if (sessionStorage.fail === read) return new Response('', {status:503});
          if (sessionStorage.gate) await new Promise(ok => window[read + 'Ready'] = ok);
        }
        const r = await sendRequest(url,init);
        if (path.endsWith('/_kitshn/me')) window.meReady = true;
        return r;
      };
    """)
    wrap = page.locator("#" + lang)
    page.evaluate("sessionStorage.gate = 'yes'")
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function("!!(window.meReady && window.editsReady && window.indexReady)")
    first, second = ("edits", "index") if lang == "en" else ("index", "edits")
    with page.expect_response(lambda r: ("/kv/edits." if first == "edits" else "/data/photos?") in r.url):
        page.evaluate(first + "Ready()")
    expect(wrap.locator(".upload")).to_be_hidden()
    expect(wrap.locator(".editbtn").first).to_be_hidden()
    page.evaluate(second + "Ready()")
    expect(wrap.locator(".upload")).to_be_visible()
    page.evaluate("sessionStorage.removeItem('gate')")
    for read in ("edits", "index"):
        page.evaluate("read => sessionStorage.fail = read", read)
        page.reload(wait_until="domcontentloaded")
        expect(wrap.locator(".signin")).to_contain_text("Reload" if lang == "en" else "טענו מחדש")
        expect(wrap.locator(".upload")).to_be_hidden()
        expect(wrap.locator(".editbtn").first).to_be_hidden()
    page.evaluate("sessionStorage.removeItem('fail')")
    print(lang, "pending and failed reads kept the editor closed")


def check_conflicts(page, stage, lang, pid):
    page.evaluate("""async () => {
      window.key = (await import('/_kitshn/sdk.js')).default.kv('edits.' + LOG.user);
      window.otherEdit = text => key.patch({days:{1:{text}}});
    }""")
    tile = stage.locator(f'.tile[data-photo="{pid}"]')
    token = " [[photo:" + pid + "]]"
    for action in ("remove", "add"):
        tile.dispatch_event("contextmenu")
        before = {l: [l + action + (token if action == "remove" else "")] for l in ("en", "he")}
        other = page.evaluate("text => otherEdit(text)", before)
        with page.expect_response(lambda r: r.request.method == "PATCH" and r.status == 200) as saved:
            page.locator(f'.sheet [data-k="{action}"]').click()
        assert saved.value.request.headers["if-match"] == f'"v{other["version"]}"'
        assert saved.value.json()["value"]["days"]["1"]["text"] == {
            l: [l + action + (token if action == "add" else "")] for l in ("en", "he")
        }
    stage.locator('[data-tab="log"]').click()
    stage.locator("[data-edit]").click()
    box = stage.locator(".edbox")
    box.fill("Local draft")
    page.evaluate("lang => otherEdit({[lang]:['Concurrent text']})", lang)
    stage.locator('[data-act="save"]').click()
    expect(stage.locator(".editor .msg")).to_contain_text("Copy" if lang == "en" else "העתיקו")
    expect(box).to_contain_text("Local draft")
    assert page.evaluate("async l => (await key.get()).value.days[1].text[l]", lang) == ["Concurrent text"]
    stage.locator('[data-act="cancel"]').click()
    expect(stage.locator('[data-pane="log"]')).to_contain_text("Concurrent text")
    stage.locator("[data-edit]").click()
    box.fill("My edit")
    peer = "he" if lang == "en" else "en"
    page.evaluate("l => otherEdit({[l]:['Other language']})", peer)
    stage.locator('[data-act="save"]').click()
    expect(stage.locator(".editor")).to_have_count(0)
    assert page.evaluate("async () => (await key.get()).value.days[1].text") == {
        lang: ["My edit"], peer: ["Other language"]
    }
    print(lang, "concurrent drafts and bilingual photo changes passed")


def check(page, lang):
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.route(
        "**/*", lambda route: route.continue_() if route.request.url.startswith(origin + "/") else route.abort()
    )
    page.set_default_timeout(10000)
    page.goto(origin + "/?lang=" + lang, wait_until="domcontentloaded")
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    if not TREK.get("story"):
        page.locator(f'#{lang} a[href="{JOURNAL}?lang={lang}"]').click()
    page.wait_for_function("window.LOG && LOG.user === " + json.dumps(USER))
    page.wait_for_function("window.gr52Data && document.querySelector('.signin')")
    assert page.evaluate("TREK.slug") == TREK["slug"]
    me = page.request.get(origin + "/_kitshn/me").json()
    wrap = page.locator("#" + lang)
    stage = wrap.locator('.stage[data-day="1"]')
    upload = wrap.locator(".upload input")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2")
    if not me["canUse"]:
        expect(wrap.locator(".upload")).to_be_hidden()
        expect(stage.locator("[data-edit]")).to_be_hidden()
        expect(wrap.locator(".signin a")).to_have_attribute(
            "href",
            "/_kitshn/logout"
            if me["signedIn"]
            else "/_kitshn/login?next=" + page.evaluate("encodeURIComponent(location.pathname + location.search)"),
        )
        statuses = page.evaluate("""async () => {
          const k = (await import('/_kitshn/sdk.js')).default;
          return Promise.all([k.kv('test').patch({x:1}), k.collection('photos').add({}), k.upload(new Blob(['x']))]
            .map(p => p.then(() => 200, e => e.status)));
        }""")
        assert statuses == [403 if me["signedIn"] else 401] * 3, statuses
        assert not errors, errors
        print(lang, me["level"], "write denials", statuses)
        return

    assert me["leafId"] == "local-use", "Use a disposable kitshn try instance"
    expect(wrap.locator(".upload")).to_be_visible()
    # Reject the second file, lose a successful row reply on retry, then reject a text save.
    page.evaluate("""() => {
      const send = window.fetch;
      let files = 0;
      window.fetch = async (url, init) => {
        if (init?.method === 'POST' && url.endsWith('/uploads') && ++files === 2) {
          return new Response('', {status:413});
        }
        if (init?.method === 'PATCH' && !window.rejected) {
          window.rejected = true;
          return new Response('', {status:503});
        }
        const r = await send(url,init);
        if (init?.method === 'DELETE' && r.ok) window.cleaned = url;
        if (init?.method === 'POST' && String(url).includes('/data/photos') && r.ok) {
          window.lost = true;
          throw new TypeError('lost reply');
        }
        return r;
      };
    }""")
    raw = base64.b64decode(
        page.evaluate("""() => {
      const c = document.createElement('canvas'), g = c.getContext('2d');
      g.fillStyle = '#' + crypto.randomUUID().slice(0,6);
      g.fillRect(0, 0, c.width, c.height);
      return c.toDataURL().split(',')[1];
    }""")
    )
    pid = hashlib.sha1(raw).hexdigest()[:12]
    pic = {"name": "picture.png", "mimeType": "image/png", "buffer": raw}
    taken = datetime.fromisoformat(stage.get_attribute("data-date")).replace(hour=9, tzinfo=UTC)
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as archive:
        archive.writestr(pic["name"], raw)
        archive.writestr(
            pic["name"] + ".json", json.dumps({"photoTakenTime": {"timestamp": int(taken.timestamp())}})
        )
    upload.set_input_files(pic)
    page.wait_for_function("window.cleaned")
    assert page.request.get(origin + page.evaluate("window.cleaned")).status == 404
    assert page.request.get(origin + f"/_kitshn/data/photos/{USER}-{pid}").status == 404
    start = time.monotonic()
    upload.set_input_files({"name": "album.zip", "mimeType": "application/zip", "buffer": buf.getvalue()})
    tile = stage.locator(f'.tile[data-photo="{pid}"]')
    expect(tile).to_have_count(1, timeout=15000)
    assert page.evaluate("window.lost")
    row = page.request.get(origin + f"/_kitshn/data/photos/{USER}-{pid}").json()["data"]
    assert len(row["uploads"]) == 3
    for key in ("file", "small", "thumb"):
        assert page.request.get(origin + row[key]).body().startswith(b"\xff\xd8")
    print(lang, "ZIP with lost reply recovered in", round(time.monotonic() - start, 2), "seconds")
    page.evaluate("""() => {
      const decode = window.createImageBitmap;
      window.createImageBitmap = input => { window.decodedAgain = true; return decode(input); };
    }""")
    upload.set_input_files(pic)
    expect(wrap.locator(".uplist")).to_contain_text("already here" if lang == "en" else "כבר כאן")
    assert not page.evaluate("window.decodedAgain")
    stage.locator('[data-tab="pics"]').click()
    tile.click()
    expect(page.locator("#lightbox")).to_be_visible()
    page.locator('[data-lb="close"]').click()
    stage.locator('[data-tab="log"]').click()
    stage.locator("[data-edit]").click()
    note = "Trail " + pid
    box = stage.locator(".edbox")
    box.fill(note)
    stage.locator('[data-act="pick"]').click()
    page.locator(f'[data-pick="{pid}"]').click()
    save = stage.locator('[data-act="save"]')
    save.click()
    expect(stage.locator(".editor .msg")).to_contain_text("503")
    expect(box).to_contain_text(note)
    save.click()
    expect(stage.locator(".editor")).to_have_count(0)
    pane = stage.locator('[data-pane="log"]')
    expect(pane).to_contain_text(note)
    img = pane.locator(f'[data-photo="{pid}"] img')
    page.reload(wait_until="domcontentloaded")
    expect(pane).to_contain_text(note)
    img.scroll_into_view_if_needed()
    img.evaluate("img => img.decode()")
    page.context.set_offline(True)
    page.reload(wait_until="domcontentloaded")
    expect(pane).to_contain_text(note)
    expect(wrap.locator(".upload")).to_be_hidden()
    img.scroll_into_view_if_needed()
    img.evaluate("img => img.decode()")
    page.wait_for_function("!!window.gr52Data")
    plan = "/plan/" if TREK.get("story") else "/"
    wrap.locator(f'nav.toc a[href="{plan}?lang={lang}"]').click()
    page.wait_for_function("!!window.gr52Data && !!window.gr52Snapshot")
    page.context.set_offline(False)
    page.goto(origin + JOURNAL + "?lang=" + lang, wait_until="domcontentloaded")
    expect(wrap.locator(".upload")).to_be_visible()
    check_conflicts(page, stage, lang, pid)
    if lang == "en":
        page.evaluate((ROOT / "tools/check_media.js").read_text(), pid)
        print("media, duplicate, row failure and cleanup checks passed")
    check_reads(page, lang)
    assert not errors, errors
    print(lang, "duplicate, lightbox, save retry, online and offline reload passed")


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        channel="chrome", args=["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1", "--no-proxy-server"]
    )
    for language, width, height in [("en", 1440, 900), ("he", 390, 844)]:
        tab = browser.new_page(
            viewport={"width": width, "height": height}, is_mobile=width < 500, has_touch=width < 500
        )
        check(tab, language)
        tab.close()
    browser.close()
