import {
  Configurator,
  type ConfiguratorInput,
  type Renders,
  sceneRenders,
  type Value,
} from "@osechi/configurator";
import { RESET_STORY_ARGS, UPDATE_STORY_ARGS } from "storybook/internal/core-events";
import { addons } from "storybook/preview-api";
import { expect, type within } from "storybook/test";
import { exportNameOf, packageNameOf, sceneOf, specOf } from "virtual:story-controls";
import type { JSX } from "@solidjs/web";
import { type BlankArgsParameters, takesBlankArgs } from "#/required-args.ts";
import type { ComponentMeta } from "#/story-meta.ts";

type ConfiguredMeta = Pick<ComponentMeta<unknown>, "component" | "args">;

function configuratorInputOf(meta: ConfiguredMeta): ConfiguratorInput {
  const name = exportNameOf(meta.component);
  const render = sceneRenders[name];
  const text = sceneOf(meta.component);
  return {
    component: meta.component as Renders,
    name,
    from: packageNameOf(meta.component),
    props: specOf(meta.component),
    initial: { ...meta.args },
    ...(render === undefined || text === undefined ? {} : { scene: { render, ...text } }),
  };
}

type ConfiguratorStory<Args> = {
  readonly args: Args;
  readonly render: (args: Record<string, unknown>, context: { readonly id: string }) => JSX.Element;
  readonly parameters: BlankArgsParameters & {
    readonly docs: { readonly canvas: object; readonly story: object };
  };
};

const canvasWithoutItsSource = { sourceState: "none", withToolbar: false } as const;
const drawnInThePage = { inline: true } as const;

export function configuratorOf<const Args extends object = Record<never, never>>(
  meta: ConfiguredMeta,
  args: Args = {} as Args,
): ConfiguratorStory<Args> {
  const input = configuratorInputOf({ ...meta, args: { ...meta.args, ...args } });
  return {
    args,
    parameters: {
      ...takesBlankArgs,
      docs: { canvas: canvasWithoutItsSource, story: drawnInThePage },
    },
    render: (args, context) => (
      <Configurator
        input={input}
        values={args}
        schemeSwitch
        onChange={(name: string, value: Value | undefined) =>
          addons
            .getChannel()
            .emit(UPDATE_STORY_ARGS, { storyId: context.id, updatedArgs: { [name]: value } })
        }
        onReset={() => addons.getChannel().emit(RESET_STORY_ARGS, { storyId: context.id })}
      />
    ),
  };
}

type Drawn = { readonly canvas: ReturnType<typeof within> };

export async function opensUnchanged({ canvas }: Drawn): Promise<void> {
  await expect(canvas.getByText("0 changed")).toBeInTheDocument();
  await expect(canvas.getByRole("button", { name: "Reset" })).toBeDisabled();
}
