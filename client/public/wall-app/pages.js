// The project pages and topic pages (shared/wall-pages.ts) load the serif fonts after first paint:
// the stylesheet is preloaded, and becomes a stylesheet here, once the page is up.
for (const link of document.querySelectorAll('link[rel="preload"][as="style"]')) link.rel = "stylesheet";
