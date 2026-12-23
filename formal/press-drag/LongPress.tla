---- MODULE LongPress ----

Inputs == {"mouse", "touch"}
Calls == {"none", "onStart", "onLongPress", "onFinish", "onCancel"}

VARIABLES listed, cancelsOnMove, phase, input, called
vars == <<listed, cancelsOnMove, phase, input, called>>

Init ==
  /\ listed \in [Inputs -> BOOLEAN]
  /\ cancelsOnMove \in BOOLEAN
  /\ phase = "idle"
  /\ input = "none"
  /\ called = "none"

Same == UNCHANGED <<phase, input>> /\ called' = "none"

Become(next, by, call) ==
  /\ phase' = next
  /\ input' = by
  /\ called' = call

Heard(by) == listed[by] \/ input = by

Start(by) ==
  /\ IF phase = "idle" /\ listed[by] THEN Become("pressed", by, "onStart") ELSE Same
  /\ UNCHANGED <<listed, cancelsOnMove>>

End(by) ==
  /\ IF phase = "idle" \/ ~Heard(by) THEN Same
     ELSE Become("idle", "none", IF phase = "long" THEN "onFinish" ELSE "onCancel")
  /\ UNCHANGED <<listed, cancelsOnMove>>

MoveFar(by) ==
  /\ IF phase = "pressed" /\ Heard(by) /\ cancelsOnMove THEN Become("idle", "none", "onCancel") ELSE Same
  /\ UNCHANGED <<listed, cancelsOnMove>>

List(by) ==
  /\ listed' = [listed EXCEPT ![by] = ~listed[by]]
  /\ Same
  /\ UNCHANGED cancelsOnMove

start_mouse == Start("mouse") /\ TRUE
start_touch == Start("touch") /\ TRUE
end_mouse == End("mouse") /\ TRUE
end_touch == End("touch") /\ TRUE
moveFar_mouse == MoveFar("mouse") /\ TRUE
moveFar_touch == MoveFar("touch") /\ TRUE
moveNear_mouse == Same /\ UNCHANGED <<listed, cancelsOnMove>>
moveNear_touch == Same /\ UNCHANGED <<listed, cancelsOnMove>>
list_mouse == List("mouse") /\ TRUE
list_touch == List("touch") /\ TRUE

held ==
  /\ phase = "pressed"
  /\ Become("long", input, "onLongPress")
  /\ UNCHANGED <<listed, cancelsOnMove>>

Next ==
  \/ start_mouse \/ start_touch
  \/ end_mouse \/ end_touch
  \/ moveFar_mouse \/ moveFar_touch
  \/ moveNear_mouse \/ moveNear_touch
  \/ list_mouse \/ list_touch
  \/ held

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ phase \in {"idle", "pressed", "long"}
  /\ called \in Calls
  /\ (phase = "idle") = (input = "none")

aLongPressIsToldOnce ==
  [][(called' = "onLongPress") = (phase = "pressed" /\ phase' = "long")]_vars

everyPressEndsWithOneCall ==
  [][/\ (called' = "onFinish") = (phase = "long" /\ phase' = "idle")
     /\ (called' = "onCancel") = (phase = "pressed" /\ phase' = "idle")]_vars

aPressNeverStartsInsideAnother == [][called' = "onStart" => phase = "idle"]_vars

theInputThatStartedAPressEndsIt ==
  [][/\ (input = "mouse" /\ end_mouse) => phase' = "idle"
     /\ (input = "touch" /\ end_touch) => phase' = "idle"]_vars

onlyAListedInputStartsAPress ==
  [][called' = "onStart" => listed[input']]_vars
====
