type Aim = { readonly rows: unknown; readonly go: () => void; at: number };
type Scroll = { readonly rows: unknown; endsSeen: readonly number[]; drewResized: boolean };

const endOf = ({ scrollHeight, clientHeight }: HTMLElement) => scrollHeight - clientHeight;
const isNear = (one: number, other: number) => Math.abs(one - other) < 1;
const isAtEnd = (scroller: HTMLElement) =>
  scroller.scrollTop > 0 && isNear(scroller.scrollTop, endOf(scroller));

const afterTwoFrames = (run: () => void) => requestAnimationFrame(() => requestAnimationFrame(run));

export function createScrollAim(rows: () => unknown) {
  let scroller: HTMLElement | undefined;
  let aim: Aim | undefined;
  let scroll: Scroll | undefined;
  let measuring = false;
  let resized = false;

  const keepForTwoFrames = (element: HTMLElement, go: () => void) => {
    const kept: Aim = { rows: rows(), go, at: element.scrollTop };
    aim = kept;
    afterTwoFrames(() => {
      if (aim === kept) aim = undefined;
    });
  };
  const goTo = (go: () => void) => {
    if (scroller === undefined) return;
    go();
    keepForTwoFrames(scroller, go);
  };

  return {
    isConnected: () => scroller !== undefined,
    goTo,
    noteChange: () => {
      if (!measuring) return;
      resized = true;
      if (scroll !== undefined) scroll.drewResized = true;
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
        if (scroll !== undefined && after !== before) {
          scroll.endsSeen = scroll.endsSeen.map((end) => end + after - before);
        }
      }
    },
    connect: (element: HTMLElement) => {
      const toEnd = () => element.scrollTo({ top: element.scrollHeight, behavior: "instant" });
      const onScroll = () => {
        scroll ??= { rows: rows(), endsSeen: [], drewResized: false };
        const end = endOf(element);
        if (scroll.endsSeen.at(-1) !== end) scroll.endsSeen = [...scroll.endsSeen, end];
        if (aim?.at === element.scrollTop) return;
        aim = undefined;
        if (isAtEnd(element)) keepForTwoFrames(element, toEnd);
      };
      const onScrollEnd = () => {
        const done = scroll;
        scroll = undefined;
        if (done === undefined || !done.drewResized || done.rows !== rows()) return;
        const stoppedAtAnEnd = done.endsSeen.some((end) => isNear(end, element.scrollTop));
        if (stoppedAtAnEnd && !isAtEnd(element)) goTo(toEnd);
      };
      element.addEventListener("scroll", onScroll, { passive: true });
      element.addEventListener("scrollend", onScrollEnd, { passive: true });
      scroller = element;
      return () => {
        element.removeEventListener("scroll", onScroll);
        element.removeEventListener("scrollend", onScrollEnd);
        scroller = undefined;
        aim = undefined;
        scroll = undefined;
      };
    },
  };
}
