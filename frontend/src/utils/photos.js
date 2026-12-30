/** Shown when an artist has no photo of its own. */
export const NO_PHOTO = "/logo.webp";
const NO_NIGHT_PHOTO = "/logo-white.webp";

export function artistPhoto(artist) {
  return artist?.imageUrl || NO_PHOTO;
}

export function eventPhotos(event) {
  return event?.imageUrls?.length ? event.imageUrls : [NO_NIGHT_PHOTO];
}
