import type { HookExampleSet } from "#/src/hook-examples/HookExamples.tsx";
import { ElementSizeExample } from "#/src/hook-examples/ElementSizeExample.tsx";
import { HeadroomExample } from "#/src/hook-examples/HeadroomExample.tsx";
import { InViewportExample } from "#/src/hook-examples/InViewportExample.tsx";
import { IntersectionExample } from "#/src/hook-examples/IntersectionExample.tsx";
import { MediaQueryExample } from "#/src/hook-examples/MediaQueryExample.tsx";
import { ResizeObserverExample } from "#/src/hook-examples/ResizeObserverExample.tsx";
import { ScrollDirectionExample } from "#/src/hook-examples/ScrollDirectionExample.tsx";
import { ViewportSizeExample } from "#/src/hook-examples/ViewportSizeExample.tsx";
import { WindowScrollExample } from "#/src/hook-examples/WindowScrollExample.tsx";

export const screenScrollHooks = {
  createElementSize: ElementSizeExample,
  createResizeObserver: ResizeObserverExample,
  createViewportSize: ViewportSizeExample,
  createMediaQuery: MediaQueryExample,
  createInViewport: InViewportExample,
  createIntersection: IntersectionExample,
  createWindowScroll: WindowScrollExample,
  createScrollDirection: ScrollDirectionExample,
  createHeadroom: HeadroomExample,
} satisfies HookExampleSet;
