---- MODULE ValidationTiming ----
EXTENDS Naturals, FiniteSets

MaxRuns == 3
Tickets == 1..MaxRuns
Scopes == {"form", "field"}

VARIABLES debounce, issued, form, field, waiting, submits, submitting, runs, shown, answers, newest, given
vars == <<debounce, issued, form, field, waiting, submits, submitting, runs, shown, answers, newest, given>>

Unissued == [scope |-> "none", submit |-> FALSE, valid |-> FALSE, phase |-> "unissued"]
Done == [scope |-> "none", submit |-> FALSE, valid |-> FALSE, phase |-> "done"]

Ticket == issued + 1

Supersede(run, scope) ==
  IF run.phase = "current" /\ run.scope = scope
  THEN [run EXCEPT !.phase = "stale", !.submit = FALSE, !.valid = FALSE]
  ELSE run

Dropped(run) ==
  LET stale == Supersede(Supersede(run, "form"), "field") IN
  IF run.submit THEN [stale EXCEPT !.submit = FALSE, !.valid = FALSE] ELSE stale

Begin(scope, isSubmit, isValid) ==
  [t \in Tickets |->
     IF t = Ticket
     THEN [scope |-> scope, submit |-> isSubmit, valid |-> isValid, phase |-> "current"]
     ELSE Supersede(runs[t], scope)]

Init ==
  /\ debounce \in BOOLEAN
  /\ issued \in {0, 1}
  /\ form = 0
  /\ field = 0
  /\ waiting = FALSE
  /\ submits = 0
  /\ submitting = FALSE
  /\ runs = [t \in Tickets |-> Unissued]
  /\ answers = [t \in Tickets |-> 0]
  /\ newest = 0
  /\ given = [t \in Tickets |-> 0]
  /\ shown = [scope \in Scopes |-> 0]

ASubmitWaits == form # 0 /\ runs[form].submit

WaitForTheNewest(t) == IF form # 0 /\ answers[t] = form THEN Ticket ELSE answers[t]

StartForm(isSubmit) ==
  /\ issued < MaxRuns
  /\ issued' = Ticket
  /\ form' = Ticket
  /\ LET decides == isSubmit \/ ASubmitWaits IN
     \E isValid \in IF decides THEN BOOLEAN ELSE {FALSE} :
       runs' = Begin("form", decides, isValid)
  /\ answers' =
       [t \in Tickets |-> IF t = Ticket /\ ~isSubmit THEN Ticket ELSE WaitForTheNewest(t)]
  /\ newest' = Ticket
  /\ UNCHANGED <<field, waiting, given>>

StartField ==
  /\ issued < MaxRuns
  /\ issued' = Ticket
  /\ field' = Ticket
  /\ waiting' = FALSE
  /\ runs' = Begin("field", FALSE, FALSE)
  /\ UNCHANGED <<form, answers, newest, given>>

Still == UNCHANGED <<debounce, submits, submitting>>

Quiet == Still /\ UNCHANGED shown

TheFieldsResultGoes == shown' = [shown EXCEPT !.field = 0]

Change ==
  IF debounce
  THEN /\ waiting' = TRUE
       /\ field' = 0
       /\ runs' = [t \in Tickets |-> Supersede(runs[t], "field")]
       /\ UNCHANGED <<issued, form, answers, newest, given>>
  ELSE StartField

Submitted ==
  /\ submits' = submits - 1
  /\ submitting' = (submits > 1)

IsCurrent(t) == IF runs[t].scope = "form" THEN form = t ELSE field = t

ANewerFormRuns(t) == form \notin {0, t}

