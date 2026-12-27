---- MODULE TreeMove ----
EXTENDS Integers, Sequences, FiniteSets

None == 0
Nodes == 1..4
Order == <<1, 2, 3, 4>>
Level == <<1, 2, 2, 1>>
Branches == {1, 4}
Carried(node) == IF node = 1 THEN {1, 2, 3} ELSE {node}

VARIABLES policy, moved, gap, depth, target, position, dropped
vars == <<policy, moved, gap, depth, target, position, dropped>>

RowsWithout(node) == SelectSeq(Order, LAMBDA row : row \notin Carried(node))

Nowhere == [node |-> None, at |-> "none"]
To(node, at) == [node |-> node, at |-> at]

Allows(to) ==
  CASE policy = "everything" -> TRUE
    [] policy = "nothingInside" -> to.at # "inside"
    [] policy = "nothingAfter" -> to.at # "after"

LastAt(rows, before, level) ==
  LET found == {index \in 1..before :
                  /\ Level[rows[index]] = level
                  /\ \A between \in (index + 1)..before : Level[rows[between]] >= level}
  IN IF found = {} THEN 0 ELSE CHOOSE index \in found : \A other \in found : index >= other

Place(rows, at, level) ==
  IF at < Len(rows) /\ level = Level[rows[at + 1]] THEN To(rows[at + 1], "before")
  ELSE IF at = 0 THEN Nowhere
  ELSE IF level = Level[rows[at]] + 1 THEN To(rows[at], "inside")
  ELSE LET sibling == LastAt(rows, at, level)
           parent == IF sibling = 0 THEN 0 ELSE LastAt(rows, sibling - 1, level - 1)
       IN IF sibling = 0 THEN Nowhere
          ELSE IF ~Allows(To(rows[sibling], "after")) /\ parent # 0
                  /\ Allows(To(rows[parent], "inside"))
          THEN To(rows[parent], "inside")
          ELSE To(rows[sibling], "after")

Shallowest(rows, at) == IF at < Len(rows) THEN Level[rows[at + 1]] ELSE 1
Deepest(rows, at) ==
  LET above == IF at = 0 THEN 1 ELSE Level[rows[at]] + (IF rows[at] \in Branches THEN 1 ELSE 0)
  IN IF above > Shallowest(rows, at) THEN above ELSE Shallowest(rows, at)

IsStart(node, at, level) == at = node - 1 /\ level = Level[node]

