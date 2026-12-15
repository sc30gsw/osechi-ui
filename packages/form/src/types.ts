import type { JSX } from "@solidjs/web";
import type { formRootRule } from "#/src/constants.ts";

type Leaf = string | number | boolean | bigint | symbol | null | undefined;

type Shallower = [never, 0, 1, 2, 3, 4];

type Indexes<List extends readonly unknown[]> = number extends List["length"]
  ? number
  : Exclude<keyof List, keyof unknown[]>;

type Step<Key extends string | number, Value, Depth extends number> = Value extends Leaf
  ? `${Key}`
  : `${Key}` | `${Key}.${Path<Value, Shallower[Depth]>}`;

export type Path<Values, Depth extends number = 5> = [Depth] extends [never]
  ? never
  : Values extends readonly unknown[]
    ? {
        [Key in Indexes<Values>]-?: Step<Key & (string | number), Values[Key], Depth>;
      }[Indexes<Values>]
    : { [Key in keyof Values]-?: Step<Key & string, Values[Key], Depth> }[keyof Values];

type ItemAt<Values, Segment extends string> = Segment extends `${number}`
  ? Values extends readonly (infer Item)[]
    ? Item
    : never
  : never;

export type PathValue<Values, Target extends string> = Values extends unknown
  ? Target extends `${infer Head}.${infer Rest}`
    ? Head extends keyof Values
      ? PathValue<Values[Head], Rest> | (undefined extends Values[Head] ? undefined : never)
      : PathValue<ItemAt<Values, Head>, Rest>
    : Target extends keyof Values
      ? Values[Target]
      : ItemAt<Values, Target>
  : never;

type OrUnknown<Type> = [Type] extends [never] ? unknown : Type;

export type FormPathValue<Values, Target extends string> = OrUnknown<PathValue<Values, Target>>;

export type FormError = NonNullable<JSX.Element>;

export type RuleResult = FormError | null | undefined;

export type FormErrors = Record<string, FormError>;

export type FormStatus = Record<string, boolean>;

export type ReorderPayload = { from: number; to: number };

export type Bounds = { min?: number; max?: number };

export type UrlOptions = { protocols?: readonly string[]; allowLocalhost?: boolean };

export type FormValidationResult =
  | { hasErrors: false; errors: Record<string, never> }
  | { hasErrors: true; errors: FormErrors };

export type FormFieldValidationResult =
  | { hasError: false; error: null }
  | { hasError: true; error: FormError };

export type ResolveValidationError = (error: unknown) => RuleResult;

type RuleOutcome = RuleResult | Promise<RuleResult>;

export type Rule<Value, Values, Outcome extends RuleOutcome = RuleOutcome> = (
  value: Value,
  values: Values,
  path: string,
  signal: AbortSignal,
) => Outcome;

type RootRule<Value, Values, Outcome extends RuleOutcome> = {
  [formRootRule]?: Rule<Value, Values, Outcome>;
};

type ItemRules<Item, Values, Outcome extends RuleOutcome> = Partial<{
  [Key in keyof Item]: FormRule<Item[Key], Values, Outcome>;
}>;

export type FormRule<Value, Values, Outcome extends RuleOutcome = RuleOutcome> =
  NonNullable<Value> extends readonly (infer Item)[]
    ? | Rule<Value, Values, Outcome>
      | (ItemRules<Item, Values, Outcome> & RootRule<Value, Values, Outcome>)
    : NonNullable<Value> extends object
      ? Rule<Value, Values, Outcome> | FormRulesRecord<NonNullable<Value>, Values, Outcome>
      : Rule<Value, Values, Outcome>;

export type FormRulesRecord<
  Values,
  AllValues = Values,
  Outcome extends RuleOutcome = RuleOutcome,
> = Partial<{ [Key in keyof Values]: FormRule<Values[Key], AllValues, Outcome> }> &
  RootRule<Values, AllValues, Outcome>;

export type FormValidateInput<Values> =
  | FormRulesRecord<Values>
  | ((
      values: Values,
    ) => Readonly<Record<string, RuleResult>> | Promise<Readonly<Record<string, RuleResult>>>);

export type SyncFormRulesRecord<Values> = FormRulesRecord<Values, Values, RuleResult>;

type IsAsync<Fn> = Fn extends (...args: never[]) => infer Result
  ? [Extract<Result, PromiseLike<unknown>>] extends [never]
    ? false
    : true
  : false;

type Deeper = [never, 0, 1, 2, 3, 4, 5];

export type HasAsyncRules<Rules, Depth extends number = 6> = [Depth] extends [never]
  ? false
  : Rules extends (...args: never[]) => unknown
    ? IsAsync<Rules>
    : Rules extends object
      ? true extends {
          [Key in keyof Rules]-?: HasAsyncRules<Rules[Key], Deeper[Depth]>;
        }[keyof Rules]
        ? true
        : false
      : false;

export type LooseKeys<Values> = Path<Values> | (string & NonNullable<unknown>);

type ItemOf<List> = List extends readonly (infer Item)[] ? Item : never;

export type FormArrayElement<Values, Target extends string> = OrUnknown<
  ItemOf<FormPathValue<Values, Target>>
>;

export type StandardSchemaIssue = {
  readonly message: string;
  readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }> | undefined;
};

export type StandardSchemaResult = { readonly issues?: ReadonlyArray<StandardSchemaIssue> };

export type StandardSchema = {
  readonly "~standard": {
    readonly validate: (value: unknown) => StandardSchemaResult | Promise<StandardSchemaResult>;
  };
};

