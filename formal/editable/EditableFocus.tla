---- MODULE EditableFocus ----

Activations == {"focus", "click", "dblclick", "none"}
SubmitModes == {"both", "enter", "blur", "none"}
Places == {"outside", "nowhere", "preview", "field", "trigger", "final"}

VARIABLES activation, submitMode, locked, final, editing, focus, ended
options == <<activation, submitMode, locked, final>>
vars == <<options, editing, focus, ended>>

Interactive == activation # "none" /\ ~locked

Init ==
  /\ activation \in Activations
  /\ submitMode \in SubmitModes
  /\ locked \in BOOLEAN
  /\ final \in BOOLEAN
  /\ editing \in BOOLEAN
  /\ focus = IF editing THEN "field" ELSE "outside"
  /\ ended = "none"

Enter == editing' = TRUE /\ focus' = "field" /\ ended' = "none"
Move(place) == focus' = place /\ ended' = "none" /\ UNCHANGED editing

AfterExit ==
  IF final THEN "final"
  ELSE IF Interactive THEN "preview"
  ELSE IF locked THEN IF focus \in {"field", "trigger"} THEN "nowhere" ELSE focus
  ELSE "trigger"

Exit(how) == editing' = FALSE /\ focus' = AfterExit /\ ended' = how

tab_to_preview ==
  /\ ~editing
  /\ Interactive
  /\ focus # "preview"
  /\ IF activation = "focus" THEN Enter ELSE Move("preview")
  /\ UNCHANGED options

click_preview ==
  /\ ~editing
  /\ IF Interactive /\ activation \in {"focus", "click"} THEN Enter
     ELSE Move(IF Interactive THEN "preview" ELSE "nowhere")
  /\ UNCHANGED options

dblclick_preview ==
  /\ ~editing
  /\ Interactive
  /\ activation = "dblclick"
  /\ Enter
  /\ UNCHANGED options

key_on_preview ==
  /\ ~editing
  /\ focus = "preview"
  /\ Interactive
  /\ Enter
  /\ UNCHANGED options

press_edit ==
  /\ ~editing
  /\ ~locked
  /\ Enter
  /\ UNCHANGED options

tab_to_trigger ==
  /\ focus = "field"
  /\ Move("trigger")
  /\ UNCHANGED options

tab_to_field ==
  /\ editing
  /\ focus # "field"
  /\ Move("field")
  /\ UNCHANGED options

leave ==
  /\ editing
  /\ focus \in {"field", "trigger"}
  /\ focus' = "outside"
  /\ IF submitMode \in {"both", "blur"} THEN editing' = FALSE /\ ended' = "submit"
     ELSE editing' = TRUE /\ ended' = "none"
  /\ UNCHANGED options

key_enter ==
  /\ editing
  /\ focus = "field"
  /\ IF submitMode \in {"both", "enter"} THEN Exit("submit") ELSE Move("field")
  /\ UNCHANGED options

key_escape ==
  /\ editing
  /\ focus = "field"
  /\ Exit("cancel")
  /\ UNCHANGED options

press_submit == editing /\ Exit("submit") /\ UNCHANGED options
press_cancel == editing /\ Exit("cancel") /\ UNCHANGED options

Next ==
  \/ tab_to_preview
  \/ click_preview
  \/ dblclick_preview
  \/ key_on_preview
  \/ press_edit
  \/ tab_to_trigger
  \/ tab_to_field
  \/ leave
  \/ key_enter
  \/ key_escape
  \/ press_submit
  \/ press_cancel

Spec == Init /\ [][Next]_vars

anEditStartsInTheField == [][~editing /\ editing' => focus' = "field"]_vars

anExitStartsNoEdit == [][ended' # "none" => ~editing' /\ focus' # "field"]_vars

onlyLeavingEndsAnEditWithTheFocusOutside ==
  [][editing /\ ~editing' /\ focus' = "outside" => focus # "outside" \/ locked]_vars

aLockedPreviewStartsNoEdit == [][locked /\ ~editing => ~editing']_vars

onlyAnExitEndsAnEdit == [][editing /\ ~editing' => ended' # "none"]_vars

leavingSubmitsOnlyInItsModes ==
  [][editing /\ ~editing' /\ focus # "outside" /\ focus' = "outside"
     => submitMode \in {"both", "blur"}]_vars

focusReturnsToWhereTheAppSays ==
  [][ended' # "none" /\ focus' # "outside" /\ final => focus' = "final"]_vars

onlyAPreviewToPressTakesFocus == focus = "preview" => Interactive

focusIsInAKnownPlace == focus \in Places
====
