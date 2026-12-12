import { Input } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";

export function InputSection() {
  const [value, setValue] = createSignal("");

  return (
    <section id="input" aria-label="Input">
      <h2>Input</h2>
      <Input.Wrapper
        ref={refOf("InputWrapper")}
        data-testid="input-wrapper"
        label="Account name"
        description="Shown on your profile"
        error={value() === "" ? "Enter a name" : undefined}
        success={value() === "" ? undefined : "Looks good"}
        required
      >
        <Input
          rootRef={refOf("Input")}
          value={value()}
          onInput={(event) => setValue(event.currentTarget.value)}
          error={value() === ""}
          success={value() !== ""}
          leftSection="@"
        />
      </Input.Wrapper>
      <Input aria-label="Loading input" loading variant="filled" />
      <Input.Label ref={refOf("InputLabel")} component="div" required>
        A label on its own
      </Input.Label>
      <Input.Description ref={refOf("InputDescription")}>
        A description on its own
      </Input.Description>
      <Input.Error ref={refOf("InputError")}>An error on its own</Input.Error>
      <Input.Success ref={refOf("InputSuccess")}>A success on its own</Input.Success>
      <Input.Placeholder ref={refOf("InputPlaceholder")} data-testid="input-placeholder" error>
        Pick a value
      </Input.Placeholder>
    </section>
  );
}