Depths(node, at) ==
  LET rows == RowsWithout(node)
  IN {level \in Shallowest(rows, at)..Deepest(rows, at) :
        \/ IsStart(node, at, level)
        \/ LET to == Place(rows, at, level) IN to # Nowhere /\ Allows(to)}

Far(a, b) == IF a > b THEN a - b ELSE b - a
Nearest(levels, level) ==
  CHOOSE one \in levels : \A other \in levels :
    Far(one, level) < Far(other, level) \/ (Far(one, level) = Far(other, level) /\ one <= other)

Slot(at, level) == [gap |-> at, depth |-> level]

Free(node, gaps) == {at \in gaps : Depths(node, at) # {}}
Lowest(set) == CHOOSE one \in set : \A other \in set : one <= other
Highest(set) == CHOOSE one \in set : \A other \in set : one >= other

Reached(node, from, key) ==
  LET last == Len(RowsWithout(node))
      deeper == {level \in Depths(node, from.gap) : level > from.depth}
      shallower == {level \in Depths(node, from.gap) : level < from.depth}
      gaps == CASE key = "ArrowUp" -> Free(node, 0..(from.gap - 1))
                [] key = "ArrowDown" -> Free(node, (from.gap + 1)..last)
                [] key = "Home" -> Free(node, 0..(from.gap - 1))
                [] key = "End" -> Free(node, (from.gap + 1)..last)
                [] OTHER -> {}
      at == IF key \in {"ArrowUp", "End"} THEN Highest(gaps) ELSE Lowest(gaps)
  IN CASE key = "ArrowRight" /\ deeper # {} -> Slot(from.gap, Lowest(deeper))
       [] key = "ArrowLeft" /\ shallower # {} -> Slot(from.gap, Highest(shallower))
       [] gaps # {} -> Slot(at, Nearest(Depths(node, at), from.depth))
       [] OTHER -> from

Init ==
  /\ policy \in {"everything", "nothingInside", "nothingAfter"}
  /\ moved = None
  /\ gap = 0
  /\ depth = 0
  /\ target = None
  /\ position = "none"
  /\ dropped = <<>>

Marks(node, from, to) ==
  LET place == Place(RowsWithout(node), to.gap, to.depth)
  IN IF to = from THEN UNCHANGED <<target, position>>
     ELSE target' = place.node /\ position' = place.at

Goes(node, from, key) ==
  LET to == Reached(node, from, key)
  IN gap' = to.gap /\ depth' = to.depth /\ Marks(node, from, to)

PickUp(node, key) ==
  /\ moved = None
  /\ moved' = node
  /\ Goes(node, Slot(node - 1, Level[node]), key)
  /\ dropped' = <<>>
  /\ UNCHANGED policy

Press(key) ==
  /\ moved # None
  /\ Goes(moved, Slot(gap, depth), key)
  /\ dropped' = <<>>
  /\ UNCHANGED <<policy, moved>>

Ends == moved' = None /\ gap' = 0 /\ depth' = 0 /\ target' = None /\ position' = "none"

escape == moved # None /\ Ends /\ dropped' = <<>> /\ UNCHANGED policy
leave == moved # None /\ Ends /\ dropped' = <<>> /\ UNCHANGED policy

enter ==
  /\ moved # None
  /\ LET to == Place(RowsWithout(moved), gap, depth)
     IN dropped' = IF IsStart(moved, gap, depth) \/ to = Nowhere \/ ~Allows(to)
                   THEN <<>> ELSE <<moved, to.node, to.at>>
  /\ Ends
  /\ UNCHANGED policy

pickUp_1_ArrowUp == PickUp(1, "ArrowUp") /\ TRUE
pickUp_1_ArrowDown == PickUp(1, "ArrowDown") /\ TRUE
pickUp_1_ArrowLeft == PickUp(1, "ArrowLeft") /\ TRUE
pickUp_1_ArrowRight == PickUp(1, "ArrowRight") /\ TRUE
pickUp_2_ArrowUp == PickUp(2, "ArrowUp") /\ TRUE
pickUp_2_ArrowDown == PickUp(2, "ArrowDown") /\ TRUE
pickUp_2_ArrowLeft == PickUp(2, "ArrowLeft") /\ TRUE
pickUp_2_ArrowRight == PickUp(2, "ArrowRight") /\ TRUE
pickUp_3_ArrowUp == PickUp(3, "ArrowUp") /\ TRUE
pickUp_3_ArrowDown == PickUp(3, "ArrowDown") /\ TRUE
pickUp_3_ArrowLeft == PickUp(3, "ArrowLeft") /\ TRUE
pickUp_3_ArrowRight == PickUp(3, "ArrowRight") /\ TRUE
pickUp_4_ArrowUp == PickUp(4, "ArrowUp") /\ TRUE
pickUp_4_ArrowDown == PickUp(4, "ArrowDown") /\ TRUE
pickUp_4_ArrowLeft == PickUp(4, "ArrowLeft") /\ TRUE
pickUp_4_ArrowRight == PickUp(4, "ArrowRight") /\ TRUE
press_ArrowUp == Press("ArrowUp") /\ TRUE
press_ArrowDown == Press("ArrowDown") /\ TRUE
press_ArrowLeft == Press("ArrowLeft") /\ TRUE
press_ArrowRight == Press("ArrowRight") /\ TRUE
press_Home == Press("Home") /\ TRUE
press_End == Press("End") /\ TRUE

Next ==
  \/ pickUp_1_ArrowUp \/ pickUp_1_ArrowDown \/ pickUp_1_ArrowLeft \/ pickUp_1_ArrowRight
  \/ pickUp_2_ArrowUp \/ pickUp_2_ArrowDown \/ pickUp_2_ArrowLeft \/ pickUp_2_ArrowRight
  \/ pickUp_3_ArrowUp \/ pickUp_3_ArrowDown \/ pickUp_3_ArrowLeft \/ pickUp_3_ArrowRight
  \/ pickUp_4_ArrowUp \/ pickUp_4_ArrowDown \/ pickUp_4_ArrowLeft \/ pickUp_4_ArrowRight
  \/ press_ArrowUp \/ press_ArrowDown \/ press_ArrowLeft \/ press_ArrowRight
  \/ press_Home \/ press_End
  \/ escape \/ leave \/ enter

Spec == Init /\ [][Next]_vars

aNodeNeverGoesIntoItself == target # None => target \notin Carried(moved)

aMarkNeedsAMovedNode == target # None => moved # None

aSlotIsOnTheTree == moved # None => gap \in 0..Len(RowsWithout(moved)) /\ depth \in 1..3

onlyAnAllowedPlaceIsDroppedOn ==
  dropped # <<>> => Allows(To(dropped[2], dropped[3]))

aDropGoesWhereTheMarkWas ==
  [][dropped' # <<>> => dropped' = <<moved, target, position>>]_vars

aMoveThatEndsWhereItBeganChangesNothing ==
  [][(enter /\ IsStart(moved, gap, depth)) => dropped' = <<>>]_vars

onlyEnterDrops == [][dropped' # <<>> => enter]_vars
====
