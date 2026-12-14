# Trip journal on kitshn

[`kitshn.recipe.ts`](kitshn.recipe.ts) serves the built `site/` folder as an [Active Site](https://github.com/Yarden-zamir/kitshn/blob/main/docs/user/active-sites.md).
The GitHub workflow uses OIDC. Build the HTML locally before delivery. Each preview has separate data.

The plan stays at `/`. Its link opens `/log/yarden-zamir/`. The journal starts with the plan’s dates and titles, with no historical entries or media.

## Who can do what

Keep `everyone` at `view`. Give the family `use` on this site card. Check inherited access too.
The sign-in link at the foot of the journal returns the reader to the same page.
Anyone with `use` can change the shared log. Hidden pictures still have public URLs.

## What the browser saves

- Each file has one row in `photos`. Its key combines the journal name and the first 12 hex digits of the file’s SHA-1.
- Photos have a copy up to 2000 px, a thumbnail and a map icon. Keep the original on your device.
- Videos keep their original format. Playback and HEIC imports depend on the browser. Each file can reach 100 MiB. The site has 1 GiB for new uploads.
- Text, captions, locations, visibility and the cover share `edits.yarden-zamir`. The page merges changes by field. The last save to the same field wins.
- `uv run tools/log_pull.py` copies edits and cover URLs into the journal. It leaves the live key and uploads in place. Rebuild for a new link preview.

| State | What happens on save or retry |
| --- | --- |
| The same file already exists | The page skips it, even after a rename. |
| The upload stops before the row | The page tries to remove the files whose IDs it received. Select the file again. |
| The row reply is lost | The page retries with the same ID and checks the saved row. It keeps the files if the result is uncertain. |
| The page closes during transfer | Unconfirmed files can remain in storage. Reopen the page and check the log before a retry. |
| A text save fails during a network outage | Keep the editor open and select Save again after reconnection. |

## Local checks

Use Chrome, uv and the kitshn CLI. From this directory, start a disposable local copy.

```sh
uv run src/build.py
uv run tools/links.py --no-net
kitshn check
kitshn try --no-build --port 8787
```

In a second terminal, run `uv run tools/check_journal.py --port 8787`.
The test writes sample data to the disposable copy and checks desktop English and mobile Hebrew.
Stop the preview with Ctrl-C. Restart it with `KITSHN_TRY_AS=anonymous` or `KITSHN_TRY_AS=view` before the same test to check read-only access.
The local identities simulate grants. Check the actual family access and sign-in on the published card.
