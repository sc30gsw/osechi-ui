---- MODULE TreeLoad ----
EXTENDS Integers

VARIABLES expanded, known, status, stale, asked, told
vars == <<expanded, known, status, stale, asked, told>>

Statuses == {"idle", "loading", "loaded", "failed"}

Init ==
  /\ expanded = FALSE
  /\ known = FALSE
  /\ status = "idle"
  /\ stale = FALSE
  /\ asked = FALSE
  /\ told = "nothing"

CanLoad == status \in {"idle", "failed"}
NeedsChildren == stale \/ ~known

LoadsIf(wanted) ==
  IF wanted /\ CanLoad
  THEN status' = "loading" /\ stale' = FALSE /\ asked' = TRUE
  ELSE asked' = FALSE /\ UNCHANGED <<status, stale>>

Shows(open, words) == expanded' = open /\ told' = words /\ UNCHANGED known

expand ==
  /\ Shows(TRUE, IF expanded THEN "nothing" ELSE "expand")
  /\ LoadsIf(NeedsChildren)
collapse ==
  /\ Shows(FALSE, IF expanded THEN "collapse" ELSE "nothing")
  /\ LoadsIf(FALSE)
toggle ==
  /\ Shows(~expanded, IF expanded THEN "collapse" ELSE "expand")
  /\ LoadsIf(~expanded /\ NeedsChildren)
expandAll == Shows(TRUE, "nothing") /\ LoadsIf(NeedsChildren)
load == Shows(expanded, "nothing") /\ LoadsIf(TRUE)

ByTheLoad == told' = "nothing" /\ asked' = FALSE /\ UNCHANGED expanded
Resolves == status = "loading" /\ status' = (IF stale THEN "idle" ELSE "loaded") /\ UNCHANGED stale

resolveWithChildren == Resolves /\ known' = TRUE /\ ByTheLoad
resolveWithout == Resolves /\ UNCHANGED known /\ ByTheLoad
reject == status = "loading" /\ status' = "failed" /\ UNCHANGED <<stale, known>> /\ ByTheLoad

invalidate ==
  /\ stale' = TRUE
  /\ status' = IF status = "loading" THEN "loading" ELSE "idle"
  /\ UNCHANGED known
  /\ ByTheLoad

Next ==
  \/ expand \/ collapse \/ toggle \/ expandAll \/ load
  \/ resolveWithChildren \/ resolveWithout \/ reject \/ invalidate

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ {expanded, known, stale, asked} \subseteq BOOLEAN
  /\ status \in Statuses
  /\ told \in {"nothing", "expand", "collapse"}

oneLoadAtATime == [][asked' => status # "loading"]_vars

aLoadedNodeLoadsNoMore == [][asked' => status # "loaded"]_vars

aStaleNodeIsNeverCalledLoaded == stale => status # "loaded"

anExpandAfterAnInvalidateLoads ==
  [][(expand /\ stale /\ status # "loading") => asked']_vars

aCollapseLoadsNothing == [][(collapse \/ (toggle /\ expanded)) => ~asked']_vars

onlyAChangeIsTold == [][told' # "nothing" => expanded' # expanded]_vars
====
