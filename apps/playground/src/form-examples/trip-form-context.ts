import { createFormContext } from "@osechi/form";

export const [TripFormProvider, useTripForm, createTripForm] = createFormContext<{
  place: string;
  days: string;
}>();
