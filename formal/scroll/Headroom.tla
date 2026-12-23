---- MODULE Headroom ----
EXTENDS Integers, Sequences

Positions == 0..4

VARIABLES fixedAt, distance, y, settling, direction, progress, fixed, pinned, called
vars == <<fixedAt, distance, y, settling, direction, progress, fixed, pinned, called>>

Full == IF distance > 0 THEN distance ELSE 1

Sign(n) == IF n > 0 THEN 1 ELSE IF n < 0 THEN -1 ELSE 0

HiddenBy(scrolled) == IF distance > 0 THEN scrolled ELSE Sign(scrolled)

InRange(n) == IF n < 0 THEN 0 ELSE IF n > Full THEN Full ELSE n

Zone(position) == position <= fixedAt

Calls(pinnedBefore, pinnedNow, fixedBefore, fixedNow) ==
  (IF pinnedNow /\ ~pinnedBefore THEN <<"onPin">> ELSE <<>>)
    \o (IF ~pinnedNow /\ pinnedBefore THEN <<"onRelease">> ELSE <<>>)
    \o (IF fixedNow /\ ~fixedBefore THEN <<"onFix">> ELSE <<>>)

Has(calls, name) == \E at \in DOMAIN calls : calls[at] = name

Init ==
  /\ fixedAt \in {0, 1}
  /\ distance \in {0, 2, 3}
  /\ y \in Positions
  /\ settling = FALSE
  /\ direction = "unknown"
  /\ fixed = Zone(y)
  /\ progress = IF Zone(y) THEN Full ELSE 0
  /\ pinned = Zone(y)
  /\ called = Calls(FALSE, Zone(y), FALSE, Zone(y))

scroll == \E to \in Positions \ {y} :
  /\ y' = to
  /\ fixed' = Zone(to)
  /\ IF settling
     THEN /\ direction' = direction
          /\ progress' = IF Zone(to) THEN Full ELSE progress
          /\ pinned' = (Zone(to) \/ pinned)
     ELSE /\ direction' = IF to < y THEN "up" ELSE "down"
          /\ progress' =
               IF Zone(to) THEN Full
               ELSE InRange(progress - HiddenBy(IF fixed THEN to - fixedAt ELSE to - y))
          /\ pinned' = (Zone(to) \/ to < y)
  /\ called' = Calls(pinned, pinned', fixed, fixed')
  /\ UNCHANGED <<fixedAt, distance, settling>>

scrollSideways ==
  /\ called' = <<>>
  /\ UNCHANGED <<fixedAt, distance, y, settling, direction, progress, fixed, pinned>>

resize ==
  /\ settling' = TRUE
  /\ called' = <<>>
  /\ UNCHANGED <<fixedAt, distance, y, direction, progress, fixed, pinned>>

settle ==
  /\ settling
  /\ settling' = FALSE
  /\ called' = <<>>
  /\ UNCHANGED <<fixedAt, distance, y, direction, progress, fixed, pinned>>

Next == scroll \/ scrollSideways \/ resize \/ settle

Spec == Init /\ [][Next]_vars /\ WF_vars(settle)

theProgressStaysInRange == progress \in 0..Full

theFixedZoneShowsItFully == Zone(y) => progress = Full /\ pinned

fixedIsTheZone == fixed <=> Zone(y)

aScrollDownNeverRevealsIt == [][y' > y => progress' <= progress]_vars

aScrollUpNeverHidesIt == [][y' < y => progress' >= progress]_vars

aScrollWithNoMoveChangesNothing ==
  [][y' = y => /\ UNCHANGED <<direction, progress, fixed, pinned>>
               /\ called' = <<>>]_vars

aSettlingResizeKeepsTheDirectionAndReleasesNothing ==
  [][settling => direction' = direction /\ ~Has(called', "onRelease")]_vars

aSettlingScrollOutsideTheZoneKeepsTheProgress ==
  [][settling /\ ~Zone(y') => progress' = progress]_vars

aPinAndAReleaseTakeTurns ==
  [][/\ Has(called', "onPin") => ~pinned
     /\ Has(called', "onRelease") => pinned /\ ~pinned']_vars

aResizeSettles == settling ~> ~settling
====