export type ReadOnce<Value> = Value;

export type FormMode = "controlled" | "uncontrolled";

export type TouchTrigger = "focus" | "change";

export type GetInputPropsType = "input" | "checkbox" | "radio";

export type GetInputPropsOptions = {
  type?: GetInputPropsType;
  withError?: boolean;
  withFocus?: boolean;
  [option: string]: unknown;
};

export type InputProps<Value = unknown> = {
  onChange: (next: unknown) => void;
  onInput: (next: unknown) => void;
  "data-path": string;
  value?: Value;
  checked?: boolean;
  error?: FormError;
  onFocus?: () => void;
  [prop: string]: unknown;
};

export type FormFieldSubscriber<Value> = (change: {
  previousValue: Value;
  value: Value;
  touched: boolean;
  dirty: boolean;
}) => void;

export type ValuesUpdate<Values> = Partial<Values> | ((previous: Values) => Partial<Values>);

export type StatusUpdate = FormStatus | ((current: FormStatus) => FormStatus);

export type ErrorsUpdate =
  | Readonly<Record<string, RuleResult>>
  | ((current: FormErrors) => Readonly<Record<string, RuleResult>>);

type WhenSync<Rules, Sync> = [HasAsyncRules<Rules>] extends [false] ? Sync : never;

type TransformRequirement<Values, TransformedValues> = [Values] extends [TransformedValues]
  ? [TransformedValues] extends [Values]
    ? unknown
    : { transformValues: (values: Values) => TransformedValues }
  : { transformValues: (values: Values) => TransformedValues };

export type CreateFormOptions<Values, TransformedValues = Values, Rules = undefined> = {
  name?: string;
  mode?: FormMode;
  initialValues?: ReadOnce<Values>;
  initialErrors?: ReadOnce<Readonly<Record<string, RuleResult>>>;
  initialTouched?: ReadOnce<FormStatus>;
  initialDirty?: ReadOnce<FormStatus>;
  transformValues?: (values: Values) => TransformedValues;
  validate?: Rules;
  clearInputErrorOnChange?: boolean;
  onValuesChange?: (values: Values, previous: Values) => void;
  enhanceGetInputProps?: (
    payload: NoInfer<{
      inputProps: InputProps;
      field: LooseKeys<Values>;
      options: GetInputPropsOptions;
      form: CreateFormReturn<Values, TransformedValues, Rules>;
    }>,
  ) => Record<string, unknown> | undefined | void;
  touchTrigger?: TouchTrigger;
  cascadeUpdates?: boolean;
  resolveValidationError?: ResolveValidationError;
};

export type CreateFormInput<
  Values,
  TransformedValues = Values,
  Rules = undefined,
> = CreateFormOptions<Values, TransformedValues, Rules> &
  TransformRequirement<Values, TransformedValues>;

export type CreateFormReturn<Values, TransformedValues = Values, Rules = undefined> = {
  readonly values: Values;
  readonly errors: FormErrors;
  readonly initialized: boolean;
  getValues: () => Values;
  getInitialValues: () => Values;
  setInitialValues: (values: Values) => void;
  setValues: (update: ValuesUpdate<Values>) => void;
  setFieldValue: <Field extends LooseKeys<Values>>(
    path: Field,
    value:
      | FormPathValue<Values, Field>
      | ((previous: FormPathValue<Values, Field>) => FormPathValue<Values, Field>),
    options?: { forceUpdate?: boolean },
  ) => void;
  initialize: (values: Values) => void;
  reset: () => void;
  resetField: (path: LooseKeys<Values>) => void;
  getTransformedValues: (values?: Values) => TransformedValues;
  setErrors: (update: ErrorsUpdate) => void;
  setFieldError: (path: LooseKeys<Values>, error: RuleResult) => void;
  clearFieldError: (path: LooseKeys<Values>) => void;
  clearErrors: () => void;
  isTouched: (path?: LooseKeys<Values>) => boolean;
  isDirty: (path?: LooseKeys<Values>) => boolean;
  setTouched: (update: StatusUpdate) => void;
  setDirty: (update: StatusUpdate) => void;
  resetTouched: () => void;
  resetDirty: (values?: Partial<Values>) => void;
  getTouched: () => FormStatus;
  getDirty: () => FormStatus;
  insertListItem: <Field extends LooseKeys<Values>>(
    path: Field,
    item: FormArrayElement<Values, Field>,
    index?: number,
  ) => void;
  removeListItem: (path: LooseKeys<Values>, index: number) => void;
  reorderListItem: (path: LooseKeys<Values>, payload: ReorderPayload) => void;
  replaceListItem: <Field extends LooseKeys<Values>>(
    path: Field,
    index: number,
    item: FormArrayElement<Values, Field>,
  ) => void;
  validate: WhenSync<Rules, () => FormValidationResult>;
  validateField: WhenSync<Rules, (path: LooseKeys<Values>) => FormFieldValidationResult>;
  isValid: WhenSync<Rules, (path?: LooseKeys<Values>) => boolean>;
  getInputProps: <Field extends LooseKeys<Values>>(
    path: Field,
    options?: GetInputPropsOptions,
  ) => InputProps<FormPathValue<Values, Field>>;
  key: (path: LooseKeys<Values>) => string;
  watch: <Field extends LooseKeys<Values>>(
    path: Field,
    subscriber: FormFieldSubscriber<FormPathValue<Values, Field>>,
  ) => void;
  watchValue: <Field extends LooseKeys<Values>>(path: Field) => () => FormPathValue<Values, Field>;
};
