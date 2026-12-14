---- MODULE ModalStack ----
EXTENDS Naturals, Sequences, FiniteSets

Modals == 0..2

VARIABLES stack, covered
vars == <<stack, covered>>

Stacked(list) == {list[at] : at \in DOMAIN list}

Top(list) == list[Len(list)]

OpenedBy(list, modal) == IF modal \in Stacked(list) THEN list ELSE Append(list, modal)

ClosedBy(list, modal) == SelectSeq(list, LAMBDA each : each # modal)

CoveredIn(list) == IF list = <<>> THEN {} ELSE Stacked(list) \ {Top(list)}

Init ==
  /\ stack = <<>>
  /\ covered = {}

Become(list) ==
  /\ stack' = list
  /\ covered' = CoveredIn(list)

Open(modal) == Become(OpenedBy(stack, modal))

Close(modal) == Become(ClosedBy(stack, modal))

Escape == stack # <<>> /\ Become(ClosedBy(stack, Top(stack)))

CloseAll == Become(<<>>)

open_0 == Open(0) /\ TRUE
open_1 == Open(1) /\ TRUE
open_2 == Open(2) /\ TRUE
close_0 == Close(0) /\ TRUE
close_1 == Close(1) /\ TRUE
close_2 == Close(2) /\ TRUE
escape == Escape /\ TRUE
closeAll == CloseAll /\ TRUE

Next ==
  \/ open_0 \/ open_1 \/ open_2
  \/ close_0 \/ close_1 \/ close_2
  \/ escape \/ closeAll

Spec == Init /\ [][Next]_vars

eachModalStacksOnce == Len(stack) = Cardinality(Stacked(stack)) /\ Stacked(stack) \subseteq Modals

onlyTheTopIsUncovered == stack # <<>> => Stacked(stack) \ covered = {Top(stack)}

aLoneModalIsNeverCovered == Len(stack) <= 1 => covered = {}

aNewModalGoesOnTop ==
  [][\A modal \in Modals :
       (Open(modal) /\ modal \notin Stacked(stack)) => Top(stack') = modal]_vars

anOpenModalKeepsItsPlace ==
  [][\A modal \in Modals : (Open(modal) /\ modal \in Stacked(stack)) => stack' = stack]_vars

aStepNeverReordersTheStack ==
  [][/\ Len(stack') > Len(stack) => SubSeq(stack', 1, Len(stack)) = stack
     /\ Len(stack') < Len(stack) =>
          \A first, second \in DOMAIN stack' :
            first < second =>
              \E before, after \in DOMAIN stack :
                /\ before < after
                /\ stack[before] = stack'[first]
                /\ stack[after] = stack'[second]]_vars

oneEscapeClosesTheTopOnly ==
  [][Escape => /\ Len(stack') = Len(stack) - 1
              /\ Stacked(stack') = Stacked(stack) \ {Top(stack)}]_vars
====
