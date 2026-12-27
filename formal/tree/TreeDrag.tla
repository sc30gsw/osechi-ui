---- MODULE TreeDrag ----
EXTENDS Integers

None == 0
Nodes == 1..3
Carried(node) == IF node = 1 THEN {1, 2} ELSE {node}

VARIABLES byHandle, handle, dragged, target, position, dropped
vars == <<byHandle, handle, dragged, target, position, dropped>>

Nothing == target' = None /\ position' = "none"

Init ==
  /\ byHandle \in BOOLEAN
  /\ handle = None
  /\ dragged = None
  /\ target = None
  /\ position = "none"
  /\ dropped = <<>>

NoDrop == dropped' = <<>> /\ UNCHANGED byHandle

Grab(node) == byHandle /\ handle' = node /\ UNCHANGED <<dragged, target, position>> /\ NoDrop
release == handle # None /\ handle' = None /\ UNCHANGED <<dragged, target, position>> /\ NoDrop

Start(node) ==
  /\ IF byHandle /\ handle # node
     THEN UNCHANGED <<dragged, target, position>>
     ELSE dragged' = node /\ Nothing
  /\ UNCHANGED handle
  /\ NoDrop

Over(node, at) ==
  /\ IF dragged = None \/ node \in Carried(dragged)
     THEN UNCHANGED <<target, position>>
     ELSE target' = node /\ position' = at
  /\ UNCHANGED <<handle, dragged>>
  /\ NoDrop

Refused(node) ==
  /\ IF dragged = None \/ node \in Carried(dragged)
     THEN UNCHANGED <<target, position>>
     ELSE Nothing
  /\ UNCHANGED <<handle, dragged>>
  /\ NoDrop

Leave(node) ==
  /\ IF target = node THEN Nothing ELSE UNCHANGED <<target, position>>
  /\ UNCHANGED <<handle, dragged>>
  /\ NoDrop

Drop(node) ==
  /\ dropped' = IF dragged # None /\ target = node THEN <<dragged, node, position>> ELSE <<>>
  /\ dragged' = None
  /\ handle' = None
  /\ Nothing
  /\ UNCHANGED byHandle

end == handle' = None /\ dragged' = None /\ Nothing /\ NoDrop

grab_1 == Grab(1) /\ TRUE
grab_2 == Grab(2) /\ TRUE
grab_3 == Grab(3) /\ TRUE
start_1 == Start(1) /\ TRUE
start_2 == Start(2) /\ TRUE
start_3 == Start(3) /\ TRUE
over_1 == Over(1, "before") /\ TRUE
over_2 == Over(2, "before") /\ TRUE
over_3 == Over(3, "before") /\ TRUE
overTheEnd_1 == Over(1, "inside") /\ TRUE
overTheEnd_2 == Over(2, "after") /\ TRUE
overTheEnd_3 == Over(3, "after") /\ TRUE
refused_1 == Refused(1) /\ TRUE
refused_2 == Refused(2) /\ TRUE
refused_3 == Refused(3) /\ TRUE
leave_1 == Leave(1) /\ TRUE
leave_2 == Leave(2) /\ TRUE
leave_3 == Leave(3) /\ TRUE
drop_1 == Drop(1) /\ TRUE
drop_2 == Drop(2) /\ TRUE
drop_3 == Drop(3) /\ TRUE

Next ==
  \/ grab_1 \/ grab_2 \/ grab_3 \/ release
  \/ start_1 \/ start_2 \/ start_3
  \/ over_1 \/ over_2 \/ over_3 \/ overTheEnd_1 \/ overTheEnd_2 \/ overTheEnd_3
  \/ refused_1 \/ refused_2 \/ refused_3
  \/ leave_1 \/ leave_2 \/ leave_3
  \/ drop_1 \/ drop_2 \/ drop_3
  \/ end

Spec == Init /\ [][Next]_vars

aPositionHasATarget == (target = None) <=> (position = "none")

aTargetNeedsADraggedNode == target # None => dragged # None

aNodeNeverGoesIntoItself == target # None => target \notin Carried(dragged)

aDropGoesWhereTheMarkWas ==
  [][dropped' # <<>> => dropped' = <<dragged, target, position>>]_vars

aHandledNodeStartsByItsHandle ==
  [][(byHandle /\ dragged' # dragged /\ dragged' # None) => handle = dragged']_vars
====
