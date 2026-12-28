import { createMemo, createSignal, isPending, Loading } from "solid-js";
import { Box, Button, Modal } from "@osechi/core";
import { placeOnPage } from "#/src/section-order.ts";

const loadMilliseconds = 8000;

const summary = "Aya joined in March.";

function loadHistory(): Promise<string> {
  return new Promise((loaded) =>
    setTimeout(() => loaded(`${summary} She led two projects.`), loadMilliseconds),
  );
}

function Member(props: { hasHistory: boolean }) {
  const text = createMemo(() => (props.hasHistory ? loadHistory() : Promise.resolve(summary)));
  return <p>{text()}</p>;
}

export function ModalLoadingSection() {
  const [opened, setOpened] = createSignal(false);
  const [hasHistory, setHasHistory] = createSignal(false);

  return (
    <Box component="section" id="modal-loading" aria-label="Modal that loads">
      <h2>Modal that loads</h2>
      <Button
        onClick={() => {
          setHasHistory(false);
          setOpened(true);
        }}
      >
        Open member
      </Button>
      <p>The app records the member as {opened() ? "opened" : "closed"}.</p>
      <Modal
        opened={opened()}
        onClose={() => setOpened(false)}
        label={hasHistory() ? "Member history" : undefined}
        attributes={{ content: { "aria-label": hasHistory() ? undefined : "Member" } }}
        portalProps={{ id: "modal-loading-portal", reuseTargetNode: false }}
      >
        <Loading fallback={<p>Loading</p>}>
          <Member hasHistory={hasHistory()} />
        </Loading>
        <Button loading={isPending(hasHistory)} onClick={() => setHasHistory(true)}>
          Load history
        </Button>
      </Modal>
    </Box>
  );
}

placeOnPage(ModalLoadingSection, 195);
