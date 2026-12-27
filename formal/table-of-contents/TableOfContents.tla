---- MODULE TableOfContents ----
EXTENDS Integers, Sequences

VARIABLES initial, page, read, shown, top, active, focus
vars == <<initial, page, read, shown, top, active, focus>>

Headings == <<"a", "b">>
Pages == {<<>>, <<"a">>, <<"b">>, <<"a", "b">>}
Initials == {"none", "named", "unnamed"}
Places == {"1", "2"}

Members(list) == {list[at] : at \in DOMAIN list}

PositionOf(heading) == IF heading = "a" THEN 0 ELSE 1

Distance(one, other) == IF one > other THEN one - other ELSE other - one

PlaceName(at) == IF at = 1 THEN "1" ELSE "2"

GivenAtFirst == IF initial = "none" THEN <<>> ELSE Headings

KeyIn(list, at) == IF initial = "unnamed" /\ ~read THEN PlaceName(at) ELSE list[at]

KeysOf(list) == {KeyIn(list, at) : at \in DOMAIN list}

NodeOf(list, at, on) ==
  IF list[at] \in Members(on) THEN list[at]
  ELSE IF at <= Len(on) THEN on[at]
  ELSE "gone"

DistanceOf(list, at, on, from) ==
  LET node == NodeOf(list, at, on)
  IN IF node = "gone" THEN 0 ELSE Distance(PositionOf(node), from)

NearestIn(list, on, from) ==
  IF list = <<>> THEN 0
  ELSE CHOOSE at \in DOMAIN list :
    \A other \in DOMAIN list :
      \/ DistanceOf(list, at, on, from) < DistanceOf(list, other, on, from)
      \/ /\ DistanceOf(list, at, on, from) = DistanceOf(list, other, on, from)
         /\ other <= at

HeadingJoined(control) ==
  IF initial = "unnamed" /\ ~read
  THEN IF \E at \in DOMAIN page : control = PlaceName(at)
       THEN page[CHOOSE at \in DOMAIN page : control = PlaceName(at)]
       ELSE "nothing"
  ELSE control

Init ==
  /\ initial \in Initials
  /\ page \in Pages
  /\ read = FALSE
  /\ shown = GivenAtFirst
  /\ top \in {0, 1}
  /\ active = 0
  /\ focus = "nothing"

Read ==
  /\ read' = TRUE
  /\ shown' = page
  /\ active' = NearestIn(page, page, top)
  /\ focus' = IF HeadingJoined(focus) \in Members(page) THEN HeadingJoined(focus) ELSE "nothing"
  /\ UNCHANGED <<initial, page, top>>

firstRead == ~read /\ Read

reinitialize == read /\ Read

ScrolledTo(place) ==
  /\ top' = place
  /\ active' = IF read /\ place # top THEN NearestIn(shown, page, place) ELSE active

scroll ==
  /\ ScrolledTo(1 - top)
  /\ UNCHANGED <<initial, page, read, shown, focus>>

Appear(heading) ==
  /\ heading \notin Members(page)
  /\ page' = SelectSeq(Headings, LAMBDA each : each \in Members(page) \cup {heading})
  /\ UNCHANGED <<initial, read, shown, top, active, focus>>

Leave(heading) ==
  /\ heading \in Members(page)
  /\ page' = SelectSeq(page, LAMBDA each : each # heading)
  /\ UNCHANGED <<initial, read, shown, top, active, focus>>

appearA == Appear("a") /\ TRUE
appearB == Appear("b") /\ TRUE
leaveA == Leave("a") /\ TRUE
leaveB == Leave("b") /\ TRUE

Reaches(at) == read /\ NodeOf(shown, at, page) # "gone"

Press(at) ==
  /\ at \in DOMAIN shown
  /\ focus' = KeyIn(shown, at)
  /\ IF Reaches(at)
     THEN ScrolledTo(PositionOf(NodeOf(shown, at, page)))
     ELSE UNCHANGED <<top, active>>
  /\ UNCHANGED <<initial, page, read, shown>>

pressFirst == Press(1) /\ TRUE
pressSecond == Press(2) /\ TRUE

Next ==
  \/ firstRead \/ reinitialize \/ scroll
  \/ appearA \/ appearB \/ leaveA \/ leaveB
  \/ pressFirst \/ pressSecond

Spec == Init /\ [][Next]_vars

theStateIsTyped ==
  /\ initial \in Initials
  /\ page \in Pages
  /\ read \in BOOLEAN
  /\ shown \in Pages
  /\ top \in {0, 1}
  /\ active \in 0..Len(shown)
  /\ focus \in {"nothing"} \cup Members(Headings) \cup Places

nothingIsActiveBeforeTheHeadingsAreRead == ~read => active = 0

oneControlIsActiveOnceAnyHeadingIsRead == read /\ shown # <<>> => active # 0

theFocusIsOnAControlThatShows == focus = "nothing" \/ focus \in KeysOf(shown)

thePageAloneChangesNothingShown ==
  [][page' # page => UNCHANGED <<shown, active, focus>>]_vars

readingShowsThePage == [][Read => shown' = page]_vars

onlyReadingChangesTheControls == [][shown' # shown => Read]_vars

theFocusStaysOnAHeadingThatStays ==
  [][(Read /\ focus \in Members(page)) => focus' = focus]_vars

theFirstReadingJoinsAControlToTheHeadingAtItsPlace ==
  [][\A at \in DOMAIN shown :
       (firstRead /\ initial = "unnamed" /\ at <= Len(page) /\ focus = PlaceName(at))
         => focus' = page[at]]_vars

aPressBringsItsHeadingToTheTop ==
  [][\A at \in DOMAIN shown :
       (Press(at) /\ read /\ shown[at] \in Members(page)) => top' = PositionOf(shown[at])]_vars

aPressBeforeTheReadingScrollsNothing ==
  [][\A at \in DOMAIN shown : (Press(at) /\ ~read) => UNCHANGED <<top, active>>]_vars

aPressMakesTheHeadingAtTheTopActive ==
  [][\A at \in DOMAIN shown :
       (Press(at) /\ top' # top /\ shown[at] \in Members(page)
         /\ Members(shown) \subseteq Members(page))
         => active' = at]_vars
====
