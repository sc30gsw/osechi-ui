---- MODULE FloatingIndicator ----

VARIABLES target, boxes, place, sliding, hidden, waits, heard
vars == <<target, boxes, place, sliding, hidden, waits, heard>>

Targets == {"one", "two"}
Spots == {"left", "beside", "right", "wide"}
Boxes == Spots \cup {"gone"}
Waits == {"current", "stale"}

SizeOf(spot) == IF spot = "wide" THEN "large" ELSE "small"

Near(one, other) == one = other \/ {one, other} = {"left", "beside"}

BoxOf(aimed, drawn) == IF aimed = "none" THEN "gone" ELSE drawn[aimed]

Init ==
  /\ target \in Targets \cup {"none"}
  /\ boxes \in [Targets -> Boxes]
  /\ place = BoxOf(target, boxes)
  /\ sliding = FALSE
  /\ hidden \in BOOLEAN
  /\ waits = {}
  /\ heard = "nothing"

Left == IF waits = {} THEN {} ELSE {"stale"}

Stay == UNCHANGED <<place, sliding, waits, heard>>

Vanish ==
  /\ place' = "gone"
  /\ sliding' = FALSE
  /\ waits' = Left
  /\ UNCHANGED heard

Jump(spot) ==
  /\ place' = spot
  /\ sliding' = FALSE
  /\ waits' = Left
  /\ heard' = IF sliding THEN "end" ELSE heard

Slide(spot) ==
  /\ place' = spot
  /\ sliding' = TRUE
  /\ waits' = Left \cup {"current"}
  /\ heard' = "start"

Move(spot) == IF place = "gone" \/ hidden THEN Jump(spot) ELSE Slide(spot)

Aim(next) ==
  /\ next # target
  /\ target' = next
  /\ LET spot == BoxOf(next, boxes) IN IF spot = "gone" THEN Vanish ELSE Move(spot)
  /\ UNCHANGED <<boxes, hidden>>

Resize(one, box) ==
  /\ box # boxes[one]
  /\ boxes' = [boxes EXCEPT ![one] = box]
  /\ IF one # target THEN Stay
     ELSE IF box = "gone" THEN Vanish
     ELSE IF sliding /\ Near(place, box) THEN Stay
     ELSE Jump(box)
  /\ UNCHANGED <<target, hidden>>

Reorder(box) ==
  /\ target # "none"
  /\ box # boxes[target]
  /\ boxes' = [boxes EXCEPT ![target] = box]
  /\ IF box = "gone" THEN Vanish
     ELSE IF sliding /\ Near(place, box) THEN Stay
     ELSE IF Near(place, box) THEN Jump(box)
     ELSE IF place # "gone" /\ SizeOf(box) # SizeOf(place) THEN Jump(box)
     ELSE Move(box)
  /\ UNCHANGED <<target, hidden>>

aim_none == Aim("none") /\ TRUE
aim_one == Aim("one") /\ TRUE
aim_two == Aim("two") /\ TRUE
resize_one_gone == Resize("one", "gone") /\ TRUE
resize_one_left == Resize("one", "left") /\ TRUE
resize_one_beside == Resize("one", "beside") /\ TRUE
resize_one_right == Resize("one", "right") /\ TRUE
resize_one_wide == Resize("one", "wide") /\ TRUE
resize_two_gone == Resize("two", "gone") /\ TRUE
resize_two_left == Resize("two", "left") /\ TRUE
resize_two_beside == Resize("two", "beside") /\ TRUE
resize_two_right == Resize("two", "right") /\ TRUE
resize_two_wide == Resize("two", "wide") /\ TRUE
reorder_gone == Reorder("gone") /\ TRUE
reorder_left == Reorder("left") /\ TRUE
reorder_beside == Reorder("beside") /\ TRUE
reorder_right == Reorder("right") /\ TRUE
reorder_wide == Reorder("wide") /\ TRUE

reorders == reorder_gone \/ reorder_left \/ reorder_beside \/ reorder_right \/ reorder_wide

finish ==
  /\ "current" \in waits
  /\ waits' = waits \ {"current"}
  /\ sliding' = FALSE
  /\ heard' = "end"
  /\ place' = BoxOf(target, boxes)
  /\ UNCHANGED <<target, boxes, hidden>>

finishStale ==
  /\ "stale" \in waits
  /\ waits' = waits \ {"stale"}
  /\ UNCHANGED <<target, boxes, place, sliding, hidden, heard>>

reveal ==
  /\ hidden
  /\ hidden' = FALSE
  /\ UNCHANGED <<target, boxes, place, sliding, waits, heard>>

Next ==
  \/ aim_none \/ aim_one \/ aim_two
  \/ resize_one_gone \/ resize_one_left \/ resize_one_beside \/ resize_one_right \/ resize_one_wide
  \/ resize_two_gone \/ resize_two_left \/ resize_two_beside \/ resize_two_right \/ resize_two_wide
  \/ reorders
  \/ finish \/ finishStale \/ reveal

Spec == Init /\ [][Next]_vars /\ WF_vars(finish) /\ WF_vars(finishStale)

theStateIsTyped ==
  /\ target \in Targets \cup {"none"}
  /\ boxes \in [Targets -> Boxes]
  /\ place \in Boxes
  /\ sliding \in BOOLEAN
  /\ hidden \in BOOLEAN
  /\ waits \subseteq Waits
  /\ heard \in {"nothing", "start", "end"}

itSitsOnItsTarget ==
  LET box == BoxOf(target, boxes) IN IF sliding THEN Near(place, box) ELSE place = box

aSlideHasStartedAndNotEnded == sliding => heard = "start" /\ "current" \in waits

nothingHiddenSlides == hidden => ~sliding

theFirstPlaceIsTakenAtOnce == [][place = "gone" /\ place' # "gone" => ~sliding']_vars

aNewTargetIsSlidTo ==
  [][target' # target /\ place # "gone" /\ place' # "gone" /\ ~hidden => sliding' /\ heard' = "start"]_vars

aResizeIsFollowedAtOnce ==
  [][boxes' # boxes /\ ~reorders /\ place' # place => ~sliding']_vars

aReadingErrorEndsNoSlide ==
  [][sliding /\ target' = target /\ boxes' # boxes /\ Near(place, BoxOf(target, boxes'))
     => sliding' /\ place' = place]_vars

aReadingErrorStartsNoSlide ==
  [][~sliding /\ target' = target /\ Near(place, place') => ~sliding']_vars

anotherSizeIsTakenAtOnce ==
  [][target' = target /\ place # "gone" /\ place' # "gone" /\ SizeOf(place') # SizeOf(place)
     => ~sliding']_vars

aSlideThatStopsOnATargetEnds ==
  [][sliding /\ ~sliding' /\ place' # "gone" => heard' = "end"]_vars

anEndComesOnlyFromTheSlideUnderWay ==
  [][heard' = "end" /\ heard # "end" => sliding /\ ~sliding']_vars

aSlideLeftBehindNeverEnds == [][finishStale => UNCHANGED <<sliding, heard>>]_vars

aSlideLeftAloneEnds ==
  \/ []<><<target' # target \/ boxes' # boxes>>_vars
  \/ [](sliding => <>(~sliding))
====
