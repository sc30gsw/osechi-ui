---- MODULE Tooltip ----

VARIABLES
  opened, waits, focusBlocked, disabled, over, focused,
  controlled, events, openDelays, closeDelays, escapeCloses, outsideCloses

settings == <<controlled, events, openDelays, closeDelays, escapeCloses, outsideCloses>>
vars == <<opened, waits, focusBlocked, disabled, over, focused, settings>>

EventSets == {"hover and focus", "hover", "focus", "click", "none"}

OnHover == events \in {"hover and focus", "hover"}
OnFocus == events \in {"hover and focus", "focus"}
OnPress == events = "click"

Answers == ~controlled /\ ~disabled
Shown == opened /\ ~disabled

Init ==
  /\ opened \in BOOLEAN
  /\ waits = "nothing"
  /\ focusBlocked = FALSE
  /\ disabled = FALSE
  /\ over = FALSE
  /\ focused = FALSE
  /\ controlled \in BOOLEAN
  /\ events \in EventSets
  /\ openDelays \in BOOLEAN
  /\ closeDelays \in BOOLEAN
  /\ escapeCloses \in BOOLEAN
  /\ outsideCloses \in BOOLEAN

Becomes(value) == opened' = value /\ waits' = "nothing"
Ignored == UNCHANGED <<opened, waits>>

pointerMovesOn ==
  /\ over' = TRUE
  /\ IF Answers /\ OnHover
       THEN IF ~opened /\ openDelays
              THEN waits' = "open" /\ UNCHANGED opened
              ELSE Becomes(TRUE)
       ELSE Ignored
  /\ UNCHANGED <<focusBlocked, disabled, focused, settings>>

pointerLeaves ==
  /\ over
  /\ over' = FALSE
  /\ IF Answers /\ OnHover
       THEN IF opened /\ closeDelays
              THEN waits' = "close" /\ UNCHANGED opened
              ELSE Becomes(FALSE)
       ELSE Ignored
  /\ focusBlocked' = (focusBlocked /\ ~Answers)
  /\ UNCHANGED <<disabled, focused, settings>>

focusArrives ==
  /\ ~focused
  /\ focused' = TRUE
  /\ IF Answers /\ OnFocus /\ ~focusBlocked THEN Becomes(TRUE) ELSE Ignored
  /\ UNCHANGED <<focusBlocked, disabled, over, settings>>

focusLeaves ==
  /\ focused
  /\ focused' = FALSE
  /\ IF Answers /\ OnFocus /\ opened THEN Becomes(FALSE) ELSE Ignored
  /\ focusBlocked' = (focusBlocked /\ ~Answers)
  /\ UNCHANGED <<disabled, over, settings>>

pressTarget ==
  /\ IF Answers /\ OnPress THEN Becomes(~opened) ELSE Ignored
  /\ UNCHANGED <<focusBlocked, disabled, over, focused, settings>>

pressOutside ==
  /\ ~over
  /\ IF Answers /\ opened /\ outsideCloses THEN Becomes(FALSE) ELSE Ignored
  /\ UNCHANGED <<focusBlocked, disabled, over, focused, settings>>

escape ==
  /\ IF Answers /\ opened /\ escapeCloses
       THEN Becomes(FALSE) /\ focusBlocked' = TRUE
       ELSE Ignored /\ UNCHANGED focusBlocked
  /\ UNCHANGED <<disabled, over, focused, settings>>

delayEnds ==
  /\ waits # "nothing"
  /\ Becomes(waits = "open")
  /\ UNCHANGED <<focusBlocked, disabled, over, focused, settings>>

agentOpens ==
  /\ IF Answers THEN Becomes(TRUE) ELSE Ignored
  /\ UNCHANGED <<focusBlocked, disabled, over, focused, settings>>

agentCloses ==
  /\ IF Answers THEN Becomes(FALSE) ELSE Ignored
  /\ UNCHANGED <<focusBlocked, disabled, over, focused, settings>>

appDisables ==
  /\ ~disabled
  /\ disabled' = TRUE
  /\ IF controlled THEN Ignored ELSE Becomes(FALSE)
  /\ focusBlocked' = FALSE
  /\ UNCHANGED <<over, focused, settings>>

appEnables ==
  /\ disabled
  /\ disabled' = FALSE
  /\ Ignored
  /\ UNCHANGED <<focusBlocked, over, focused, settings>>

appChanges ==
  /\ controlled
  /\ opened' = ~opened
  /\ UNCHANGED <<waits, focusBlocked, disabled, over, focused, settings>>

Next ==
  \/ pointerMovesOn \/ pointerLeaves
  \/ focusArrives \/ focusLeaves
  \/ pressTarget \/ pressOutside \/ escape
  \/ delayEnds
  \/ agentOpens \/ agentCloses
  \/ appDisables \/ appEnables \/ appChanges

Spec == Init /\ [][Next]_vars /\ WF_vars(delayEnds)

App == appDisables \/ appEnables \/ appChanges

theStateIsTyped ==
  /\ waits \in {"nothing", "open", "close"}
  /\ events \in EventSets
  /\ {opened, focusBlocked, disabled, over, focused, controlled, openDelays, closeDelays,
      escapeCloses, outsideCloses} \subseteq BOOLEAN

onlyAChangeIsWaitedFor ==
  /\ waits = "open" => ~opened /\ openDelays /\ over
  /\ waits = "close" => opened /\ closeDelays /\ ~over

onlyALiveTooltipWaits == waits # "nothing" => Answers

onlyTheAppMovesAControlledTooltip == [][(controlled /\ opened' # opened) => App]_vars

aTooltipIsNeverShownWhileDisabled == disabled => ~Shown

enablingShowsNothingThatWasNotAsked == [][appEnables => (controlled \/ ~opened')]_vars

focusShowsItAtOnce ==
  [][(focusArrives /\ Answers /\ OnFocus /\ ~focusBlocked) => opened']_vars

escapeHidesItWithoutAMove ==
  [][(escape /\ Answers /\ opened /\ escapeCloses) => (~opened' /\ over' = over /\ focused' = focused)]_vars

whatIsUnderThePointerStays ==
  [][(over /\ over' /\ opened /\ ~opened')
      => (focusLeaves \/ pressTarget \/ escape \/ agentCloses \/ App)]_vars

nothingOpensUnasked ==
  [][(~opened /\ opened')
      => (pointerMovesOn \/ focusArrives \/ pressTarget \/ delayEnds \/ agentOpens \/ appChanges)]_vars

aClickTooltipIgnoresHoverAndFocus ==
  [][(OnPress /\ (pointerMovesOn \/ pointerLeaves \/ focusArrives \/ focusLeaves))
      => (opened' = opened)]_vars

whatWaitsEnds == (waits # "nothing") ~> (waits = "nothing")
====
