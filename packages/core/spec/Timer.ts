import { expect } from "vite-plus/test";
import { exportedFunction, fixture, unbuilt } from "#/spec/fixtures.ts";
import type {
  ComponentName,
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";
import { onAHeldClock } from "#/spec/timer-clock.ts";

const reference = {
  props: [
    "controller",
    "startMs",
    "targetMs",
    "countdown",
    "interval",
    "autoStart",
    "onTick",
    "onComplete",
    "format",
    "action",
    "type",
    "pad",
  ],
  parts: ["root", "value"],
  variables: [],
  exports: [
    "TimerSegment",
    "TimerSeparator",
    "TimerControl",
    "Timer.Segment",
    "Timer.Separator",
    "Timer.Control",
    "Timer.parse",
  ],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const segment = { of: "Timer.Segment", part: "root" } as const;
const separator = { of: "Timer.Separator", part: "root" } as const;
const control = { of: "Timer.Control", part: "root" } as const;

const actions = ["start", "pause", "resume", "reset", "restart"] as const;

const minute = 60_000;

const withControls = (props: Props): Fixture =>
  unbuilt("Timer", props, [
    fixture("Timer.Segment", { type: "seconds" }),
    ...actions.map((action) => fixture("Timer.Control", { action }, action)),
  ]);

const settledBy =
  ({ update }: Pick<Rendered, "update">) =>
  () =>
    update({});

const pressing =
  ({ all }: Rendered, after: (milliseconds: number) => void) =>
  (action: (typeof actions)[number]) => {
    all(control)[actions.indexOf(action)]?.click();
    after(0);
  };

const heard: string[] = [];

const hearsTheTime = (value: { readonly minutes: number; readonly seconds: number }) =>
  void heard.push(`${value.minutes}:${value.seconds}`);

type Started = {
  readonly after: (milliseconds: number) => void;
  readonly shown: () => string | null | undefined;
};

const started =
  (props: Props, check: (timer: Started) => void) =>
  ({ beside, container, update }: Rendered) =>
    onAHeldClock(settledBy({ update }), (after) => {
      heard.length = 0;
      const { unmount } = beside(unbuilt("Timer", { autoStart: true, ...props }));
      const shown = () => container.ownerDocument.querySelector('[role="timer"]')?.textContent;
      check({ after, shown });
      unmount();
    });

const everyUnit = unbuilt(
  "Timer",
  { startMs: 86_400_000 + 2 * 3_600_000 + 3 * minute + 4005 },
  (["days", "hours", "minutes", "seconds", "milliseconds"] as const).map((type) =>
    fixture("Timer.Segment", { type }),
  ),
);

const entries: readonly Entry[] = [
  {
    id: "Timer.readout.format",
    says: "it shows its time as hours, minutes and seconds, and in the format it is given",
    about: "prop format",
    fixture: unbuilt("Timer", { startMs: 2 * 86_400_000 + 3 * 3_600_000 + 4 * minute + 5046 }),
    assert: ({ root, at, update }) => {
      expect(at({ part: "value" }).textContent, "at first").toBe("03:04:05");
      update({ format: "D HH:mm:ss.SS" });
      expect(root.textContent, "a format of its own").toBe("2 03:04:05.04");
    },
    status: "holds",
  },
  {
    id: "Timer.aria.role",
    says: "the root is a timer that is not read out at each tick, unless aria-live says so, and it has no accessibility violations",
    about: "every part",
    fixture: unbuilt("Timer", {}),
    assert: async ({ root, update, axe }) => {
      expect(root.getAttribute("role"), "role").toBe("timer");
      expect(root.getAttribute("aria-live"), "aria-live").toBe("off");
      expect(await axe(), "axe").toEqual([]);
      update({ "aria-live": "polite" });
      expect(root.getAttribute("aria-live"), "the given aria-live").toBe("polite");
    },
    status: "holds",
  },
  {
    id: "Timer.count.up",
    says: "with autoStart it counts up from startMs by itself",
    about: "prop autoStart",
    fixture: fixture("Box", {}),
    assert: started({ startMs: 58_000 }, ({ after, shown }) => {
      after(3000);
      expect(shown()).toBe("00:01:01");
    }),
    status: "holds",
  },
  {
    id: "Timer.count.down",
    says: "with countdown it counts down from startMs, and stops at 0",
    about: "prop countdown",
    fixture: fixture("Box", {}),
    assert: started({ countdown: true, startMs: 3000 }, ({ after, shown }) => {
      after(1000);
      expect(shown(), "after 1 s").toBe("00:00:02");
      after(5000);
      expect(shown(), "at its end").toBe("00:00:00");
    }),
    status: "holds",
  },
  {
    id: "Timer.count.target",
    says: "it stops at targetMs",
    about: "prop targetMs",
    fixture: fixture("Box", {}),
    assert: started({ startMs: 58_000, targetMs: minute }, ({ after, shown }) => {
      after(6000);
      expect(shown()).toBe("00:01:00");
    }),
    status: "holds",
  },
  {
    id: "Timer.count.by-interval",
    says: "interval sets the time between two ticks",
    about: "prop interval",
    fixture: fixture("Box", {}),
    assert: started({ interval: 250, format: "s.SSS" }, ({ after, shown }) => {
      after(700);
      expect(shown()).toBe("0.500");
    }),
    status: "holds",
  },
  {
    id: "Timer.callbacks.on-tick",
    says: "onTick hears the time it shows at each tick",
    about: "prop onTick",
    fixture: fixture("Box", {}),
    assert: started({ startMs: 58_000, onTick: hearsTheTime }, ({ after }) => {
      after(2000);
      expect(heard).toEqual(["0:59", "1:0"]);
    }),
    status: "holds",
  },
  {
    id: "Timer.callbacks.on-complete",
    says: "onComplete is called once as it reaches targetMs, after onTick",
    about: "prop onComplete",
    fixture: fixture("Box", {}),
    assert: started(
      {
        startMs: 58_000,
        targetMs: 59_000,
        onTick: hearsTheTime,
        onComplete: () => void heard.push("complete"),
      },
      ({ after }) => {
        after(5000);
        expect(heard).toEqual(["0:59", "complete"]);
      },
    ),
    status: "holds",
  },
  {
    id: "Timer.control.actions",
    says: "each Timer.Control calls the command its action names, and names it in data-action",
    about: "prop action",
    fixture: withControls({ countdown: true, startMs: 9000 }),
    assert: (rendered) =>
      onAHeldClock(settledBy(rendered), (after) => {
        const press = pressing(rendered, after);
        const shown = () => rendered.at(segment).textContent;
        expect(
          rendered.all(control).map((each) => each.dataset.action),
          "data-action",
        ).toEqual(actions);
        press("start");
        after(2000);
        expect(shown(), "started").toBe("07");
        press("pause");
        after(2000);
        expect(shown(), "paused").toBe("07");
        press("resume");
        after(1000);
        expect(shown(), "resumed").toBe("06");
        press("restart");
        expect(shown(), "restarted").toBe("09");
        after(1000);
        expect(shown(), "running after the restart").toBe("08");
        press("reset");
        after(2000);
        expect(shown(), "reset").toBe("09");
      }),
    status: "holds",
  },
  {
    id: "Timer.control.button",
    says: "Timer.Control is a button that submits no form, calls onClick after its action, and does nothing while it is disabled",
    about: "export TimerControl",
    fixture: unbuilt("Timer", { startMs: 5000 }, [
      fixture(
        "Timer.Control",
        { action: "start", onClick: () => void heard.push("clicked") },
        "Start",
      ),
    ]),
    assert: ({ at, update }) => {
      heard.length = 0;
      expect(at(control).localName, "its element").toBe("button");
      expect(at(control).getAttribute("type"), "its type").toBe("button");
      update({ targetMs: 5000, onComplete: () => void heard.push("completed") });
      at(control).click();
      expect(heard, "the action, then onClick").toEqual(["completed", "clicked"]);
      update({ disabled: true }, 1);
      at(control).click();
      expect(heard, "disabled").toHaveLength(2);
    },
    status: "holds",
  },
  {
    id: "Timer.segment.type",
    says: "Timer.Segment shows the unit of its type, with two digits, and three for milliseconds",
    about: "prop type",
    fixture: everyUnit,
    assert: ({ all }) => {
      expect(all(segment).map((each) => each.textContent)).toEqual(["01", "02", "03", "04", "005"]);
    },
    status: "holds",
  },
  {
    id: "Timer.segment.pad",
    says: "Timer.Segment shows at least as many digits as pad says",
    about: "prop pad",
    fixture: everyUnit,
    assert: ({ all, update }) => {
      update({ pad: 1 }, 1);
      update({ pad: 4 }, 5);
      expect(all(segment)[0]?.textContent, "pad 1").toBe("1");
      expect(all(segment)[4]?.textContent, "pad 4").toBe("0005");
    },
    status: "holds",
  },
  {
    id: "Timer.segment.names-its-unit",
    says: "Timer.Segment names its unit in data-segment",
    about: "export TimerSegment",
    fixture: everyUnit,
    assert: ({ all }) => {
      expect(all(segment)[1]?.dataset.segment).toBe("hours");
    },
    status: "holds",
  },
  {
    id: "Timer.separator.hidden",
    says: "Timer.Separator shows a colon or its children, and assistive technology does not read it",
    about: "export TimerSeparator",
    fixture: unbuilt("Timer", {}, [
      fixture("Timer.Separator", {}),
      fixture("Timer.Separator", {}, "h"),
    ]),
    assert: ({ all }) => {
      expect(
        all(separator).map((each) => [each.textContent, each.getAttribute("aria-hidden")]),
      ).toEqual([
        [":", "true"],
        ["h", "true"],
      ]);
    },
    status: "holds",
  },
  {
    id: "Timer.children.readout",
    says: "children take the place of the readout, and null gives it back",
    about: "part value",
    fixture: unbuilt("Timer", {}),
    assert: ({ root, update }) => {
      update({ children: "Soon" });
      expect(root.textContent, "children").toBe("Soon");
      update({ children: null });
      expect(root.textContent, "null").toBe("00:00:00");
    },
    status: "holds",
  },
  {
    id: "Timer.options.new-start",
    says: "another startMs or countdown puts it back to startMs and stops it",
    about: "prop startMs",
    fixture: withControls({ startMs: 5000 }),
    assert: (rendered) =>
      onAHeldClock(settledBy(rendered), (after) => {
        const shown = () => rendered.at(segment).textContent;
        pressing(rendered, after)("start");
        after(2000);
        rendered.update({ startMs: 9000 });
        after(2000);
        expect(shown(), "another startMs").toBe("09");
        pressing(rendered, after)("start");
        after(2000);
        rendered.update({ countdown: true });
        after(2000);
        expect(shown(), "another direction").toBe("09");
      }),
    status: "holds",
  },
  {
    id: "Timer.controller.given",
    says: "with a controller it shows and drives that timer and reads none of its own options, and without it again it goes back to its own",
    about: "prop controller",
    fixture: withControls({ startMs: 4000 }),
    assert: (rendered) =>
      onAHeldClock(settledBy(rendered), (after) => {
        const createTimer = exportedFunction(rendered.exports, "createTimer");
        const controller = rendered.inside(() => createTimer({ countdown: true, startMs: 9000 }));
        const shown = () => rendered.at(segment).textContent;
        rendered.update({ controller });
        expect(shown(), "its time").toBe("09");
        pressing(rendered, after)("start");
        after(2000);
        expect(shown(), "driven").toBe("07");
        rendered.update({ startMs: 1000 });
        expect(shown(), "its own startMs").toBe("07");
        rendered.update({ controller: undefined });
        expect(shown(), "its own timer").toBe("01");
        rendered.update({ onTick: hearsTheTime, startMs: 4000 });
        pressing(rendered, after)("start");
        after(2000);
        rendered.update({ controller: null });
        expect(shown(), "its own timer, with no controller still").toBe("06");
        rendered.update({ controller });
        heard.length = 0;
        after(2000);
        expect(heard, "its own ticks, which nobody sees").toEqual([]);
        rendered.update({ startMs: 0, controller: undefined });
        pressing(rendered, after)("start");
        rendered.update({ controller });
        after(2000);
        rendered.update({ controller: undefined });
        after(2000);
        expect(shown(), "its own timer, which stopped").toBe("00");
      }),
    status: "holds",
  },
  {
    id: "Timer.statics.parse",
    says: "Timer.parse is parseDuration",
    about: "export Timer.parse",
    fixture: unbuilt("Timer", {}),
    assert: ({ exports }) => {
      expect(Reflect.get(Object(exports.Timer), "parse")).toBe(exports.parseDuration);
    },
    status: "holds",
  },
];

const statuses = {
  ...layoutStatuses,
  "static classes": "holds",
  renderRoot: undefined,
} as const;

const memberReference = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const memberStatuses = {
  ...statuses,
  vars: undefined,
  "static varsResolver": undefined,
} as const;

const memberProps = {
  TimerSegment: { type: "seconds" },
  TimerSeparator: {},
  TimerControl: { action: "start", children: "Start" },
} as const satisfies Partial<Record<ComponentName, Props>>;

type Member = keyof typeof memberProps;

const members = Object.keys(memberProps) as Member[];

const parted = (root: Props, given: Readonly<Partial<Record<Member, Props>>> = {}): Fixture =>
  unbuilt(
    "Timer",
    root,
    members.map((name) => unbuilt(name, { ...memberProps[name], ...given[name] })),
  );

type ShortName<Name> = Name extends `Timer${infer Short}` ? Short : never;

const shortName = <Name extends Member>(name: Name) =>
  name.slice("Timer".length) as ShortName<Name>;
const partOf = (name: Member) => shortName(name).toLowerCase();

const whole = memberSuite({
  component: "Timer",
  id: (area) => `Timer.${area}` as ContractId,
  reference,
  fixture: (props) => unbuilt("Timer", props),
  statuses: memberStatuses,
}).filter(({ id }) => id !== "Timer.statics.classes");

const wholeStatics: MemberEntry = {
  id: "Timer.statics.classes",
  says: "Timer: Timer.classes maps every part, the ones of its members too, to their stable classes",
  about: "every part",
  fixture: parted({}),
  assert: ({ exports, classOf }) => {
    expect(Reflect.get(Object(exports.Timer), "classes"), "static classes").toEqual(
      Object.fromEntries(
        ["root", "value", ...members.map(partOf)].map((part) => [
          part,
          classOf({ of: "Timer", part }),
        ]),
      ),
    );
  },
  status: "holds",
};

const membersCarry: MemberEntry = {
  id: "Timer.members.styles-api",
  says: "Timer: classes and styles reach its segments, separators and controls by name, and unstyled takes their look off",
  about: "every part",
  fixture: parted({
    classes: { segment: "a-segment", separator: "a-separator", control: "a-control" },
    styles: { segment: { opacity: "0.3" } },
  }),
  assert: ({ at, update }) => {
    for (const name of members) {
      const part = partOf(name);
      expect(at({ of: name, part: "root" }).classList.contains(`a-${part}`), part).toBe(true);
    }
    const looked = getComputedStyle(at({ of: "TimerSegment", part: "root" }));
    expect(looked.opacity, "styles.segment").toBe("0.3");
    expect(looked.fontWeight, "its look").toBe("700");
    update({ unstyled: true });
    expect(looked.fontWeight, "unstyled").toBe("400");
  },
  status: "holds",
};

const memberSuites = members.flatMap((name): Entry[] => {
  const part = partOf(name);
  return [
    ...memberSuite({
      component: name,
      id: (area) => `Timer.${part}-${area}` as ContractId,
      reference: memberReference,
      fixture: (props) => parted({}, { [name]: props }),
      statuses: memberStatuses,
    }).map((entry) => onMember(name, members, entry)),
    {
      ...outsideItsRoot(
        name,
        `Timer.${shortName(name)}`,
        "Timer",
        `Timer.${part}-context.outside` as ContractId,
      ),
      about: `export Timer.${shortName(name)}`,
    },
  ];
});

export const timerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [...entries, ...whole, wholeStatics, membersCarry, ...memberSuites],
};
