import { Input, InputBase } from "@osechi/core";
import { createSignal, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function InputSection() {
  const [value, setValue] = createSignal("");
  const [search, setSearch] = createSignal("tea");
  const [work, setWork] = createSignal(true);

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
      <InputBase
        rootRef={refOf("InputBase")}
        label="Nickname"
        description="What friends call you"
        placeholder="Ada"
      />
      <Input
        aria-label="Search"
        size="md"
        value={search()}
        onInput={(event) => setSearch(event.currentTarget.value)}
        rightSectionPointerEvents="all"
        rightSection={
          <Input.ClearButton
            ref={refOf("InputClearButton")}
            aria-label="Clear search"
            onClick={() => setSearch("")}
          />
        }
      />
      <label>
        <input
          type="checkbox"
          checked={work()}
          onChange={(event) => setWork(event.currentTarget.checked)}
        />
        Use a work address
      </label>
      <Input.Wrapper data-testid="input-claim" label="Contact address" description="We write here">
        <Show when={work()}>
          <Input data-testid="work-address" placeholder="Work address" />
        </Show>
        <Input data-testid="home-address" placeholder="Home address" />
      </Input.Wrapper>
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

placeOnPage(InputSection, 120);
