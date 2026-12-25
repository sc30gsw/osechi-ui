export type AutoplayEvent =
  | "autoplay:play"
  | "autoplay:stop"
  | "autoplay:select"
  | "autoplay:timerset"
  | "autoplay:timerstopped";

type CarouselEvent = "select" | "scroll" | AutoplayEvent;

/** Moves the carousel and says where it is. Every index counts from 0. */
export type CarouselApi = {
  scrollNext: () => void;
  scrollPrev: () => void;
  scrollTo: (index: number) => void;
  canScrollNext: () => boolean;
  canScrollPrev: () => boolean;
  /** The index of the current slide, or of the current step when a step moves several slides. */
  selectedScrollSnap: () => number;
  /** How many steps the carousel has, 0 until the browser has measured the slides. */
  scrollSnapCount: () => number;
  /** How far the slides have moved, from 0 at the first to 1 at the last. */
  scrollProgress: () => number;
  /** Starts `autoplay` again, also with reduced motion. Without `autoplay` it does nothing. */
  play: () => void;
  stop: () => void;
  /** Gives the slide that shows its whole `delay` again. While the slides stand still it does nothing. */
  reset: () => void;
  /** Whether `autoplay` runs. It stays true while the slides wait. */
  isPlaying: () => boolean;
  /** The milliseconds until `autoplay` shows the next slide, or `null` while the slides stand still or wait. */
  timeUntilNext: () => number | null;
  /** Calls the listener on `select`, when the current slide changes, and on `scroll`, each frame that moves the slides. `autoplay:play` and `autoplay:stop` follow `isPlaying`, `autoplay:select` tells of a slide shown by `autoplay`, and `autoplay:timerset` and `autoplay:timerstopped` of its timer. Returns a function that stops it. */
  on: (event: CarouselEvent, listener: () => void) => () => void;
};

export type CarouselOptions = {
  /** Where a slide narrower than the carousel rests. The first and the last slide stay at the ends. */
  align?: "start" | "center" | "end";
  /** The last slide leads to the first, and the first to the last. With too few slides to fill both sides, the carousel scrolls back instead. */
  loop?: boolean;
  /** How many slides one step moves by, or `"auto"` for as many as fit. Each step has one indicator. */
  slidesToScroll?: number | "auto";
  /** A swipe or a drag comes to rest anywhere, not on a slide. */
  dragFree?: boolean;
  /** A fast swipe can pass several slides. */
  skipSnaps?: boolean;
  /** Lets a finger, a mouse or a trackpad move the slides. */
  watchDrag?: boolean;
};

export type CarouselAutoplay =
  | boolean
  | {
      /** How long each slide shows, 1 to 2147483647 milliseconds, or a function that gives it for each index. Otherwise 4000. */
      delay?: number | ((index: number) => number);
      /** `false` leaves the slides still until the play control or `play` starts them. `true` unless given. */
      playOnInit?: boolean;
      /** A press of a slide, by mouse or touch, stops them until the play control or `play` starts them, unless `watchDrag` is `false`. `false` moves them again after the press, and after the focus of `stopOnFocusIn`. `true` unless given. */
      stopOnInteraction?: boolean;
      /** Focus that comes to a slide from the keyboard stops the slides. `true` unless given. */
      stopOnFocusIn?: boolean;
      /** The slides stop when `autoplay` reaches the last one. `false` unless given. */
      stopOnLastSnap?: boolean;
      /** `autoplay` shows each slide at once, without a scroll to it, unless its `delay` ends while the slides still scroll to one chosen before. It changes no other way to move the slides. `false` unless given. */
      jump?: boolean;
    };
