import { type Accessor, createSignal } from "solid-js";
import { describe, expect, test } from "vite-plus/test";
import type { PageValuePrimitive } from "#/fixtures/primitive-kinds.ts";
import { startValueCase } from "#/fixtures/server-cases.ts";
import * as primitives from "#/src/index.ts";
import { attachmentsDuring, flush, mount } from "#/tests/support/browser-harness.ts";
import { replaced } from "#/tests/support/replace.ts";
import { applied, stubbedScroll } from "#/tests/support/scroll.ts";

type ValueContract = {
  create: (raw: Accessor<number>) => () => unknown;
  live?: true;
  before?: () => Promise<void>;
};

const contracts: { [K in PageValuePrimitive]: () => ValueContract } = {
  createActiveElement: () => ({
    create: (raw) => primitives.createActiveElement({ deep: () => Math.round(raw()) < 1 }),
    live: true,
  }),
  createBroadcastChannel: () => ({
    create: (raw) => {
      const { channel } = primitives.createBroadcastChannel(() => `contract-${Math.round(raw())}`);
      return () => channel()?.name;
    },
    live: true,
  }),
  createBrowserLanguage: () => ({ create: () => primitives.createBrowserLanguage() }),
  createClipboard: () => ({ create: () => primitives.createClipboard().supported }),
  createDocumentVisibility: () => ({ create: () => primitives.createDocumentVisibility() }),
  createEyeDropper: () => ({ create: () => primitives.createEyeDropper().supported }),
  createFileDialog: () => ({ create: () => primitives.createFileDialog().files }),
  createFullscreenDocument: () => ({
    create: () => primitives.createFullscreenDocument().fullscreen,
  }),
  createHash: () => ({
    create: () => {
      const [hash] = primitives.createHash();
      return hash;
    },
  }),
  createHeadroom: () => {
    const scroll = stubbedScroll(0);
    return {
      create: (raw) => {
        const headroom = primitives.createHeadroom({ fixedAt: () => Math.round(raw()) });
        return () => [headroom.pinned(), headroom.scrollProgress()];
      },
      before: async () => {
        await scroll.to(50);
        await applied();
      },
      live: true,
    };
  },
  createLocalStorage: () => ({
    create: (raw) => {
      const [value] = primitives.createLocalStorage({
        key: () => `contract-${Math.round(raw())}`,
        defaultValue: "default",
      });
      return value;
    },
    live: true,
  }),
  createMediaQuery: () => ({
    create: (raw) => primitives.createMediaQuery(() => `(min-width: ${Math.round(raw())}px)`),
    live: true,
  }),
  createMousePosition: () => ({
    create: () => {
      const { x, y } = primitives.createMousePosition();
      return () => [x(), y()];
    },
  }),
  createNetwork: () => ({
    create: () => {
      const network = primitives.createNetwork();
      return () => [network.online(), network.effectiveType()];
    },
  }),
  createOrientation: () => ({
    create: () => {
      const orientation = primitives.createOrientation();
      return () => [orientation.angle(), orientation.type()];
    },
  }),
  createOs: () => ({ create: () => primitives.createOs() }),
  createPreferredColorScheme: () => ({ create: () => primitives.createPreferredColorScheme() }),
  createPreferredLanguages: () => ({ create: () => primitives.createPreferredLanguages() }),
  createReducedMotion: () => ({
    create: () => primitives.createReducedMotion(),
  }),
  createScrollDirection: () => ({ create: () => primitives.createScrollDirection() }),
  createScrollSpy: () => ({
    create: (raw) => {
      const spy = primitives.createScrollSpy({ offset: () => Math.round(raw()) });
      return () => [spy.active(), spy.data(), spy.initialized()];
    },
    before: applied,
    live: true,
  }),
  createSessionStorage: () => ({
    create: (raw) => {
      const [value] = primitives.createSessionStorage({
        key: () => `contract-${Math.round(raw())}`,
        defaultValue: "default",
      });
      return value;
    },
    live: true,
  }),
  createTextSelection: () => ({ create: () => primitives.createTextSelection() }),
  createViewportSize: () => ({
    create: () => {
      const size = primitives.createViewportSize();
      return () => [size.width(), size.height()];
    },
  }),
  createWindowScroll: () => ({
    create: () => {
      const [position] = primitives.createWindowScroll();
      return position;
    },
  }),
};

