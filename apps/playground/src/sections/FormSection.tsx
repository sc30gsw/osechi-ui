import { createSignal, For } from "solid-js";
import { dynamicComponent } from "@solidjs/web";
import { formTopics } from "#/src/form-examples/form-topics.ts";
import { placeOnPage } from "#/src/section-order.ts";

type Topic = keyof typeof formTopics;

const topics = Object.keys(formTopics) as Topic[];

export function FormSection() {
  const [topic, setTopic] = createSignal<Topic>("createForm");
  const Example = dynamicComponent(() => formTopics[topic()]);

  return (
    <section id="form" aria-label="Form">
      <h2>Form</h2>
      <p>
        <label for="form-topic">Form topic</label>{" "}
        <select
          id="form-topic"
          value={topic()}
          onChange={(event) => setTopic(event.currentTarget.value as Topic)}
        >
          <For each={topics}>{(name) => <option>{name}</option>}</For>
        </select>
      </p>
      <Example />
    </section>
  );
}

placeOnPage(FormSection, 135);
