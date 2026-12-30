import { type Rule, type RuleResult } from "#/src/types.ts";

type Outcome = RuleResult | Promise<RuleResult>;

/** Runs `rule` only while `condition` holds for the values of the form, and passes the field otherwise. */
export function when<Values, Value, Answer extends Outcome = Outcome>(
  condition: (values: Values) => boolean,
  rule: Rule<Value, Values, Answer>,
): Rule<Value, Values, Answer | null> {
  return (value, values, path, signal) =>
    condition(values) ? rule(value, values, path, signal) : null;
}
