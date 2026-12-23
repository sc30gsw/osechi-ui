import { Button, Collapse, Group, Stack, TextInput } from "@osechi/core";
import { createForm } from "@osechi/form";
import { createSignal, For } from "solid-js";
import { answered } from "#/src/form-examples/lookups.ts";
import { Readout } from "#/src/form-examples/Readout.tsx";

type Booking = { guest: string; seats: string };

function BookingForm() {
  const [change, setChange] = createSignal("none");
  const [sent, setSent] = createSignal<unknown>("nothing");
  const form = createForm({
    initialValues: { guest: "", seats: "2" },
    transformValues: ({ guest, seats }: Booking) => ({
      guest: guest.trim(),
      seats: Number(seats),
    }),
    onValuesChange: (values, previous) => setChange(`${previous.guest} to ${values.guest}`),
  });

  return (
    <form aria-label="Booking" onSubmit={form.onSubmit((values) => setSent(values))}>
      <Stack gap="sm">
        <TextInput label="Guest" {...form.getInputProps("guest")} />
        <TextInput label="Seats" inputmode="numeric" {...form.getInputProps("seats")} />
        <Group>
          <Button onClick={() => form.setValues({ guest: "Aya", seats: "4" })}>Set both</Button>
          <Button onClick={() => form.setFieldValue("seats", (seats) => `${Number(seats) + 1}`)}>
            Add a seat
          </Button>
          <Button onClick={() => form.setInitialValues({ guest: "Ren", seats: "1" })}>
            Change where reset goes
          </Button>
          <Button onClick={() => form.reset()}>Back to the start</Button>
          <Button
            onClick={() =>
              void answered({ guest: "Mio", seats: "6" }).then((values) => form.initialize(values))
            }
          >
            Load the booking
          </Button>
          <Button type="submit">Book</Button>
        </Group>
        <Readout label="Booking values" value={form.values} />
        <Readout label="Last change of guest" value={change()} />
        <Readout label="Booked" value={sent()} />
      </Stack>
    </form>
  );
}

function WatchedOrder() {
  const [seen, setSeen] = createSignal("none");
  const [total, setTotal] = createSignal(500);
  const [address, setAddress] = createSignal("none");
  const form = createForm({
    cascadeUpdates: true,
    initialValues: {
      note: "",
      abroad: false,
      dishes: [
        { name: "Kuromame", price: 200 },
        { name: "Tazukuri", price: 300 },
      ],
      address: { city: "" },
    },
  });
  form.watch("note", ({ previousValue, value, dirty }) =>
    setSeen(`"${previousValue}" to "${value}", ${dirty ? "dirty" : "clean"}`),
  );
  form.watch("dishes", ({ value }) => setTotal(value.reduce((sum, dish) => sum + dish.price, 0)));
  form.watch("address.city", ({ value }) => setAddress(value));
  const abroad = form.watchValue("abroad");

  return (
    <form aria-label="Order" onSubmit={form.onSubmit(() => undefined)}>
      <Stack gap="sm">
        <TextInput label="Note for the kitchen" {...form.getInputProps("note")} />
        <Readout label="Watched note" value={seen()} />
        <ul>
          <For each={form.values.dishes}>
            {(dish, index) => (
              <li>
                {dish.name}{" "}
                <Button size="xs" onClick={() => form.removeListItem("dishes", index())}>
                  Take off {dish.name}
                </Button>
              </li>
            )}
          </For>
        </ul>
        <Group>
          <Button onClick={() => form.insertListItem("dishes", { name: "Datemaki", price: 450 })}>
            Add Datemaki
          </Button>
        </Group>
        <Readout label="Total" value={total()} />
        <label>
          <input
            type="checkbox"
            {...form.getInputProps("abroad", { type: "checkbox", withError: false })}
          />{" "}
          Send it abroad
        </label>
        <Collapse expanded={abroad()} keepMounted={false}>
          <TextInput label="Destination" {...form.getInputProps("address.city")} />
        </Collapse>
        <Group>
          <Button onClick={() => form.setFieldValue("address", { city: "Lyon" })}>
            Set the whole address
          </Button>
        </Group>
        <Readout label="Watched city" value={address()} />
      </Stack>
    </form>
  );
}

export function ValuesExample() {
  return (
    <Stack>
      <BookingForm />
      <WatchedOrder />
    </Stack>
  );
}
