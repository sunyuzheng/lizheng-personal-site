// These originals are also used for distribution and social previews. Keep their
// public URLs intact, but serve smaller derivatives for the site's image slots.
export const displayImages = {
  "/guest-media/jinjing-liang.png": [352, 640, 1120],
  "/podcast/avatar.png": [320, 640],
} as const;

export function displayPath(original: string, width: number) {
  return original.replace(/\.png$/, `-${width}.webp`);
}

// Vite dev serves the originals. Production and the prerenderer share the
// same srcset; browsers that don't select a candidate still have the PNG.
export function displayImage(src: string, sizes: string) {
  if (
    import.meta.env?.DEV ||
    !Object.prototype.hasOwnProperty.call(displayImages, src)
  )
    return { src };
  const widths = displayImages[src as keyof typeof displayImages];
  return {
    src,
    srcSet: widths
      .map(width => `${displayPath(src, width)} ${width}w`)
      .join(", "),
    sizes,
  };
}
