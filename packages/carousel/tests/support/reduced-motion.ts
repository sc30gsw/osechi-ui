import { vi } from "vite-plus/test";

const matches = window.matchMedia.bind(window);

export function givenReducedMotion(reduced: boolean): void {
  vi.spyOn(window, "matchMedia").mockImplementation((query) =>
    query.includes("prefers-reduced-motion")
      ? Object.assign(new EventTarget(), {
          matches: reduced,
          media: query,
          onchange: null,
          addListener: () => {},
          removeListener: () => {},
        })
      : matches(query),
  );
}
