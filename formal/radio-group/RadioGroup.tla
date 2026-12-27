---- MODULE RadioGroup ----

VARIABLES own, app, rule, ticked, owed
vars == <<own, app, rule, ticked, owed>>

Radios == {"a", "b"}
Items == Radios \cup {"c"}
Values == Items \cup {"none"}
Rules == {"free", "readOnly", "disabled"}

ValueOf(theirs, mine) == IF theirs = "unset" THEN mine ELSE theirs
Value == ValueOf(app, own)

RadioOf(value) == IF value \in Radios THEN value ELSE "none"

After(value, item) == IF rule = "readOnly" THEN value ELSE item

Shown(before, after, shows) == IF before # after THEN RadioOf(after) ELSE shows

Init ==
  /\ own \in Values
  /\ app \in Values \cup {"unset"}
  /\ rule \in Rules
  /\ ticked = RadioOf(ValueOf(app, own))
  /\ owed = FALSE

Write(theirs) ==
  /\ app # theirs
  /\ app' = theirs
  /\ ticked' = Shown(Value, ValueOf(theirs, own), ticked)
  /\ UNCHANGED <<own, rule, owed>>

Follow(next) ==
  /\ rule # next
  /\ rule' = next
  /\ UNCHANGED <<own, app, ticked, owed>>

Reaches(item) == item \in Radios => rule # "disabled" /\ ticked # item

Chooses(item, next) ==
  /\ ticked' = Shown(Value, next, IF item \in Radios THEN item ELSE ticked)
  /\ owed' = (item \in Radios \/ owed)

Press(item) ==
  /\ app = "unset"
  /\ Reaches(item)
  /\ own' = After(own, item)
  /\ Chooses(item, own')
  /\ UNCHANGED <<app, rule>>

Take(item) ==
  /\ app # "unset"
  /\ Reaches(item)
  /\ app' = After(app, item)
  /\ Chooses(item, app')
  /\ UNCHANGED <<own, rule>>

Refuse(item) ==
  /\ app # "unset"
  /\ Reaches(item)
  /\ Chooses(item, app)
  /\ UNCHANGED <<own, app, rule>>

look ==
  /\ owed
  /\ owed' = FALSE
  /\ ticked' = RadioOf(Value)
  /\ UNCHANGED <<own, app, rule>>

write_unset == Write("unset") /\ TRUE
write_none == Write("none") /\ TRUE
write_a == Write("a") /\ TRUE
write_b == Write("b") /\ TRUE
write_c == Write("c") /\ TRUE
follow_free == Follow("free") /\ TRUE
follow_readOnly == Follow("readOnly") /\ TRUE
follow_disabled == Follow("disabled") /\ TRUE
press_a == Press("a") /\ TRUE
press_b == Press("b") /\ TRUE
press_c == Press("c") /\ TRUE
take_a == Take("a") /\ TRUE
take_b == Take("b") /\ TRUE
take_c == Take("c") /\ TRUE
refuse_a == Refuse("a") /\ TRUE
refuse_b == Refuse("b") /\ TRUE
refuse_c == Refuse("c") /\ TRUE

Next ==
  \/ write_unset \/ write_none \/ write_a \/ write_b \/ write_c
  \/ follow_free \/ follow_readOnly \/ follow_disabled
  \/ press_a \/ press_b \/ press_c
  \/ take_a \/ take_b \/ take_c
  \/ refuse_a \/ refuse_b \/ refuse_c
  \/ look

Spec == Init /\ [][Next]_vars /\ WF_vars(look)

theStateIsTyped ==
  /\ own \in Values
  /\ app \in Values \cup {"unset"}
  /\ rule \in Rules
  /\ ticked \in Radios \cup {"none"}
  /\ owed \in BOOLEAN

aSettledGroupShowsItsValue == ~owed => ticked = RadioOf(Value)

Heard(item) ==
  CASE item = "a" -> press_a \/ take_a
    [] item = "b" -> press_b \/ take_b
    [] item = "c" -> press_c \/ take_c

Refused == refuse_a \/ refuse_b \/ refuse_c

aPressChoosesItsOwnItem ==
  [][\A item \in Items : Heard(item) /\ rule # "readOnly" => Value' = item]_vars

aReadOnlyGroupKeepsItsValue ==
  [][\A item \in Items : Heard(item) /\ rule = "readOnly" => Value' = Value]_vars

aRefusedPressKeepsTheValue == [][Refused => Value' = Value]_vars

aDisabledGroupTakesNoPressOfARadio ==
  [][rule = "disabled" => ~(Heard("a") \/ Heard("b") \/ refuse_a \/ refuse_b)]_vars

theOwnValueWaitsWhileTheAppHolds == [][app # "unset" => own' = own]_vars

anOwedLookComes == owed ~> ~owed
====