const missingApis: { [K in PageValuePrimitive]: () => () => void } = {
  createActiveElement: () => replaced(document, "activeElement", undefined),
  createBroadcastChannel: () => replaced(window, "BroadcastChannel", undefined),
  createBrowserLanguage: () => replaced(navigator, "language", undefined),
  createClipboard: () => replaced(navigator, "clipboard", undefined),
  createDocumentVisibility: () => replaced(document, "visibilityState", undefined),
  createEyeDropper: () => replaced(window, "EyeDropper", undefined),
  createFileDialog: () => replaced(window, "DataTransfer", undefined),
  createFullscreenDocument: () => replaced(document, "fullscreenElement", undefined),
  createHash: () => () => undefined,
  createHeadroom: () => replaced(window, "scrollY", undefined),
  createLocalStorage: () => replaced(window, "localStorage", undefined),
  createMediaQuery: () => replaced(window, "matchMedia", undefined),
  createMousePosition: () => replaced(window, "MouseEvent", undefined),
  createNetwork: () => {
    const restores = [
      replaced(navigator, "onLine", undefined),
      replaced(navigator, "connection", undefined),
    ];
    return () => {
      for (const restore of restores.reverse()) restore();
    };
  },
  createOrientation: () => replaced(screen, "orientation", undefined),
  createOs: () => replaced(navigator, "userAgent", undefined),
  createPreferredColorScheme: () => replaced(window, "matchMedia", undefined),
  createPreferredLanguages: () => replaced(navigator, "languages", undefined),
  createReducedMotion: () => replaced(window, "matchMedia", undefined),
  createScrollDirection: () => replaced(window, "scrollY", undefined),
  createScrollSpy: () => replaced(document, "querySelectorAll", undefined),
  createSessionStorage: () => replaced(window, "sessionStorage", undefined),
  createTextSelection: () => replaced(document, "getSelection", undefined),
  createViewportSize: () => {
    const restores = [
      replaced(window, "innerWidth", undefined),
      replaced(window, "innerHeight", undefined),
    ];
    return () => {
      for (const restore of restores.reverse()) restore();
    };
  },
  createWindowScroll: () => {
    const restores = [
      replaced(window, "scrollX", undefined),
      replaced(window, "scrollY", undefined),
    ];
    return () => {
      for (const restore of restores.reverse()) restore();
    };
  },
};

async function registrationsDuring(run: () => void | Promise<void>): Promise<number> {
  const { listened, observed, removed } = await attachmentsDuring(run);
  return listened.length + observed.length + removed.length;
}

describe.each(Object.keys(contracts) as PageValuePrimitive[])("%s", (name) => {
  test("an option that recomputes to an equal value keeps the subscription and the value built on it", async () => {
    const { create, before } = contracts[name]();
    const [raw, setRaw] = createSignal(0.1);
    const read = mount(() => create(raw));
    await before?.();
    const value = read();

    const registered = await registrationsDuring(() => {
      setRaw(0.2);
      flush();
    });
    expect(registered).toBe(0);
    expect(read()).toEqual(value);
  });

  test("an option that changes to a different value subscribes again, and a primitive with no live option never does", async () => {
    const { create, before, live } = contracts[name]();
    const [raw, setRaw] = createSignal(0.1);
    const read = mount(() => create(raw));
    await before?.();

    const registered = await registrationsDuring(async () => {
      setRaw(5);
      await applied();
      read();
    });
    expect(registered > 0).toBe(live === true);
  });

  test(
    "where its browser API is missing, it gives its loading value and throws nothing, after a scroll too",
    { tags: ["rule:browser-value-takes-ref"] },
    async () => {
      const restore = missingApis[name]();
      try {
        const { value } = mount(() => startValueCase(name, primitives));
        window.dispatchEvent(new Event("scroll"));
        await applied();

        expect(value.read()).toEqual(value.expected);
      } finally {
        restore();
      }
    },
  );
});
