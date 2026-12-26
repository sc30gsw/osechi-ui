---- MODULE SplitterPanes ----
EXTENDS Integers, Sequences

Panes == 1..3
Handles == 1..2
Total == 6
Deltas == {-6, -2, -1, 1, 2, 6}

Pane(size, min, max, collapsible, threshold) ==
  [size |-> size, min |-> min, max |-> max, collapsible |-> collapsible, threshold |-> threshold]

Lists == <<
  <<Pane(2, 1, 6, TRUE, 1), Pane(2, 1, 6, FALSE, 1), Pane(2, 1, 6, TRUE, 1)>>,
  <<Pane(2, 1, 6, TRUE, 2), Pane(3, 1, 6, TRUE, 2), Pane(1, 0, 3, FALSE, 0)>>,
  <<Pane(0, 2, 6, TRUE, 2), Pane(4, 3, 6, FALSE, 3), Pane(2, 2, 6, TRUE, 2)>>
>>

VARIABLES list, sharing, sizes, before, taker, told
vars == <<list, sharing, sizes, before, taker, told>>

panes == Lists[list]
defaults(l) == [i \in Panes |-> Lists[l][i].size]

Neighbour(i) == IF i = 1 THEN 2 ELSE i - 1

Init ==
  /\ list \in 1..3
  /\ sharing \in {"neighbours", "nearest"}
  /\ sizes = defaults(list)
  /\ before = defaults(list)
  /\ taker = [i \in Panes |-> Neighbour(i)]
  /\ told = <<>>

Min(a, b) == IF a < b THEN a ELSE b
Max(a, b) == IF a > b THEN a ELSE b
Clamp(value, low, high) == Min(Max(value, low), high)

Collapses(i, to) ==
  panes[i].collapsible /\ to < panes[i].threshold /\ to < sizes[i]

Collapsed(base, h, first, second) ==
  LET both == base[h] + base[h + 1]
  IN IF Collapses(h, first) THEN [base EXCEPT ![h] = 0, ![h + 1] = both]
     ELSE IF Collapses(h + 1, second) THEN [base EXCEPT ![h] = both, ![h + 1] = 0]
     ELSE base

BetweenNeighbours(h, delta) ==
  LET both == sizes[h] + sizes[h + 1]
      first == Clamp(sizes[h] + delta,
                     Max(panes[h].min, both - panes[h + 1].max),
                     Min(panes[h].max, both - panes[h + 1].min))
      snapped == Collapsed(sizes, h, sizes[h] + delta, sizes[h + 1] - delta)
  IN IF Collapses(h, sizes[h] + delta) \/ Collapses(h + 1, sizes[h + 1] - delta)
       THEN snapped
     ELSE IF both < panes[h].min + panes[h + 1].min
       THEN sizes
       ELSE [sizes EXCEPT ![h] = first, ![h + 1] = both - first]

Grower(h, delta) == IF delta > 0 THEN h ELSE h + 1
Giver(h, delta) == IF delta > 0 THEN h + 1 ELSE h
Distance(delta) == Max(delta, -delta)
Mins == [i \in Panes |-> panes[i].min]

Borrowed(base, mins, h, delta) ==
  LET grower == Grower(h, delta)
      room(i) == Max(0, base[i] - mins[i])
      nearer(i) == IF delta > 0 THEN {j \in Panes : h < j /\ j < i}
                                ELSE {j \in Panes : i < j /\ j <= h}
      gives(i) == IF delta > 0 THEN i > h ELSE i <= h
      wanted == Min(Max(Distance(delta), panes[grower].min - base[grower]),
                    panes[grower].max - base[grower])
      RECURSIVE RoomIn(_)
      RoomIn(S) == IF S = {} THEN 0
                   ELSE LET j == CHOOSE k \in S : TRUE IN room(j) + RoomIn(S \ {j})
      take(i) == IF gives(i) THEN Clamp(wanted - RoomIn(nearer(i)), 0, room(i)) ELSE 0
      taken == take(1) + take(2) + take(3)
      moved == [i \in Panes |-> base[i] - take(i) + (IF i = grower THEN taken ELSE 0)]
      isOpenable == base[grower] + RoomIn({i \in Panes : gives(i)}) >= panes[grower].min
  IN IF isOpenable THEN moved ELSE base

HoldsBoth(h, delta) == sizes[h] + sizes[h + 1] <= panes[Grower(h, delta)].max

FromNearest(h, delta) ==
  LET grower == Grower(h, delta)
      giver == Giver(h, delta)
      withoutMin == Borrowed(sizes, [Mins EXCEPT ![giver] = 0], h, delta)
      shut == [sizes EXCEPT ![grower] = @ + sizes[giver], ![giver] = 0]
      left == Max(Distance(delta), panes[grower].min - sizes[grower]) - sizes[giver]
  IN IF ~(HoldsBoth(h, delta) /\ Collapses(giver, withoutMin[giver]))
       THEN Borrowed(sizes, Mins, h, delta)
     ELSE IF left > 0
       THEN Borrowed(shut, Mins, h, IF delta > 0 THEN left ELSE -left)
       ELSE shut

