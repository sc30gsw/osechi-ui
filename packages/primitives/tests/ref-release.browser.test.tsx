import { type JSX, ref as applied, render } from "@solidjs/web";
import {
  type Accessor,
  createMemo,
  createSignal,
  Errored,
  For,
  Loading,
  onCleanup,
  onSettled,
  runWithOwner,
  Show,
} from "solid-js";
import { expect, test } from "vite-plus/test";
import {
  createClickOutside,
  createElementSize,
  createFloatingWindow,
  createFocusTrap,
  createFocusWithin,
  createHover,
  createIntersection,
  createInViewport,
  createMutationObserver,
  createRadialMove,
  createResizeObserver,
  type RefSetter,
} from "#/src/index.ts";
import { createEachElementAttachment, createElementAttachment } from "#/src/internal-attachment.ts";
import { errorsOnTheWindow, mouse } from "#/spec/pointer.ts";
import { flush, mount, record, watch } from "#/tests/support/browser-harness.ts";
import { attached, engineWait, nextTask, tab, witnessed } from "#/tests/support/dom.ts";

type Watched = { ref: RefSetter<HTMLElement>; works: () => boolean | Promise<boolean> };
type Hook = readonly [name: string, create: (on: () => HTMLElement) => Watched];

function press(on: Element): void {
  for (const type of ["pointerdown", "pointerup"]) {
    on.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, pointerId: 1 }));
  }
}

const hooks: readonly Hook[] = [
  [
    "createHover",
    (on) => {
      const { ref, hovered } = createHover<HTMLElement>();
      return {
        ref,
        works: () => {
          if (on().isConnected) on().dispatchEvent(new MouseEvent("mouseenter"));
          flush();
          return hovered();
        },
      };
    },
  ],
  [
    "createFocusWithin",
    (on) => {
      const { ref, focused } = createFocusWithin<HTMLElement>();
      return {
        ref,
        works: () => {
          on().focus();
          on().dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
          flush();
          return focused();
        },
      };
    },
  ],
  [
    "createClickOutside",
    () => {
      const calls: Event[] = [];
      const ref = createClickOutside((event) => calls.push(event));
      return {
        ref,
        works: () => {
          calls.length = 0;
          press(document.body);
          return calls.length > 0;
        },
      };
    },
  ],
  [
    "createInViewport",
    () => {
      const { ref, inViewport } = createInViewport<HTMLElement>();
      return { ref, works: inViewport };
    },
  ],
  [
    "createIntersection",
    () => {
      const { ref, entry } = createIntersection<HTMLElement>();
      return { ref, works: () => Boolean(entry()) };
    },
  ],
  [
    "createResizeObserver",
    () => {
      const [ref, rect] = createResizeObserver<HTMLElement>();
      return { ref, works: () => rect().width > 0 };
    },
  ],
  [
    "createElementSize",
    () => {
      const { ref, width } = createElementSize<HTMLElement>();
      return { ref, works: () => width() > 0 };
    },
  ],
  [
    "createMutationObserver",
    (on) => {
      const seen: MutationRecord[] = [];
      const ref = createMutationObserver<HTMLElement>((records) => seen.push(...records), {
        attributes: true,
      });
      return {
        ref,
        works: async () => {
          seen.length = 0;
          on().toggleAttribute("data-changed");
          await nextTask();
          return seen.length > 0;
        },
      };
    },
  ],
];

function rendered(view: () => JSX.Element): HTMLElement {
  const host = attached(document.createElement("div"));
  mount(() => onCleanup(runWithOwner(null, () => render(view, host))));
  return host;
}

function first(host: HTMLElement): HTMLElement {
  const element = host.querySelector<HTMLElement>("[data-region]");
  if (!element) throw new Error("no region is on the page");
  return element;
}

function Region(props: { ref: RefSetter<HTMLElement>; children?: JSX.Element }): JSX.Element {
  return (
    <div data-region tabindex="-1" ref={props.ref}>
      <button>inside</button>
      {props.children}
    </div>
  );
}

