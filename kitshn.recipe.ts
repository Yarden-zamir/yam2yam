import { cfApp, defineApp } from "kitshn";

// A static site from the built `site` folder. The trip-log uploader of KitSHn 1 is not part of it.
export default defineApp(
  cfApp({
    assets: "site",
    hostname: true,
    previews: true,
  }),
);
