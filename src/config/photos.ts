import { readdirSync } from "node:fs";
import { extname, resolve } from "node:path";

const imageExtensions = new Set([
  ".avif",
  ".gif",
  ".jpeg",
  ".jpg",
  ".png",
  ".webp",
]);

export const getPhotos = () =>
  readdirSync(resolve("public/photos"), { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        imageExtensions.has(extname(entry.name).toLowerCase()),
    )
    .map((entry) => entry.name)
    .sort()
    .map((name) => `/photos/${encodeURIComponent(name)}`);
