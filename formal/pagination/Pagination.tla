---- MODULE Pagination ----
EXTENDS Naturals

VARIABLES owner, page, total, disabled, focus, owed
vars == <<owner, page, total, disabled, focus, owed>>

Numbers == 1..3
Pages == {"p1", "p2", "p3"}
Edges == {"first", "previous", "next", "last"}
Places == Pages \cup Edges \cup {"elsewhere", "nowhere"}

ControlOf(number) ==
  CASE number = 1 -> "p1" [] number = 2 -> "p2" [] number = 3 -> "p3"
NumberOf(control) ==
  CASE control = "p1" -> 1 [] control = "p2" -> 2 [] control = "p3" -> 3

AtEnd(edge, at, end) == IF edge \in {"first", "previous"} THEN at = 1 ELSE at = end

TakesFocus(control, at, end, off) ==
  /\ ~off
  /\ IF control \in Edges THEN ~AtEnd(control, at, end) ELSE NumberOf(control) <= end

Within(number, end) == IF number < 1 THEN 1 ELSE IF number > end THEN end ELSE number

AskedBy(control) ==
  CASE control = "first" -> 1
    [] control = "previous" -> Within(page - 1, total)
    [] control = "next" -> Within(page + 1, total)
    [] control = "last" -> total
    [] OTHER -> NumberOf(control)

Lands(edge, at, end, off) ==
  /\ ~off
  /\ AtEnd(edge, at, end)
  /\ focus = edge \/ (focus = "nowhere" /\ owed = edge)

FocusAfter(at, end, off) ==
  IF \E edge \in Edges : Lands(edge, at, end, off) THEN ControlOf(at)
  ELSE IF focus \in Pages /\ ~off /\ NumberOf(focus) > end THEN ControlOf(end)
  ELSE IF focus \in Pages \cup Edges /\ ~TakesFocus(focus, at, end, off) THEN "nowhere"
  ELSE focus

Changed(at, end, off) == at # page \/ end # total \/ off # disabled

Become(at, end, off, pressed) ==
  /\ page' = at
  /\ total' = end
  /\ disabled' = off
  /\ focus' = FocusAfter(at, end, off)
  /\ owed' = IF Changed(at, end, off) THEN "none" ELSE pressed
  /\ UNCHANGED owner

Init ==
  /\ owner \in {"own", "app"}
  /\ page \in Numbers
  /\ total \in Numbers
  /\ page <= total
  /\ disabled = FALSE
  /\ focus = "nowhere"
  /\ owed = "none"

Focus(place) ==
  /\ place # focus
  /\ place \in Pages \cup Edges => TakesFocus(place, page, total, disabled)
  /\ focus' = place
  /\ owed' = IF place = "nowhere" THEN owed ELSE "none"
  /\ UNCHANGED <<owner, page, total, disabled>>

leave ==
  /\ focus # "nowhere" \/ owed # "none"
  /\ focus' = "nowhere"
  /\ owed' = "none"
  /\ UNCHANGED <<owner, page, total, disabled>>

OwedBy(control) == IF control \in Edges THEN control ELSE "none"

press ==
  /\ owner = "own"
  /\ focus \in Pages \cup Edges
  /\ Become(AskedBy(focus), total, disabled, OwedBy(focus))

take ==
  /\ owner = "app"
  /\ focus \in Pages \cup Edges
  /\ Become(AskedBy(focus), total, disabled, OwedBy(focus))

refuse ==
  /\ owner = "app"
  /\ focus \in Pages \cup Edges
  /\ Become(page, total, disabled, OwedBy(focus))

Write(number) ==
  /\ owner = "app"
  /\ number # page
  /\ number <= total
  /\ Become(number, total, disabled, owed)

Resize(end) ==
  /\ end # total
  /\ Become(page, end, disabled, owed)

switch == Become(page, total, ~disabled, owed) /\ TRUE

focus_p1 == Focus("p1") /\ TRUE
focus_p2 == Focus("p2") /\ TRUE
focus_p3 == Focus("p3") /\ TRUE
focus_first == Focus("first") /\ TRUE
focus_previous == Focus("previous") /\ TRUE
focus_next == Focus("next") /\ TRUE
focus_last == Focus("last") /\ TRUE
focus_elsewhere == Focus("elsewhere") /\ TRUE
focus_nowhere == Focus("nowhere") /\ TRUE
write_1 == Write(1) /\ TRUE
write_2 == Write(2) /\ TRUE
write_3 == Write(3) /\ TRUE
resize_1 == Resize(1) /\ TRUE
resize_2 == Resize(2) /\ TRUE
resize_3 == Resize(3) /\ TRUE

Next ==
  \/ focus_p1 \/ focus_p2 \/ focus_p3
  \/ focus_first \/ focus_previous \/ focus_next \/ focus_last
  \/ focus_elsewhere \/ focus_nowhere \/ leave
  \/ press \/ take \/ refuse
  \/ write_1 \/ write_2 \/ write_3
  \/ resize_1 \/ resize_2 \/ resize_3
  \/ switch

Spec == Init /\ [][Next]_vars

theStateIsTyped ==
  /\ owner \in {"own", "app"}
  /\ page \in Numbers
  /\ total \in Numbers
  /\ disabled \in BOOLEAN
  /\ focus \in Places
  /\ owed \in Edges \cup {"none"}

focusSitsOnAControlThatTakesIt ==
  focus \in Pages \cup Edges => TakesFocus(focus, page, total, disabled)

Moved == Changed(page', total', disabled')

aFocusedEdgeThatEndsGivesItsFocusToTheActivePage ==
  [][Moved /\ focus \in Edges /\ ~disabled' /\ AtEnd(focus, page', total')
       => focus' = ControlOf(page')]_vars

anEdgeBlurredBeforeTheAnswerGivesTheSame ==
  [][Moved /\ focus = "nowhere" /\ owed # "none" /\ ~disabled' /\ AtEnd(owed, page', total')
       => focus' = ControlOf(page')]_vars

aFocusedPageThatStaysKeepsFocus ==
  [][Moved /\ focus \in Pages /\ TakesFocus(focus, page', total', disabled')
       => focus' = focus]_vars

aFocusedPageThatGoesGivesItsFocusToTheLastPage ==
  [][Moved /\ focus \in Pages /\ ~disabled' /\ NumberOf(focus) > total'
       => focus' = ControlOf(total')]_vars

focusInTheAppIsNeverTaken == [][Moved /\ focus = "elsewhere" => focus' = focus]_vars

aRefusedPressIsForgottenOnceFocusMovesOn ==
  [][~Moved /\ focus' # focus /\ focus' # "nowhere" => owed' = "none"]_vars

aRefusedPressIsForgottenOnceTheUserPressesThePage ==
  [][leave => focus' = "nowhere" /\ owed' = "none"]_vars

aRefusedPressMovesNothing == [][refuse => page' = page /\ focus' = focus]_vars

aPressLandsOnAPage == [][press \/ take => page' \in 1..total]_vars
====
