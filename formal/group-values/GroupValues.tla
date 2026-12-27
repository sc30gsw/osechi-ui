---- MODULE GroupValues ----
EXTENDS Naturals, Sequences

VARIABLES own, app, rule, ticked, owed
vars == <<own, app, rule, ticked, owed>>

Items == {"a", "c"}
Lists == {<<>>, <<"a">>, <<"c">>, <<"a", "c">>, <<"c", "a">>}
None == <<"none">>
Rules == {"free", "limit", "readOnly", "disabled"}
Limit == 1

Has(list, item) == \E at \in 1..Len(list) : list[at] = item
Without(list, item) == SelectSeq(list, LAMBDA each : each # item)

ValueOf(theirs, mine) == IF theirs = None THEN mine ELSE theirs
Value == ValueOf(app, own)

IsFull(list, item) == rule = "limit" /\ ~Has(list, item) /\ Len(list) >= Limit
Locked(list, item) == rule = "disabled" \/ IsFull(list, item)

After(list, item) ==
  IF rule = "readOnly" \/ IsFull(list, item) THEN list
  ELSE IF Has(list, item) THEN Without(list, item)
  ELSE Append(list, item)

Shown(before, after, shows) == IF before # after THEN Has(after, "a") ELSE shows

Init ==
  /\ own \in Lists
  /\ app \in Lists \cup {None}
  /\ rule \in Rules
  /\ ticked = Has(ValueOf(app, own), "a")
  /\ owed = FALSE

Write(theirs) ==
  /\ app # theirs
  /\ app' = theirs
  /\ ticked' = Has(ValueOf(theirs, own), "a")
  /\ UNCHANGED <<own, rule, owed>>

Follow(next) ==
  /\ rule # next
  /\ rule' = next
  /\ UNCHANGED <<own, app, ticked, owed>>

Reaches(item) == item = "a" => ~Locked(Value, item)

Toggles(item, next) ==
  /\ ticked' = Shown(Value, next, IF item = "a" THEN ~ticked ELSE ticked)
  /\ owed' = (item = "a" \/ owed)

Press(item) ==
  /\ app = None
  /\ Reaches(item)
  /\ own' = After(own, item)
  /\ Toggles(item, own')
  /\ UNCHANGED <<app, rule>>

Take(item) ==
  /\ app # None
  /\ Reaches(item)
  /\ app' = After(app, item)
  /\ Toggles(item, app')
  /\ UNCHANGED <<own, rule>>

Refuse(item) ==
  /\ app # None
  /\ Reaches(item)
  /\ Toggles(item, app)
  /\ UNCHANGED <<own, app, rule>>

look ==
  /\ owed
  /\ owed' = FALSE
  /\ ticked' = Has(Value, "a")
  /\ UNCHANGED <<own, app, rule>>

write_none == Write(None) /\ TRUE
write_empty == Write(<<>>) /\ TRUE
write_a == Write(<<"a">>) /\ TRUE
write_c == Write(<<"c">>) /\ TRUE
write_a_c == Write(<<"a", "c">>) /\ TRUE
write_c_a == Write(<<"c", "a">>) /\ TRUE
follow_free == Follow("free") /\ TRUE
follow_limit == Follow("limit") /\ TRUE
follow_readOnly == Follow("readOnly") /\ TRUE
follow_disabled == Follow("disabled") /\ TRUE
press_a == Press("a") /\ TRUE
press_c == Press("c") /\ TRUE
take_a == Take("a") /\ TRUE
take_c == Take("c") /\ TRUE
refuse_a == Refuse("a") /\ TRUE
refuse_c == Refuse("c") /\ TRUE

Next ==
  \/ write_none \/ write_empty \/ write_a \/ write_c \/ write_a_c \/ write_c_a
  \/ follow_free \/ follow_limit \/ follow_readOnly \/ follow_disabled
  \/ press_a \/ press_c \/ take_a \/ take_c \/ refuse_a \/ refuse_c
  \/ look

Spec == Init /\ [][Next]_vars /\ WF_vars(look)

theStateIsTyped ==
  /\ own \in Lists
  /\ app \in Lists \cup {None}
  /\ rule \in Rules
  /\ ticked \in BOOLEAN
  /\ owed \in BOOLEAN

aSettledBoxShowsTheValue == ~owed => ticked = Has(Value, "a")

Pressed == press_a \/ press_c \/ take_a \/ take_c

aPressNeverGoesOverTheLimit ==
  [][Pressed /\ rule = "limit" /\ Len(Value') > Len(Value) => Len(Value') <= Limit]_vars

aFullGroupStillGivesUpAValue ==
  \A item \in Items :
    rule = "limit" /\ Has(Value, item) =>
      Reaches(item) /\ Len(After(Value, item)) < Len(Value)

aReadOnlyGroupKeepsItsValue ==
  [][Pressed /\ rule = "readOnly" => Value' = Value]_vars

aDisabledGroupTakesNoPressOfABox ==
  [][rule = "disabled" => ~(press_a \/ take_a \/ refuse_a)]_vars

aPressChangesOneValueAndKeepsTheOrder ==
  [][Pressed /\ Value' # Value =>
       \E item \in Items : Value' = Append(Value, item) \/ Value' = Without(Value, item)]_vars

PressedOn(item) ==
  IF item = "a" THEN press_a \/ take_a ELSE press_c \/ take_c

aPressFlipsItsOwnItemAlone ==
  [][\A item \in Items :
       PressedOn(item) /\ rule # "readOnly" /\ ~IsFull(Value, item) =>
         \A each \in Items :
           Has(Value', each) = IF each = item THEN ~Has(Value, each) ELSE Has(Value, each)]_vars

theOwnValueWaitsWhileTheAppHolds ==
  [][app # None => own' = own]_vars

anOwedLookComes == owed ~> ~owed
====
