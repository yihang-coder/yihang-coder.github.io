import type { ImageMetadata } from "astro";

const photoModules = import.meta.glob<{ default: ImageMetadata }>(
  "../assets/photos/*.{avif,gif,jpeg,jpg,png,webp}",
  { eager: true },
);

export const getPhotos = () =>
  Object.entries(photoModules)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([, module]) => module.default);
