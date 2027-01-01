import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Menubar } = library;

export const menubarTouch: TouchCases = {
  "Menubar.Target": {
    view: () => (
      <Menubar>
        <Menubar.Menu>
          <Menubar.Target>File</Menubar.Target>
        </Menubar.Menu>
      </Menubar>
    ),
  },
};
