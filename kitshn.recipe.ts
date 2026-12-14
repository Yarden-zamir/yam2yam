import { defineApp, site } from "kitshn";

// kitshn serves the built `site` folder as an Active Site on place-edge. Its backend at /_kitshn/* takes the
// uploads and edits of the trip log, with no server of our own:
// - the collection `photos`: one row per picture or video (row id <user>-<id>, its files as uploads);
// - uploads: the picture sizes that the browser makes, and the videos as they were taken;
// - the shared key `edits.<user>`: the edits made on the page (needs `kv`).
// Who may upload and edit: a Wire with `use` on the card. Readers need `view` (the Room "Everyone" gives it).
export default defineApp(
  site({
    output: "site",
    hostname: true,
    previews: true,
    kv: true,
    collections: { photos: { indexes: ["user"] } },
    // 100 MiB is the most a Cloudflare request carries; 1 GiB is the most that kitshn keeps for one site.
    uploads: { enabled: true, maxBytes: 100 * 1024 * 1024, maxTotalBytes: 1024 * 1024 * 1024, delete: "author | control" },
  }),
);
