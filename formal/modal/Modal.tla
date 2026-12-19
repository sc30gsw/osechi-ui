---- MODULE Modal ----

VARIABLES opened, dialog, escapeCloses, outsideCloses, keepMounted, typed
vars == <<opened, dialog, escapeCloses, outsideCloses, keepMounted, typed>>
flags == <<escapeCloses, outsideCloses, keepMounted>>

Phases == {"closed", "open", "closing"}

CallsOnClose(reason) == reason # "escape-key" \/ escapeCloses

MountsContent(kept, shown) == kept \/ shown

Init ==
  /\ opened = FALSE
  /\ dialog = "closed"
  /\ escapeCloses = TRUE
  /\ outsideCloses = TRUE
  /\ keepMounted = TRUE
  /\ typed = FALSE

AsksToClose(reason) ==
  IF CallsOnClose(reason)
    THEN /\ opened' = FALSE
         /\ dialog' = "closing"
         /\ UNCHANGED <<flags, typed>>
    ELSE UNCHANGED vars

open ==
  /\ dialog = "closed"
  /\ opened' = TRUE
  /\ dialog' = "open"
  /\ UNCHANGED <<flags, typed>>

escape == dialog = "open" /\ AsksToClose("escape-key")

pressOutside ==
  /\ dialog = "open"
  /\ IF outsideCloses THEN AsksToClose("outside-press") ELSE UNCHANGED vars

closeButton == dialog = "open" /\ AsksToClose("close-press")

pressInside == dialog = "open" /\ UNCHANGED vars

dragOut == dialog = "open" /\ UNCHANGED vars

typeText ==
  /\ dialog = "open"
  /\ typed' = MountsContent(keepMounted, TRUE)
  /\ UNCHANGED <<opened, dialog, flags>>

exitEnds ==
  /\ dialog = "closing"
  /\ dialog' = "closed"
  /\ typed' = (typed /\ MountsContent(keepMounted, FALSE))
  /\ UNCHANGED <<opened, flags>>

toggleEscape ==
  /\ dialog = "closed"
  /\ escapeCloses' = ~escapeCloses
  /\ UNCHANGED <<opened, dialog, outsideCloses, keepMounted, typed>>

toggleOutside ==
  /\ dialog = "closed"
  /\ outsideCloses' = ~outsideCloses
  /\ UNCHANGED <<opened, dialog, escapeCloses, keepMounted, typed>>

toggleKeep ==
  /\ dialog = "closed"
  /\ keepMounted' = ~keepMounted
  /\ typed' = (typed /\ MountsContent(~keepMounted, FALSE))
  /\ UNCHANGED <<opened, dialog, escapeCloses, outsideCloses>>

Next ==
  \/ open \/ escape \/ pressOutside \/ closeButton \/ pressInside \/ dragOut \/ typeText
  \/ exitEnds
  \/ toggleEscape \/ toggleOutside \/ toggleKeep

Spec == Init /\ [][Next]_vars /\ WF_vars(exitEnds)

theStateIsTyped ==
  /\ opened \in BOOLEAN
  /\ dialog \in Phases
  /\ escapeCloses \in BOOLEAN
  /\ outsideCloses \in BOOLEAN
  /\ keepMounted \in BOOLEAN
  /\ typed \in BOOLEAN

theDialogIsOpenExactlyWhileTheAppSaysSo == (dialog = "open") = opened

aClosedModalHoldsTextOnlyWhenKept == (dialog = "closed" /\ typed) => keepMounted

escapeClosesExactlyWhileOn == [][escape => (opened' = ~escapeCloses)]_vars

aPressOutsideClosesExactlyWhileOn == [][pressOutside => (opened' = ~outsideCloses)]_vars

theCloseButtonCloses == [][closeButton => ~opened']_vars

aModalClosesWhereverItIsAllowedTo ==
  [](dialog = "open" =>
       /\ (ENABLED (escape /\ ~opened')) = escapeCloses
       /\ (ENABLED (pressOutside /\ ~opened')) = outsideCloses
       /\ ENABLED (closeButton /\ ~opened'))

aPressStartingInsideNeverCloses == [][(pressInside \/ dragOut) => UNCHANGED vars]_vars

theTextGoesOnlyWithTheContent ==
  [][(typed /\ ~typed') => (dialog' = "closed" /\ ~keepMounted')]_vars

theTextComesOnlyFromTyping == [][(~typed /\ typed') => typeText]_vars

aClosingDialogLeaves == dialog = "closing" ~> dialog = "closed"
====
