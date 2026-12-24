import { vi } from "vite-plus/test";

export function givenReducedMotion(reduced: boolean): void {
  const matches = window.matchMedia.bind(window);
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
