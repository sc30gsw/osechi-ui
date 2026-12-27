import type * as Primitives from "#/src/index.ts";
import type { BrowserValuePrimitive } from "#/fixtures/primitive-kinds.ts";

type Library = typeof Primitives;

export type Primitive = Extract<keyof Library, `create${string}`>;

type Called = (name: string) => () => void;

type Started = {
  returned: unknown;
  value?: { read: () => unknown; expected: unknown };
  ref?: Primitives.RefSetter<HTMLElement>;
  stateCommands?: { run: () => void; after: unknown };
  browserCommands?: () => void;
};

type Parts = { stateCommands: boolean; browserCommands: boolean };

type ServerCase<F> = { has: Parts; start: (primitive: F, called: Called) => Started };

type ValueCase<F> = {
  has: Parts;
  start: (primitive: F, called: Called) => Started & Required<Pick<Started, "value">>;
};

type Spec<F, R> = {
  create: (primitive: F, called: Called) => R;
  ref?: (returned: R) => Primitives.RefSetter<HTMLElement>;
  stateCommands?: { run: (returned: R) => void; after: unknown };
  browserCommands?: (returned: R) => void;
};

type ValueSpec<R> = { read: (returned: R) => unknown; expected: unknown };

function started<F, R>(spec: Spec<F, R>, returned: R): Started {
  const { ref, stateCommands, browserCommands } = spec;
  return {
    returned,
    ref: ref?.(returned),
    stateCommands: stateCommands && {
      run: () => stateCommands.run(returned),
      after: stateCommands.after,
    },
    browserCommands: browserCommands && (() => browserCommands(returned)),
  };
}

function partsOf<F, R>(spec: Spec<F, R>): Parts {
  return {
    stateCommands: spec.stateCommands !== undefined,
    browserCommands: spec.browserCommands !== undefined,
  };
}

function serverCase<F, R>(spec: Spec<F, R>): ServerCase<F> {
  return {
    has: partsOf(spec),
    start: (primitive, called) => started(spec, spec.create(primitive, called)),
  };
}

function valueCase<F, R>(spec: Spec<F, R> & { value: ValueSpec<R> }): ValueCase<F> {
  return {
    has: partsOf(spec),
    start: (primitive, called) => {
      const returned = spec.create(primitive, called);
      return {
        ...started(spec, returned),
        value: { read: () => spec.value.read(returned), expected: spec.value.expected },
      };
    },
  };
}

export function serialized(value: unknown): string {
  return JSON.stringify(value, (_key, item: unknown) => {
    if (item instanceof Map || item instanceof Set) return [...item];
    return item === undefined ? "undefined" : item;
  });
}

const emptyRect = { x: 0, y: 0, width: 0, height: 0, top: 0, left: 0, bottom: 0, right: 0 };

export function maskedInputIn(region: HTMLElement): HTMLInputElement {
  const present = region.querySelector("input");
  if (present) return present;
  const input = document.createElement("input");
  input.setAttribute("aria-label", "masked");
  region.append(input);
  return input;
}

