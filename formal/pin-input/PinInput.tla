---- MODULE PinInput ----
EXTENDS Naturals

VARIABLES page, app, cells, shows, focus, announced, completed
vars == <<page, app, cells, shows, focus, announced, completed>>

Places == 1..3
Cells == [Places -> {"none", "a"}]
Code(filled) == [place \in Places |-> IF place <= filled THEN "a" ELSE "none"]
Count(row) ==
  (IF row[1] = "none" THEN 0 ELSE 1) + (IF row[2] = "none" THEN 0 ELSE 1)
    + (IF row[3] = "none" THEN 0 ELSE 1)
Full(row) == Count(row) = 3
Settled == shows = cells
Beside(place) == IF place \in Places THEN place ELSE focus

Init ==
  /\ page = "live"
  /\ app \in {"free", "holds"}
  /\ cells \in {Code(0), Code(3)}
  /\ shows = cells
  /\ focus = 0
  /\ announced = FALSE
  /\ completed = FALSE

Ready == page = "live" /\ Settled

Ask(next, written, place, taken) ==
  /\ cells' = IF ~taken THEN cells ELSE IF app = "holds" THEN Code(Count(next)) ELSE next
  /\ shows' = IF app = "free" \/ cells' # cells THEN cells' ELSE written
  /\ focus' = place
  /\ completed' = (Full(next) /\ ~(announced /\ Full(cells)))
  /\ announced' = Full(next)
  /\ UNCHANGED <<page, app>>

Move(place) ==
  /\ focus' = place
  /\ completed' = FALSE
  /\ UNCHANGED <<page, app, cells, shows, announced>>

Answers(taken) == taken \/ app = "holds"

Type(taken) ==
  /\ Ready /\ focus # 0 /\ cells[focus] = "none" /\ Answers(taken)
  /\ LET next == [cells EXCEPT ![focus] = "a"]
     IN Ask(next, next, Beside(focus + 1), taken)

Mistype(taken) ==
  /\ Ready /\ focus # 0 /\ Answers(taken)
  /\ Ask([cells EXCEPT ![focus] = "none"], [cells EXCEPT ![focus] = "x"], focus, taken)

Delete(taken) ==
  /\ Ready /\ focus # 0 /\ Answers(taken)
  /\ Ask([cells EXCEPT ![focus] = "none"], cells, focus, taken)

Backspace(taken) ==
  /\ Ready /\ focus # 0 /\ cells[focus] = "a" /\ Answers(taken)
  /\ Ask([cells EXCEPT ![focus] = "none"], cells,
         IF focus = 3 THEN focus ELSE Beside(focus - 1), taken)

Paste(filled, taken) ==
  /\ Ready /\ focus # 0 /\ Answers(taken)
  /\ Ask(Code(filled), cells, IF filled = 3 THEN 3 ELSE filled + 1, taken)

typeAgain == Ready /\ focus # 0 /\ cells[focus] = "a" /\ Move(Beside(focus + 1))
right == Ready /\ focus # 0 /\ Move(Beside(focus + 1))
left == Ready /\ focus # 0 /\ Move(Beside(focus - 1))
backOver == Ready /\ focus # 0 /\ cells[focus] = "none" /\ Move(Beside(focus - 1))
blur == Ready /\ focus # 0 /\ Move(0)
Press(place) == Ready /\ focus # place /\ Move(place)

Write(filled) ==
  /\ page = "live" /\ app = "holds" /\ cells # Code(filled)
  /\ cells' = Code(filled)
  /\ shows' = Code(filled)
  /\ completed' = FALSE
  /\ UNCHANGED <<page, app, focus, announced>>

resetTheForm == Ready /\ Move(focus)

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

type_taken == Type(TRUE) /\ TRUE
type_refused == Type(FALSE) /\ TRUE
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

Next ==
  \/ type_taken \/ type_refused \/ mistype_taken \/ mistype_refused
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
  /\ shows \in [Places -> {"none", "a", "x"}]
  /\ focus \in 0..3
  /\ announced \in BOOLEAN
  /\ completed \in BOOLEAN

aHeldCodeHasNoGap == app = "holds" => cells = Code(Count(cells))

aFreePinInputAlwaysShowsItsCells == app = "free" => Settled

onlyAFullCodeCompletes == completed /\ app = "free" => Full(cells)

aCodeCompletesOnceUntilACellIsEmpty ==
  [][announced /\ Full(cells) => ~completed']_vars

aRefusedChangeKeepsTheCells ==
  [][type_refused \/ mistype_refused \/ delete_refused \/ backspace_refused
     \/ pasteTwo_refused \/ pasteAll_refused => cells' = cells]_vars

aFormResetKeepsTheCode == [][resetTheForm => cells' = cells /\ shows' = cells]_vars

aKeyKeepsTheFocusInThePinInput ==
  [][right \/ left \/ typeAgain \/ backOver \/ type_taken \/ backspace_taken => focus' # 0]_vars

aPinInputThatLeftIsNotWritten == [][page = "left" => shows' = shows]_vars

theCellsShowInTheEnd == ~Settled ~> (Settled \/ page = "left")
====
