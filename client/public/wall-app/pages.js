// The project pages and topic pages (shared/wall-pages.ts) load the serif fonts after first paint:
// the stylesheet is preloaded, and becomes a stylesheet here, once the page is up.
for (const link of document.querySelectorAll('link[rel="preload"][as="style"]')) link.rel = "stylesheet";

// Only destinations and page types, never names, slugs, search strings or URLs.
document.addEventListener("click", function (event) {
  const link=event.target.closest?.("a[href]");
  if(!link || typeof window.va!=="function")return;
  function family(path){
    return path.startsWith("/wall/m/")?"author":path==="/wall/makers"?"authors":
      path.startsWith("/wall/p/")?"project":path.startsWith("/ask/")?"question":
      path.startsWith("/decks/")?"lecture":path.startsWith("/guests/")?"guest":
      path==="/ideas"?"ideas":"browse";
  }
  const to=link.host===location.host?family(link.pathname):link.host==="city.lizheng.ai"?"city":
    link.host==="www.superlinear.academy"?"community":"external";
  window.va("event",{name:"Project Page Link",data:{page:family(location.pathname),to}});
});
