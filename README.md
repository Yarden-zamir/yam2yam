# Sea to Sea (Yam el Yam)

[![kitshn](https://kitshn.yarden-zamir.com/public/badges/Yarden-zamir/yam2yam.svg)](https://yam2yam.yarden-zamir.com)

The plan for a walk across the Upper Galilee, from Achziv on the Mediterranean to Ginosar on the Sea of Galilee, 10 to 13 September 2026: four days with a tent, about 72 km, 1,550 m up and 1,750 m down, with the high point on Har Meron (1,204 m).

**[yam2yam.yarden-zamir.com](https://yam2yam.yarden-zamir.com)**

The site is in English and Hebrew. It has:

- a card for each day, with the plan, the day's stretch on the map, and the weather at the night spot and the high point
- the heat and storm warnings, worked out from the forecast
- a day simulator that suggests a start time
- a position snapshot for use on the trail
- an offline mode
- the GPX for any map app

![The plan: day cards with the stats, the Plan, Map and Weather tabs, and place chips that open the map](https://raw.githubusercontent.com/Yarden-zamir/trek-site-template/main/docs/screenshots/plan-desktop.jpg)

The site is built from [trek-site-template](https://github.com/Yarden-zamir/trek-site-template). Its README explains the features, the build and the configuration.

[Start a new trek](https://github.com/Yarden-zamir/trek-site-template#start-a-new-trek) from the shared template.

## This repo

- `trek.json` sets the route, waypoints and place names. The `journal` field names the log beside the plan.
- `content.yaml`: the page text, in English and Hebrew.
- `research/`: the findings from OpenStreetMap, the climate on the dates, and the holiday calendar (Rosh Hashana falls on this weekend).
- `site/`: the built site. The GPX is in `site/`.
- `log/yarden-zamir/log.yaml` holds the arrival date and four walk dates. The journal uses the plan’s day titles in both languages.
- `src/` and `tools/` build and check the site. The browser runs `site/map.js`, `site/trip.js` and `site/log.js`.

## Trip log

Open [the trip log](https://yam2yam.yarden-zamir.com/log/yarden-zamir/). The plan stays on the front page. Choose **Trip log** or **יומן מסע** to open the journal.

Everyone can read the log. Family members with `use` on the site card can sign in at the foot of the page.

- Select a pencil to edit the current language. Choose **Save** to publish.
- Choose **Upload pictures** for photos, videos or a Google Photos ZIP. The date and location come from the file or its sidecar.
- Hold a picture or right-click it to edit its caption, set its location, choose a cover or hide it.
- To insert an undated picture, open the day’s editor and choose **Add a picture**.

Open the pages and pictures online before a trip. The browser keeps a local copy for offline use when storage permits.
Edits and uploads require a connection. See [the deployment notes](kitshn.md) for limits and local tests.

## Update the site

```sh
uv run tools/log_pull.py   # copy published edits into the journal before manual changes
uv run src/build.py
uv run tools/links.py
kitshn check
```

Review the journal diff and include the rebuilt `site/` files in the same change.
Until the first edit, skip `log_pull.py`. It reports that there are no edits yet.

## License

MIT for the code. The text is ours.
