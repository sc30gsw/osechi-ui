---- MODULE TransitionStop ----

VARIABLES alive, keeps, stopped
vars == <<alive, keeps, stopped>>

Init ==
  /\ alive = TRUE
  /\ keeps = FALSE
  /\ stopped = FALSE

mount ==
  /\ ~alive
  /\ alive' = TRUE
  /\ UNCHANGED <<keeps, stopped>>

change ==
  /\ alive' = alive
  /\ keeps' = keeps
  /\ stopped' = IF alive /\ ~keeps THEN TRUE ELSE stopped

settle ==
  /\ stopped
  /\ stopped' = FALSE
  /\ UNCHANGED <<alive, keeps>>

unmount ==
  /\ alive
  /\ alive' = FALSE
  /\ stopped' = FALSE
  /\ UNCHANGED keeps

toggleKeep ==
  /\ keeps' = ~keeps
  /\ UNCHANGED <<alive, stopped>>

Next == mount \/ change \/ settle \/ unmount \/ toggleKeep

Spec == Init /\ [][Next]_vars /\ WF_vars(settle)

theStateIsBoolean == alive \in BOOLEAN /\ keeps \in BOOLEAN /\ stopped \in BOOLEAN

aGoneSchemeHoldsNoStop == ~alive => ~stopped

aStopNeverStartsWhileKept ==
  [][change => (keeps => stopped' = stopped)]_vars

aChangeStopsTransitionsOfALiveUnkept ==
  [][(change /\ alive /\ ~keeps) => stopped']_vars

aStopEndsOnlyBySettleOrUnmount ==
  [][(stopped /\ ~stopped') => (settle \/ unmount)]_vars

aStopAlwaysEnds == stopped ~> ~stopped
====
