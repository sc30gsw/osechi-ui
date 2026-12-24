type CarouselEvent = "select" | "scroll";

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
  isPlaying: () => boolean;
  /** Calls the listener when the current slide changes, or on each frame that moves the slides. Returns a function that stops it. */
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
      /** How long each slide shows, 1 to 2147483647 milliseconds. Otherwise 4000. */
      delay?: number;
    };
