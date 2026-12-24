---- MODULE Carousel ----
EXTENDS Integers

Most == 3
Slides == 0..(Most - 1)
Focus == {"elsewhere", "control", "slide", "indicator"}

VARIABLES loop, vertical, keys, count, index, focus, at, announced, changed
settings == <<loop, vertical, keys>>
vars == <<loop, vertical, keys, count, index, focus, at, announced, changed>>

Init ==
  /\ loop \in BOOLEAN
  /\ vertical \in BOOLEAN
  /\ keys \in BOOLEAN
  /\ count = Most
  /\ index = 0
  /\ focus = "elsewhere"
  /\ at = 0
  /\ announced = "none"
  /\ changed = FALSE

Around(place, by) == (place + by + count) % count

Stepped(by) ==
  IF count = 0 THEN index
  ELSE IF index + by \in 0..(count - 1) THEN index + by
  ELSE IF loop THEN Around(index, by) ELSE index

Show(place) ==
  /\ index' = place
  /\ changed' = (place # index)

Rest(where, place) ==
  /\ focus' = where
  /\ at' = place

Stay == UNCHANGED <<focus, at>>

Press(by, name) ==
  /\ Show(Stepped(by))
  /\ Rest("control", 0)
  /\ announced' = name
  /\ UNCHANGED <<settings, count>>

PressIndicator(place) ==
  /\ place < count
  /\ Show(place)
  /\ Stay
  /\ announced' = "none"
  /\ UNCHANGED <<settings, count>>

Call(by) ==
  /\ Show(Stepped(by))
  /\ Stay
  /\ announced' = "none"
  /\ UNCHANGED <<settings, count>>

FocusOn(where) ==
  /\ count > 0
  /\ Rest(where, index)
  /\ announced' = "none"
  /\ changed' = FALSE
  /\ UNCHANGED <<settings, count, index>>

Horizontal(key) ==
  IF key = "ArrowRight" THEN "next" ELSE IF key = "ArrowLeft" THEN "previous" ELSE "none"

OnIndicator(key) ==
  CASE key = "Home" -> 0
    [] key = "End" -> count - 1
    [] key = IF vertical THEN "ArrowDown" ELSE "ArrowRight" -> Around(at, 1)
    [] key = IF vertical THEN "ArrowUp" ELSE "ArrowLeft" -> Around(at, -1)
    [] OTHER -> -1

Elsewhere(key) ==
  CASE key = "Home" -> 0
    [] key = "End" -> IF count = 0 THEN index ELSE count - 1
    [] key = "ArrowRight" -> Stepped(1)
    [] key = "ArrowLeft" -> Stepped(-1)
    [] OTHER -> index

KeyOnIndicator(key) ==
  /\ focus = "indicator"
  /\ OnIndicator(key) # -1
  /\ Show(OnIndicator(key))
  /\ Rest("indicator", OnIndicator(key))
  /\ announced' = IF keys THEN Horizontal(key) ELSE "none"

KeyInTheRest(key) ==
  /\ focus = "indicator" => OnIndicator(key) = -1
  /\ keys
  /\ LET place == IF count = 0 THEN index ELSE Elsewhere(key)
     IN /\ Show(place)
        /\ IF focus = "slide" /\ place # index THEN Rest("slide", place) ELSE Stay
  /\ announced' = Horizontal(key)

KeyLeftAlone(key) ==
  /\ focus = "indicator" => OnIndicator(key) = -1
  /\ ~keys
  /\ announced' = "none"
  /\ changed' = FALSE
  /\ UNCHANGED <<index, focus, at>>

Key(key) ==
  /\ focus # "elsewhere"
  /\ KeyOnIndicator(key) \/ KeyInTheRest(key) \/ KeyLeftAlone(key)
  /\ UNCHANGED <<settings, count>>

Give(slides) ==
  LET place == IF slides > 0 /\ index >= slides THEN slides - 1 ELSE index
      gone == focus \in {"slide", "indicator"} /\ at >= slides
  IN /\ slides # count
     /\ count' = slides
     /\ index' = place
     /\ changed' = (count > 0 /\ place # index)
     /\ IF gone THEN Rest("elsewhere", 0) ELSE Stay
     /\ announced' = "none"
     /\ UNCHANGED settings

pressNext == Press(1, "next") /\ TRUE
pressPrevious == Press(-1, "previous") /\ TRUE
pressIndicator_0 == PressIndicator(0) /\ TRUE
pressIndicator_1 == PressIndicator(1) /\ TRUE
pressIndicator_2 == PressIndicator(2) /\ TRUE
callNext == Call(1) /\ TRUE
callPrevious == Call(-1) /\ TRUE
focusSlide == FocusOn("slide") /\ TRUE
focusIndicator == FocusOn("indicator") /\ TRUE
key_ArrowRight == Key("ArrowRight") /\ TRUE
key_ArrowLeft == Key("ArrowLeft") /\ TRUE
key_ArrowDown == Key("ArrowDown") /\ TRUE
key_ArrowUp == Key("ArrowUp") /\ TRUE
key_Home == Key("Home") /\ TRUE
key_End == Key("End") /\ TRUE
give_0 == Give(0) /\ TRUE
give_1 == Give(1) /\ TRUE
give_2 == Give(2) /\ TRUE
give_3 == Give(3) /\ TRUE

Next ==
  \/ pressNext \/ pressPrevious
  \/ pressIndicator_0 \/ pressIndicator_1 \/ pressIndicator_2
  \/ callNext \/ callPrevious
  \/ focusSlide \/ focusIndicator
  \/ key_ArrowRight \/ key_ArrowLeft \/ key_ArrowDown \/ key_ArrowUp \/ key_Home \/ key_End
  \/ give_0 \/ give_1 \/ give_2 \/ give_3

Spec == Init /\ [][Next]_vars

theShownSlideIsOneOfTheSlides ==
  /\ index \in Slides
  /\ count > 0 => index < count

focusRestsOnWhatIsThere ==
  /\ focus \in Focus
  /\ focus \in {"slide", "indicator"} => at < count

onlyALoopGoesRound ==
  [][(~loop /\ count > 0) =>
       /\ (pressNext \/ callNext) => index' >= index
       /\ (pressPrevious \/ callPrevious) => index' <= index]_vars

anEndWithNoLoopMovesNothing ==
  [][(~loop /\ index = count - 1 /\ pressNext) => (~changed' /\ announced' = "next")]_vars

everyPressAndArrowIsAnnounced ==
  [][/\ pressNext => announced' = "next"
     /\ pressPrevious => announced' = "previous"
     /\ (keys /\ key_ArrowRight) => announced' = "next"
     /\ (keys /\ key_ArrowLeft) => announced' = "previous"]_vars

onlyPressesAndArrowsAreAnnounced ==
  [][announced' # "none" => (pressNext \/ pressPrevious \/ (keys /\ (key_ArrowRight \/ key_ArrowLeft)))]_vars

aChangeIsToldOnce == [][count > 0 => (changed' <=> index' # index)]_vars

withNoSlidesNothingMoves == [][(count = 0 /\ count' = 0) => index' = index]_vars

focusOnAnIndicatorFollowsIt ==
  [][(focus = "indicator" /\ focus' = "indicator" /\ at' # at) => at' = index']_vars

aKeyWithKeyboardEventsOffMovesOnlyFromAnIndicator ==
  [][(~keys /\ focus # "indicator" /\ (key_ArrowRight \/ key_ArrowLeft \/ key_Home \/ key_End))
       => index' = index]_vars
====
