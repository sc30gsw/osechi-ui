---- MODULE RovingIndex ----
EXTENDS Integers, FiniteSets

Most == 4
Columns == 2
None == -1
Places == 0..(Most - 1)
Groups == {"loops", "ends", "grid"}

VARIABLES group, changes, total, disabled, active, focus, asked
vars == <<group, changes, total, disabled, active, focus, asked>>

Smallest(places) == CHOOSE place \in places : \A other \in places : place <= other
Largest(places) == CHOOSE place \in places : \A other \in places : place >= other
SmallestOr(places, otherwise) == IF places = {} THEN otherwise ELSE Smallest(places)
LargestOr(places, otherwise) == IF places = {} THEN otherwise ELSE Largest(places)

EnabledOf(count, off) == {place \in Places : place < count /\ place \notin off}
On == EnabledOf(total, disabled)
After(from) == {place \in On : place > from}
Before(from) == {place \in On : place < from}
Row(from) == {place \in On : place \div Columns = from \div Columns}
Column(from) == {place \in On : place % Columns = from % Columns}

Following(from) ==
  IF After(from) # {} THEN Smallest(After(from))
  ELSE IF group = "loops" THEN SmallestOr(Before(from), from) ELSE from
Previous(from) ==
  IF Before(from) # {} THEN Largest(Before(from))
  ELSE IF group = "loops" THEN LargestOr(After(from), from) ELSE from
NextInRow(from) == SmallestOr(After(from) \cap Row(from), from)
PreviousInRow(from) == LargestOr(Before(from) \cap Row(from), from)
Below(from) == SmallestOr(After(from) \cap Column(from), from)
Above(from) == LargestOr(Before(from) \cap Column(from), from)
FirstInRow(from) == SmallestOr(Row(from), from)
LastInRow(from) == LargestOr(Row(from), from)
First == SmallestOr(On, 0)
Last == LargestOr(On, 0)

Settled(index, count, off) ==
  IF count = 0 THEN index
  ELSE IF index >= count THEN LargestOr(EnabledOf(count, off), 0)
  ELSE IF index \in off THEN SmallestOr(EnabledOf(count, off), 0)
  ELSE index

Init ==
  /\ group \in Groups
  /\ changes \in BOOLEAN
  /\ total \in 0..Most
  /\ disabled \in SUBSET Places
  /\ active = First
  /\ focus = None
  /\ asked = None

Ask(index) ==
  /\ asked' = IF index = active THEN None ELSE index
  /\ active' = IF index = active THEN active ELSE Settled(index, total, disabled)

Press(target) ==
  /\ focus # None
  /\ IF target = focus
     THEN asked' = None /\ UNCHANGED <<active, focus>>
     ELSE Ask(target) /\ focus' = target
  /\ UNCHANGED <<group, changes, total, disabled>>

InAList == group # "grid"
InAGrid == group = "grid"

press_next == InAList /\ Press(Following(focus))
press_previous == InAList /\ Press(Previous(focus))
press_nextInRow == InAGrid /\ Press(NextInRow(focus))
press_previousInRow == InAGrid /\ Press(PreviousInRow(focus))
press_below == InAGrid /\ Press(Below(focus))
press_above == InAGrid /\ Press(Above(focus))
press_firstInRow == InAGrid /\ Press(FirstInRow(focus))
press_lastInRow == InAGrid /\ Press(LastInRow(focus))
press_first == Press(First) /\ TRUE
press_last == Press(Last) /\ TRUE

FocusOn(place) ==
  /\ place < total
  /\ focus # place
  /\ focus' = place
  /\ asked' = None
  /\ UNCHANGED <<group, changes, total, disabled, active>>
focusOn_0 == FocusOn(0) /\ TRUE
focusOn_1 == FocusOn(1) /\ TRUE
focusOn_2 == FocusOn(2) /\ TRUE
focusOn_3 == FocusOn(3) /\ TRUE

Click(place) ==
  /\ place < total
  /\ focus' = place
  /\ Ask(place)
  /\ UNCHANGED <<group, changes, total, disabled>>
click_0 == Click(0) /\ TRUE
click_1 == Click(1) /\ TRUE
click_2 == Click(2) /\ TRUE
click_3 == Click(3) /\ TRUE

SetTotal(count) ==
  /\ changes
  /\ count # total
  /\ total' = count
  /\ active' = Settled(active, count, disabled)
  /\ focus' = IF focus >= count THEN None ELSE focus
  /\ asked' = None
  /\ UNCHANGED <<group, changes, disabled>>
setTotal_0 == SetTotal(0) /\ TRUE
setTotal_1 == SetTotal(1) /\ TRUE
setTotal_2 == SetTotal(2) /\ TRUE
setTotal_3 == SetTotal(3) /\ TRUE
setTotal_4 == SetTotal(4) /\ TRUE

Switch(place) ==
  /\ changes
  /\ disabled' = IF place \in disabled THEN disabled \ {place} ELSE disabled \cup {place}
  /\ active' = Settled(active, total, disabled')
  /\ asked' = None
  /\ UNCHANGED <<group, changes, total, focus>>
switch_0 == Switch(0) /\ TRUE
switch_1 == Switch(1) /\ TRUE
switch_2 == Switch(2) /\ TRUE
switch_3 == Switch(3) /\ TRUE

press ==
  \/ press_next \/ press_previous
  \/ press_nextInRow \/ press_previousInRow \/ press_below \/ press_above
  \/ press_firstInRow \/ press_lastInRow \/ press_first \/ press_last
focusOn == focusOn_0 \/ focusOn_1 \/ focusOn_2 \/ focusOn_3
click == click_0 \/ click_1 \/ click_2 \/ click_3
setTotal == setTotal_0 \/ setTotal_1 \/ setTotal_2 \/ setTotal_3 \/ setTotal_4
switch == switch_0 \/ switch_1 \/ switch_2 \/ switch_3

Next == press \/ focusOn \/ click \/ setTotal \/ switch

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ group \in Groups
  /\ changes \in BOOLEAN
  /\ total \in 0..Most
  /\ disabled \subseteq Places
  /\ active \in Places
  /\ focus \in Places \cup {None}
  /\ asked \in Places \cup {None}

tabReachesAnEnabledItem == On # {} => active \in On

aGroupWithItemsHasATabStop == total > 0 => active < total

nextAndPreviousUndoEachOtherInALoop ==
  group = "loops" => \A place \in On : Previous(Following(place)) = place

aGridKeyKeepsItsRowOrItsColumn ==
  \A place \in On :
    /\ {NextInRow(place), PreviousInRow(place), FirstInRow(place), LastInRow(place)}
         \subseteq Row(place)
    /\ {Below(place), Above(place)} \subseteq Column(place)

aKeyThatMovesFocusMovesTheTabStopWithIt ==
  [][(press /\ focus' # focus) => (active' = focus' /\ (On # {} => focus' \in On))]_vars

onlyAKeyOrAClickAsks == [][asked' # None => (press \/ click)]_vars

aChangeOfTheItemsLeavesFocusOnAnItemThatStays ==
  [][((setTotal \/ switch) /\ focus < total') => focus' = focus]_vars

aTabStopThatStillServesStays ==
  [][((setTotal \/ switch) /\ active \in EnabledOf(total', disabled')) => active' = active]_vars
====