test.each(hooks)("%s lets go of an element that a Show took away", async (_, create) => {
  const [shown, setShown] = createSignal(true);
  const at: { element?: HTMLElement } = {};
  const watched: { hook?: Watched } = {};
  const host = rendered(() => {
    const hook = create(() => at.element ?? document.body);
    watched.hook = hook;
    return (
      <Show when={shown()}>
        <Region ref={hook.ref} />
      </Show>
    );
  });
  const works = async () => watched.hook?.works();

  at.element = first(host);
  await expect.poll(works, engineWait).toBe(true);
  setShown(false);
  flush();
  expect(await works()).toBe(false);
  setShown(true);
  flush();
  at.element = first(host);
  await expect.poll(works, engineWait).toBe(true);
});

function hoverOn(view: (ref: RefSetter<Element>) => JSX.Element): {
  host: HTMLElement;
  seen: boolean[];
  enter: (id: string) => void;
  leave: (id: string) => void;
} {
  const watched: { hovered?: Accessor<boolean> } = {};
  const host = rendered(() => {
    const { ref, hovered } = createHover();
    watched.hovered = hovered;
    return view(ref);
  });
  const { hovered } = watched;
  if (!hovered) throw new Error("the view did not render");
  const seen = mount(() => watch(hovered));
  seen.length = 0;
  const send = (type: string) => (id: string) => {
    const target = host.querySelector(`#${id}`);
    if (!target) throw new Error(`nothing on the page has the id ${id}`);
    target.dispatchEvent(new MouseEvent(type));
    flush();
  };
  return { host, seen, enter: send("mouseenter"), leave: send("mouseleave") };
}

test("of the rows of a For that share a ref, the hook lets go of the latest when that row goes, and of no row when another goes", () => {
  const [rows, setRows] = createSignal(["a", "b"]);
  const { seen, enter } = hoverOn((ref) => (
    <For each={rows()}>{(id) => <button id={id} ref={ref} />}</For>
  ));

  enter("b");
  expect(seen.splice(0)).toEqual([true]);
  setRows(["b"]);
  flush();
  expect(seen.splice(0)).toEqual([]);
  setRows([]);
  flush();
  expect(seen.splice(0)).toEqual([false]);
  setRows(["c"]);
  flush();
  enter("c");
  expect(seen).toEqual([true]);
});

test("an element that one branch hands to the next stays the hook's, with no change between, until no branch has it", () => {
  const kept = document.createElement("button");
  kept.id = "kept";
  const [branch, setBranch] = createSignal<"first" | "second" | "none">("first");
  const { seen, enter } = hoverOn((ref) => {
    const put = () => {
      applied(() => ref, kept);
      return kept;
    };
    return (
      <Show
        when={branch() === "first"}
        fallback={<Show when={branch() === "second"}>{put()}</Show>}
      >
        {put()}
      </Show>
    );
  });

  enter("kept");
  setBranch("second");
  flush();
  expect(seen.splice(0)).toEqual([true]);
  setBranch("none");
  flush();
  expect(seen).toEqual([false]);
});

test("while an answer that the next branch waits for loads, the hook works on the element the page still shows, then moves to the next", async () => {
  const answer = Promise.withResolvers<string>();
  const [asked, setAsked] = createSignal(false);
  const [rows, setRows] = createSignal(["r1"]);
  const { host, seen, enter, leave } = hoverOn((ref) => {
    const answered = createMemo(() => (asked() ? answer.promise : "none"));
    return (
      <>
        <For each={rows()}>{(id) => <button id={id} ref={ref} />}</For>
        <Loading fallback="loading">
          <Show when={asked()} fallback={<button id="before" ref={ref} />}>
            <button id="after" ref={ref}>
              {answered()}
            </button>
          </Show>
        </Loading>
      </>
    );
  });

  setAsked(true);
  flush();
  enter("before");
  leave("before");
  enter("before");
  expect(seen.splice(0)).toEqual([true, false, true]);

  setRows(["r1", "r2"]);
  flush();
  expect(host.querySelector("#r2")).not.toBeNull();
  expect(seen.splice(0)).toEqual([false]);
  enter("r2");
  expect(seen.splice(0)).toEqual([true]);

  answer.resolve("answered");
  await expect.poll(() => host.querySelector("#after"), engineWait).not.toBeNull();
  await expect.poll(() => seen.splice(0), engineWait).toEqual([false]);
  enter("after");
  expect(seen).toEqual([true]);
});

