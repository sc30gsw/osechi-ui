---- MODULE NativeSelect ----
EXTENDS Naturals, Sequences

VARIABLES page, value, options, shows, owed
vars == <<page, value, options, shows, owed>>

Texts == {"a", "b"}
Values == Texts \cup {"none"}
On(text) == [text |-> text, disabled |-> FALSE]
Off(text) == [text |-> text, disabled |-> TRUE]
Lists == {<<>>, <<On("a")>>, <<Off("a")>>, <<On("a"), On("b")>>, <<On("b"), On("a")>>,
          <<Off("a"), On("b")>>}

FirstOf(places) == IF places = {} THEN 0 ELSE CHOOSE at \in places : \A other \in places : at <= other
PlaceOf(text, list) == FirstOf({at \in 1..Len(list) : list[at].text = text})
FirstEnabled(list) == FirstOf({at \in 1..Len(list) : ~list[at].disabled})

ToShow(held, list, now) ==
  IF held = "none" THEN now
  ELSE IF PlaceOf(held, list) # 0 THEN PlaceOf(held, list)
  ELSE IF FirstEnabled(list) # 0 THEN FirstEnabled(list)
  ELSE now

Init ==
  /\ page = "live"
  /\ value \in Values
  /\ options \in Lists
  /\ shows = ToShow(value, options, FirstEnabled(options))
  /\ owed = FALSE

Write(held) ==
  /\ value # held
  /\ value' = held
  /\ shows' = IF page = "live" THEN ToShow(held, options, shows) ELSE shows
  /\ UNCHANGED <<page, options, owed>>

Choose(text) ==
  /\ page = "live"
  /\ PlaceOf(text, options) \notin {0, shows}
  /\ ~options[PlaceOf(text, options)].disabled
  /\ shows' = PlaceOf(text, options)
  /\ owed' = TRUE
  /\ UNCHANGED <<page, options>>

Take(text) ==
  /\ Choose(text)
  /\ value' = text

Refuse(text) ==
  /\ Choose(text)
  /\ UNCHANGED value

Remake(list) ==
  /\ page = "live"
  /\ options' = list
  /\ shows' = FirstEnabled(list)
  /\ owed' = TRUE
  /\ UNCHANGED <<page, value>>

Edit(list) ==
  /\ page = "live"
  /\ options # list
  /\ shows # 0
  /\ Len(options) = Len(list)
  /\ options' = list
  /\ owed' = TRUE
  /\ UNCHANGED <<page, value, shows>>

resetTheForm ==
  /\ page = "live"
  /\ shows' = FirstEnabled(options)
  /\ UNCHANGED <<page, value, options, owed>>

look ==
  /\ owed
  /\ owed' = FALSE
  /\ shows' = ToShow(value, options, shows)
  /\ UNCHANGED <<page, value, options>>

leave ==
  /\ page = "live"
  /\ page' = "left"
  /\ owed' = FALSE
  /\ UNCHANGED <<value, options, shows>>

write_none == Write("none") /\ TRUE
write_a == Write("a") /\ TRUE
write_b == Write("b") /\ TRUE
take_a == Take("a") /\ TRUE
take_b == Take("b") /\ TRUE
refuse_a == Refuse("a") /\ TRUE
refuse_b == Refuse("b") /\ TRUE
remake_none == Remake(<<>>) /\ TRUE
remake_a == Remake(<<On("a")>>) /\ TRUE
remake_aOff == Remake(<<Off("a")>>) /\ TRUE
remake_a_b == Remake(<<On("a"), On("b")>>) /\ TRUE
remake_b_a == Remake(<<On("b"), On("a")>>) /\ TRUE
remake_aOff_b == Remake(<<Off("a"), On("b")>>) /\ TRUE
edit_a == Edit(<<On("a")>>) /\ TRUE
edit_aOff == Edit(<<Off("a")>>) /\ TRUE
edit_a_b == Edit(<<On("a"), On("b")>>) /\ TRUE
edit_b_a == Edit(<<On("b"), On("a")>>) /\ TRUE
edit_aOff_b == Edit(<<Off("a"), On("b")>>) /\ TRUE

Next ==
  \/ write_none \/ write_a \/ write_b
  \/ take_a \/ take_b \/ refuse_a \/ refuse_b
  \/ remake_none \/ remake_a \/ remake_aOff \/ remake_a_b \/ remake_b_a \/ remake_aOff_b
  \/ edit_a \/ edit_aOff \/ edit_a_b \/ edit_b_a \/ edit_aOff_b
  \/ resetTheForm
  \/ look
  \/ leave

Spec == Init /\ [][Next]_vars /\ WF_vars(look)

theStateIsTyped ==
  /\ page \in {"live", "left"}
  /\ value \in Values
  /\ options \in Lists
  /\ shows \in 0..Len(options)
  /\ owed \in BOOLEAN

aSelectThatLeftOwesNothing == page = "left" => ~owed

Settles == page' = "live" /\ ~owed' /\ ~resetTheForm

aHeldValueShowsAfterEverySettledStepButAReset ==
  [][Settles /\ value' # "none" /\ PlaceOf(value', options') # 0
       => shows' = PlaceOf(value', options')]_vars

aValueNoOptionHasShowsTheFirstEnabledOption ==
  [][Settles /\ value' # "none" /\ PlaceOf(value', options') = 0 /\ FirstEnabled(options') # 0
       => shows' = FirstEnabled(options')]_vars

aDroppedValueLeavesTheLastChoice ==
  [][value # "none" /\ value' = "none" => shows' = shows]_vars

aLookWithNoValueChangesNothing ==
  [][look /\ value = "none" => shows' = shows]_vars

aSelectThatLeftIsNotWritten == [][page = "left" => shows' = shows]_vars

anOwedLookComes == owed ~> ~owed
====
