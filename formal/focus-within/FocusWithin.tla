---- MODULE FocusWithin ----

Places == {"inside", "outside", "nothing"}
Calls == {"none", "onFocus", "onBlur"}

VARIABLES focus, inside, waiting, called
vars == <<focus, inside, waiting, called>>

Init ==
  /\ focus \in Places
  /\ inside = (focus = "inside")
  /\ waiting = FALSE
  /\ called = "none"

Become(now) ==
  /\ inside' = now
  /\ called' = IF inside = now THEN "none" ELSE IF now THEN "onFocus" ELSE "onBlur"

enter ==
  /\ focus # "inside"
  /\ focus' = "inside"
  /\ Become(TRUE)
  /\ UNCHANGED waiting

moveInside ==
  /\ focus = "inside"
  /\ Become(inside)
  /\ UNCHANGED <<focus, waiting>>

leaveForAnElement ==
  /\ focus = "inside"
  /\ focus' = "outside"
  /\ Become(FALSE)
  /\ UNCHANGED waiting

leaveForNothing ==
  /\ focus = "inside"
  /\ focus' = "nothing"
  /\ waiting' = TRUE
  /\ Become(inside)

removedWithNoEvent ==
  /\ focus = "inside"
  /\ focus' = "nothing"
  /\ waiting' = TRUE
  /\ Become(inside)

moveElsewhere ==
  /\ focus = "nothing"
  /\ focus' = "outside"
  /\ Become(inside)
  /\ UNCHANGED waiting

settle ==
  /\ waiting
  /\ waiting' = FALSE
  /\ Become(IF focus = "inside" THEN inside ELSE FALSE)
  /\ UNCHANGED focus

Next ==
  \/ enter
  \/ moveInside
  \/ leaveForAnElement
  \/ leaveForNothing
  \/ removedWithNoEvent
  \/ moveElsewhere
  \/ settle

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  focus \in Places /\ inside \in BOOLEAN /\ waiting \in BOOLEAN /\ called \in Calls

onceSettledItIsWhatThePageSays == ~waiting => (inside = (focus = "inside"))

focusInsideIsNeverMissed == focus = "inside" => inside

aCallTellsAChange ==
  [][/\ (called' = "onFocus") = (~inside /\ inside')
     /\ (called' = "onBlur") = (inside /\ ~inside')]_vars

focusThatLeavesForAnElementCallsAtOnce ==
  [][(focus = "inside" /\ focus' = "outside") => called' = "onBlur"]_vars

focusBackBeforeTheWaitEndsCallsNothing ==
  [][(inside /\ focus' = "inside") => called' = "none"]_vars
====
