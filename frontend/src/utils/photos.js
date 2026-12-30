/** Shown when an artist or a night has no photo of its own. */
export const NO_PHOTO = "/logo.webp";

export function artistPhoto(artist) {
  return artist?.imageUrl || NO_PHOTO;
}

export function eventPhotos(event) {
  return event?.imageUrls?.length ? event.imageUrls : [NO_PHOTO];
}
