type Replacer = <T extends object, K extends keyof T>(
  target: T,
  key: K,
  value: T[K] | undefined,
) => () => void;

type FakeMatchMedia = {
  readonly queries: string[];
  readonly listenerCount: () => number;
  readonly emit: (next: boolean) => void;
  readonly restore: () => void;
};

class FakeMediaQueryList extends EventTarget {
  readonly state: { matches: boolean; media: string; listeners: number };
  onchange: ((this: MediaQueryList, ev: MediaQueryListEvent) => unknown) | null = null;

  constructor(initial: boolean) {
    super();
    this.state = { matches: initial, media: "", listeners: 0 };
  }

  get media(): string {
    return this.state.media;
  }

  get matches(): boolean {
    return this.state.matches;
  }

  override addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ): void {
    if (listener !== null) this.state.listeners += 1;
    super.addEventListener(type, listener, options);
  }

  override removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ): void {
    if (listener !== null) this.state.listeners = Math.max(0, this.state.listeners - 1);
    super.removeEventListener(type, listener, options);
  }
}

export function fakeMatchMedia(replaced: Replacer, initial: boolean): FakeMatchMedia {
  const queries: string[] = [];
  const target = new FakeMediaQueryList(initial);
  const list = target as unknown as MediaQueryList;
  const restore = replaced(window, "matchMedia", (text: string) => {
    queries.push(text);
    target.state.media = text;
    return list;
  });
  return {
    queries,
    listenerCount: () => target.state.listeners,
    restore,
    emit(next: boolean) {
      target.state.matches = next;
      target.dispatchEvent(
        new MediaQueryListEvent("change", { media: target.state.media, matches: next }),
      );
    },
  };
}
