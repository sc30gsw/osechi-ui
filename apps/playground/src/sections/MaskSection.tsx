import {
  createMask,
  formatMask,
  generatePattern,
  isMaskComplete,
  type MaskOptions,
  unformatMask,
} from "@osechi/primitives";
import { createSignal, For } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

const phoneMask = "999-9999-9999";
const narrowDigits = (char: string) => char.normalize("NFKC");

type CardType = {
  readonly brand: string;
  readonly starts: RegExp;
  readonly upTo?: number;
  readonly mask: string;
};

const dinersClub = { brand: "Diners Club", starts: /^3(0[0-5]|[689])/ };

const cardTypes: readonly CardType[] = [
  { brand: "Visa", starts: /^4/, mask: "9999 9999 9999 9?999 999" },
  {
    brand: "Mastercard",
    starts: /^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/,
    mask: "9999 9999 9999 9999",
  },
  { brand: "JCB", starts: /^35(2[89]|[3-8])/, mask: "9999 9999 9999 999?9 999" },
  { brand: "American Express", starts: /^3[47]/, mask: "9999 999999 99999" },
  { ...dinersClub, upTo: 14, mask: "9999 999999 9999?9" },
  { ...dinersClub, mask: "9999 9999 9999 9999" },
  { brand: "UnionPay", starts: /^62/, mask: "9999 9999 9999 9999? 999" },
];

const cardTypeOf = (raw: string) =>
  cardTypes.find(({ starts, upTo = Infinity }) => starts.test(raw) && raw.length <= upTo);

const cardFormat = {
  mask: "9999 9999 9999 9999? 999",
  slotChar: null,
  modify: (raw) => {
    const type = cardTypeOf(raw);
    return type && { mask: type.mask };
  },
} satisfies MaskOptions;

const savedPhone = "09012345678";
const savedNumbers = [savedPhone, "080123"];

export function MaskSection() {
  const [lastCall, setLastCall] = createSignal("none");
  const [clears, setClears] = createSignal(false);
  const phone = createMask({
    mask: phoneMask,
    transform: narrowDigits,
    onChangeRaw: (raw) => setLastCall(`onChangeRaw ${raw || "empty"}`),
    onComplete: (_shown, raw) => setLastCall(`onComplete ${raw}`),
  });
  const card = createMask(cardFormat);
  const code = createMask({ mask: "aa-99", showMaskOnFocus: false });
  const date = createMask({ mask: "9999/99/99", slotChar: "YYYY/MM/DD", autoClear: clears });

  return (
    <section id="mask" aria-labelledby="mask-heading">
      <h2 id="mask-heading">Masked fields</h2>
      <div role="group" aria-label="createMask">
        <p>
          <label>
            Phone <input ref={phone.ref} type="tel" autocomplete="tel-national" />
          </label>{" "}
          <button type="button" onClick={phone.reset}>
            Clear phone
          </button>{" "}
          <button type="button" onClick={() => phone.setValue(savedPhone)}>
            Use saved phone
          </button>
        </p>
        <p>
          Raw value: <output data-testid="mask-phone-raw">{phone.rawValue() || "empty"}</output>,{" "}
          <output data-testid="mask-phone-complete">
            {phone.isComplete() ? "complete" : "not complete"}
          </output>
          , last call: <output data-testid="mask-phone-call">{lastCall()}</output>
        </p>
        <p>
          <label>
            Card number <input ref={card.ref} inputmode="numeric" autocomplete="cc-number" />
          </label>{" "}
          <output data-testid="mask-card">
            {cardTypeOf(card.rawValue())?.brand ?? "Unknown brand"},{" "}
            {card.isComplete() ? "complete" : "not complete"}
          </output>
        </p>
        <p>
          <label>
            Locker code <input ref={code.ref} />
          </label>{" "}
          <output data-testid="mask-code-raw">{code.rawValue() || "empty"}</output>
        </p>
        <p>
          <label>
            Date <input ref={date.ref} inputmode="numeric" />
          </label>{" "}
          <label>
            <input
              type="checkbox"
              checked={clears()}
              onChange={(event) => setClears(event.currentTarget.checked)}
            />
            autoClear
          </label>
        </p>
      </div>
      <div role="group" aria-label="Mask functions">
        <ul>
          <For each={savedNumbers}>
            {(saved) => {
              const shown = formatMask(saved, { mask: phoneMask });
              return (
                <li>
                  {saved} is shown as {shown}, reads back as{" "}
                  {unformatMask(shown, { mask: phoneMask })}, and is{" "}
                  {isMaskComplete(shown, { mask: phoneMask }) ? "complete" : "not complete"}
                </li>
              );
            }}
          </For>
        </ul>
        <form onSubmit={(event) => event.preventDefault()}>
          <label>
            Phone checked by the browser{" "}
            <input required pattern={generatePattern("full-inexact", { mask: phoneMask })} />
          </label>{" "}
          <button type="submit">Send</button>
        </form>
      </div>
    </section>
  );
}

placeOnPage(MaskSection, 440);
