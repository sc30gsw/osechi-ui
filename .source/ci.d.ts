declare module "@tanstack-source/ci" {
  type Values = Readonly<Record<string, string | number>>;

  interface JobContext {
    readonly trust: "local" | "untrusted" | "trusted" | "protected";
    readonly inputs: Values;
  }

  export interface StepContext extends JobContext {
    readonly matrix: Values;
    readonly sh: (
      command: TemplateStringsArray | string,
      ...values: readonly (string | number | readonly string[])[]
    ) => Promise<{ readonly stdout: string }>;
    readonly addPath: (directory: string) => void;
    readonly setOutput: (name: string, value: readonly string[]) => void;
  }

  interface ActionStep {
    readonly uses: string;
  }

  type Step =
    | ActionStep
    | { readonly name: string; readonly run: string }
    | { readonly name: string; readonly do: (ctx: StepContext) => Promise<unknown> };

  interface Job {
    readonly if?: (ctx: JobContext) => boolean;
    readonly size: "small";
    readonly image?: "node" | "browser";
    readonly timeoutMinutes: number;
    readonly checkout: { readonly depth: number };
    readonly egress: readonly string[];
    readonly needs?: readonly string[];
    readonly outputs?: Readonly<Record<string, "string[]">>;
    readonly matrix?: Readonly<
      Record<
        string,
        readonly (string | number)[] | { readonly from: string; readonly output: string }
      >
    >;
    readonly matrixInclude?: readonly Values[];
    readonly steps: readonly Step[];
  }

  interface Workflow {
    readonly job: (name: string, job: Job) => Workflow;
    readonly requireAll: (name: string, rule: { readonly needs: readonly string[] }) => Workflow;
  }

  interface ManualTrigger {
    readonly inputs: Readonly<
      Record<string, { readonly type: "string"; readonly default: string }>
    >;
  }

  export function manual(trigger: ManualTrigger): ManualTrigger;
  export function defineWorkflow(
    name: string,
    options: { readonly on: readonly ManualTrigger[] },
  ): Workflow;
  export function action(
    reference: string,
    options: { readonly with: Readonly<Record<string, string | boolean>> },
  ): ActionStep;
  export function artifact(options: {
    readonly name: string;
    readonly paths: readonly string[];
    readonly retentionDays: number;
  }): ActionStep;
}
