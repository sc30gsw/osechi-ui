---- MODULE InputStates ----
EXTENDS Naturals, Sequences, FiniteSets

Inputs == {1, 2}
Asterisks == {"unset", "shown", "hidden"}

VARIABLES alive, marked, required, withAsterisk, withAria, labelIsDiv, error, success,
          invalid, label, asterisk, inputs
setup == <<marked, withAria, labelIsDiv>>
props == <<marked, required, withAsterisk, withAria, labelIsDiv, error, success,
           invalid>>
vars == <<alive, marked, required, withAsterisk, withAria, labelIsDiv, error, success,
          invalid, label, asterisk, inputs>>

Mounted(list) == {list[at] : at \in DOMAIN list}

JoinedBy(list, input) == Append(list, input)

LeftBy(list, input) == SelectSeq(list, LAMBDA each : each # input)

FieldHolder(list) == IF list = <<>> THEN 0 ELSE Head(list)

Asterisk(given, isMarked) == IF given = "unset" THEN isMarked ELSE given = "shown"

DescribedBy(isError, isSuccess) ==
  (IF isError THEN <<"error">> ELSE IF isSuccess THEN <<"success">> ELSE <<>>)
  \o <<"description">>

Look(isInvalid) == IF isInvalid THEN "error" ELSE "rest"

Holding ==
  [id |-> TRUE,
   required |-> required,
   ariaRequired |-> withAria /\ ~required /\ Asterisk(withAsterisk, marked),
   labelledBy |-> withAria /\ labelIsDiv,
   describedBy |-> IF withAria THEN DescribedBy(error, success) ELSE <<>>,
   look |-> Look(invalid)]

NotHolding ==
  [id |-> FALSE,
   required |-> required,
   ariaRequired |-> FALSE,
   labelledBy |-> FALSE,
   describedBy |-> <<>>,
   look |-> Look(invalid)]

Page ==
  [label |-> FieldHolder(alive),
   asterisk |-> Asterisk(withAsterisk, marked),
   inputs |-> [input \in Inputs |->
                IF input \notin Mounted(alive) THEN "unmounted"
                ELSE IF input = FieldHolder(alive) THEN Holding
                ELSE NotHolding]]

Render ==
  /\ label' = Page'.label
  /\ asterisk' = Page'.asterisk
  /\ inputs' = Page'.inputs

Init ==
  /\ alive = <<>>
  /\ marked \in BOOLEAN
  /\ required = FALSE
  /\ withAsterisk = "unset"
  /\ withAria \in BOOLEAN
  /\ labelIsDiv \in BOOLEAN
  /\ error = FALSE
  /\ success = FALSE
  /\ invalid = FALSE
  /\ label = Page.label
  /\ asterisk = Page.asterisk
  /\ inputs = Page.inputs

Mount(input) ==
  /\ input \notin Mounted(alive)
  /\ alive' = JoinedBy(alive, input)
  /\ UNCHANGED props
  /\ Render

Unmount(input) ==
  /\ input \in Mounted(alive)
  /\ alive' = LeftBy(alive, input)
  /\ UNCHANGED props
  /\ Render

mount_1 == Mount(1) /\ TRUE
mount_2 == Mount(2) /\ TRUE
unmount_1 == Unmount(1) /\ TRUE
unmount_2 == Unmount(2) /\ TRUE

toggleRequired ==
  /\ required' = ~required
  /\ UNCHANGED <<alive, setup, withAsterisk, error, success, invalid>>
  /\ Render

nextAsterisk ==
  /\ withAsterisk' = CASE withAsterisk = "unset" -> "shown"
                       [] withAsterisk = "shown" -> "hidden"
                       [] withAsterisk = "hidden" -> "unset"
  /\ UNCHANGED <<alive, setup, required, error, success, invalid>>
  /\ Render

toggleError ==
  /\ error' = ~error
  /\ UNCHANGED <<alive, setup, required, withAsterisk, success, invalid>>
  /\ Render

toggleSuccess ==
  /\ success' = ~success
  /\ UNCHANGED <<alive, setup, required, withAsterisk, error, invalid>>
  /\ Render

toggleInvalid ==
  /\ invalid' = ~invalid
  /\ UNCHANGED <<alive, setup, required, withAsterisk, error, success>>
  /\ Render

Next ==
  \/ mount_1 \/ mount_2 \/ unmount_1 \/ unmount_2
  \/ toggleRequired \/ nextAsterisk \/ toggleError \/ toggleSuccess \/ toggleInvalid

Spec == Init /\ [][Next]_vars

Holders == {input \in Mounted(alive) : inputs[input].id}

aMountedInputHoldsTheField == alive # <<>> => Holders # {}

oneInputAtMostHoldsTheField == Cardinality(Holders) <= 1

theFirstMountedInputHoldsTheField == alive # <<>> => Holders = {Head(alive)}

theLabelNamesTheHolder ==
  /\ label = FieldHolder(alive)
  /\ label # 0 => inputs[label].id

onlyTheHolderIsDescribed ==
  \A input \in Mounted(alive) :
    ~inputs[input].id => /\ inputs[input].describedBy = <<>>
                         /\ ~inputs[input].labelledBy
                         /\ ~inputs[input].ariaRequired

requiredIsNativeOrAriaNeverBoth ==
  \A input \in Mounted(alive) : ~(inputs[input].required /\ inputs[input].ariaRequired)

withoutAriaNoInputIsWired ==
  ~withAria => \A input \in Mounted(alive) :
                 /\ ~inputs[input].ariaRequired
                 /\ ~inputs[input].labelledBy
                 /\ inputs[input].describedBy = <<>>

everyRequiredInputIsRequiredNatively ==
  \A input \in Mounted(alive) : inputs[input].required = required

noInputIsDescribedByASuccessBesideAnError ==
  error => \A input \in Mounted(alive) :
             "success" \notin Mounted(inputs[input].describedBy)

theDescriptionComesLast ==
  \A input \in Mounted(alive) :
    inputs[input].describedBy # <<>> =>
      inputs[input].describedBy[Len(inputs[input].describedBy)] = "description"

unmountedInputsShowNothing ==
  \A input \in Inputs \ Mounted(alive) : inputs[input] = "unmounted"

aHolderKeepsTheFieldUntilItUnmounts ==
  [][alive # <<>> /\ Head(alive) \in Mounted(alive')
       => alive' # <<>> /\ Head(alive') = Head(alive)]_vars
====