const cases = {
  createActiveElement: valueCase({
    create: (createActiveElement) => createActiveElement({ deep: () => false }),
    value: {
      read: (active) => active()?.localName ?? null,
      expected: null,
    },
  }),
  createBroadcastChannel: valueCase({
    create: (createBroadcastChannel) => createBroadcastChannel<string>("osechi-server-case"),
    value: {
      read: ({ supported, channel, data, error }) => [
        supported(),
        channel()?.name ?? null,
        data(),
        error(),
      ],
      expected: [false, null, undefined, null],
    },
    browserCommands: ({ post, close }) => {
      post("called while loading");
      close();
    },
  }),
  createBrowserLanguage: valueCase({
    create: (createBrowserLanguage) => createBrowserLanguage(),
    value: {
      read: (language) => language(),
      expected: undefined,
    },
  }),
  createClickOutside: serverCase({
    create: (createClickOutside) => [
      createClickOutside(() => undefined),
      createClickOutside(
        () => undefined,
        ["mousedown"],
        () => [undefined],
      ),
    ],
    ref: ([ref]) => ref,
  }),
  createClipboard: valueCase({
    create: (createClipboard) => createClipboard({ timeout: () => 1000 }),
    value: {
      read: ({ copied, error, supported }) => [copied(), error(), supported()],
      expected: [false, null, false],
    },
    browserCommands: ({ reset }) => reset(),
  }),
  createCollapse: serverCase({
    create: (createCollapse) => createCollapse({ expanded: false }),
  }),
  createCountdown: valueCase({
    create: (createCountdown, called) =>
      createCountdown({
        targetDate: () => "2020-01-01T00:00:00Z",
        autoStart: false,
        onComplete: called("onComplete"),
        onTick: called("onTick"),
      }),
    value: {
      read: ({ count, formatted, running }) => [count(), formatted().seconds, running()],
      expected: [0, 0, false],
    },
    browserCommands: ({ start }) => start(),
  }),
  createCounter: valueCase({
    create: (createCounter) => createCounter(11, { min: 0, max: 10 }),
    value: {
      read: ([count]) => count(),
      expected: 10,
    },
    stateCommands: {
      run: ([, handlers]) => handlers.decrement(),
      after: 9,
    },
  }),
  createDebouncedCallback: valueCase({
    create: (createDebouncedCallback, called) =>
      createDebouncedCallback(called("debounced"), { delay: 10, flushOnUnmount: true }),
    value: {
      read: (debounced) => debounced.isPending(),
      expected: false,
    },
    browserCommands: (debounced) => {
      debounced();
      debounced.flush();
      debounced.cancel();
    },
  }),
  createDebouncedEffect: serverCase({
    create: (createDebouncedEffect, called) =>
      createDebouncedEffect(() => "first", called("debounced effect"), 10),
  }),
  createDebouncedState: valueCase({
    create: (createDebouncedState) => createDebouncedState("first", 10, { leading: true }),
    value: {
      read: ([value]) => value(),
      expected: "first",
    },
    browserCommands: ([, setValue]) => setValue("second"),
  }),
  createDebouncedValue: valueCase({
    create: (createDebouncedValue) => createDebouncedValue(() => "first", 10),
    value: {
      read: ([value]) => value(),
      expected: "first",
    },
    browserCommands: ([, cancel, { flush }]) => {
      flush();
      cancel();
    },
  }),
  createDisclosure: valueCase({
    create: (createDisclosure) => createDisclosure(true),
    value: {
      read: ([opened]) => opened(),
      expected: true,
    },
    stateCommands: {
      run: ([, handlers]) => handlers.close(),
      after: false,
    },
  }),
  createDocumentTitle: serverCase({
    create: (createDocumentTitle) => createDocumentTitle("Osechi playground"),
  }),
  createDocumentVisibility: valueCase({
    create: (createDocumentVisibility) => createDocumentVisibility(),
    value: {
      read: (visibility) => visibility(),
      expected: "visible",
    },
  }),
  createDrag: valueCase({
    create: (createDrag, called) => createDrag(called("drag"), { threshold: 4 }),
    value: {
      read: ({ active }) => active(),
      expected: false,
    },
    ref: ({ ref }) => ref,
  }),
  createElementSize: valueCase({
    create: (createElementSize) => createElementSize({ box: "border-box" }),
    value: {
      read: ({ width, height }) => [width(), height()],
      expected: [0, 0],
    },
    ref: ({ ref }) => ref,
  }),
  createEventListener: serverCase({
    create: (createEventListener) =>
      createEventListener(
        "click",
        () => undefined,
        () => ({ capture: true }),
      ),
    ref: (ref) => ref,
  }),
  createEyeDropper: valueCase({
    create: (createEyeDropper) => createEyeDropper(),
    value: {
      read: ({ supported }) => supported(),
      expected: false,
    },
  }),
  createFavicon: serverCase({
    create: (createFavicon) => createFavicon("data:,"),
  }),
  createFileDialog: valueCase({
    create: (createFileDialog) =>
      createFileDialog({ initialFiles: [new File(["a file"], "file.txt")] }),
    value: {
      read: ({ files }) => files()?.length ?? null,
      expected: null,
    },
  }),
  createFloatingWindow: valueCase({
    create: (createFloatingWindow, called) =>
      createFloatingWindow({
        initialPosition: () => ({ top: 20, left: 20 }),
        onPositionChange: called("position"),
        onDragStart: called("start"),
        onDragEnd: called("end"),
      }),
    value: {
      read: ({ isDragging }) => isDragging(),
      expected: false,
    },
    ref: ({ ref }) => ref,
    browserCommands: ({ setPosition }) => setPosition({ top: 0 }),
  }),
  createFocusReturn: serverCase({
    create: (createFocusReturn) => createFocusReturn({ opened: true, surface: () => undefined }),
    browserCommands: (returnFocus) => returnFocus(),
  }),
  createFocusTrap: serverCase({
    create: (createFocusTrap) => createFocusTrap(() => false),
    ref: (ref) => ref,
  }),
  createFocusWithin: valueCase({
    create: (createFocusWithin) => createFocusWithin({ onFocus: () => undefined }),
    value: {
      read: ({ focused }) => focused(),
      expected: false,
    },
    ref: ({ ref }) => ref,
  }),
  createFullscreenDocument: valueCase({
    create: (createFullscreenDocument) => createFullscreenDocument(),
    value: {
      read: ({ fullscreen }) => fullscreen(),
      expected: false,
    },
  }),
  createFullscreenElement: valueCase({
    create: (createFullscreenElement) => createFullscreenElement(),
    value: {
      read: ({ fullscreen }) => fullscreen(),
      expected: false,
    },
    ref: ({ ref }) => ref,
  }),
  createHash: valueCase({
    create: (createHash) => createHash(),
    value: {
      read: ([hash]) => hash(),
      expected: "",
    },
  }),
  createHeadroom: valueCase({
    create: (createHeadroom, called) =>
      createHeadroom({
        fixedAt: () => 40,
        onPin: called("pin"),
        onFix: called("fix"),
        onRelease: called("release"),
      }),
    value: {
      read: ({ pinned, scrollProgress }) => [pinned(), scrollProgress()],
      expected: [true, 1],
    },
  }),
  createHoldRepeat: serverCase({
    create: (createHoldRepeat, called) =>
      createHoldRepeat(called("trigger"), { delay: 10, interval: 10, onStart: called("start") }),
    browserCommands: ({ start, stop }) => {
      start();
      stop();
    },
  }),
  createHoldRepeatHandlers: serverCase({
    create: (createHoldRepeatHandlers, called) =>
      createHoldRepeatHandlers(called("trigger"), { delay: 10, interval: () => 10 }),
    ref: ({ ref }) => ref,
    browserCommands: ({ start, stop }) => {
      start();
      stop();
    },
  }),
  createHorizontalCollapse: serverCase({
    create: (createHorizontalCollapse) => createHorizontalCollapse({ expanded: false }),
  }),
  createHotkeys: serverCase({
    create: (createHotkeys) => createHotkeys(() => [["mod+K", () => undefined]]),
  }),
  createHover: valueCase({
    create: (createHover) => createHover(),
    value: {
      read: ({ hovered }) => hovered(),
      expected: false,
    },
    ref: ({ ref }) => ref,
  }),
  createIdle: valueCase({
    create: (createIdle) => [createIdle(60_000), createIdle(60_000, { initialState: false })],
    value: {
      read: ([withoutInitial, withInitial]) => [withoutInitial(), withInitial()],
      expected: [true, false],
    },
  }),
  createInViewport: valueCase({
    create: (createInViewport) => createInViewport(),
    value: {
      read: ({ inViewport }) => inViewport(),
      expected: false,
    },
    ref: ({ ref }) => ref,
  }),
  createInputState: valueCase({
    create: (createInputState) => createInputState("typed"),
    value: {
      read: ([value]) => value(),
      expected: "typed",
    },
    stateCommands: {
      run: ([, onChange]) => onChange("changed"),
      after: "changed",
    },
  }),
  createIntersection: valueCase({
    create: (createIntersection) => createIntersection(() => ({ threshold: [0, 1] })),
    value: {
      read: ({ entry }) => entry()?.isIntersecting ?? null,
      expected: null,
    },
    ref: ({ ref }) => ref,
  }),
  createInterval: valueCase({
    create: (createInterval) => createInterval(() => undefined, 60_000),
    value: {
      read: ({ active }) => active(),
      expected: false,
    },
    browserCommands: ({ start, stop }) => {
      start();
      stop();
    },
  }),
  createListState: valueCase({
    create: (createListState) => createListState(() => [1, 2]),
    value: {
      read: ([list]) => list(),
      expected: [1, 2],
    },
    stateCommands: {
      run: ([, handlers]) => handlers.append(3),
      after: [1, 2, 3],
    },
  }),
  createLocalStorage: valueCase({
    create: (createLocalStorage) =>
      createLocalStorage({ key: "osechi-local-case", defaultValue: () => "default" }),
    value: {
      read: ([value]) => value(),
      expected: "default",
    },
    browserCommands: ([, setValue]) => setValue("called while loading"),
  }),
  createLogger: serverCase({
    create: (createLogger) => createLogger("Server case", () => ["a value"]),
  }),
  createLongPress: serverCase({
    create: (createLongPress, called) =>
      createLongPress(called("long press"), {
        onStart: called("start"),
        onFinish: called("finish"),
        onCancel: called("cancel"),
      }),
    ref: (ref) => ref,
  }),
  createMap: valueCase({
    create: (createMap) => createMap([["key", 1]]),
    value: {
      read: (map) => map(),
      expected: new Map([["key", 1]]),
    },
    stateCommands: {
      run: (map) => {
        map().set("other", 2);
      },
      after: new Map([
        ["key", 1],
        ["other", 2],
      ]),
    },
  }),
  createMask: valueCase({
    create: (createMask, called) =>
      createMask({ mask: "99/99", alwaysShowMask: true, onChangeRaw: called("change") }),
    value: {
      read: ({ value, rawValue, isComplete }) => [value(), rawValue(), isComplete()],
      expected: ["__/__", "", false],
    },
    stateCommands: {
      run: ({ reset }) => reset(),
      after: ["__/__", "", false],
    },
    ref:
      ({ ref }) =>
      (region) =>
        ref(maskedInputIn(region)),
  }),
  createMediaQuery: valueCase({
    create: (createMediaQuery) => [
      createMediaQuery("(min-width: 1px)"),
      createMediaQuery(() => "(min-width: 1px)", true),
    ],
    value: {
      read: ([withoutInitial, withInitial]) => [withoutInitial(), withInitial()],
      expected: [false, true],
    },
  }),
  createMouse: valueCase({
    create: (createMouse) => createMouse({ resetOnExit: () => true }),
    value: {
      read: ({ x, y }) => [x(), y()],
      expected: [0, 0],
    },
    ref: ({ ref }) => ref,
  }),
  createMousePosition: valueCase({
    create: (createMousePosition) => createMousePosition(),
    value: {
      read: ({ x, y }) => [x(), y()],
      expected: [0, 0],
    },
  }),
  createMove: valueCase({
    create: (createMove) => createMove(() => undefined, { onScrubEnd: () => undefined }, "rtl"),
    value: {
      read: ({ active }) => active(),
      expected: false,
    },
    ref: ({ ref }) => ref,
  }),
  createMutationObserver: serverCase({
    create: (createMutationObserver) =>
      createMutationObserver(
        () => undefined,
        () => ({ childList: true }),
      ),
    ref: (ref) => ref,
  }),
  createMutationObserverTarget: serverCase({
    create: (createMutationObserverTarget) =>
      createMutationObserverTarget(
        () => undefined,
        { attributes: true },
        () => document.documentElement,
      ),
  }),
  createNetwork: valueCase({
    create: (createNetwork) => createNetwork(),
    value: {
      read: (network) => [
        network.online(),
        network.downlink(),
        network.downlinkMax(),
        network.effectiveType(),
        network.rtt(),
        network.saveData(),
        network.type(),
      ],
      expected: [true, undefined, undefined, undefined, undefined, undefined, undefined],
    },
  }),
  createOrientation: valueCase({
    create: (createOrientation) => [
      createOrientation(),
      createOrientation({ defaultAngle: 90, defaultType: () => "portrait-primary" }),
    ],
    value: {
      read: ([withoutDefaults, withDefaults]) => [
        [withoutDefaults.angle(), withoutDefaults.type()],
        [withDefaults.angle(), withDefaults.type()],
      ],
      expected: [
        [0, "landscape-primary"],
        [90, "portrait-primary"],
      ],
    },
  }),
  createOs: valueCase({
    create: (createOs) => createOs(),
    value: {
      read: (os) => os(),
      expected: "undetermined",
    },
  }),
  createPageLeave: serverCase({
    create: (createPageLeave) => createPageLeave(() => undefined),
  }),
  createPagination: valueCase({
    create: (createPagination) => createPagination({ total: 10, initialPage: 5 }),
    value: {
      read: ({ range, active }) => [range(), active()],
      expected: [[1, "dots", 4, 5, 6, "dots", 10], 5],
    },
    stateCommands: {
      run: ({ last }) => last(),
      after: [[1, "dots", 6, 7, 8, 9, 10], 10],
    },
  }),
  createPreferredColorScheme: valueCase({
    create: (createPreferredColorScheme) => [
      createPreferredColorScheme(),
      createPreferredColorScheme(() => "dark"),
    ],
    value: {
      read: ([withoutInitial, withInitial]) => [withoutInitial(), withInitial()],
      expected: ["light", "dark"],
    },
  }),
  createPreferredLanguages: valueCase({
    create: (createPreferredLanguages) => createPreferredLanguages(),
    value: {
      read: (languages) => languages(),
      expected: [],
    },
  }),
  createPrevious: valueCase({
    create: (createPrevious) => createPrevious(() => "now"),
    value: {
      read: (previous) => previous(),
      expected: undefined,
    },
  }),
  createQueue: valueCase({
    create: (createQueue) => createQueue({ initialValues: [1, 2, 3], limit: 2 }),
    value: {
      read: ({ state, queue }) => [state(), queue()],
      expected: [[1, 2], [3]],
    },
    stateCommands: {
      run: ({ add }) => add(4),
      after: [
        [1, 2],
        [3, 4],
      ],
    },
  }),
  createRadialMove: valueCase({
    create: (createRadialMove) => createRadialMove(() => undefined, { step: () => 5 }),
    value: {
      read: ({ active }) => active(),
      expected: false,
    },
    ref: ({ ref }) => ref,
  }),
  createReducedMotion: valueCase({
    create: (createReducedMotion) => [createReducedMotion(), createReducedMotion(true)],
    value: {
      read: ([withoutInitial, withInitial]) => [withoutInitial(), withInitial()],
      expected: [false, true],
    },
  }),
  createResizeObserver: valueCase({
    create: (createResizeObserver) => createResizeObserver(),
    value: {
      read: ([, rect]) => rect(),
      expected: emptyRect,
    },
    ref: ([ref]) => ref,
  }),
  createRovingIndex: valueCase({
    create: (createRovingIndex) =>
      createRovingIndex({ total: 3, isItemDisabled: (index) => index === 0 }),
    value: {
      read: ({ focusedIndex, getItemProps }) => [
        focusedIndex(),
        [0, 1, 2].map((index) => getItemProps({ index }).tabindex),
      ],
      expected: [1, [-1, 0, -1]],
    },
    stateCommands: {
      run: ({ setFocusedIndex }) => setFocusedIndex(2),
      after: [2, [-1, -1, 0]],
    },
  }),
  createScrollDirection: valueCase({
    create: (createScrollDirection) => createScrollDirection(),
    value: {
      read: (direction) => direction(),
      expected: "unknown",
    },
  }),
  createScrollIntoView: valueCase({
    create: (createScrollIntoView) => createScrollIntoView({ axis: "x", duration: 0 }),
    value: {
      read: ({ scrolling }) => scrolling(),
      expected: false,
    },
    ref: ({ targetRef }) => targetRef,
    browserCommands: ({ scrollIntoView, cancel }) => {
      scrollIntoView();
      cancel();
    },
  }),
  createScrollSpy: valueCase({
    create: (createScrollSpy) => createScrollSpy({ selector: () => "main > h1", offset: 10 }),
    value: {
      read: ({ active, data, initialized }) => [active(), data().length, initialized()],
      expected: [-1, 0, false],
    },
    browserCommands: ({ reinitialize }) => reinitialize(),
  }),
  createScroller: valueCase({
    create: (createScroller) => createScroller(),
    value: {
      read: ({ canScrollStart, canScrollEnd, isDragging }) => [
        canScrollStart(),
        canScrollEnd(),
        isDragging(),
      ],
      expected: [false, false, false],
    },
    ref: ({ ref }) => ref,
    browserCommands: ({ scrollEnd }) => scrollEnd(),
  }),
  createSessionStorage: valueCase({
    create: (createSessionStorage) =>
      createSessionStorage({ key: "osechi-session-case", defaultValue: () => "default" }),
    value: {
      read: ([value]) => value(),
      expected: "default",
    },
    browserCommands: ([, setValue]) => setValue("called while loading"),
  }),
  createSet: valueCase({
    create: (createSet) => createSet(["member"]),
    value: {
      read: (set) => set(),
      expected: new Set(["member"]),
    },
    stateCommands: {
      run: (set) => {
        set().add("other");
      },
      after: new Set(["member", "other"]),
    },
  }),
  createSelection: valueCase({
    create: (createSelection) => createSelection({ data: ["a", "b"], defaultSelection: ["a"] }),
    value: {
      read: ([selection, { isAllSelected, isSomeSelected }]) => [
        selection(),
        isAllSelected(),
        isSomeSelected(),
      ],
      expected: [["a"], false, true],
    },
    stateCommands: {
      run: ([, { toggle }]) => toggle("b"),
      after: [["a", "b"], true, true],
    },
  }),
  createSetState: valueCase({
    create: (createSetState) => createSetState({ page: 1 }),
    value: {
      read: ([state]) => state(),
      expected: { page: 1 },
    },
    stateCommands: {
      run: ([, setState]) => setState({ page: 2 }),
      after: { page: 2 },
    },
  }),
  createSplitter: valueCase({
    create: (createSplitter) =>
      createSplitter({
        panels: [{ defaultSize: "240px", collapsible: true }, { defaultSize: 100 }],
      }),
    ref: ({ ref }) => ref,
    value: {
      read: ({ sizes }) => sizes(),
      expected: ["240px", 100],
    },
    stateCommands: {
      run: ({ setSizes, collapse, expand }) => {
        setSizes(["120px", 100]);
        collapse(0);
        expand(0);
      },
      after: ["120px", 100],
    },
  }),
  createStateHistory: valueCase({
    create: (createStateHistory) => createStateHistory("first"),
    value: {
      read: ([value, , { history, current }]) => [value(), history(), current()],
      expected: ["first", ["first"], 0],
    },
    stateCommands: {
      run: ([, handlers]) => handlers.set("second"),
      after: ["second", ["first", "second"], 1],
    },
  }),
  createTextSelection: valueCase({
    create: (createTextSelection) => createTextSelection(),
    value: {
      read: (selection) => selection()?.type ?? null,
      expected: null,
    },
  }),
  createThrottledCallback: serverCase({
    create: (createThrottledCallback, called) => createThrottledCallback(called("throttled"), 10),
    browserCommands: (throttled) => throttled(),
  }),
  createThrottledEffect: serverCase({
    create: (createThrottledEffect, called) =>
      createThrottledEffect(() => "first", called("throttled effect"), 10),
  }),
  createThrottledState: valueCase({
    create: (createThrottledState) => createThrottledState("first", 10),
    value: {
      read: ([value]) => value(),
      expected: "first",
    },
    browserCommands: ([, setValue]) => setValue("second"),
  }),
  createThrottledValue: valueCase({
    create: (createThrottledValue) => createThrottledValue(() => "first", 10),
    value: {
      read: (value) => value(),
      expected: "first",
    },
  }),
  createTilt: valueCase({
    create: (createTilt) => createTilt({ mouseTiltAdjust: (value) => value * 10 }),
    value: {
      read: ({ roll, tilt, source }) => [roll(), tilt(), source()],
      expected: [0, 0, "mouse"],
    },
    ref: ({ ref }) => ref,
  }),
  createTimeout: serverCase({
    create: (createTimeout) => createTimeout(() => undefined, 60_000),
    browserCommands: ({ start, clear }) => {
      start();
      clear();
    },
  }),
  createToggle: valueCase({
    create: (createToggle) => createToggle(["light", "dark"]),
    value: {
      read: ([value]) => value(),
      expected: "light",
    },
    stateCommands: {
      run: ([, toggle]) => toggle(),
      after: "dark",
    },
  }),
  createUncontrolled: valueCase({
    create: (createUncontrolled) =>
      createUncontrolled({ defaultValue: "default", finalValue: "final" }),
    value: {
      read: ([value, , controlled]) => [value(), controlled()],
      expected: ["default", false],
    },
    stateCommands: {
      run: ([, setValue]) => setValue("changed"),
      after: ["changed", false],
    },
  }),
  createValidatedState: valueCase({
    create: (createValidatedState) =>
      createValidatedState("ab", (text: string) => text.length > 2, true),
    value: {
      read: ([state]) => [state.value(), state.lastValidValue(), state.valid()],
      expected: ["ab", undefined, true],
    },
    stateCommands: {
      run: ([, setValue]) => setValue("abc"),
      after: ["abc", "abc", true],
    },
  }),
  createViewportSize: valueCase({
    create: (createViewportSize) => createViewportSize(),
    value: {
      read: ({ width, height }) => [width(), height()],
      expected: [0, 0],
    },
  }),
  createWindowEvent: serverCase({
    create: (createWindowEvent) =>
      createWindowEvent(
        "resize",
        () => undefined,
        () => ({ passive: true }),
      ),
  }),
  createWindowScroll: valueCase({
    create: (createWindowScroll) => createWindowScroll(),
    value: {
      read: ([position]) => position(),
      expected: { x: 0, y: 0 },
    },
    browserCommands: ([, scrollTo]) => scrollTo({}),
  }),
} satisfies { [K in Primitive]: ServerCase<Library[K]> } & {
  [K in BrowserValuePrimitive]: ValueCase<Library[K]>;
};

export const serverCases: { [K in Primitive]: ServerCase<Library[K]> } = cases;

function isPrimitive(name: string): name is Primitive {
  return Object.hasOwn(serverCases, name);
}

export const serverPrimitives: readonly Primitive[] = Object.keys(serverCases)
  .filter(isPrimitive)
  .sort();

const valueCases: { [K in BrowserValuePrimitive]: ValueCase<Library[K]> } = cases;

function unheard(): () => void {
  return () => undefined;
}

export function startCase<K extends Primitive>(
  name: K,
  from: Pick<Library, K>,
  called: Called = unheard,
): Started {
  const found: ServerCase<Library[K]> = serverCases[name];
  return found.start(from[name], called);
}

export function startValueCase<K extends BrowserValuePrimitive>(
  name: K,
  from: Pick<Library, K>,
  called: Called = unheard,
): Started & Required<Pick<Started, "value">> {
  const found: ValueCase<Library[K]> = valueCases[name];
  return found.start(from[name], called);
}
