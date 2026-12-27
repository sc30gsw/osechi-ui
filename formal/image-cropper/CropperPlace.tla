---- MODULE CropperPlace ----
EXTENDS Integers

Least == 1
Most == 3
First == 2
Images == {"A", "B"}
Modes == {"own", "takes", "refuses"}
Nothing == 0

VARIABLES mode, zoom, offset, turned, image, last, told
vars == <<mode, zoom, offset, turned, image, last, told>>

Init ==
  /\ mode \in Modes
  /\ zoom = First
  /\ offset = 0
  /\ turned = FALSE
  /\ image = "none"
  /\ last = "none"
  /\ told = Nothing

Clamp(value, least, most) ==
  IF value < least THEN least ELSE IF value > most THEN most ELSE value

Room(z) == z - 1

HeldAt(at, z, shown) == IF shown = "none" THEN at ELSE Clamp(at, -Room(z), Room(z))

AskZoom(asked) ==
  /\ zoom' = (IF mode = "refuses" THEN zoom ELSE asked)
  /\ told' = (IF mode = "own" /\ asked = zoom THEN Nothing ELSE asked)

ZoomBy(step) ==
  /\ AskZoom(Clamp(zoom + step, Least, Most))
  /\ offset' = HeldAt(offset, zoom', image)
  /\ UNCHANGED <<mode, turned, image, last>>

PinchBy(step) ==
  /\ image # "none"
  /\ AskZoom(Clamp(zoom + step, Least, Most))
  /\ offset' = HeldAt(offset + zoom - zoom', zoom', image)
  /\ UNCHANGED <<mode, turned, image, last>>

PanBy(step) ==
  /\ offset + step \in -Room(Most)..Room(Most)
  /\ offset' = HeldAt(offset + step, zoom, image)
  /\ told' = Nothing
  /\ UNCHANGED <<mode, zoom, turned, image, last>>

Load(next) ==
  /\ image' = next
  /\ last' = next
  /\ UNCHANGED mode
  /\ IF last \notin {"none", next}
       THEN /\ AskZoom(First)
            /\ offset' = 0
            /\ turned' = FALSE
       ELSE /\ offset' = HeldAt(offset, zoom, next)
            /\ told' = Nothing
            /\ UNCHANGED <<zoom, turned>>

zoomIn == ZoomBy(1) /\ TRUE
zoomOut == ZoomBy(-1) /\ TRUE
pinchIn == PinchBy(1) /\ TRUE
pinchOut == PinchBy(-1) /\ TRUE
panLeft == PanBy(-1) /\ TRUE
panRight == PanBy(1) /\ TRUE
load_A == Load("A") /\ TRUE
load_B == Load("B") /\ TRUE

turn ==
  /\ turned' = ~turned
  /\ told' = Nothing
  /\ UNCHANGED <<mode, zoom, offset, image, last>>

resize ==
  /\ image # "none"
  /\ told' = Nothing
  /\ UNCHANGED <<mode, zoom, offset, turned, image, last>>

unload ==
  /\ image # "none"
  /\ image' = "none"
  /\ told' = Nothing
  /\ UNCHANGED <<mode, zoom, offset, turned, last>>

reset ==
  /\ AskZoom(First)
  /\ offset' = 0
  /\ turned' = FALSE
  /\ UNCHANGED <<mode, image, last>>

Next ==
  \/ zoomIn
  \/ zoomOut
  \/ pinchIn
  \/ pinchOut
  \/ panLeft
  \/ panRight
  \/ turn
  \/ resize
  \/ load_A
  \/ load_B
  \/ unload
  \/ reset

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ mode \in Modes
  /\ zoom \in Least..Most
  /\ offset \in -Room(Most)..Room(Most)
  /\ turned \in BOOLEAN
  /\ image \in Images \cup {"none"}
  /\ last \in Images \cup {"none"}
  /\ told \in {Nothing} \cup Least..Most

theImageCoversTheWindow ==
  image # "none" => offset \in -Room(zoom)..Room(zoom)

aRefusedZoomChangesNothing ==
  [][mode = "refuses" => UNCHANGED zoom]_vars

zoomingInNeverMovesTheImage ==
  [][(zoomIn /\ image # "none") => offset' = offset]_vars

pinchingInKeepsThePlaceUnderTheFingers ==
  [][pinchIn => offset' + zoom' = offset + zoom]_vars

anotherImageStartsAgain ==
  [][(last # "none" /\ last' # last) => (offset' = 0 /\ ~turned')]_vars

theSameImageKeepsWhatWasChosen ==
  [][(image = "none" /\ image' = last /\ last # "none") => UNCHANGED <<zoom, turned>>]_vars

aLoadThatGoesKeepsWhatWasChosen ==
  [][(image # "none" /\ image' = "none") => UNCHANGED <<zoom, offset, turned>>]_vars
====
