import { createScrollSpy } from "@osechi/primitives";
import { createSignal, For } from "solid-js";

const sections = [
  { title: "Rice", height: 240 },
  { title: "Soup", height: 240 },
  { title: "Tea", height: 48 },
];

export function ScrollSpyExample() {
  const [recipe, setRecipe] = createSignal<HTMLElement>();
  const spy = createScrollSpy({ selector: "[data-recipe] h4", scrollHost: recipe });

  return (
    <div style={{ display: "flex", gap: "24px" }}>
      <nav aria-label="Recipe" style={{ width: "160px" }}>
        <For each={spy.data()}>
          {(part, index) => (
            <button
              type="button"
              aria-current={spy.active() === index() ? "location" : undefined}
              style={{
                display: "block",
                width: "100%",
                "font-weight": spy.active() === index() ? "bold" : "normal",
              }}
              onClick={() => part.getNode().scrollIntoView({ block: "nearest" })}
            >
              {spy.active() === index() ? "▶ " : ""}
              {part.value}
            </button>
          )}
        </For>
      </nav>
      <div
        ref={setRecipe}
        data-recipe
        class="region"
        role="region"
        aria-label="The recipe"
        tabindex="0"
        style={{ flex: "1", height: "200px", overflow: "auto", padding: "0" }}
      >
        <For each={sections}>
          {({ title, height }) => (
            <div style={{ height: `${height}px` }}>
              <h4 style={{ margin: "0" }}>{title}</h4>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}
