import { Button, Paper } from "@osechi/core";
import { createBehaviour, dialog } from "@osechi/core/ui-sdk";
import "@osechi/core/styles.css";
import { Portal } from "@solidjs/web";
import { Show } from "solid-js";

export default function App() {
  const behaviour = createBehaviour(dialog, () => ({}));
  return (
    <main>
      <Button {...behaviour.slot("trigger")}>Open</Button>
      <Show when={behaviour.present("content")}>
        <Portal>
          <Paper {...behaviour.slot("content")}>
            <h2 {...behaviour.slot("title")}>A dialog of the app</h2>
          </Paper>
        </Portal>
      </Show>
    </main>
  );
}
