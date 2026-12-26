---- MODULE TabHold ----

Traps == {"outer", "inner", "beside"}
Places == {"outer", "inner", "beside", "outside", "body"}

VARIABLES on, focus, tabHeldBy
vars == <<on, focus, tabHeldBy>>

Around(place) ==
  CASE place = "outer" -> {"outer"}
    [] place = "inner" -> {"outer", "inner"}
    [] place = "beside" -> {"beside"}
    [] OTHER -> {}

OnAround == Around(focus) \cap on

Holder ==
  IF OnAround = {} THEN "browser"
  ELSE IF "inner" \in OnAround THEN "inner"
  ELSE CHOOSE trap \in OnAround : TRUE

Init ==
  /\ on = {}
  /\ focus = "body"
  /\ tabHeldBy = "none"

TurnOn(trap) ==
  /\ trap \notin on
  /\ on' = on \cup {trap}
  /\ focus' = trap
  /\ tabHeldBy' = "none"

TurnOnAsFocusMoves(trap, place) ==
  /\ trap \notin on
  /\ place # focus
  /\ on' = on \cup {trap}
  /\ focus' = IF trap \in Around(place) THEN place ELSE trap
  /\ tabHeldBy' = "none"

TurnOff(trap) ==
  /\ trap \in on
  /\ on' = on \ {trap}
  /\ tabHeldBy' = "none"
  /\ UNCHANGED focus

MoveTo(place) ==
  /\ place # focus
  /\ focus' = place
  /\ tabHeldBy' = "none"
  /\ UNCHANGED on

turnOn_outer == TurnOn("outer") /\ TRUE
turnOn_inner == TurnOn("inner") /\ TRUE
turnOn_beside == TurnOn("beside") /\ TRUE
turnOn_outer_inner == TurnOnAsFocusMoves("outer", "inner") /\ TRUE
turnOn_outer_outside == TurnOnAsFocusMoves("outer", "outside") /\ TRUE
turnOn_inner_outer == TurnOnAsFocusMoves("inner", "outer") /\ TRUE
turnOff_outer == TurnOff("outer") /\ TRUE
turnOff_inner == TurnOff("inner") /\ TRUE
turnOff_beside == TurnOff("beside") /\ TRUE
moveTo_outer == MoveTo("outer") /\ TRUE
moveTo_inner == MoveTo("inner") /\ TRUE
moveTo_beside == MoveTo("beside") /\ TRUE
moveTo_outside == MoveTo("outside") /\ TRUE
focusedElementGoes == MoveTo("body") /\ TRUE

pressTab ==
  /\ tabHeldBy = "none"
  /\ tabHeldBy' = Holder
  /\ UNCHANGED <<on, focus>>

Next ==
  \/ turnOn_outer \/ turnOn_inner \/ turnOn_beside
  \/ turnOn_outer_inner \/ turnOn_outer_outside \/ turnOn_inner_outer
  \/ turnOff_outer \/ turnOff_inner \/ turnOff_beside
  \/ moveTo_outer \/ moveTo_inner \/ moveTo_beside \/ moveTo_outside
  \/ focusedElementGoes
  \/ pressTab

Spec == Init /\ [][Next]_vars

onlyATrapThatIsOnHoldsTab == tabHeldBy \in Traps => tabHeldBy \in on

onlyATrapWithFocusInsideHoldsTab == tabHeldBy \in Traps => tabHeldBy \in Around(focus)

anInnerTrapHoldsTabBeforeTheOneAroundIt ==
  (tabHeldBy = "outer" /\ focus = "inner") => "inner" \notin on

theBrowserMovesFocusOnlyWhenNoTrapHoldsIt == tabHeldBy = "browser" => OnAround = {}

focusMovesFreelyWhateverIsOn ==
  \A place \in Places \ {focus} : ENABLED MoveTo(place)

aTrapThatTurnsOnEndsWithFocusInside ==
  [][\A trap \in on' \ on : trap \in Around(focus')]_vars

focusThatMovedInsideATrapAsItTurnsOnStays ==
  [][\A trap \in Traps, place \in Places :
       (TurnOnAsFocusMoves(trap, place) /\ trap \in Around(place)) => focus' = place]_vars
====
