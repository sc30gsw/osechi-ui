import type { Component } from "solid-js";
import { ActionsExample } from "#/src/form-examples/ActionsExample.tsx";
import { AllInputsExample } from "#/src/form-examples/AllInputsExample.tsx";
import { CreateFieldExample } from "#/src/form-examples/CreateFieldExample.tsx";
import { CustomInputExample } from "#/src/form-examples/CustomInputExample.tsx";
import { CreateFormContextExample } from "#/src/form-examples/CreateFormContextExample.tsx";
import { CreateFormExample } from "#/src/form-examples/CreateFormExample.tsx";
import { ErrorsExample } from "#/src/form-examples/ErrorsExample.tsx";
import { GetFieldExample } from "#/src/form-examples/GetFieldExample.tsx";
import { GetInputPropsExample } from "#/src/form-examples/GetInputPropsExample.tsx";
import { NestedExample } from "#/src/form-examples/NestedExample.tsx";
import { RecipesExample } from "#/src/form-examples/RecipesExample.tsx";
import { SchemaValidationExample } from "#/src/form-examples/SchemaValidationExample.tsx";
import { StatusExample } from "#/src/form-examples/StatusExample.tsx";
import { UncontrolledExample } from "#/src/form-examples/UncontrolledExample.tsx";
import { ValidationExample } from "#/src/form-examples/ValidationExample.tsx";
import { ValidatorsExample } from "#/src/form-examples/ValidatorsExample.tsx";
import { ValuesExample } from "#/src/form-examples/ValuesExample.tsx";

export const formTopics = {
  createForm: CreateFormExample,
  createField: CreateFieldExample,
  Values: ValuesExample,
  Errors: ErrorsExample,
  Validation: ValidationExample,
  "Schema validation": SchemaValidationExample,
  Validators: ValidatorsExample,
  "Nested fields": NestedExample,
  Status: StatusExample,
  getInputProps: GetInputPropsExample,
  getField: GetFieldExample,
  createFormField: CustomInputExample,
  "Controlled and uncontrolled": UncontrolledExample,
  createFormContext: CreateFormContextExample,
  createFormActions: ActionsExample,
  Recipes: RecipesExample,
  "All inputs": AllInputsExample,
} satisfies Record<string, Component>;
