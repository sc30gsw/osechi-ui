import {
  Configurator,
  type ConfiguratorInput,
  type Renders,
  sceneRenders,
  type Value,
} from "@solix/configurator";
import { RESET_STORY_ARGS, UPDATE_STORY_ARGS } from "storybook/internal/core-events";
import { addons } from "storybook/preview-api";
import { exportNameOf, sceneOf, specOf } from "virtual:story-controls";
import type { JSX } from "@solidjs/web";
import type { ComponentMeta } from "#/story-meta.ts";

type ConfiguredMeta = Pick<ComponentMeta<unknown>, "component" | "args">;

/** What the configurator of a stories file's component is given: its specs, scene and meta's args. */
function configuratorInputOf(meta: ConfiguredMeta): ConfiguratorInput {
  const name = exportNameOf(meta.component);
  const render = sceneRenders[name];
  const text = sceneOf(meta.component);
  return {
    component: meta.component as Renders,
    name,
    props: specOf(meta.component),
    initial: { ...meta.args },
    ...(render === undefined || text === undefined ? {} : { scene: { render, ...text } }),
  };
}

type ConfiguratorStory = {
  readonly render: (args: Record<string, unknown>, context: { readonly id: string }) => JSX.Element;
  readonly parameters: { readonly docs: { readonly canvas: object } };
};

/** The configurator prints and copies its own code, so the docs page's canvas shows no other. */
const canvasWithoutItsSource = { sourceState: "none", withToolbar: false } as const;

/**
 * A story that shows the configurator of the meta's component, its values bound to the story's
 * args through the channel, so a control in the canvas and the Controls panel change one state.
 */
export function configuratorOf(meta: ConfiguredMeta): ConfiguratorStory {
  const input = configuratorInputOf(meta);
  return {
    parameters: { docs: { canvas: canvasWithoutItsSource } },
    render: (args, context) => (
      <Configurator
        input={input}
        values={args}
        schemeSwitch
        onChange={(name: string, value: Value | undefined) =>
          addons
            .getChannel()
            .emit(
              value === undefined ? RESET_STORY_ARGS : UPDATE_STORY_ARGS,
              value === undefined
                ? { storyId: context.id, argNames: [name] }
                : { storyId: context.id, updatedArgs: { [name]: value } },
            )
        }
        onReset={() => addons.getChannel().emit(RESET_STORY_ARGS, { storyId: context.id })}
      />
    ),
  };
}
