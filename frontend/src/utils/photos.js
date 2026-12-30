/** Shown when an artist or a night has no photo of its own. White, for the dark pages. */
export const NO_PHOTO = "/logo-white.webp";

export function artistPhoto(artist) {
  return artist?.imageUrl || NO_PHOTO;
}

export function eventPhotos(event) {
  return event?.imageUrls?.length ? event.imageUrls : [NO_PHOTO];
}
