---- MODULE NavLink ----

VARIABLES owned, button, disabled, opened, asked, heard
vars == <<owned, button, disabled, opened, asked, heard>>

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

Stay == UNCHANGED <<opened, asked>>

Toggle ==
  IF owned
  THEN asked' = Request(~Latest) /\ UNCHANGED opened
  ELSE opened' = ~opened /\ UNCHANGED asked

click ==
  /\ heard' = IF disabled THEN "nothing" ELSE "onClick"
  /\ IF disabled THEN Stay ELSE Toggle
  /\ UNCHANGED <<owned, button, disabled>>

preventedClick ==
  /\ ~disabled
  /\ heard' = "onClick"
  /\ Stay
  /\ UNCHANGED <<owned, button, disabled>>

space ==
  /\ heard' = "onKeyDown"
  /\ IF disabled \/ button THEN Stay ELSE Toggle
  /\ UNCHANGED <<owned, button, disabled>>

preventedSpace ==
  /\ heard' = "onKeyDown"
  /\ Stay
  /\ UNCHANGED <<owned, button, disabled>>

take ==
  /\ asked # "none"
  /\ opened' = (asked = "open")
  /\ asked' = "none"
  /\ UNCHANGED <<owned, button, disabled, heard>>

refuse ==
  /\ asked # "none"
  /\ asked' = "none"
  /\ UNCHANGED <<owned, button, disabled, opened, heard>>

write ==
  /\ owned
  /\ asked = "none"
  /\ opened' = ~opened
  /\ UNCHANGED <<owned, button, disabled, asked, heard>>

switchDisabled ==
  /\ disabled' = ~disabled
  /\ UNCHANGED <<owned, button, opened, asked, heard>>

Next ==
  \/ click \/ preventedClick \/ space \/ preventedSpace
  \/ take \/ refuse \/ write \/ switchDisabled

Spec == Init /\ [][Next]_vars

theStateIsTyped ==
  /\ owned \in BOOLEAN
  /\ button \in BOOLEAN
  /\ disabled \in BOOLEAN
  /\ opened \in BOOLEAN
  /\ asked \in Requests
  /\ heard \in Handlers

onlyAnAppThatOwnsItIsAsked == asked # "none" => owned

Pressed == click \/ preventedClick \/ space \/ preventedSpace

aDisabledLinkIgnoresEveryPress ==
  [][Pressed /\ disabled => UNCHANGED <<opened, asked>> /\ heard' # "onClick"]_vars

aPreventedPressMovesNothing ==
  [][preventedClick \/ preventedSpace => UNCHANGED <<opened, asked>>]_vars

aButtonLeavesSpaceToItsClick ==
  [][space /\ button => UNCHANGED <<opened, asked>>]_vars

eachPressTurnsTheLatestState ==
  [][~disabled /\ (click \/ (space /\ ~button)) => Latest' = ~Latest]_vars

anOwnedLinkMovesOnlyWithItsApp ==
  [][owned /\ opened' # opened => take \/ write]_vars
====
