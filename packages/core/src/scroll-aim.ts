type Aim = { readonly rows: unknown; readonly go: () => void; at: number };
type Start = { readonly rows: unknown; end: number };

const endOf = ({ scrollHeight, clientHeight }: HTMLElement) => scrollHeight - clientHeight;
const isNear = (one: number, other: number) => Math.abs(one - other) < 1;
const isAtEnd = (scroller: HTMLElement) =>
  scroller.scrollTop > 0 && isNear(scroller.scrollTop, endOf(scroller));

export function createScrollAim(rows: () => unknown) {
  let scroller: HTMLElement | undefined;
  let aim: Aim | undefined;
  let start: Start | undefined;
  let measuring = false;
  let resized = false;

  const keep = (element: HTMLElement, go: () => void) => {
    const kept: Aim = { rows: rows(), go, at: element.scrollTop };
    aim = kept;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (aim === kept) aim = undefined;
      }),
    );
  };
  const goTo = (go: () => void) => {
    if (scroller === undefined) return;
    go();
    keep(scroller, go);
  };

  return {
    isConnected: () => scroller !== undefined,
    goTo,
    noteChange: () => {
      resized ||= measuring;
    },
    goAgainWhenResized: () => {
      if (!resized) return;
      resized = false;
      if (aim !== undefined && aim.rows === rows()) goTo(aim.go);
    },
    measure: <T>(run: () => T): T => {
      const before = scroller?.scrollTop ?? 0;
      if (scroller !== undefined && aim !== undefined && aim.at !== before && !isAtEnd(scroller)) {
        aim = undefined;
      }
      measuring = true;
      try {
        return run();
      } finally {
        measuring = false;
        const after = scroller?.scrollTop ?? 0;
        if (aim !== undefined) aim.at = after;
        if (start !== undefined) start.end += after - before;
      }
    },
    connect: (element: HTMLElement) => {
      const toEnd = () => element.scrollTo({ top: element.scrollHeight, behavior: "instant" });
      const onScroll = () => {
        start ??= { rows: rows(), end: endOf(element) };
        if (aim?.at === element.scrollTop) return;
        aim = undefined;
        if (isAtEnd(element)) keep(element, toEnd);
      };
      const onScrollEnd = () => {
        const reached =
          start !== undefined && start.rows === rows() && isNear(start.end, element.scrollTop);
        start = undefined;
        if (reached && !isAtEnd(element)) goTo(toEnd);
      };
      element.addEventListener("scroll", onScroll, { passive: true });
      element.addEventListener("scrollend", onScrollEnd, { passive: true });
      scroller = element;
      return () => {
        element.removeEventListener("scroll", onScroll);
        element.removeEventListener("scrollend", onScrollEnd);
        scroller = undefined;
        aim = undefined;
        start = undefined;
      };
    },
  };
}
