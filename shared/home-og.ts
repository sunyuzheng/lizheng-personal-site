/**
 * The site's own share images, drawn by scripts/home-og.ts (`pnpm home:og`): the homepage's, and
 * the pages' that have none of their own. WeChat, X and LinkedIn keep a picture by its address,
 * so a redrawn one goes out under the next ?v=. No imports, for the Vercel functions.
 */
export const HOME_OG_IMAGE = {
  zh: "https://www.lizheng.ai/og/home-zh.jpg?v=2",
  en: "https://www.lizheng.ai/og/home-en.jpg?v=2",
} as const;
