import type { JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";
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

export type FormPath<Values, Value = unknown> = {
  [Field in Path<Values>]: PathValue<Values, Field> extends Value ? Field : never;
}[Path<Values>];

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
  | { hasError: false; error: null; superseded?: never }
  | { hasError: true; error: FormError; superseded?: never }
  | { hasError: false; error: null; superseded: true };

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

type FormRulesErrors = Readonly<Record<string, RuleResult>>;

export type FormRulesResult = FormRulesErrors | Promise<FormRulesErrors>;

export type FormValidateInput<Values> =
  | FormRulesRecord<Values>
  | ((values: Values) => FormRulesResult);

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

export type GetInputPropsOptions<Type extends GetInputPropsType = GetInputPropsType> = {
  type?: Type;
  withError?: boolean;
  withFocus?: boolean;
  [option: string]: unknown;
};

export type GetFieldOptions<Type extends GetInputPropsType = "input"> = { type?: Type };

type FocusProps = {
  onFocus?: () => void;
  /** Give it the event when a component calls it for an input inside, so one loss of focus counts once. */
  onBlur?: (event?: Event) => void;
  /** Hears the focus reach an element inside the one that takes these props, which `onFocus` does not. */
  onFocusIn?: (event: Event) => void;
  /** Hears the focus leave an element inside the one that takes these props, which `onBlur` does not. */
  onFocusOut?: (event: Event) => void;
};

export type InputProps<Value = unknown, Type extends GetInputPropsType = GetInputPropsType> = {
  onChange: (next: unknown) => void;
  onInput: (next: unknown) => void;
  "data-path": string;
  value?: [Type] extends ["checkbox"] ? undefined : Value;
  checked?: boolean;
  error?: FormError;
  ref: (node: HTMLElement) => void;
  [prop: string]: unknown;
} & FocusProps;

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

type ResultOf<Async extends boolean, Result> = [Async] extends [false]
  ? Result
  : Result | Promise<Result>;

export type ValidateInputOn<Values> = boolean | readonly LooseKeys<Values>[];

export type SubmitPreventDefault = "always" | "never" | "validation-failed";

export type SubmitHandler<TransformedValues> = (
  values: TransformedValues,
  event: Event | undefined,
) => unknown;

export type SubmitFailureHandler<Values> = (
  errors: FormErrors,
  values: Values,
  event: Event | undefined,
) => void;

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
  validateInputOnChange?: ValidateInputOn<Values>;
  validateInputOnBlur?: ValidateInputOn<Values>;
  validateDebounce?: number;
  onSubmitPreventDefault?: SubmitPreventDefault;
  focusFirstErrorOnSubmit?: boolean;
  onValuesChange?: (values: Values, previous: Values) => void;
  enhanceGetInputProps?: (
    payload: NoInfer<{
      inputProps: InputProps;
      field: LooseKeys<Values>;
      options: GetInputPropsOptions;
      form: FormMembers<Values, TransformedValues, boolean>;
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

export type CreateFormReturn<
  Values,
  TransformedValues = Values,
  Rules = SyncFormRulesRecord<Values>,
> = FormMembers<Values, TransformedValues, HasAsyncRules<Rules>>;

export type TransformedValues<Form extends { getTransformedValues: () => unknown }> = ReturnType<
  Form["getTransformedValues"]
>;

export type FormMembers<Values, TransformedValues, Async extends boolean> = {
  readonly values: Values;
  readonly errors: FormErrors;
  readonly initialized: boolean;
  readonly validating: boolean;
  readonly submitting: boolean;
  getValues: () => Values;
  getInitialValues: () => Values;
  setInitialValues: (values: Values) => void;
  setValues: (update: ValuesUpdate<Values>) => void;
  setFieldValue: <Field extends LooseKeys<Values>>(
    path: Field,
    value:
      | FormPathValue<Values, Field>
      | ((previous: FormPathValue<Values, Field>) => FormPathValue<Values, Field>),
    options?: {
      /** `false` writes as an input does, so `onExternalWrite` of `createFormField` does not run. */
      forceUpdate?: boolean;
    },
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
  validate: () => ResultOf<Async, FormValidationResult>;
  validateField: (path: LooseKeys<Values>) => ResultOf<Async, FormFieldValidationResult>;
  isValid: (path?: LooseKeys<Values>) => ResultOf<Async, boolean>;
  isValidating: (path?: LooseKeys<Values>) => boolean;
  setSubmitting: (update: boolean | ((current: boolean) => boolean)) => void;
  onSubmit: (
    handleSubmit: SubmitHandler<TransformedValues>,
    handleFailure?: SubmitFailureHandler<Values>,
  ) => (event?: Event) => void;
  onReset: (event?: Event) => void;
  getInputProps: <Field extends LooseKeys<Values>, Type extends GetInputPropsType = "input">(
    path: Field,
    options?: GetInputPropsOptions<Type>,
  ) => InputProps<FormPathValue<Values, Field>, Type>;
  getInputNode: (path: LooseKeys<Values>) => HTMLElement | null;
  focusInput: (path: LooseKeys<Values>, options?: FocusOptions) => void;
  getField: <Field extends Path<Values>, Type extends GetInputPropsType = "input">(
    path: Field,
    options?: GetFieldOptions<Type>,
  ) => CreateFieldReturn<FormPathValue<Values, Field>, NoInfer<Type>>;
  watch: <Field extends LooseKeys<Values>>(
    path: Field,
    subscriber: FormFieldSubscriber<FormPathValue<Values, Field>>,
  ) => void;
  watchValue: <Field extends LooseKeys<Values>>(path: Field) => () => FormPathValue<Values, Field>;
};

export type FormProviderProps<Form> = { form: Form; children?: JSX.Element };

export type CreateContextForm<Values, TransformedValues> = {
  <Rules extends FormValidateInput<Values>>(
    options: CreateFormInput<Values, TransformedValues, Rules> & { validate: Rules },
  ): CreateFormReturn<Values, TransformedValues, Rules>;
  (
    options?: CreateFormInput<Values, TransformedValues, SyncFormRulesRecord<Values>>,
  ): CreateFormReturn<Values, TransformedValues, SyncFormRulesRecord<Values>>;
};

type ActionCommands = Exclude<FormActionName, "validate" | "validateField">;

export type FormActionName =
  | "setFieldValue"
  | "setValues"
  | "setInitialValues"
  | "setErrors"
  | "setFieldError"
  | "clearFieldError"
  | "clearErrors"
  | "reset"
  | "validate"
  | "validateField"
  | "reorderListItem"
  | "removeListItem"
  | "insertListItem"
  | "setDirty"
  | "setTouched"
  | "resetDirty"
  | "resetTouched";

export type FormActions<Values> = Pick<FormMembers<Values, Values, false>, ActionCommands> & {
  validate: () => void;
  validateField: (path: LooseKeys<Values>) => void;
};

export type FieldRule<Value> = (
  value: Value,
  signal: AbortSignal,
) => RuleResult | Promise<RuleResult>;

export type CreateFieldInput<Value, Type extends GetInputPropsType = "input"> = {
  mode?: FormMode;
  initialValue: ReadOnce<Value>;
  initialTouched?: ReadOnce<boolean>;
  initialError?: ReadOnce<RuleResult>;
  onValueChange?: (value: Value) => void;
  validateOnChange?: boolean;
  validateOnBlur?: boolean;
  clearErrorOnChange?: boolean;
  validate?: FieldRule<Value>;
  type?: Type;
  resolveValidationError?: ResolveValidationError;
};

export type FieldInputPropsOptions = {
  withError?: boolean;
  withFocus?: boolean;
  [option: string]: unknown;
};

type FieldBinding<Value, Type extends GetInputPropsType> = Type extends "checkbox"
  ? { checked: boolean }
  : Type extends "radio"
    ? { checked: boolean; value: Value }
    : { value: Value };

export type FieldInputProps<Value, Type extends GetInputPropsType = "input"> = {
  onChange: (next: unknown) => void;
  onInput: (next: unknown) => void;
  error?: FormError | null;
} & FocusProps &
  FieldBinding<Value, Type>;

export type CreateFieldReturn<Value, Type extends GetInputPropsType = "input"> = {
  readonly error: FormError | null;
  readonly isValidating: boolean;
  getInputProps: (options?: FieldInputPropsOptions) => FieldInputProps<Value, Type>;
  getValue: () => Value;
  setValue: (value: Value) => void;
  reset: () => void;
  validate: () => Promise<FormError | null>;
  setError: (error: RuleResult) => void;
  isTouched: () => boolean;
  isDirty: () => boolean;
  resetTouched: () => void;
};

export type CreateFormFieldOptions<Value> = {
  /** Called with the value of the field after the form wrote it, or once the input is bound to another field. */
  onExternalWrite?: (value: Value) => void;
};

export type CreateFormFieldReturn<Value> = {
  /** Whether the `onChange` is one that a form or a field gave. */
  bound: Accessor<boolean>;
  /** The path of the field in the values, `""` for a field of `createField`, and `null` when it is not bound. */
  path: Accessor<string | null>;
  /** The value the form shows, and `undefined` when it is not bound. */
  value: Accessor<Value | undefined>;
};
