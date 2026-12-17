import type { RefObject } from "react";

// One visit belongs to one mounted homepage, never to an SSR process.
export type CityVisit = RefObject<{ link: string; paused: boolean } | null>;
