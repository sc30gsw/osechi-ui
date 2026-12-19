/** Stands for any list index in a path of `validateInputOnChange` or `validateInputOnBlur`, such as `` `jobs.${FORM_INDEX}.title` ``. */
export const FORM_INDEX = "__OSECHI_FORM_INDEX__";

/** Keys, in an object or list nested in a rules record, the rule that validates that object or list as a whole. The record's top level never runs it. */
export const formRootRule = Symbol("root-rule");