test("a branch that is given up while it waits leaves the hook on the element the page still shows", () => {
  const [asked, setAsked] = createSignal(false);
  const { host, seen, enter } = hoverOn((ref) => {
    const answered = createMemo(() => (asked() ? new Promise<string>(() => undefined) : "none"));
    return (
      <Loading fallback="loading">
        <Show when={asked()} fallback={<button id="before" ref={ref} />}>
          <button id="after" ref={ref}>
            {answered()}
          </button>
        </Show>
      </Loading>
    );
  });

  enter("before");
  setAsked(true);
  flush();
  setAsked(false);
  flush();
  expect(host.querySelector("#before")).not.toBeNull();
  if (!seen.at(-1)) enter("before");
  expect(seen.at(-1)).toBe(true);
});

test("a trap that a Show took away leaves Tab to the trap around it", async () => {
  const [shown, setShown] = createSignal(true);
  attached(document.createElement("button"));
  const host = rendered(() => {
    const [outer, inner] = [createFocusTrap(), createFocusTrap()];
    return (
      <Region ref={outer}>
        <Show when={shown()}>
          <Region ref={inner} />
        </Show>
      </Region>
    );
  });

  await nextTask();
  setShown(false);
  flush();
  const outermost = host.querySelector("button");
  outermost?.focus();
  const pressed = record(document, "keydown");
  await tab();
  await witnessed(pressed, (events) => events.length > 0, "the Tab key reaching the page");
  await nextTask();
  expect(document.activeElement).toBe(outermost);
});

test("a hook works on an element that arrives later before the code of its branch runs, as when that code focuses a field", async () => {
  const [shown, setShown] = createSignal(false);
  const calls: string[] = [];
  function Field(): JSX.Element {
    const field = document.createElement("input");
    onSettled(() => field.focus());
    return field;
  }
  rendered(() => {
    const { ref } = createFocusWithin<HTMLElement>({ onFocus: () => calls.push("onFocus") });
    return (
      <Show when={shown()}>
        <div ref={ref}>
          <Field />
        </div>
      </Show>
    );
  });

  setShown(true);
  flush();
  expect(calls).toEqual(["onFocus"]);
});

test("of two callbacks of a drag that throw as its element goes, the Errored around the hook gets the first error and the window the second", async () => {
  const [shown, setShown] = createSignal(true);
  function Dial(): JSX.Element {
    const { ref } = createRadialMove<HTMLElement>(() => undefined, {
      onChangeEnd: () => {
        throw new Error("onChangeEnd failed");
      },
      onScrubEnd: () => {
        throw new Error("onScrubEnd failed");
      },
    });
    return (
      <Show when={shown()}>
        <p ref={ref}>dial</p>
      </Show>
    );
  }
  const host = rendered(() => (
    <Errored fallback={(error) => String(error())}>
      <Dial />
    </Errored>
  ));

  const dial = host.querySelector("p");
  expect(dial).not.toBeNull();
  const errors = await errorsOnTheWindow(() => {
    if (dial) mouse(dial, "mousedown", [1, 1]);
    setShown(false);
    flush();
  });
  expect({ page: host.textContent, errors }).toEqual({
    page: "Error: onChangeEnd failed",
    errors: ["Error: onScrubEnd failed"],
  });
});

test.each([
  ["at once", true],
  ["later", false],
])(
  "an error that a hook throws on an element that comes %s reaches the Errored around the hook, and the page beside it goes on",
  { tags: ["rule:nothing-packages-primitives"] },
  (_, atOnce) => {
    const [shown, setShown] = createSignal(atOnce);
    const [beside, setBeside] = createSignal("beside");
    function Broken(): JSX.Element {
      const ref = createMutationObserver(() => undefined, {});
      return (
        <Show when={shown()}>
          <p ref={ref}>observed</p>
        </Show>
      );
    }
    const host = rendered(() => (
      <>
        <Errored fallback="caught">
          <Broken />
        </Errored>
        <i>{beside()}</i>
      </>
    ));

    setShown(true);
    flush();
    setBeside(" and still beside");
    flush();
    expect(host.textContent).toBe("caught and still beside");
  },
);

