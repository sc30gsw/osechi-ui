---- MODULE PickerInput ----
EXTENDS Naturals, Sequences

Types == {"default", "multiple", "range"}

VARIABLES type, opened, value, draft, asked, valueHeld, openedHeld, drafting, closeOnChange
rules == <<type, valueHeld, openedHeld, drafting, closeOnChange>>
vars == <<type, opened, value, draft, asked, valueHeld, openedHeld, drafting, closeOnChange>>

Given ==
  CASE type = "default" -> <<<<0>>, <<1>>, <<2>>>>
    [] type = "multiple" -> <<<<>>, <<1>>, <<1, 2>>>>
    [] type = "range" -> <<<<0, 0>>, <<1, 0>>, <<1, 2>>>>

Empty == Given[1]
IsHalf(dates) == type = "range" /\ dates[1] # 0 /\ dates[2] = 0

Init ==
  /\ type \in Types
  /\ opened = FALSE
  /\ value \in {Given[1], Given[2], Given[3]}
  /\ draft = value
  /\ asked = <<>>
  /\ valueHeld \in BOOLEAN
  /\ openedHeld \in BOOLEAN
  /\ drafting \in BOOLEAN
  /\ closeOnChange \in BOOLEAN

Closed(isAsked) == IF isAsked /\ ~openedHeld THEN FALSE ELSE opened

Settle(isOpen, dates, asks) ==
  LET isEmptied == opened /\ ~isOpen /\ IsHalf(dates) IN
  /\ opened' = isOpen
  /\ value' = IF isEmptied /\ ~valueHeld THEN Empty ELSE dates
  /\ asked' = IF isEmptied THEN Append(asks, Empty) ELSE asks
  /\ draft' = IF isOpen # opened \/ value' # value THEN value' ELSE draft
  /\ UNCHANGED rules

Taken(dates) == IF valueHeld THEN value ELSE dates

Closes(dates) ==
  /\ closeOnChange
  /\ \/ type = "default"
     \/ type = "range" /\ dates[1] # 0 /\ dates[2] # 0

open ==
  /\ ~opened
  /\ Settle(~openedHeld, value, <<>>)

Choose(at) ==
  LET dates == Given[at] IN
  /\ opened
  /\ IF drafting
     THEN /\ draft' = dates
          /\ asked' = <<>>
          /\ UNCHANGED <<opened, value, rules>>
     ELSE Settle(Closed(Closes(dates)), Taken(dates), <<dates>>)

submit ==
  /\ opened
  /\ drafting
  /\ ~IsHalf(draft)
  /\ IF draft = value
     THEN Settle(Closed(TRUE), value, <<>>)
     ELSE Settle(Closed(TRUE), Taken(draft), <<draft>>)

clear ==
  /\ value # Empty
  /\ Settle(Closed(Closes(Empty)), Taken(Empty), <<Empty>>)

dismiss ==
  /\ opened
  /\ Settle(Closed(TRUE), value, <<>>)

show ==
  /\ openedHeld
  /\ ~opened
  /\ Settle(TRUE, value, <<>>)

hide ==
  /\ openedHeld
  /\ opened
  /\ Settle(FALSE, value, <<>>)

Give(at) ==
  /\ valueHeld
  /\ Settle(opened, Given[at], <<>>)

choose_1 == Choose(1) /\ TRUE
choose_2 == Choose(2) /\ TRUE
choose_3 == Choose(3) /\ TRUE

choose == choose_1 \/ choose_2 \/ choose_3

give_1 == Give(1) /\ TRUE
give_2 == Give(2) /\ TRUE
give_3 == Give(3) /\ TRUE

give == give_1 \/ give_2 \/ give_3

Next == open \/ choose \/ submit \/ clear \/ dismiss \/ show \/ hide \/ give

Spec == Init /\ [][Next]_vars

aClosedDropdownHoldsNoDraft == ~opened => draft = value

onlyAShownDraftDiffersFromTheValue == draft # value => opened /\ drafting

aDraftAsksForNothing ==
  [][choose /\ drafting => asked' = <<>> /\ opened' = opened]_vars

aHeldValueChangesOnlyFromOutside ==
  [][valueHeld /\ value' # value => give]_vars

aHeldDropdownChangesOnlyFromOutside ==
  [][openedHeld /\ opened' # opened => show \/ hide]_vars

anInputTakesWhatItAsksForLast ==
  [][~valueHeld /\ asked' # <<>> => value' = asked'[Len(asked')]]_vars

noHalfRangeIsLeftBehind ==
  [][opened /\ ~opened' /\ ~valueHeld => ~IsHalf(value')]_vars

noHalfDraftIsSubmitted ==
  [][submit => \A at \in DOMAIN asked' : ~IsHalf(asked'[at])]_vars

severalDatesKeepTheDropdownOpen ==
  [][choose /\ type = "multiple" => opened']_vars
====
