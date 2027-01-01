import { expect, vi } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import type { Rendered } from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

export function closeGuardOutside<Layer extends "Modal" | "Drawer">(layer: Layer) {
  const name = `create${layer}CloseGuard` as const;
  return {
    id: `${layer}.close-guard.outside` as const,
    says: `${name}: outside a ${layer} the returned function does nothing and asks no guard`,
    about: `export ${name}` as const,
    fixture: fixture("Box", {}, "Page"),
    assert: ({ exports, inside }: Rendered) => {
      const library = exports as unknown as typeof Library;
      const guard = vi.fn(() => true);
      const requestClose = inside(() => library[name](guard));
      expect(requestClose(), "the answer").toBeUndefined();
      expect(guard).not.toHaveBeenCalled();
    },
    status: "holds" as const,
  };
}
