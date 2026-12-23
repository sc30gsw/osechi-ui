---- MODULE DatesSelection ----
EXTENDS Naturals, Sequences

Types == {"default", "multiple", "range"}
Controls == {1, 3, 5}
Dates == 1..6

VARIABLES type, value, hovered, asked, controlled, allowDeselect, allowSingle
rules == <<controlled, allowDeselect, allowSingle>>
vars == <<type, value, hovered, asked, controlled, allowDeselect, allowSingle>>

Period(date) == (date + 1) \div 2
Same(one, other) == one # 0 /\ other # 0 /\ Period(one) = Period(other)

Given(kind) ==
  CASE kind = "default" -> <<<<0>>, <<4>>, <<1>>>>
    [] kind = "multiple" -> <<<<>>, <<4>>, <<4, 1>>>>
    [] kind = "range" -> <<<<0, 0>>, <<4, 0>>, <<1, 5>>, <<0, 3>>>>

Init ==
  /\ type \in Types
  /\ value = Given(type)[1]
  /\ hovered = 0
  /\ asked = <<>>
  /\ controlled \in BOOLEAN
  /\ allowDeselect \in BOOLEAN
  /\ allowSingle \in BOOLEAN

PickedStart == IF type = "range" /\ value[2] = 0 THEN value[1] ELSE 0

Settled(kind, dates) ==
  IF kind = "range" /\ (dates[1] = 0 <=> dates[2] = 0) THEN 0 ELSE hovered

RangeAfter(date) ==
  CASE PickedStart = 0 -> <<date, 0>>
    [] Same(date, PickedStart) /\ ~allowSingle -> <<0, 0>>
    [] date < PickedStart -> <<date, PickedStart>>
    [] OTHER -> <<PickedStart, date>>

ValueAfter(date) ==
  CASE type = "range" -> RangeAfter(date)
    [] type = "multiple" ->
         LET kept == SelectSeq(value, LAMBDA each : ~Same(each, date))
         IN IF Len(kept) < Len(value) THEN kept ELSE Append(value, date)
    [] type = "default" ->
         IF allowDeselect /\ Same(value[1], date) THEN <<0>> ELSE <<date>>

Pick(date) ==
  /\ asked' = <<ValueAfter(date)>>
  /\ value' = IF controlled THEN value ELSE ValueAfter(date)
  /\ hovered' = IF type = "range" THEN 0 ELSE hovered
  /\ UNCHANGED <<type, rules>>

Hover(date) ==
  /\ hovered' = IF PickedStart = 0 THEN hovered ELSE date
  /\ asked' = <<>>
  /\ UNCHANGED <<type, value, rules>>

leave ==
  /\ hovered' = IF type = "range" THEN 0 ELSE hovered
  /\ asked' = <<>>
  /\ UNCHANGED <<type, value, rules>>

Give(at) ==
  /\ controlled
  /\ value' = Given(type)[at]
  /\ hovered' = Settled(type, value')
  /\ asked' = <<>>
  /\ UNCHANGED <<type, rules>>

Preset(at) ==
  LET dates == Given(type)[at] IN
  /\ asked' = IF dates = <<>> THEN <<>> ELSE <<dates>>
  /\ value' = IF controlled \/ dates = <<>> THEN value ELSE dates
  /\ hovered' = Settled(type, value')
  /\ UNCHANGED <<type, rules>>

Become(kind, at) ==
  /\ type # kind
  /\ type' = kind
  /\ value' = Given(kind)[at]
  /\ hovered' = Settled(kind, value')
  /\ asked' = IF controlled THEN <<>> ELSE <<value'>>
  /\ UNCHANGED rules

pick_1 == Pick(1) /\ TRUE
pick_3 == Pick(3) /\ TRUE
pick_5 == Pick(5) /\ TRUE

pick == pick_1 \/ pick_3 \/ pick_5

hover_1 == Hover(1) /\ TRUE
hover_3 == Hover(3) /\ TRUE
hover_5 == Hover(5) /\ TRUE

