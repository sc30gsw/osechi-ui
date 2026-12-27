---- MODULE Popover ----

VARIABLES opened, asked, controlled, disabled, escapeCloses, outsideCloses, dismissed, focusReturned
vars == <<opened, asked, controlled, disabled, escapeCloses, outsideCloses, dismissed, focusReturned>>
settings == <<controlled, escapeCloses, outsideCloses>>

Asks == {"nothing", "open", "close"}

Shown == opened /\ ~disabled

Init ==
  /\ opened \in BOOLEAN
  /\ asked = "nothing"
  /\ controlled \in BOOLEAN
  /\ disabled \in BOOLEAN
  /\ escapeCloses \in BOOLEAN
  /\ outsideCloses \in BOOLEAN
  /\ dismissed = FALSE
  /\ focusReturned = FALSE

NothingSaid ==
  /\ dismissed' = FALSE
  /\ focusReturned' = FALSE

Ignored ==
  /\ asked' = "nothing"
  /\ NothingSaid
  /\ UNCHANGED <<opened, disabled, settings>>

AskFor(value) ==
  /\ IF controlled
       THEN /\ asked' = IF value THEN "open" ELSE "close"
            /\ UNCHANGED opened
       ELSE /\ opened' = value
            /\ asked' = "nothing"
  /\ UNCHANGED <<disabled, settings>>

Dismiss(returnsFocus) ==
  /\ AskFor(FALSE)
  /\ dismissed' = TRUE
  /\ focusReturned' = returnsFocus

pressTarget ==
  IF disabled \/ controlled THEN Ignored ELSE AskFor(~opened) /\ NothingSaid

pressOutside ==
  IF Shown /\ outsideCloses THEN Dismiss(FALSE) ELSE Ignored

EscapeWhereItCloses == IF escapeCloses THEN Dismiss(TRUE) ELSE Ignored

escapeInside == Shown /\ EscapeWhereItCloses

escapeElsewhere == Shown /\ Ignored

back == Shown /\ EscapeWhereItCloses

pressContextMenu ==
  IF disabled \/ opened THEN Ignored ELSE AskFor(TRUE) /\ NothingSaid

agentOpens ==
  IF disabled \/ opened THEN Ignored ELSE AskFor(TRUE) /\ NothingSaid

agentCloses ==
  IF Shown THEN AskFor(FALSE) /\ NothingSaid ELSE Ignored

appGrants ==
  /\ asked # "nothing"
  /\ opened' = (asked = "open")
  /\ asked' = "nothing"
  /\ NothingSaid
  /\ UNCHANGED <<disabled, settings>>

appChanges ==
  /\ controlled
  /\ opened' = ~opened
  /\ asked' = "nothing"
  /\ NothingSaid
  /\ UNCHANGED <<disabled, settings>>

appDisables ==
  /\ disabled' = ~disabled
  /\ asked' = "nothing"
  /\ NothingSaid
  /\ UNCHANGED <<opened, settings>>

Next ==
  \/ pressTarget \/ pressContextMenu \/ pressOutside
  \/ escapeInside \/ escapeElsewhere \/ back
  \/ agentOpens \/ agentCloses
  \/ appGrants \/ appChanges \/ appDisables

Spec == Init /\ [][Next]_vars

App == appGrants \/ appChanges \/ appDisables

theStateIsTyped ==
  /\ asked \in Asks
  /\ {opened, controlled, disabled, escapeCloses, outsideCloses, dismissed, focusReturned}
       \subseteq BOOLEAN

onlyAControlledPopoverAsks == asked # "nothing" => controlled

focusReturnsOnlyAtADismissal == focusReturned => dismissed

onlyTheAppMovesAControlledPopover ==
  [][(controlled /\ opened' # opened) => App]_vars

aDisabledPopoverAnswersNothing ==
  [][(disabled /\ ~App) => (opened' = opened /\ asked' = "nothing" /\ ~dismissed')]_vars

aPressOnTheTargetTogglesOrDoesNothing ==
  [][pressTarget => (opened' = IF disabled \/ controlled THEN opened ELSE ~opened)]_vars

aContextMenuPressNeverCloses ==
  [][pressContextMenu /\ ~disabled =>
       (~dismissed' /\ IF controlled THEN (opened' = opened /\ (~opened => asked' = "open")) ELSE opened')]_vars

aPressOutsideDismissesExactlyWhileOn ==
  [][pressOutside => (dismissed' = (Shown /\ outsideCloses))]_vars

escapeInsideDismissesExactlyWhileOn ==
  [][escapeInside => (dismissed' = escapeCloses /\ focusReturned' = escapeCloses)]_vars

escapeElsewhereLeavesItOpen ==
  [][escapeElsewhere => (Shown' /\ asked' = "nothing" /\ ~dismissed')]_vars

aDismissalAsksToClose ==
  [][dismissed' => (IF controlled THEN asked' = "close" ELSE ~opened')]_vars

aClosedPopoverIsNeverDismissed == [][dismissed' => Shown]_vars
====
