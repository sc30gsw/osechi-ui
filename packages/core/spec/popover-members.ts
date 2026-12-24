import { expect } from "vite-plus/test";
import { fixture, unbuilt } from "#/spec/fixtures.ts";
import type {
  Address,
  ComponentName,
  ContractId,
  Fixture,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { opened, popover, type PopoverEntry, soon } from "#/spec/popover-reference.ts";
import { expectStyleProps, layoutStatuses, stylePropCases } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite } from "#/spec/system-props.ts";

const name = "PopoverDropdown";
const place = 3;

const aPart = {
  props: [],
  parts: ["root", "arrow"],
  variables: [],
  exports: [],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

const statuses = {
  ...layoutStatuses,
  "static classes": "holds",
  "mod over the component's data attributes": undefined,
  renderRoot: undefined,
  vars: undefined,
  "static varsResolver": undefined,
} as const;

const idOf = (area: string) => `Popover.dropdown-${area}` as ContractId;

const dropdown = (props: Props): Fixture => opened({ withArrow: true }, { ofDropdown: props });

function onTheDropdown({ withProps, ...shown }: Fixture): Fixture {
  if (withProps === undefined || typeof shown.children !== "object") return shown;
  return {
    ...shown,
    children: shown.children.map((child) =>
      child.component === name ? { ...child, withProps } : child,
    ),
  };
}

function seenFrom(rendered: Rendered): Rendered {
  const here = (address: Address): Address => ({ ...address, of: address.of ?? name });
  return {
    ...rendered,
    root: rendered.at({ of: name, part: "root" }),
    update: (props) => rendered.update(props, place),
    at: (address) => rendered.at(here(address)),
    all: (address) => rendered.all(here(address)),
    classOf: (address) => rendered.classOf(here(address)),
    parts: (of = name) => rendered.parts(of),
  };
}

const position: MemberEntry = {
  id: idOf("style-props.position"),
  says: "PopoverDropdown: the style props flex and display each change their properties on the root, which take back their values when the prop is taken away",
  about: "every part",
  fixture: dropdown({}),
  assert: (rendered) =>
    expectStyleProps(
      rendered,
      stylePropCases.filter(([prop]) => prop === "flex" || prop === "display"),
    ),
  status: "holds",
};

const placedByPopover = new Set([position.id, idOf("style-props.margins")]);

const system = memberSuite({
  component: name,
  id: idOf,
  reference: aPart,
  fixture: dropdown,
  statuses,
}).filter(({ id }) => !placedByPopover.has(id));

function thrownOutside(member: ComponentName, id: ContractId, says: string): PopoverEntry {
  return {
    id,
    says,
    about: "every part",
    fixture: fixture("Box", {}),
    assert: ({ exports, update }) => {
      let message = "nothing thrown";
      update({
        children: () => {
          try {
            return Reflect.apply(Object(exports[member]), undefined, [{}]);
          } catch (error) {
            message = String(error);
            return null;
          }
        },
      });
      expect(message).toBe(
        `Error: Popover.${member.slice("Popover".length)} must be rendered inside Popover.`,
      );
    },
    status: "holds",
  };
}

const pressed: string[] = [];

type TargetProps = Readonly<Record<string, unknown>> & { readonly ref: readonly unknown[] };

function ownTarget(given: TargetProps): HTMLElement {
  const button = document.createElement("button");
  button.textContent = "Own";
  button.setAttribute("aria-haspopup", String(given["aria-haspopup"]));
  button.addEventListener("click", (event) => {
    Reflect.apply(Object(given["onClick"]), button, [event]);
  });
  for (const ref of [given.ref].flat()) Reflect.apply(Object(ref), undefined, [button]);
  return button;
}

const refusal = "Popover.Target takes one element";

const targets: readonly PopoverEntry[] = [
  {
    id: "Popover.target.element",
    says: "Popover.Target adds its ARIA attributes and the press that toggles to the element written in it, and no element of its own",
    about: "export PopoverTarget",
    fixture: popover(),
    assert: async ({ root, all }) => {
      expect(root.textContent).toBe("Open");
      expect(root.getAttribute("aria-haspopup")).toBe("dialog");
      expect(root.getAttribute("aria-expanded")).toBe("false");
      root.click();
      await soon(() => expect(root.getAttribute("aria-expanded"), "after a press").toBe("true"));
      expect(all({ of: "PopoverDropdown", part: "root" })).toHaveLength(1);
    },
    status: "holds",
  },
  {
    id: "Popover.target.function",
    says: "Popover.Target given a function gives it the props and renders the element it returns, which toggles",
    about: "export PopoverTarget",
    decision: "Q531",
    fixture: unbuilt("Popover", { withinPortal: false }, [
      unbuilt("PopoverTarget", { children: ownTarget }),
      unbuilt("PopoverDropdown", {}, "Content"),
    ]),
    assert: async ({ root, all }) => {
      expect(root.textContent).toBe("Own");
      expect(root.getAttribute("aria-haspopup")).toBe("dialog");
      root.click();
      await soon(() => expect(all({ of: "PopoverDropdown", part: "root" })).toHaveLength(1));
    },
    status: "holds",
  },
  {
    id: "Popover.target.handler",
    says: "an onClick of the element's own is called as the press toggles the Popover",
    about: "export PopoverTarget",
    fixture: unbuilt("Popover", { withinPortal: false }, [
      unbuilt("PopoverTarget", {}, [
        unbuilt("Box", { component: "button", onClick: () => void pressed.push("own") }, "Open"),
      ]),
      unbuilt("PopoverDropdown", {}, "Content"),
    ]),
    assert: async ({ root }) => {
      pressed.length = 0;
      root.click();
      expect(pressed).toEqual(["own"]);
      await soon(() => expect(root.getAttribute("aria-expanded")).toBe("true"));
    },
    status: "holds",
  },
  {
    id: "Popover.target.many",
    says: "Popover.Target refuses text, a number, two elements and nothing, and says what it takes",
    about: "export PopoverTarget",
    fixture: fixture("Box", {}, [fixture("Box", {}, "Inside")]),
    assert: ({ exports, inside }) => {
      const pair = () =>
        ["a", "b"].map((text) => Object.assign(document.createElement("b"), { text }));
      const thrown = ["text", 7, pair(), null].map((children) => {
        try {
          return inside(() => {
            const shown = Reflect.apply(Object(exports["Popover"]), undefined, [
              {
                get children() {
                  return Reflect.apply(Object(exports["PopoverTarget"]), undefined, [{ children }]);
                },
              },
            ]);
            return String(readThrough(shown));
          });
        } catch (error) {
          return String(error);
        }
      });
      for (const message of thrown) expect(message).toContain(refusal);
    },
    status: "holds",
  },
  thrownOutside(
    "PopoverTarget",
    "Popover.target.context",
    "PopoverTarget: outside a Popover it throws an error that names both",
  ),
  {
    id: "Popover.target.popup-type",
    says: "popupType is the target's aria-haspopup, dialog unless given",
    about: "export PopoverTarget",
    fixture: popover(),
    assert: ({ root, update }) => {
      expect(root.getAttribute("aria-haspopup")).toBe("dialog");
      update({ popupType: "listbox" }, 1);
      expect(root.getAttribute("aria-haspopup")).toBe("listbox");
    },
    status: "holds",
  },
  {
    id: "Popover.target.others",
    says: "a class and an attribute given to Popover.Target land on the element beside its own",
    about: "export PopoverTarget",
    fixture: popover({}, { ofTarget: { class: "given", "data-given": "yes" } }),
    assert: ({ root, classOf }) => {
      expect(root.classList).toContain("given");
      expect(root.classList).toContain(classOf({ of: "Box", part: "root" }));
      expect(root.dataset.given).toBe("yes");
      expect(root.getAttribute("type")).toBe("button");
    },
    status: "holds",
  },
  {
    id: "Popover.target.statics",
    says: "PopoverTarget.extend gives back the entry it is given, and PopoverTarget.withProps gives a component whose unset props are the ones it fixes",
    about: "export PopoverTarget",
    fixture: popover({}, { targetFixed: { popupType: "menu" } }),
    assert: ({ root, exports }) => {
      const entry = { defaultProps: {} };
      const { extend } = Object(exports["PopoverTarget"]);
      expect(Reflect.apply(extend, undefined, [entry])).toBe(entry);
      expect(root.getAttribute("aria-haspopup")).toBe("menu");
    },
    status: "holds",
  },
];

function readThrough(shown: unknown): unknown {
  if (typeof shown === "function") return readThrough(shown());
  if (Array.isArray(shown)) return shown.map(readThrough);
  return shown;
}

const own: readonly PopoverEntry[] = [
  {
    id: "Popover.dropdown.position-attribute",
    says: "data-position on Popover.Dropdown names where it is",
    about: "export PopoverDropdown",
    fixture: opened({ position: "right-start" }),
    assert: ({ at }) => {
      expect(at({ of: name, part: "root" }).dataset.position).toBe("right-start");
    },
    status: "holds",
  },
  {
    id: "Popover.dropdown.content",
    says: "Popover.Dropdown holds its content and the arrow",
    about: "export PopoverDropdown",
    fixture: opened({ withArrow: true }),
    assert: ({ at }) => {
      const root = at({ of: name, part: "root" });
      expect(root.textContent).toBe("Content");
      expect(at({ of: name, part: "arrow" }).parentElement).toBe(root);
    },
    status: "holds",
  },
];

export const popoverMembers: readonly PopoverEntry[] = [
  ...[...system, position].map((entry): PopoverEntry => ({
    ...entry,
    fixture: onTheDropdown(entry.fixture),
    assert: (rendered) => entry.assert(seenFrom(rendered)),
  })),
  thrownOutside(
    name,
    "Popover.dropdown-context.outside",
    "PopoverDropdown: outside a Popover it throws an error that names both",
  ),
  ...own,
  ...targets,
];
