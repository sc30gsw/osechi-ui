---- MODULE TrapStack ----
EXTENDS Naturals, Sequences, FiniteSets

Traps == {"a", "b", "c"}
Documents == {"first", "second"}

VARIABLES doc, on, newer, guarding, order
vars == <<doc, on, newer, guarding, order>>

Listed(list) == {list[at] : at \in DOMAIN list}

OnIn(d) == {trap \in on : doc[trap] = d}

Guarding(d) == {trap \in guarding : doc[trap] = d}

Uncounted(traps, counts) == {trap \in traps : counts[trap] = {}}

LastIn(d) == LET inD == SelectSeq(order, LAMBDA trap : doc[trap] = d) IN inD[Len(inD)]

Init ==
  /\ doc \in [Traps -> Documents]
  /\ on = {}
  /\ newer = [trap \in Traps |-> {}]
  /\ guarding = {}
  /\ order = <<>>

Activate(trap) ==
  /\ trap \notin on
  /\ on' = on \cup {trap}
  /\ newer' = [other \in Traps |->
                 IF other \in on /\ doc[other] = doc[trap] THEN newer[other] \cup {trap}
                 ELSE newer[other]]
  /\ guarding' = Uncounted(on', newer')
  /\ order' = Append(order, trap)
  /\ UNCHANGED doc

Release(trap) ==
  /\ trap \in on
  /\ on' = on \ {trap}
  /\ newer' = [other \in Traps |-> IF other = trap THEN {} ELSE newer[other] \ {trap}]
  /\ guarding' = Uncounted(on', newer')
  /\ order' = SelectSeq(order, LAMBDA other : other # trap)
  /\ UNCHANGED doc

activate_a == Activate("a") /\ TRUE
activate_b == Activate("b") /\ TRUE
activate_c == Activate("c") /\ TRUE
release_a == Release("a") /\ TRUE
release_b == Release("b") /\ TRUE
release_c == Release("c") /\ TRUE

Next ==
  \/ activate_a \/ activate_b \/ activate_c
  \/ release_a \/ release_b \/ release_c

Spec == Init /\ [][Next]_vars

theOrderListsTheTrapsOnOnce == Listed(order) = on /\ Len(order) = Cardinality(on)

aTrapThatIsOffCountsNoNewerTrap == \A trap \in Traps \ on : newer[trap] = {}

onlyATrapThatIsOnGuards == guarding \subseteq on

atMostOneTrapGuardsPerDocument == \A d \in Documents : Cardinality(Guarding(d)) <= 1

oneTrapGuardsWhileAnyIsOn == \A d \in Documents : OnIn(d) # {} => Guarding(d) # {}

theLastTrapTurnedOnGuards == \A d \in Documents : OnIn(d) # {} => Guarding(d) = {LastIn(d)}

aTrapNeverHearsAnotherDocument ==
  [][\A trap, other \in Traps :
       ((Activate(trap) \/ Release(trap)) /\ other # trap /\ doc[other] # doc[trap])
         => newer'[other] = newer[other]]_vars
====