Settle(t) ==
  LET run == runs[t] IN
  /\ run.phase \in {"current", "stale"}
  /\ form' = IF run.scope = "form" /\ IsCurrent(t) THEN 0 ELSE form
  /\ field' = IF run.scope = "field" /\ IsCurrent(t) THEN 0 ELSE field
  /\ shown' = IF IsCurrent(t) THEN [shown EXCEPT ![run.scope] = t] ELSE shown
  /\ IF run.submit /\ IsCurrent(t) /\ run.valid
     THEN /\ runs' = [runs EXCEPT ![t].phase = "handling"]
          /\ UNCHANGED <<submits, submitting>>
     ELSE /\ runs' = [runs EXCEPT ![t] = Done]
          /\ IF run.submit THEN Submitted ELSE UNCHANGED <<submits, submitting>>
  /\ answers' =
       [each \in Tickets |->
          IF answers[each] # t THEN answers[each] ELSE IF ANewerFormRuns(t) THEN form ELSE 0]
  /\ given' =
       [each \in Tickets |->
          IF answers[each] # t \/ ANewerFormRuns(t) THEN given[each]
          ELSE IF newest = 0 THEN t ELSE newest]
  /\ UNCHANGED <<debounce, issued, waiting, newest>>

Handled(t) ==
  /\ runs[t].phase = "handling"
  /\ runs' = [runs EXCEPT ![t] = Done]
  /\ IF runs[t].submit THEN Submitted ELSE UNCHANGED <<submits, submitting>>
  /\ UNCHANGED <<debounce, issued, form, field, waiting, shown, answers, newest, given>>

validate == StartForm(FALSE) /\ Quiet

validateField == StartField /\ Quiet

submit ==
  /\ StartForm(TRUE)
  /\ submits' = IF ASubmitWaits THEN submits ELSE submits + 1
  /\ submitting' = TRUE
  /\ UNCHANGED <<debounce, shown>>

edit == Change /\ Still /\ TheFieldsResultGoes

blur == Change /\ Still /\ TheFieldsResultGoes

fire == waiting /\ StartField /\ Still /\ TheFieldsResultGoes

arrive_1 == Settle(1) /\ TRUE
arrive_2 == Settle(2) /\ TRUE
arrive_3 == Settle(3) /\ TRUE

handled_1 == Handled(1) /\ TRUE
handled_2 == Handled(2) /\ TRUE
handled_3 == Handled(3) /\ TRUE

reset ==
  /\ form' = 0
  /\ field' = 0
  /\ waiting' = FALSE
  /\ submits' = 0
  /\ submitting' = FALSE
  /\ runs' = [t \in Tickets |-> Dropped(runs[t])]
  /\ shown' = [scope \in Scopes |-> 0]
  /\ newest' = 0
  /\ UNCHANGED <<debounce, issued, answers, given>>

arrive == arrive_1 \/ arrive_2 \/ arrive_3

handled == handled_1 \/ handled_2 \/ handled_3

Next == validate \/ validateField \/ submit \/ edit \/ blur \/ fire \/ arrive \/ handled \/ reset

Spec == Init /\ [][Next]_vars /\ WF_vars(arrive) /\ WF_vars(handled)

InFlight(t) == runs[t].phase \in {"current", "stale", "handling"}

theKernelWaitsExactlyForTheCurrentRuns ==
  \A t \in Tickets : (runs[t].phase = "current") <=> (form = t \/ field = t)

validatingIffACurrentRunIsUnsettled ==
  (form # 0 \/ field # 0) <=> \E t \in Tickets : runs[t].phase = "current"

submittingIffASubmitIsInFlight ==
  submitting <=> \E t \in Tickets : runs[t].submit /\ InFlight(t)

theSubmitsInFlightAreCounted ==
  submits = Cardinality({t \in Tickets : runs[t].submit /\ InFlight(t)})

aDebounceWaitsOnlyWhenOneIsSet == waiting => debounce

aFieldThatWaitsHasNoRunAndShowsNoResultOfOne ==
  waiting => field = 0 /\ shown["field"] = 0

anAnswerComesFromAFormValidationInFlight ==
  \A t \in Tickets :
    answers[t] # 0 =>
      /\ answers[t] >= t
      /\ runs[answers[t]].scope = "form"
      /\ runs[answers[t]].phase \in {"current", "stale"}

aSupersededValidationIsAnsweredByTheNewest ==
  [][form # 0 /\ form' > form
       => \A t \in Tickets : answers[t] = form => answers'[t] = form']_vars

onlyANewerValidationMovesAnAnswer ==
  [][\A t \in Tickets :
       (answers[t] # 0 /\ answers'[t] \notin {0, answers[t]})
         => /\ answers'[t] = form'
            /\ answers'[t] > answers[t]
            /\ answers[t] = form \/ runs'[answers[t]] = Done]_vars

theNewestIsTheFormValidationInFlight == form # 0 => newest = form

anAnswerIsTheNewestResultElseItsOwn ==
  [][\A t \in Tickets :
       (answers[t] # 0 /\ answers'[t] = 0)
         => /\ given'[t] = IF newest = 0 THEN answers[t] ELSE newest
            /\ runs'[given'[t]].phase \in {"done", "handling"}]_vars

anAnswerLandsOnlyOnceTheRunItWaitsForHasSettled ==
  [][\A t \in Tickets :
       (answers[t] # 0 /\ answers'[t] = 0)
         => runs'[answers[t]].phase \in {"done", "handling"}]_vars

everyValidationIsAnswered == \A t \in Tickets : answers[t] # 0 ~> answers[t] = 0

aStaleResultNeverWrites ==
  [][\A scope \in Scopes :
       (shown'[scope] # shown[scope] /\ shown'[scope] # 0)
         => runs[shown'[scope]].phase = "current"]_vars

aSubmitSucceedsOnlyWhenItsValidationIsValidAndCurrent ==
  [][\A t \in Tickets :
       (runs'[t].phase = "handling" /\ runs[t].phase # "handling")
         => /\ runs[t].phase = "current"
            /\ runs[t].submit
            /\ runs[t].valid]_vars

aSubmitEndsOnlyOnceItIsDecidedOrReset ==
  [][submits' < submits
       => \/ reset
          \/ \E t \in Tickets :
               /\ runs[t].submit
               /\ runs'[t] = Done
               /\ \/ runs[t].phase = "handling"
                  \/ runs[t].phase = "current" /\ ~runs[t].valid]_vars

submittingReturnsToFalse == submitting ~> ~submitting
====
