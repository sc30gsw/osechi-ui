import { createEffect } from "solid-js";
import { expect, test } from "vite-plus/test";
import { fakeNetwork } from "#/spec/fake-connection.ts";
import { createNetwork } from "#/src/index.ts";
import { attachmentsDuring, mount, unmount } from "#/tests/support/browser-harness.ts";
import { replaced } from "#/tests/support/replace.ts";

test("a change of one value runs only what reads that value", async () => {
  const fake = fakeNetwork(
    { replaced },
    { online: true, on: "connection", values: { rtt: 50, downlink: 10 } },
  );
  const seen: string[] = [];
  try {
    mount(() => {
      const { online, rtt, downlink } = createNetwork();
      createEffect(online, (value) => {
        seen.push(`online ${value}`);
      });
      createEffect(rtt, (value) => {
        seen.push(`rtt ${value}`);
      });
      createEffect(downlink, (value) => {
        seen.push(`downlink ${value}`);
      });
    });
    await fake.connectionChanges({ rtt: 300 });
    await fake.goes("offline");
    expect(seen).toEqual(["online true", "rtt 50", "downlink 10", "rtt 300", "online false"]);
  } finally {
    fake.restore();
  }
});

test("its seven values share one listener of each event, all removed when the owner is disposed", async () => {
  const fake = fakeNetwork({ replaced }, { online: true, on: "connection" });
  try {
    const { listened } = await attachmentsDuring(() => {
      const network = mount(() => createNetwork());
      return [network.online(), network.rtt()];
    });
    const { removed } = await attachmentsDuring(() => unmount());
    expect([listened.toSorted(), removed.toSorted()]).toEqual([
      ["change", "offline", "online"],
      ["change", "offline", "online"],
    ]);
  } finally {
    fake.restore();
  }
});
