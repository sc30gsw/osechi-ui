---- MODULE NavLink ----

VARIABLES owned, button, disabled, opened, asked, heard, stopped
vars == <<owned, button, disabled, opened, asked, heard, stopped>>

Requests == {"none", "open", "closed"}
Handlers == {"nothing", "onClick", "onKeyDown"}

Request(open) == IF open THEN "open" ELSE "closed"
Latest == IF asked = "none" THEN opened ELSE asked = "open"

Init ==
  /\ owned \in BOOLEAN
  /\ button \in BOOLEAN
  /\ disabled \in BOOLEAN
  /\ opened \in BOOLEAN
  /\ asked = "none"
  /\ heard = "nothing"
  /\ stopped = FALSE

Stay == UNCHANGED <<opened, asked>>

Toggle ==
  IF owned
  THEN asked' = Request(~Latest) /\ UNCHANGED opened
  ELSE opened' = ~opened /\ UNCHANGED asked

click ==
  /\ heard' = IF disabled THEN "nothing" ELSE "onClick"
  /\ stopped' = TRUE
  /\ IF disabled THEN Stay ELSE Toggle
  /\ UNCHANGED <<owned, button, disabled>>

preventedClick ==
  /\ ~disabled
  /\ heard' = "onClick"
  /\ stopped' = TRUE
  /\ Stay
  /\ UNCHANGED <<owned, button, disabled>>

space ==
  /\ heard' = "onKeyDown"
  /\ stopped' = ~(disabled \/ button)
  /\ IF disabled \/ button THEN Stay ELSE Toggle
  /\ UNCHANGED <<owned, button, disabled>>

heldSpace ==
  /\ heard' = "onKeyDown"
  /\ stopped' = ~(disabled \/ button)
  /\ Stay
  /\ UNCHANGED <<owned, button, disabled>>

preventedSpace ==
  /\ heard' = "onKeyDown"
  /\ stopped' = TRUE
  /\ Stay
  /\ UNCHANGED <<owned, button, disabled>>

take ==
  /\ asked # "none"
  /\ opened' = (asked = "open")
  /\ asked' = "none"
  /\ UNCHANGED <<owned, button, disabled, heard, stopped>>

refuse ==
  /\ asked # "none"
  /\ asked' = "none"
  /\ UNCHANGED <<owned, button, disabled, opened, heard, stopped>>

write ==
  /\ owned
  /\ asked = "none"
  /\ opened' = ~opened
  /\ UNCHANGED <<owned, button, disabled, asked, heard, stopped>>

switchDisabled ==
  /\ asked = "none"
  /\ disabled' = ~disabled
  /\ UNCHANGED <<owned, button, opened, asked, heard, stopped>>

Next ==
  \/ click \/ preventedClick \/ space \/ heldSpace \/ preventedSpace
  \/ take \/ refuse \/ write \/ switchDisabled

Spec == Init /\ [][Next]_vars

theStateIsTyped ==
  /\ owned \in BOOLEAN
  /\ button \in BOOLEAN
  /\ disabled \in BOOLEAN
  /\ opened \in BOOLEAN
  /\ asked \in Requests
  /\ heard \in Handlers
  /\ stopped \in BOOLEAN

onlyAnAppThatOwnsItIsAsked == asked # "none" => owned

Pressed == click \/ preventedClick \/ space \/ heldSpace \/ preventedSpace

aDisabledLinkIgnoresEveryPress ==
  [][Pressed /\ disabled => UNCHANGED <<opened, asked>> /\ heard' # "onClick"]_vars

aPreventedPressMovesNothing ==
  [][preventedClick \/ preventedSpace => UNCHANGED <<opened, asked>>]_vars

aButtonLeavesSpaceToItsClick ==
  [][(space \/ heldSpace) /\ button => UNCHANGED <<opened, asked>> /\ ~stopped']_vars

aHeldSpaceTurnsNothing ==
  [][heldSpace => UNCHANGED <<opened, asked>>]_vars

aSpaceThatALinkTakesNeverScrolls ==
  [][(space \/ heldSpace) /\ ~disabled /\ ~button => stopped']_vars

aClickOnALinkWithNestedLinksIsNeverFollowed ==
  [][click \/ preventedClick => stopped']_vars

eachPressTurnsTheLatestState ==
  [][~disabled /\ (click \/ (space /\ ~button)) => Latest' = ~Latest]_vars

anOwnedLinkMovesOnlyWithItsApp ==
  [][owned /\ opened' # opened => take \/ write]_vars
====
