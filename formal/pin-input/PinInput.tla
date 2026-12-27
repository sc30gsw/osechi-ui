---- MODULE PinInput ----
EXTENDS Naturals

VARIABLES page, app, cells, shows, focus, announced, completed
vars == <<page, app, cells, shows, focus, announced, completed>>

Places == 1..3
Characters == {"a", "b"}
Cells == [Places -> {"none"} \cup Characters]
Texts == {"none", "a", "b", "x", "ab", "ba", "ax", "bx"}
Whole == <<"a", "b", "a">>
Code(filled) == [place \in Places |-> IF place <= filled THEN Whole[place] ELSE "none"]
Count(row) ==
  (IF row[1] = "none" THEN 0 ELSE 1) + (IF row[2] = "none" THEN 0 ELSE 1)
    + (IF row[3] = "none" THEN 0 ELSE 1)
Full(row) == Count(row) = 3
Without(row, place) ==
  [at \in Places |-> IF at < place THEN row[at] ELSE IF at < 3 THEN row[at + 1] ELSE "none"]
Closed(row) ==
  LET second == IF row[2] = "none" THEN Without(row, 2) ELSE row
      first == IF second[1] = "none" THEN Without(second, 1) ELSE second
  IN IF first[1] = "none" THEN Without(first, 1) ELSE first
Kept(next) == IF app = "holds" THEN Closed(next) ELSE next
Beyond(place) == IF place \in Places THEN place ELSE focus
Beside(one, other) ==
  CASE one = "a" /\ other = "b" -> "ab"
    [] one = "b" /\ other = "a" -> "ba"
    [] one = "a" /\ other = "x" -> "ax"
    [] one = "b" /\ other = "x" -> "bx"
Settled == shows = cells

Init ==
  /\ page = "live"
  /\ app \in {"free", "holds"}
  /\ cells \in {Code(0), Code(3)}
  /\ shows = cells
  /\ focus = 0
  /\ announced = FALSE
  /\ completed = FALSE

Here == page = "live" /\ focus # 0

Ask(next, written, place, taken) ==
  /\ cells' = IF ~taken THEN cells ELSE Kept(next)
  /\ shows' = IF app = "free" \/ cells' # cells THEN cells' ELSE written
  /\ focus' = place
  /\ completed' = (Full(next) /\ ~(announced /\ Full(cells)))
  /\ announced' = Full(next)
  /\ UNCHANGED <<page, app>>

Turn(place, shown) ==
  /\ focus' = place
  /\ shows' = shown
  /\ completed' = FALSE
  /\ UNCHANGED <<page, app, cells, announced>>

Answers(taken) == taken \/ app = "holds"

Put(character, text, taken) ==
  Ask([cells EXCEPT ![focus] = character], [cells EXCEPT ![focus] = text],
      Beyond(focus + 1), taken)

Type(character, taken) ==
  /\ Here /\ cells[focus] # character /\ Answers(taken)
  /\ Put(character, character, taken)

Add(character, taken) ==
  /\ Here /\ cells[focus] \in Characters \ {character} /\ Answers(taken)
  /\ Put(character, Beside(cells[focus], character), taken)

Mistype(taken) ==
  /\ Here /\ Answers(taken)
  /\ Ask([cells EXCEPT ![focus] = "none"], [cells EXCEPT ![focus] = "x"], focus, taken)

addWrong ==
  /\ Here /\ cells[focus] # "none"
  /\ Turn(focus, [cells EXCEPT ![focus] = Beside(cells[focus], "x")])

Delete(taken) ==
  /\ Here /\ Answers(taken)
  /\ Ask([cells EXCEPT ![focus] = "none"], cells, focus, taken)

Backspace(taken) ==
  /\ Here /\ cells[focus] # "none" /\ Answers(taken)
  /\ Ask([cells EXCEPT ![focus] = "none"], cells,
         IF focus = 3 THEN focus ELSE Beyond(focus - 1), taken)

Paste(filled, taken) ==
  /\ Here /\ Answers(taken)
  /\ Settled
  /\ Ask(Code(filled), cells, IF filled = 3 THEN 3 ELSE filled + 1, taken)

typeAgain == Here /\ cells[focus] # "none" /\ Turn(Beyond(focus + 1), cells)
right == Here /\ Turn(Beyond(focus + 1), cells)
left == Here /\ Turn(Beyond(focus - 1), cells)
backOver == Here /\ cells[focus] = "none" /\ Turn(Beyond(focus - 1), cells)
blur == Here /\ Settled /\ Turn(0, cells)
Press(place) == page = "live" /\ Settled /\ focus # place /\ Turn(place, cells)

