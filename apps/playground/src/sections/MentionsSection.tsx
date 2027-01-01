import { Mentions, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  firstComment,
  mentionsNames,
  mentionsPortals,
  mentionsSectionId,
  mentionsToggles,
  people,
  tags,
} from "#/src/sections/mentions-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const inThePortal = (id: string) => ({ portalProps: { id, reuseTargetNode: false } });

const answersIn = 600;

const officeAnswers = (query: string, signal: AbortSignal, fails: boolean) =>
  new Promise<typeof people>((resolve, reject) => {
    const answering = setTimeout(() => {
      if (fails) reject(new Error("The office is closed"));
      else resolve(people.filter(({ id }) => id.startsWith(query.toLowerCase())));
    }, answersIn);
    signal.addEventListener("abort", () => clearTimeout(answering));
  });

export function MentionsSection() {
  const { has, flip } = createToggles<(typeof mentionsToggles)[number]>([]);
  const [comment, setComment] = createSignal(firstComment);
  const [asked, setAsked] = createSignal(firstComment);
  return (
    <section id={mentionsSectionId} aria-label="Mentions">
      <h2>Mentions</h2>
      <ToggleButtons names={mentionsToggles} has={has} flip={flip} />
      <form style={{ "max-width": "24rem", "padding-block": "12rem 16rem" }}>
        <Stack>
          <Mentions
            rootRef={refOf("Mentions")}
            label={mentionsNames.live}
            description="Type @ for a person, or # for a tag"
            placeholder="Write a comment"
            value={comment()}
            onChange={({ value }) => {
              setAsked(value || "no text");
              if (!has("Refuse the comment")) setComment(value);
            }}
            singleLine={has("Write on one line")}
            minRows={2}
            maxRows={has("Show four rows at most") ? 4 : undefined}
            suggestionsDisplay={has("Suggest in the text") ? "inline" : "overlay"}
            anchorMode={has("Line the list up with the field") ? "left" : "caret"}
            suggestionsPlacement={has("Put the list above") ? "above" : "below"}
            nothingFoundMessage="Nobody of that name"
            renderMention={
              has("Draw my own names")
                ? ({ display, selectionState }) => (
                    <span
                      style={{
                        "text-decoration": "underline",
                        color: selectionState === null ? "teal" : "crimson",
                      }}
                    >
                      {display}
                    </span>
                  )
                : undefined
            }
            mode={has("Only show the comment") ? "static" : "interactive"}
            error={has("Say the comment is missing") ? "Write a comment" : undefined}
            size={has("Enlarge the comment") ? "xl" : "sm"}
            comboboxProps={inThePortal(mentionsPortals.live)}
          >
            <Mentions.Mention
              data={people}
              ignoreAccents
              withTrigger={has("Show the sign before a name")}
            />
            <Mentions.Mention
              trigger="#"
              data={tags}
              withTrigger
              style={{
                "--mentions-highlight-bg":
                  "color-mix(in oklab, var(--osechi-color-teal-6) 15%, transparent)",
                "--mentions-highlight-color": "var(--osechi-color-teal-9)",
              }}
            />
          </Mentions>
          <p>
            The app heard: <output aria-label="The app heard">{asked()}</output>
          </p>
          <Mentions
            label={mentionsNames.office}
            description="The office looks up each name"
            name="receivers"
            singleLine
            loadingMessage="Asking the office…"
            errorMessage="The office does not answer"
            comboboxProps={inThePortal(mentionsPortals.office)}
          >
            <Mentions.Mention
              appendSpaceOnAdd
              data={(query, { signal }) => officeAnswers(query, signal, has("Let the office fail"))}
            />
          </Mentions>
        </Stack>
      </form>
    </section>
  );
}

placeOnPage(MentionsSection, 135.9);
