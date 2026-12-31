type Aim = { readonly rows: unknown; readonly go: () => void; at?: number };

function isAtEnd({ scrollTop, scrollHeight, clientHeight }: HTMLElement) {
  return scrollTop > 0 && scrollHeight - clientHeight - scrollTop < 1;
}

/** Where the last scroll was meant to end, so that it can go there again once the rows it draws are measured. The next scroll and a change of the rows let it go. */
export function createScrollAim(rows: () => unknown) {
  let scroller: HTMLElement | undefined;
  let aim: Aim | undefined;
  const goAgain = () => {
    if (scroller === undefined || aim === undefined || aim.rows !== rows()) return;
    aim.go();
    aim.at = scroller.scrollTop;
  };
  return {
    isConnected: () => scroller !== undefined,
    goAgain,
    goTo: (go: () => void) => {
      aim = { rows: rows(), go };
      goAgain();
    },
    connect: (element: HTMLElement) => {
      const toEnd = () => element.scrollTo({ top: element.scrollHeight, behavior: "instant" });
      const onScroll = () => {
        const at = element.scrollTop;
        if (aim?.at === at) return;
        aim = isAtEnd(element) ? { rows: rows(), go: toEnd, at } : undefined;
      };
      element.addEventListener("scroll", onScroll, { passive: true });
      scroller = element;
      return () => {
        element.removeEventListener("scroll", onScroll);
        scroller = undefined;
        aim = undefined;
      };
    },
  };
}
