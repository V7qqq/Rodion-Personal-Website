/** URL of a processed image in public/media (made by `npm run assets`: resized, WebP, no metadata). */
export const media = (name: string) => `${import.meta.env.BASE_URL}media/${name}`;
