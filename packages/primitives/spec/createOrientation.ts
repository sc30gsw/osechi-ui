import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { nextTask } from "#/spec/scroll.ts";
import { readOnTheServer } from "#/spec/server.ts";

type Held = { angle: number; type: OrientationType };

function fakeOrientation(
  { replaced }: Pick<PrimitiveBrowserEnv, "replaced">,
  initial: Held,
): { turns: (to: Held) => Promise<void>; restore: () => void } {
  const orientation = Object.assign(new EventTarget(), initial);
  const restore = replaced(screen, "orientation", orientation as unknown as ScreenOrientation);
  return {
    restore,
    turns: async (to) => {
      Object.assign(orientation, to);
      orientation.dispatchEvent(new Event("change"));
      await nextTask();
    },
  };
}

export const createOrientationSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createOrientation.read.at-once",
      says: "gives the angle and the type of screen.orientation at once, whatever the defaults",
      status: "holds",
      env: "browser",
      check: (env) => {
        const fake = fakeOrientation(env, { angle: 180, type: "portrait-secondary" });
        try {
          const orientation = env.mount(() =>
            env.library.createOrientation({ defaultAngle: 90, defaultType: "landscape-secondary" }),
          );
          expect([orientation.angle(), orientation.type()]).toEqual([180, "portrait-secondary"]);
        } finally {
          fake.restore();
        }
      },
    },
    {
      id: "createOrientation.change.until-disposed",
      says: "follows each turn of the screen until its owner is disposed",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const fake = fakeOrientation(env, { angle: 0, type: "landscape-primary" });
        try {
          const orientation = env.mount(() => env.library.createOrientation());
          const seen: unknown[] = [];
          const look = () => seen.push([orientation.angle(), orientation.type()]);
          look();
          await fake.turns({ angle: 90, type: "portrait-primary" });
          look();
          await fake.turns({ angle: 0, type: "landscape-primary" });
          look();
          env.unmount();
          await fake.turns({ angle: 270, type: "portrait-secondary" });
          look();
          expect(seen).toEqual([
            [0, "landscape-primary"],
            [90, "portrait-primary"],
            [0, "landscape-primary"],
            [0, "landscape-primary"],
          ]);
        } finally {
          fake.restore();
        }
      },
    },
    {
      id: "createOrientation.missing-api.defaults",
      says: "gives the defaults, read once, where the browser has no screen.orientation",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, replaced, createSignal }) => {
        const [angle, setAngle] = createSignal(90);
        const restore = replaced(screen, "orientation", undefined);
        try {
          const plain = mount(() => library.createOrientation());
          const given = mount(() =>
            library.createOrientation({ defaultAngle: angle, defaultType: "portrait-primary" }),
          );
          setAngle(270);
          flush();
          expect([plain.angle(), plain.type(), given.angle(), given.type()]).toEqual([
            0,
            "landscape-primary",
            90,
            "portrait-primary",
          ]);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createOrientation.server.defaults",
      says: "gives the defaults, or 0 and landscape-primary, on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          const plain = env.library.createOrientation();
          const given = env.library.createOrientation({
            defaultAngle: 90,
            defaultType: "portrait-primary",
          });
          see(plain.angle(), plain.type(), given.angle(), given.type());
        });
        expect(read).toEqual({
          touched: [],
          seen: [0, "landscape-primary", 90, "portrait-primary"],
        });
      },
    },
  ],
};