hover == hover_1 \/ hover_3 \/ hover_5

give_1 == 1 \in DOMAIN Given(type) /\ Give(1)
give_2 == 2 \in DOMAIN Given(type) /\ Give(2)
give_3 == 3 \in DOMAIN Given(type) /\ Give(3)
give_4 == 4 \in DOMAIN Given(type) /\ Give(4)

give == give_1 \/ give_2 \/ give_3 \/ give_4

preset_1 == 1 \in DOMAIN Given(type) /\ Preset(1)
preset_2 == 2 \in DOMAIN Given(type) /\ Preset(2)
preset_3 == 3 \in DOMAIN Given(type) /\ Preset(3)
preset_4 == 4 \in DOMAIN Given(type) /\ Preset(4)

preset == preset_1 \/ preset_2 \/ preset_3 \/ preset_4

toDefault_1 == Become("default", 1) /\ TRUE
toDefault_2 == Become("default", 2) /\ TRUE
toDefault_3 == Become("default", 3) /\ TRUE

toDefault == toDefault_1 \/ toDefault_2 \/ toDefault_3

toMultiple_1 == Become("multiple", 1) /\ TRUE
toMultiple_2 == Become("multiple", 2) /\ TRUE
toMultiple_3 == Become("multiple", 3) /\ TRUE

toMultiple == toMultiple_1 \/ toMultiple_2 \/ toMultiple_3

toRange_1 == Become("range", 1) /\ TRUE
toRange_2 == Become("range", 2) /\ TRUE
toRange_3 == Become("range", 3) /\ TRUE
toRange_4 == Become("range", 4) /\ TRUE

toRange == toRange_1 \/ toRange_2 \/ toRange_3 \/ toRange_4

Next ==
  \/ pick \/ hover \/ leave \/ give \/ preset
  \/ toDefault \/ toMultiple \/ toRange

Spec == Init /\ [][Next]_vars

Members(dates) == {dates[at] : at \in DOMAIN dates}
Half(dates) == dates[1] # 0 /\ dates[2] = 0

everyValueFitsItsType ==
  /\ type \in Types
  /\ hovered \in Controls \cup {0}
  /\ type = "default" => Len(value) = 1 /\ value[1] \in Dates \cup {0}
  /\ type = "multiple" => Members(value) \subseteq Dates
  /\ type = "range" => Len(value) = 2 /\ Members(value) \subseteq Dates \cup {0}

aWholeOrEmptyRangeHasNoHover ==
  type = "range" /\ (value[1] = 0 <=> value[2] = 0) => hovered = 0

anAskedRangeIsInOrder ==
  type = "range" /\ asked # <<>> => asked[1][2] = 0 \/ asked[1][1] <= asked[1][2]

anAskedRangeInOnePeriodIsAllowed ==
  type = "range" /\ asked # <<>> /\ Same(asked[1][1], asked[1][2]) => allowSingle

aPeriodIsAskedForOnce ==
  type = "multiple" /\ asked # <<>> =>
    \A one, other \in DOMAIN asked[1] : Same(asked[1][one], asked[1][other]) => one = other

aControlledValueChangesOnlyFromOutside ==
  [][controlled /\ value' # value => give \/ type' # type]_vars

anUncontrolledPickerTakesWhatItAsksFor ==
  [][~controlled /\ asked' # <<>> => value' = asked'[1]]_vars

onlyADeselectEmptiesASingleValue ==
  [][pick /\ type = "default" /\ asked'[1] = <<0>> => allowDeselect]_vars

theSecondPickKeepsTheStartOrTakesItBack ==
  [][pick /\ PickedStart # 0 =>
       \/ PickedStart \in Members(asked'[1]) /\ ~Half(asked'[1])
       \/ asked'[1] = <<0, 0>> /\ ~allowSingle]_vars

aPickOfARangeEndsTheHover ==
  [][pick /\ type = "range" => hovered' = 0]_vars
====
