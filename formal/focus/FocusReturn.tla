---- MODULE FocusReturn ----

Places == {"nothing", "body", "insideTheSurface", "elsewhere"}

VARIABLES focus, surfaceGiven, shouldReturnFocus, closed, returned
vars == <<focus, surfaceGiven, shouldReturnFocus, closed, returned>>

Unmoved ==
  \/ focus \in {"nothing", "body"}
  \/ focus = "insideTheSurface" /\ surfaceGiven

Init ==
  /\ focus \in Places
  /\ surfaceGiven \in BOOLEAN
  /\ shouldReturnFocus \in BOOLEAN
  /\ closed = FALSE
  /\ returned = FALSE

close ==
  /\ ~closed
  /\ closed' = TRUE
  /\ returned' = (shouldReturnFocus /\ Unmoved)
  /\ UNCHANGED <<focus, surfaceGiven, shouldReturnFocus>>

Next == close

Spec == Init /\ [][Next]_vars

focusTheUserMovedElsewhereStays == focus = "elsewhere" => ~returned

focusInsideANamelessSurfaceStays == (focus = "insideTheSurface" /\ ~surfaceGiven) => ~returned

shouldReturnFocusOffReturnsNothing == ~shouldReturnFocus => ~returned

aCloseReturnsFocusFromTheBodyNothingOrTheSurface ==
  (closed /\ shouldReturnFocus /\ Unmoved) => returned

onlyACloseReturnsFocus == returned => closed
====