test("focus that a Show takes away with its region calls onBlur once, which reads and writes signals, and the region that comes next is heard", async () => {
  const [region, setRegion] = createSignal<string | undefined>("first");
  const [left, setLeft] = createSignal(0);
  const calls: string[] = [];
  const watched: { focused?: Accessor<boolean> } = {};
  const host = rendered(() => {
    const { ref, focused } = createFocusWithin<HTMLElement>({
      onFocus: () => calls.push("onFocus"),
      onBlur: () => {
        calls.push("onBlur");
        setLeft(left() + 1);
      },
    });
    watched.focused = focused;
    return (
      <Show when={region()} keyed>
        {(name) => <Region ref={ref}>{name}</Region>}
      </Show>
    );
  });
  const focus = async () => {
    first(host).focus();
    await nextTask();
    flush();
    calls.length = 0;
  };

  await focus();
  setRegion(undefined);
  flush();
  await nextTask();
  flush();
  expect(calls).toEqual(["onBlur"]);
  expect([left(), watched.focused?.()]).toEqual([1, false]);

  setRegion("second");
  flush();
  await focus();
  setRegion("third");
  flush();
  await nextTask();
  expect(calls).toEqual(["onBlur"]);
  first(host).focus();
  expect(calls).toEqual(["onBlur", "onFocus"]);
});

test("a region that goes together with the owner of createFocusWithin calls nothing", async () => {
  const [shown, setShown] = createSignal(true);
  const calls: string[] = [];
  function Owner(): JSX.Element {
    const { ref } = createFocusWithin<HTMLElement>({ onBlur: () => calls.push("onBlur") });
    return <Region ref={ref} />;
  }
  const host = rendered(() => (
    <Show when={shown()}>
      <Owner />
    </Show>
  ));

  first(host).focus();
  await nextTask();
  setShown(false);
  flush();
  await nextTask();
  expect(calls).toEqual([]);
});

test("an onBlur that throws as its region goes reaches the Errored around the hook, which recovers on the region that took its place", async () => {
  const [region, setRegion] = createSignal("first");
  const calls: string[] = [];
  const caught: { reset?: () => void } = {};
  function Owner(): JSX.Element {
    const { ref } = createFocusWithin<HTMLElement>({
      onFocus: () => calls.push("onFocus"),
      onBlur: () => {
        throw new Error("onBlur failed");
      },
    });
    return (
      <Show when={region()} keyed>
        {(name) => <Region ref={ref}>{name}</Region>}
      </Show>
    );
  }
  const host = rendered(() => (
    <Errored
      fallback={(error, reset) => {
        caught.reset = reset;
        return String(error());
      }}
    >
      <Owner />
    </Errored>
  ));

  first(host).focus();
  await nextTask();
  setRegion("second");
  flush();
  expect(host.textContent).toBe("Error: onBlur failed");
  caught.reset?.();
  flush();
  expect(host.textContent).toBe("insidesecond");
  calls.length = 0;
  first(host).focus();
  expect(calls).toEqual(["onFocus"]);
});

test.each([
  ["at once", true],
  ["later", false],
])(
  "the reset of an Errored that caught an error on an element that comes %s attaches again, and catches again while the cause is there",
  async (_, atOnce) => {
    const [shown, setShown] = createSignal(atOnce);
    const seen: MutationRecord[] = [];
    const [init, setInit] = createSignal<MutationObserverInit>({});
    const caught: { reset?: () => void } = {};
    function Broken(): JSX.Element {
      const ref = createMutationObserver((records) => seen.push(...records), init);
      return (
        <Show when={shown()}>
          <p ref={ref}>observed</p>
        </Show>
      );
    }
    const host = rendered(() => (
      <Errored
        fallback={(_error, reset) => {
          caught.reset = reset;
          return "caught";
        }}
      >
        <Broken />
      </Errored>
    ));
    const reset = () => {
      caught.reset?.();
      flush();
      return host.textContent;
    };

    setShown(true);
    flush();
    expect(host.textContent).toBe("caught");
    expect(reset()).toBe("caught");
    setInit({ attributes: true });
    expect(reset()).toBe("observed");
    host.querySelector("p")?.toggleAttribute("data-changed");
    await nextTask();
    expect(seen.length).toBe(1);
  },
);