Told(next, indexes) ==
  SelectSeq([k \in 1..Len(indexes) |-> <<indexes[k], next[indexes[k]] = 0>>],
            LAMBDA t : t[2] # (sizes[t[1]] = 0))

Shuts(next, i) == sizes[i] # 0 /\ next[i] = 0
Growing(next) == CHOOSE i \in Panes : next[i] > sizes[i]

Take(next, indexes) ==
  /\ sizes' = next
  /\ told' = Told(next, indexes)
  /\ before' = [i \in Panes |->
                  IF next[i] # 0 THEN panes[i].size
                  ELSE IF Shuts(next, i) THEN sizes[i] ELSE before[i]]
  /\ taker' = [i \in Panes |->
                 IF next[i] # 0 THEN Neighbour(i)
                 ELSE IF Shuts(next, i) THEN Growing(next) ELSE taker[i]]
  /\ UNCHANGED <<list, sharing>>

resize(h, delta) ==
  h \in Handles /\ Take(IF sharing = "nearest" THEN FromNearest(h, delta) ELSE BetweenNeighbours(h, delta),
       <<1, 2, 3>>)

collapse(i) ==
  i \in Panes /\ IF panes[i].collapsible /\ sizes[i] # 0
    THEN Take([sizes EXCEPT ![i] = 0, ![Neighbour(i)] = @ + sizes[i]], <<i>>)
    ELSE told' = <<>> /\ UNCHANGED <<list, sharing, sizes, before, taker>>

Expanded(from, size, first, i) ==
  LET wanted == Clamp(size, panes[i].min, panes[i].max)
      lent(base, j) ==
        IF j \notin Panes THEN base
        ELSE LET room == Max(0, base[j] - panes[j].min)
                 gain == Min(wanted - base[i], room)
             IN [base EXCEPT ![i] = @ + gain, ![j] = @ - gain]
      next == lent(lent(lent(from, first), i - 1), i + 1)
  IN IF next[i] < panes[i].min THEN from ELSE next

expand(i) ==
  i \in Panes /\ IF panes[i].collapsible /\ sizes[i] = 0
    THEN Take(Expanded(sizes, before[i], taker[i], i), <<1, 2, 3>>)
    ELSE told' = <<>> /\ UNCHANGED <<list, sharing, sizes, before, taker>>

Next ==
  \/ \E h \in Handles, delta \in Deltas : resize(h, delta)
  \/ \E i \in Panes : collapse(i)
  \/ \E i \in Panes : expand(i)

Spec == Init /\ [][Next]_vars

theContainerStaysFull == sizes[1] + sizes[2] + sizes[3] = Total

noPaneIsNegative == \A i \in Panes : sizes[i] >= 0

onlyACollapsiblePaneIsUnderItsMin ==
  \A i \in Panes : sizes[i] < panes[i].min => panes[i].collapsible

noOpenPaneIsUnderItsMin ==
  \A i \in Panes : sizes[i] = 0 \/ sizes[i] >= panes[i].min

toldIsTrue == \A k \in 1..Len(told) : (sizes[told[k][1]] = 0) = told[k][2]

aPaneThatCollapsesIsTold ==
  [][\A i \in Panes : (sizes[i] # 0 /\ sizes'[i] = 0)
       => \E k \in 1..Len(told') : told'[k] = <<i, TRUE>>]_vars

aPaneThatOpensIsToldUnlessItsNeighbourWasCollapsed ==
  [][\A i \in Panes : (sizes[i] = 0 /\ sizes'[i] # 0)
       => \/ \E k \in 1..Len(told') : told'[k] = <<i, FALSE>>
          \/ \E j \in Panes : Neighbour(j) = i /\ collapse(j)]_vars

aPaneAskedForAllItsSpaceShuts ==
  [][\A h \in Handles, delta \in Deltas :
       LET giver == Giver(h, delta)
       IN (resize(h, delta) /\ panes[giver].collapsible /\ sizes[giver] > 0
             /\ sizes[giver] <= Distance(delta) /\ HoldsBoth(h, delta))
            => sizes'[giver] = 0]_vars

anExpandGivesBackWhatAPaneHeld ==
  [][\A i \in Panes :
       LET other == taker'[i]
       IN (/\ Shuts(sizes', i)
           /\ panes[i].collapsible
           /\ sizes[i] \in panes[i].min..panes[i].max
           /\ sizes[other] >= panes[other].min
           /\ \A j \in Panes \ {i, other} : sizes'[j] = sizes[j])
             => Expanded(sizes', before'[i], other, i) = sizes]_vars

onlyAPaneThatGrowsOpens ==
  [][\A i, j \in Panes :
       (i # j /\ sizes[i] = 0 /\ sizes'[i] > 0) => sizes'[j] <= sizes[j]]_vars
====
