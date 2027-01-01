import { Input, InputBase, TextInput } from "@osechi/core";
import { createSignal, For, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  inputElementNames,
  inputElementTestId,
  inputElementValues,
  inputPartProps,
  inputPartPropsTestId,
  parcelSizes,
} from "#/src/sections/input-setups.ts";

function InputElements() {
  const [picked, setPicked] = createSignal(false);
  const [size, setSize] = createSignal<string>(parcelSizes[0]);
  const [locked, setLocked] = createSignal(false);

  return (
    <div data-testid={inputElementTestId}>
      <InputBase
        component="button"
        type="button"
        pointer
        label={inputElementNames.button}
        description="InputBase renders a button"
        disabled={locked()}
        onClick={() => setPicked((before) => !before)}
      >
        <Show
          when={picked()}
          fallback={<Input.Placeholder>{inputElementValues.unpicked}</Input.Placeholder>}
        >
          {inputElementValues.picked}
        </Show>
      </InputBase>
      <Input.Wrapper
        label={inputElementNames.textarea}
        description="Input renders a textarea"
        required
      >
        <Input component="textarea" multiline rows={3} disabled={locked()} />
      </Input.Wrapper>
      <InputBase
        component="select"
        label={inputElementNames.select}
        description="InputBase renders a select"
        disabled={locked()}
        value={size()}
        onChange={(event) => setSize(event.currentTarget.value)}
        success={size() === parcelSizes[0] ? undefined : `${size()} it is`}
      >
        <For each={parcelSizes}>{(each) => <option value={each}>{each}</option>}</For>
      </InputBase>
      <label>
        <input
          type="checkbox"
          checked={locked()}
          onChange={(event) => setLocked(event.currentTarget.checked)}
        />
        {inputElementNames.lock}
      </label>
    </div>
  );
}

function InputPartProps() {
  const [given, setGiven] = createSignal(false);

  return (
    <div data-testid={inputPartPropsTestId}>
      <TextInput
        label={inputPartProps.street}
        description={inputPartProps.streetHint}
        leftSection="S"
        labelProps={given() ? { component: "h3", size: "xl", my: 0 } : undefined}
        descriptionProps={given() ? { component: "div", fs: "italic", size: "lg" } : undefined}
        leftSectionProps={
          given() ? { title: inputPartProps.section, style: { "font-weight": 700 } } : undefined
        }
        wrapperProps={given() ? { style: { "padding-inline-start": "1rem" } } : undefined}
      />
      <Input.Wrapper id={inputPartProps.postcodeId} label={inputPartProps.postcode}>
        <Input />
      </Input.Wrapper>
      <label>
        <input
          type="checkbox"
          checked={given()}
          onChange={(event) => setGiven(event.currentTarget.checked)}
        />
        {inputPartProps.toggle}
      </label>
    </div>
  );
}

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
        success="Looks good"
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
      <InputElements />
      <InputPartProps />
      <Input.Label ref={refOf("InputLabel")} labelElement="div" required>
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
