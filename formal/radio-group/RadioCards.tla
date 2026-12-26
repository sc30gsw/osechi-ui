---- MODULE RadioCards ----
EXTENDS Naturals

VARIABLES value, off, focus
vars == <<value, off, focus>>

Cards == {"a", "b", "c"}
CardAt == <<"a", "b", "c">>
PlaceOf(card) == CHOOSE at \in 1..3 : CardAt[at] = card

Enabled == {card \in Cards : ~off[card]}

FirstEnabled ==
  IF Enabled = {} THEN "none"
  ELSE CHOOSE card \in Enabled : \A other \in Enabled : PlaceOf(card) <= PlaceOf(other)

Stop == IF value \in Enabled THEN value ELSE FirstEnabled

Walked(from, steps) == CardAt[((PlaceOf(from) - 1 + steps) % 3) + 1]

StepsTo(from, by) ==
  CHOOSE steps \in 1..3 :
    /\ Walked(from, steps * by) \in Enabled
    /\ \A fewer \in 1..(steps - 1) : Walked(from, fewer * by) \notin Enabled

Forward == 1
Backward == 2

Beside(from, by) == Walked(from, StepsTo(from, by) * by)

Init ==
  /\ value \in Cards \cup {"none"}
  /\ off \in [Cards -> BOOLEAN]
  /\ focus = "none"

Write(next) ==
  /\ value # next
  /\ value' = next
  /\ UNCHANGED <<off, focus>>

Switch(card) ==
  /\ focus # card
  /\ off' = [off EXCEPT ![card] = ~off[card]]
  /\ UNCHANGED <<value, focus>>

tab ==
  /\ focus = "none"
  /\ Stop # "none"
  /\ focus' = Stop
  /\ UNCHANGED <<value, off>>

leave ==
  /\ focus # "none"
  /\ focus' = "none"
  /\ UNCHANGED <<value, off>>

Take(by) ==
  /\ focus # "none"
  /\ focus' = Beside(focus, by)
  /\ value' = focus'
  /\ UNCHANGED off

Refuse(by) ==
  /\ focus # "none"
  /\ focus' = Beside(focus, by)
  /\ UNCHANGED <<value, off>>

write_none == Write("none") /\ TRUE
write_a == Write("a") /\ TRUE
write_b == Write("b") /\ TRUE
write_c == Write("c") /\ TRUE
switch_a == Switch("a") /\ TRUE
switch_b == Switch("b") /\ TRUE
switch_c == Switch("c") /\ TRUE
take_next == Take(Forward) /\ TRUE
take_previous == Take(Backward) /\ TRUE
refuse_next == Refuse(Forward) /\ TRUE
refuse_previous == Refuse(Backward) /\ TRUE

Next ==
  \/ write_none \/ write_a \/ write_b \/ write_c
  \/ switch_a \/ switch_b \/ switch_c
  \/ tab \/ leave
  \/ take_next \/ take_previous \/ refuse_next \/ refuse_previous

Spec == Init /\ [][Next]_vars

theStateIsTyped ==
  /\ value \in Cards \cup {"none"}
  /\ off \in [Cards -> BOOLEAN]
  /\ focus \in Cards \cup {"none"}

tabReachesTheGroupWhileACardIsEnabled == (Stop = "none") <=> (Enabled = {})

theChosenCardIsTheTabStop == value \in Enabled => Stop = value

theFocusIsNeverOnADisabledCard == focus # "none" => focus \in Enabled

Taken == take_next \/ take_previous
Moved == Taken \/ refuse_next \/ refuse_previous

anArrowChoosesTheCardItFocuses == [][Taken => value' = focus' /\ Stop' = focus']_vars

GoesToTheNextEnabled(by) ==
  \A steps \in 1..3 :
    Walked(focus, steps * by) \in Enabled =>
      \E fewer \in 1..steps : Walked(focus, fewer * by) = focus'

anArrowGoesToTheNextEnabledCard ==
  [][ /\ take_next \/ refuse_next => GoesToTheNextEnabled(Forward)
      /\ take_previous \/ refuse_previous => GoesToTheNextEnabled(Backward) ]_vars

anArrowLeavesACardWhileAnotherIsEnabled ==
  [][Moved /\ Enabled # {focus} => focus' # focus]_vars

aPassOfTheFocusChoosesNothing == [][tab \/ leave => value' = value]_vars
====
