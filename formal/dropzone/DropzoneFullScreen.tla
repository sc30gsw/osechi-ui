---- MODULE DropzoneFullScreen ----
EXTENDS Naturals, Sequences

Places == {"page", "overlay"}
Away == "away"

VARIABLES entered, active, shown, place, files, gone, heard
vars == <<entered, active, shown, place, files, gone, heard>>

Init ==
  /\ entered = <<>>
  /\ active = TRUE
  /\ shown = FALSE
  /\ place = Away
  /\ files = TRUE
  /\ gone = FALSE
  /\ heard = FALSE

Show == shown' = (active' /\ entered' # <<>>)

WithoutFirst(held, target) ==
  IF Len(held) > 0 /\ held[1] = target THEN Tail(held)
  ELSE IF Len(held) > 1 /\ held[2] = target THEN SubSeq(held, 1, 1) \o SubSeq(held, 3, Len(held))
  ELSE held

OnThePage(held, pageIsGone) ==
  SelectSeq(held, LAMBDA target : ~(pageIsGone /\ target = "page"))

Heard(target) ==
  /\ entered' = IF active /\ files' THEN Append(entered, target) ELSE entered
  /\ heard' = (heard \/ (active /\ files'))

Come(target, withFiles) ==
  /\ place = Away
  /\ place' = target
  /\ files' = withFiles
  /\ gone' = FALSE
  /\ Heard(target)
  /\ UNCHANGED active
  /\ Show

Enter(target) ==
  /\ place \in Places
  /\ place # target
  /\ target = "page" => ~gone
  /\ place' = target
  /\ LET wasHeard == IF active /\ files THEN Append(entered, target) ELSE entered
     IN entered' = IF active /\ ~(gone /\ place = "page")
                   THEN OnThePage(WithoutFirst(wasHeard, place), gone)
                   ELSE wasHeard
  /\ heard' = (heard \/ (active /\ files))
  /\ UNCHANGED <<active, files, gone>>
  /\ Show

goAway ==
  /\ place \in Places
  /\ ~(gone /\ place = "page")
  /\ place' = Away
  /\ entered' = IF active THEN OnThePage(WithoutFirst(entered, place), gone) ELSE entered
  /\ gone' = FALSE
  /\ heard' = FALSE
  /\ UNCHANGED <<active, files>>
  /\ Show

release ==
  /\ place \in Places
  /\ ~(gone /\ place = "page")
  /\ place' = Away
  /\ entered' = IF active THEN <<>> ELSE entered
  /\ gone' = FALSE
  /\ heard' = FALSE
  /\ UNCHANGED <<active, files>>
  /\ Show

removeUnderIt ==
  /\ place = "page"
  /\ ~gone
  /\ gone' = TRUE
  /\ UNCHANGED <<entered, active, shown, place, files, heard>>

switchActive ==
  /\ active' = ~active
  /\ entered' = <<>>
  /\ heard' = FALSE
  /\ UNCHANGED <<place, files, gone>>
  /\ Show

come_page == Come("page", TRUE) /\ TRUE
come_overlay == Come("overlay", TRUE) /\ TRUE
text_page == Come("page", FALSE) /\ TRUE
text_overlay == Come("overlay", FALSE) /\ TRUE
move_page == Enter("page") /\ TRUE
move_overlay == Enter("overlay") /\ TRUE

Next ==
  \/ come_page \/ come_overlay \/ text_page \/ text_overlay
  \/ move_page \/ move_overlay
  \/ goAway \/ release \/ removeUnderIt \/ switchActive

Spec == Init /\ [][Next]_vars

everyStateIsKnown ==
  /\ {active, shown, files, gone, heard} \subseteq BOOLEAN
  /\ place \in Places \cup {Away}
  /\ Len(entered) <= 2
  /\ \A index \in DOMAIN entered : entered[index] \in Places

itShowsExactlyWhileADragOfFilesItHeardIsOverThePage ==
  shown = (active /\ files /\ heard /\ place # Away)

nothingIsHeldOnceTheDragIsGone == place = Away => entered = <<>>
====
