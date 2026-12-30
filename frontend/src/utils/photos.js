/** Shown when an artist or a night has no photo of its own. White, for the dark pages. */
export const NO_PHOTO = "/logo-white.webp";

/** The name on stage, or the real one. */
export function artistName(artist) {
  return artist?.stageName || artist?.name || "";
}

export function artistPhoto(artist) {
  return artist?.imageUrl || NO_PHOTO;
}

export function eventPhotos(event) {
  return event?.imageUrls?.length ? event.imageUrls : [NO_PHOTO];
}
