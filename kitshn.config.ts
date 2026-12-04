import { defineApp } from "kitshn";

// A static site from the built `site` folder. The trip-log uploader of KitSHn 1 is not part of it.
export default defineApp({
  "cf-app": { assets: { folder: "site" }, hostname: "yam2yam.yarden-zamir.com" },
  previews: { hostname: "yam2yam-pr-{pr}.yarden-zamir.com" },
});
