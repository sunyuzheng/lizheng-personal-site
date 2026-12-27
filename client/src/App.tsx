import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Analytics } from "@vercel/analytics/react";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import RouteScroll from "./components/site/RouteScroll";
import { LanguageProvider } from "./contexts/LanguageContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import { lazy, Suspense } from "react";
import { useLocation } from "wouter";

function PublicAnalytics() { const [location] = useLocation(); return location.startsWith("/ops/") ? null : <Analytics />; }

// Secondary pages have their own prerendered HTML. Split their data and
// components out of the homepage while keeping the same routes for hydration.
const GuestDetail = lazy(() => import("./pages/GuestDetail"));
const Guests = lazy(() => import("./pages/Guests"));
const ZhenbenShi = lazy(() => import("./pages/ZhenbenShi"));
const Books = lazy(() => import("./pages/Books"));
const Collab = lazy(() => import("./pages/Collab"));
const Affiliate = lazy(() => import("./pages/Affiliate"));
const CreatorCollab = lazy(() => import("./pages/CreatorCollab"));
const EnterpriseTraining = lazy(() => import("./pages/EnterpriseTraining"));
const About = lazy(() => import("./pages/About"));
const Podcast = lazy(() => import("./pages/Podcast"));
const GuestInvitation = lazy(() => import("./pages/GuestInvitation"));
const Decks = lazy(() => import("./pages/Decks"));
const ProductGuide = lazy(() => import("./pages/ProductGuide"));
const Independent = lazy(() => import("./pages/Independent"));
const Courses = lazy(() => import("./pages/Courses"));

const HomeExperiment = lazy(() => import("./pages/HomeExperiment"));
const HomeExperimentEmil = lazy(() => import("./pages/HomeExperimentEmil"));
const AieShanghaiDeck = lazy(() => import("./pages/AieShanghaiDeck"));
const FamilyPartyCueCards = lazy(() => import("./pages/FamilyPartyCueCards"));

function VercelExperimentRoute() {
  return (
    <Suspense fallback={null}>
      <HomeExperiment />
    </Suspense>
  );
}

function EmilExperimentRoute() {
  return (
    <Suspense fallback={null}>
      <HomeExperimentEmil />
    </Suspense>
  );
}

function AieShanghaiDeckRoute() {
  return (
    <Suspense fallback={<div className="h-[100svh] bg-[#0f2f1d]" />}>
      <AieShanghaiDeck />
    </Suspense>
  );
}

function FamilyPartyCueCardsRoute() {
  return (
    <Suspense fallback={<div className="h-[100svh] bg-[#f3efe7]" />}>
      <FamilyPartyCueCards />
    </Suspense>
  );
}

function Router() {
  const hostname =
    typeof window !== "undefined" ? window.location.hostname : "";

  if (hostname === "speaker.lizheng.ai") {
    return <GuestInvitation />;
  }

  const isPodcastHost = hostname === "podcast.lizheng.ai";

  if (isPodcastHost) {
    return <Podcast />;
  }

  return (
    <>
      <RouteScroll />
      <Switch>
        <Route path={"/"} component={Home} />
        <Route path={"/en"} component={Home} />
        <Route path={"/about"} component={About} />
        <Route path={"/en/about"} component={About} />
        <Route path={"/independent"} component={Independent} />
        <Route path={"/courses"} component={Courses} />
        <Route path={"/en/courses"} component={Courses} />
        <Route path={"/for-agents"} component={ProductGuide} />
        <Route path={"/en/for-agents"} component={ProductGuide} />
        {["jinjing-liang", "ethan-evans", "marco-casalaina"].map(slug => (
          <Route key={slug} path={`/en/guests/${slug}`}>
            <GuestDetail slug={slug} />
          </Route>
        ))}
        <Route path={"/guests/:slug"}>
          {params => <GuestDetail slug={params.slug} />}
        </Route>
        <Route path={"/guests"} component={Guests} />
        <Route path={"/zbs"} component={ZhenbenShi} />
        <Route path={"/podcast"} component={Podcast} />
        <Route path={"/speaker"} component={GuestInvitation} />
        <Route
          path={"/decks/aie-shanghai-2026/slides"}
          component={AieShanghaiDeckRoute}
        />
        <Route path={"/decks/0905"} component={FamilyPartyCueCardsRoute} />
        <Route path={"/decks"} component={Decks} />
        <Route path={"/en/decks"} component={Decks} />
        <Route path={"/experiment/vercel"} component={VercelExperimentRoute} />
        <Route
          path={"/en/experiment/vercel"}
          component={VercelExperimentRoute}
        />
        <Route path={"/experiment/emil"} component={EmilExperimentRoute} />
        <Route path={"/en/experiment/emil"} component={EmilExperimentRoute} />
        <Route path={"/books"} component={Books} />
        <Route path={"/en/books"} component={Books} />
        <Route path={"/book"} component={Books} />
        <Route path={"/en/book"} component={Books} />
        <Route path={"/en/collab/creators"} component={CreatorCollab} />
        <Route path={"/en/collab/enterprise"} component={EnterpriseTraining} />
        <Route path={"/en/collab"} component={Collab} />
        <Route path={"/collab/affiliate"} component={Affiliate} />
        <Route path={"/collab/creators"} component={CreatorCollab} />
        <Route path={"/collab/enterprise"} component={EnterpriseTraining} />
        <Route path={"/collab"} component={Collab} />
        <Route path={"/404"} component={NotFound} />
        {/* Final fallback route */}
        <Route component={NotFound} />
      </Switch>
    </>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <ThemeProvider defaultTheme="dark">
          <TooltipProvider>
            <Toaster />
            <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
              <Router />
            </Suspense>
            <PublicAnalytics />
          </TooltipProvider>
        </ThemeProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}

export default App;
