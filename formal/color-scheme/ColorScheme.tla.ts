import {
  heldColorScheme,
  type HeldColorScheme,
  schemeChangeAccepted,
  writtenColorScheme,
  type WrittenColorScheme,
} from "#/packages/core/src/color-scheme-states.ts";

let fallback!: HeldColorScheme;
let stored!: HeldColorScheme | "none";
let force!: WrittenColorScheme | "none";
let prefersDark!: boolean;
let read = false;
let written: WrittenColorScheme | "none" = "none";

const orNothing = <Scheme extends string>(scheme: Scheme | "none"): Scheme | undefined =>
  scheme === "none" ? undefined : scheme;

const shownWith = (known: HeldColorScheme | "none") =>
  writtenColorScheme(
    heldColorScheme(
      orNothing<WrittenColorScheme>(force),
      orNothing<HeldColorScheme>(known),
      fallback,
    ),
    prefersDark,
  );

const expectedWith = (known: HeldColorScheme | "none") => {
  const held = [force, known, fallback].find((scheme) => scheme !== "none");
  if (held !== "auto") return held;
  return prefersDark ? "dark" : "light";
};

const isAccepted = () => {
  const accepted = schemeChangeAccepted(orNothing<WrittenColorScheme>(force));
  if (accepted !== (force === "none")) throw new Error("aForcedSchemeRefusesTheControls");
  return accepted;
};

const writeIfRead = () => {
  if (read) written = shownWith(stored);
};

/** @fair */
export const readManager = () => {
  if (read) return;
  read = true;
  writeIfRead();
};

export const write = () => {
  if (!read) return;
  writeIfRead();
};

const store = (scheme: HeldColorScheme) => {
  if (!isAccepted()) return;
  stored = scheme;
  writeIfRead();
};

export const setLight = () => store("light");

export const setDark = () => store("dark");

export const setAuto = () => store("auto");

export const toggle = () => {
  if (!isAccepted()) return;
  store(shownWith(read ? stored : "none") === "light" ? "dark" : "light");
};

export const clear = () => store(fallback);

export const flip = () => {
  prefersDark = !prefersDark;
  writeIfRead();
};

const forceTo = (scheme: WrittenColorScheme | "none") => {
  force = scheme;
  writeIfRead();
};

export const forceLight = () => forceTo("light");

export const forceDark = () => forceTo("dark");

export const lift = () => forceTo("none");

export const nothingIsWrittenBeforeTheManagerIsRead = () => read || written === "none";

export const aReadProviderWritesTheComputedScheme = () => !read || written === expectedWith(stored);

/** @eventually */
export const theProviderEventuallyReads = () => read;
