---- MODULE ScrollArea ----

Places == {"start", "middle", "end"}

VARIABLES place, overflows, seenStart, seenEnd, told, waiting, reachedStart, reachedEnd, said
vars ==
  <<place, overflows, seenStart, seenEnd, told, waiting, reachedStart, reachedEnd, said>>

Init ==
  /\ place = "start"
  /\ overflows = FALSE
  /\ seenStart = TRUE
  /\ seenEnd = FALSE
  /\ told = FALSE
  /\ waiting = FALSE
  /\ reachedStart = FALSE
  /\ reachedEnd = FALSE
  /\ said = FALSE

AtStart(at) == at = "start"

AtEnd(at, over) == ~over \/ at = "end"

Hear(at, over) ==
  /\ reachedStart' = (AtStart(at) /\ ~seenStart)
  /\ reachedEnd' = (AtEnd(at, over) /\ ~seenEnd)
  /\ seenStart' = AtStart(at)
  /\ seenEnd' = AtEnd(at, over)

HearNothing ==
  /\ reachedStart' = FALSE
  /\ reachedEnd' = FALSE

Scroll(to) ==
  /\ overflows
  /\ place # to
  /\ place' = to
  /\ said' = FALSE
  /\ Hear(to, overflows)
  /\ UNCHANGED <<overflows, told, waiting>>

scroll_start == Scroll("start") /\ TRUE
scroll_middle == Scroll("middle") /\ TRUE
scroll_end == Scroll("end") /\ TRUE

TurnTo(to) ==
  /\ to = "end" => overflows
  /\ place' = to
  /\ seenStart' = AtStart(to)
  /\ seenEnd' = AtEnd(to, overflows)
  /\ said' = FALSE
  /\ HearNothing
  /\ UNCHANGED <<overflows, told, waiting>>

turn_start == TurnTo("start") /\ TRUE
turn_end == TurnTo("end") /\ TRUE

scrollAcross ==
  /\ said' = FALSE
  /\ Hear(place, overflows)
  /\ UNCHANGED <<place, overflows, told, waiting>>

grow ==
  /\ ~overflows \/ place = "end"
  /\ overflows' = TRUE
  /\ place' = IF overflows THEN "middle" ELSE place
  /\ waiting' = TRUE
  /\ said' = FALSE
  /\ HearNothing
  /\ UNCHANGED <<seenStart, seenEnd, told>>

shrink ==
  /\ overflows
  /\ overflows' = FALSE
  /\ place' = "start"
  /\ waiting' = TRUE
  /\ said' = FALSE
  /\ IF place = "start"
     THEN HearNothing /\ UNCHANGED <<seenStart, seenEnd>>
     ELSE Hear("start", FALSE)
  /\ UNCHANGED told

measure ==
  /\ waiting
  /\ waiting' = FALSE
  /\ seenStart' = (seenStart /\ AtStart(place))
  /\ seenEnd' = (seenEnd /\ AtEnd(place, overflows))
  /\ told' = overflows
  /\ said' = (told # overflows)
  /\ HearNothing
  /\ UNCHANGED <<place, overflows>>

scroll == scroll_start \/ scroll_middle \/ scroll_end

turn == turn_start \/ turn_end

Next == scroll \/ turn \/ scrollAcross \/ grow \/ shrink \/ measure

Spec == Init /\ [][Next]_vars /\ WF_vars(measure)

everyStateIsKnown ==
  /\ place \in Places
  /\ {overflows, seenStart, seenEnd, told, waiting, reachedStart, reachedEnd, said} \subseteq BOOLEAN

contentThatFitsIsAtTheStart == ~overflows => place = "start"

anEdgeIsReportedOnlyWhereTheAreaIs ==
  /\ reachedStart => AtStart(place)
  /\ reachedEnd => AtEnd(place, overflows)

aMeasuredAreaRemembersOnlyTheEdgesItIsAt ==
  ~waiting => (seenStart => AtStart(place)) /\ (seenEnd => AtEnd(place, overflows))

aMeasuredAreaRemembersEachEdgeItIsAt ==
  ~waiting =>
    (AtStart(place) => seenStart) /\ (overflows /\ place = "end" => seenEnd)

aMeasuredAreaHasToldWhetherItOverflows == ~waiting => told = overflows

aScrollOfAMeasuredAreaReportsTheEdgeItArrivesAt ==
  [][~waiting => (scroll_start => reachedStart') /\ (scroll_end => reachedEnd')]_vars

anEdgeIsReportedOnceUntilTheAreaLeavesIt ==
  [][(reachedStart' => ~seenStart) /\ (reachedEnd' => ~seenEnd)]_vars

onlyAChangeOfTheOverflowIsTold == [][said' <=> told' # told]_vars

aTurnReportsNothing == [][turn => ~reachedStart' /\ ~reachedEnd']_vars

aChangeOfTheContentIsAlwaysMeasured == waiting ~> ~waiting
====