Write(filled) ==
  /\ page = "live" /\ app = "holds" /\ cells # Code(filled)
  /\ cells' = Code(filled)
  /\ shows' = Code(filled)
  /\ completed' = FALSE
  /\ UNCHANGED <<page, app, focus, announced>>

resetTheForm == page = "live" /\ Settled /\ Turn(focus, cells)

settle ==
  /\ page = "live" /\ ~Settled
  /\ shows' = cells
  /\ completed' = FALSE
  /\ UNCHANGED <<page, app, cells, focus, announced>>

leave ==
  /\ page = "live"
  /\ page' = "left"
  /\ focus' = 0
  /\ completed' = FALSE
  /\ UNCHANGED <<app, cells, shows, announced>>

type_a_taken == Type("a", TRUE) /\ TRUE
type_a_refused == Type("a", FALSE) /\ TRUE
type_b_taken == Type("b", TRUE) /\ TRUE
type_b_refused == Type("b", FALSE) /\ TRUE
add_a_taken == Add("a", TRUE) /\ TRUE
add_a_refused == Add("a", FALSE) /\ TRUE
add_b_taken == Add("b", TRUE) /\ TRUE
add_b_refused == Add("b", FALSE) /\ TRUE
mistype_taken == Mistype(TRUE) /\ TRUE
mistype_refused == Mistype(FALSE) /\ TRUE
delete_taken == Delete(TRUE) /\ TRUE
delete_refused == Delete(FALSE) /\ TRUE
backspace_taken == Backspace(TRUE) /\ TRUE
backspace_refused == Backspace(FALSE) /\ TRUE
pasteTwo_taken == Paste(2, TRUE) /\ TRUE
pasteTwo_refused == Paste(2, FALSE) /\ TRUE
pasteAll_taken == Paste(3, TRUE) /\ TRUE
pasteAll_refused == Paste(3, FALSE) /\ TRUE
press_1 == Press(1) /\ TRUE
press_2 == Press(2) /\ TRUE
press_3 == Press(3) /\ TRUE
write_0 == Write(0) /\ TRUE
write_2 == Write(2) /\ TRUE
write_3 == Write(3) /\ TRUE

TypedTaken == type_a_taken \/ type_b_taken \/ add_a_taken \/ add_b_taken
TypedRefused == type_a_refused \/ type_b_refused \/ add_a_refused \/ add_b_refused

Next ==
  \/ TypedTaken \/ TypedRefused \/ addWrong \/ mistype_taken \/ mistype_refused
  \/ delete_taken \/ delete_refused \/ backspace_taken \/ backspace_refused
  \/ pasteTwo_taken \/ pasteTwo_refused \/ pasteAll_taken \/ pasteAll_refused
  \/ typeAgain \/ right \/ left \/ backOver \/ blur
  \/ press_1 \/ press_2 \/ press_3
  \/ write_0 \/ write_2 \/ write_3
  \/ resetTheForm \/ settle \/ leave

Spec == Init /\ [][Next]_vars /\ WF_vars(settle)

theStateIsTyped ==
  /\ page \in {"live", "left"}
  /\ app \in {"free", "holds"}
  /\ cells \in Cells
  /\ shows \in [Places -> Texts]
  /\ focus \in 0..3
  /\ announced \in BOOLEAN
  /\ completed \in BOOLEAN

aHeldCodeHasNoGap == app = "holds" => cells = Closed(cells)

aFreePinInputShowsItsCellsButForARefusedCharacterBeside ==
  app = "free" =>
    \A place \in Places:
      \/ shows[place] = cells[place]
      \/ cells[place] # "none" /\ shows[place] = Beside(cells[place], "x")

onlyAFullCodeCompletes == completed /\ app = "free" => Full(cells)

aCodeCompletesOnceUntilACellIsEmpty ==
  [][announced /\ Full(cells) => ~completed']_vars

aTypedCharacterChangesOnlyItsOwnCell ==
  [][TypedTaken /\ (app = "free" \/ Full(cells)) =>
       \A place \in Places \ {focus}: cells'[place] = cells[place]]_vars

aRefusedChangeKeepsTheCells ==
  [][TypedRefused \/ addWrong \/ mistype_refused \/ delete_refused \/ backspace_refused
     \/ pasteTwo_refused \/ pasteAll_refused => cells' = cells]_vars

aFormResetKeepsTheCode == [][resetTheForm => cells' = cells /\ shows' = cells]_vars

aKeyKeepsTheFocusInThePinInput ==
  [][right \/ left \/ typeAgain \/ backOver \/ TypedTaken \/ backspace_taken => focus' # 0]_vars

aPinInputThatLeftIsNotWritten == [][page = "left" => shows' = shows]_vars

theCellsShowInTheEnd == ~Settled ~> (Settled \/ page = "left")
====