test("an Errored that recovered catches the next element that fails too", () => {
  const [region, setRegion] = createSignal("first");
  const caught: { reset?: () => void } = {};
  function Owner(): JSX.Element {
    const ref = createElementAttachment<HTMLElement, true>(
      (element) => {
        if (element.textContent.startsWith("broken")) throw new Error(element.textContent);
        return () => undefined;
      },
      () => true,
    );
    return (
      <Show when={region()} keyed>
        {(name) => <p ref={ref}>{name}</p>}
      </Show>
    );
  }
  const host = rendered(() => (
    <Errored
      fallback={(error, reset) => {
        caught.reset = reset;
        return String(error());
      }}
    >
      <Owner />
    </Errored>
  ));
  const shownAfter = (name: string) => {
    setRegion(name);
    flush();
    return host.textContent;
  };

  expect(shownAfter("broken once")).toBe("Error: broken once");
  setRegion("second");
  caught.reset?.();
  flush();
  expect(host.textContent).toBe("second");
  expect(shownAfter("broken again")).toBe("Error: broken again");
});

test("when the detach of an element and the attach of the next both throw, the Errored gets the first, then the second after its reset, and recovers when the config changes", () => {
  const [region, setRegion] = createSignal("first");
  const [config, setConfig] = createSignal("broken");
  const attachedTo: string[] = [];
  const caught: { reset?: () => void } = {};
  function Owner(): JSX.Element {
    const ref = createElementAttachment<HTMLElement, string>((element, current) => {
      const name = element.textContent;
      if (name === "second" && current === "broken") throw new Error("attach failed");
      attachedTo.push(`${name} ${current}`);
      return () => {
        if (name === "first") throw new Error("detach failed");
      };
    }, config);
    return (
      <Show when={region()} keyed>
        {(name) => <p ref={ref}>{name}</p>}
      </Show>
    );
  }
  const host = rendered(() => (
    <Errored
      fallback={(error, reset) => {
        caught.reset = reset;
        return <>{String(error())}</>;
      }}
    >
      <Owner />
    </Errored>
  ));

  setRegion("second");
  flush();
  expect(host.textContent).toBe("Error: detach failed");
  caught.reset?.();
  flush();
  expect(host.textContent).toBe("Error: attach failed");
  setConfig("fixed");
  flush();
  expect(host.textContent).toBe("second");
  expect(attachedTo).toEqual(["first broken", "second fixed"]);
});

test("when the config changes and one detach throws, createEachElementAttachment detaches from the other elements too, and the reset of the Errored attaches to each once", () => {
  const [config, setConfig] = createSignal("old");
  const calls: string[] = [];
  const caught: { reset?: () => void } = {};
  function Owner(): JSX.Element {
    const ref = createEachElementAttachment<HTMLElement, string>((element, current) => {
      const name = `${element.textContent} ${current}`;
      calls.push(`+${name}`);
      return () => {
        calls.push(`-${name}`);
        if (name === "first old") throw new Error("detach failed");
      };
    }, config);
    return (
      <>
        <p ref={ref}>first</p>
        <p ref={ref}>second</p>
      </>
    );
  }
  const host = rendered(() => (
    <Errored
      fallback={(error, reset) => {
        caught.reset = reset;
        return <>{String(error())}</>;
      }}
    >
      <Owner />
    </Errored>
  ));

  setConfig("new");
  flush();
  expect(host.textContent).toBe("Error: detach failed");
  expect(calls).toEqual(["+first old", "+second old", "-first old", "-second old"]);
  caught.reset?.();
  flush();
  expect(host.textContent).toBe("firstsecond");
  expect(calls.slice(4)).toEqual(["+first new", "+second new"]);
});

test("a floating window that takes the place of another keeps the edge that only its own styles give", async () => {
  const own = { position: "fixed", margin: "0", top: "70px" } as const;
  const [region, setRegion] = createSignal("first");
  function Owner(): JSX.Element {
    const floating = createFloatingWindow({ initialPosition: { left: 10 } });
    onSettled(() => {
      floating.setPosition({ left: 50, top: 200 });
    });
    return (
      <Show when={region()} keyed>
        {(name) => (
          <p ref={floating.ref} data-region style={{ ...own, ...floating.style() }}>
            {name}
          </p>
        )}
      </Show>
    );
  }
  const host = rendered(() => <Owner />);
  const place = () => {
    flush();
    const { left, top } = first(host).getBoundingClientRect();
    return [left, top];
  };
  expect(place()).toEqual([50, 200]);

  setRegion("second");
  flush();
  await nextTask();
  expect(place()).toEqual([10, 70]);
});
