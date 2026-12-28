---- MODULE DateInput ----
EXTENDS Naturals, Sequences

VARIABLES opened, value, typed, beside, asked, valueHeld, openedHeld, fixOnBlur, canEmpty
rules == <<valueHeld, openedHeld, fixOnBlur, canEmpty>>
vars == <<opened, value, typed, beside, asked, valueHeld, openedHeld, fixOnBlur, canEmpty>>

Empty == 0
Dates == {1, 2}
Values == {Empty} \union Dates
NoDate == 3
Nothing == 4

Init ==
  /\ opened = FALSE
  /\ value \in Values
  /\ typed = Nothing
  /\ beside = value
  /\ asked = <<>>
  /\ valueHeld \in BOOLEAN
  /\ openedHeld \in BOOLEAN
  /\ fixOnBlur \in BOOLEAN
  /\ canEmpty \in BOOLEAN

Shown(isOpen) == IF openedHeld THEN opened ELSE isOpen
Taken(date) == IF valueHeld THEN value ELSE date

Written(text, date, asks) ==
  /\ value' = IF asks = <<>> THEN value ELSE Taken(date)
  /\ asked' = asks
  /\ typed' = text
  /\ beside' = IF text = Nothing THEN value' ELSE date
  /\ UNCHANGED rules

Kept ==
  /\ asked' = <<>>
  /\ UNCHANGED <<value, typed, beside, rules>>

open ==
  /\ ~opened
  /\ opened' = Shown(TRUE)
  /\ Kept

dismiss ==
  /\ opened
  /\ opened' = Shown(FALSE)
  /\ Kept

blur ==
  /\ opened' = Shown(FALSE)
  /\ IF fixOnBlur THEN Written(Nothing, value, <<>>) ELSE Kept

Type(text) ==
  /\ opened' = Shown(TRUE)
  /\ IF text \in Dates \/ (text = Empty /\ canEmpty)
     THEN Written(text, text, <<text>>)
     ELSE Written(text, value, <<>>)

type_0 == Type(0) /\ TRUE
type_1 == Type(1) /\ TRUE
type_2 == Type(2) /\ TRUE
type_3 == Type(NoDate) /\ TRUE

type == type_0 \/ type_1 \/ type_2 \/ type_3

Choose(date) ==
  /\ opened
  /\ opened' = Shown(FALSE)
  /\ Written(Nothing, date, <<date>>)

choose_0 == Choose(0) /\ canEmpty
choose_1 == Choose(1) /\ TRUE
choose_2 == Choose(2) /\ TRUE

choose == choose_0 \/ choose_1 \/ choose_2

clear ==
  /\ canEmpty
  /\ value # Empty
  /\ opened' = Shown(FALSE)
  /\ Written(Nothing, Empty, <<Empty>>)

Give(date) ==
  /\ date # value
  /\ value' = date
  /\ asked' = <<>>
  /\ typed' = IF beside = date THEN typed ELSE Nothing
  /\ beside' = date
  /\ UNCHANGED <<opened, rules>>

give_0 == Give(0) /\ TRUE
give_1 == Give(1) /\ TRUE
give_2 == Give(2) /\ TRUE

give == give_0 \/ give_1 \/ give_2

show ==
  /\ openedHeld
  /\ opened' = ~opened
  /\ Kept

Next == open \/ dismiss \/ blur \/ type \/ choose \/ clear \/ give \/ show

Spec == Init /\ [][Next]_vars

aTextWithADateIsTheValueOfAnInputThatHoldsItsOwn ==
  ~valueHeld /\ typed \in Dates => value = typed

aBlurShowsTheValueAgain ==
  [][blur /\ fixOnBlur => typed' = Nothing]_vars

aTextIsKeptWhileItIsTyped ==
  [][type => typed' # Nothing]_vars

aTextWithoutADateAsksForNothing ==
  [][type_3 => asked' = <<>>]_vars

onlyAnInputThatCanBeEmptyAsksForNoDate ==
  [][~canEmpty => \A at \in DOMAIN asked' : asked'[at] # Empty]_vars

aValueFromElsewhereReplacesTheText ==
  [][value' # value /\ asked' = <<>> /\ typed' # Nothing => value' = beside]_vars

aHeldValueChangesOnlyFromOutside ==
  [][valueHeld /\ value' # value => asked' = <<>>]_vars

aHeldDropdownChangesOnlyFromOutside ==
  [][openedHeld /\ opened' # opened => show]_vars
====
