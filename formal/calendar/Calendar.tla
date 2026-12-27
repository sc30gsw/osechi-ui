---- MODULE Calendar ----
EXTENDS Integers

MinDate == 119
MaxDate == 122
Columns == 2
Scroll == 1
Nowhere == -1

Levels == {"month", "year", "decade"}
Labels == {"label_1", "label_2"}
Turns == {"previous", "next"}
Places == {"outside", "grid"} \cup Labels \cup Turns

VARIABLES level, date, focus, asked, lowest, highest, holder
rules == <<lowest, highest, holder>>
vars == <<level, date, focus, asked, lowest, highest, holder>>

Rank(at) == CASE at = "month" -> 1 [] at = "year" -> 2 [] at = "decade" -> 3
Size(at) == CASE at = "month" -> 1 [] at = "year" -> 12 [] at = "decade" -> 120
Page(day, at) == day \div Size(at)

Clamped(at) ==
  CASE Rank(at) < Rank(lowest) -> lowest
    [] Rank(at) > Rank(highest) -> highest
    [] OTHER -> at

Above(at) == IF at = "month" THEN "year" ELSE "decade"
Below(at) == IF at = "decade" THEN "year" ELSE "month"

Onward(turn) == IF turn = "previous" THEN -1 ELSE 1

CanTurn(turn, at, day) ==
  IF turn = "previous"
    THEN Page(day, at) > Page(MinDate, at)
    ELSE Page(day, at) + Columns - 1 < Page(MaxDate, at)

HasLabel(at) == at # highest

Told(turn, at) ==
  CASE turn = "previous" /\ at = "month" -> "previousMonth"
    [] turn = "previous" /\ at = "year" -> "previousYear"
    [] turn = "previous" /\ at = "decade" -> "previousDecade"
    [] turn = "next" /\ at = "month" -> "nextMonth"
    [] turn = "next" /\ at = "year" -> "nextYear"
    [] turn = "next" /\ at = "decade" -> "nextDecade"

Nothing == [level |-> "none", date |-> Nowhere, told |-> "nothing"]

Placed(held, at) == IF held \in Labels /\ HasLabel(at) THEN held ELSE "grid"

FocusAt(held, at, day) ==
  CASE held = "outside" -> "outside"
    [] at # level -> Placed(held, at)
    [] held \in Turns -> IF CanTurn(held, at, day) THEN held ELSE "grid"
    [] OTHER -> held

Init ==
  /\ lowest \in Levels
  /\ highest \in {at \in Levels : Rank(at) >= Rank(lowest)}
  /\ holder \in {"calendar", "app"}
  /\ level = lowest
  /\ date = 120
  /\ focus = "outside"
  /\ asked = Nothing

Ask(at, day, told, held) ==
  /\ asked' = [level |-> IF at = level THEN "none" ELSE at,
               date |-> IF day = date THEN Nowhere ELSE day,
               told |-> told]
  /\ IF holder = "calendar"
       THEN /\ level' = at
            /\ date' = day
            /\ focus' = FocusAt(held, at, day)
       ELSE /\ focus' = held
            /\ UNCHANGED <<level, date>>
  /\ UNCHANGED rules

Label(held) == HasLabel(level) /\ Ask(Clamped(Above(level)), date, "nothing", held)

label_1 == Label("label_1") /\ TRUE
label_2 == Label("label_2") /\ TRUE

Turn(turn) ==
  /\ CanTurn(turn, level, date)
  /\ Ask(level, date + Onward(turn) * Scroll * Size(level), Told(turn, level), turn)

previous == Turn("previous") /\ TRUE
next == Turn("next") /\ TRUE

Shown(day, at) == Page(day, at) - Page(date, at) \in 0..(Columns - 1)

PickedAt(at, day) == IF at = level THEN date ELSE day

PickMonth(month) ==
  /\ level = "year"
  /\ Shown(month, "year")
  /\ Ask(Clamped("month"), PickedAt(Clamped("month"), month), "monthSelect", "grid")

PickYear(year) ==
  /\ level = "decade"
  /\ Shown(year, "decade")
  /\ Ask(Clamped("year"), PickedAt(Clamped("year"), year), "yearSelect", "grid")

month_1 == PickMonth(119) /\ TRUE
month_2 == PickMonth(120) /\ TRUE
month_3 == PickMonth(121) /\ TRUE
month_4 == PickMonth(122) /\ TRUE
year_1 == PickYear(108) /\ TRUE
year_2 == PickYear(120) /\ TRUE

pick == month_1 \/ month_2 \/ month_3 \/ month_4 \/ year_1 \/ year_2

Within(day) ==
  CASE day < MinDate -> MinDate
    [] day > MaxDate -> MaxDate
    [] OTHER -> day

Jump(turn, at) ==
  LET landed == Within(date + Onward(turn) * Scroll * Size(at))
  IN /\ focus # "outside"
     /\ IF (landed - date) * Onward(turn) > 0
          THEN Ask(level, landed, Told(turn, at), focus)
          ELSE asked' = Nothing /\ UNCHANGED <<level, date, focus, rules>>

yearBack == Jump("previous", "year") /\ TRUE
yearOn == Jump("next", "year") /\ TRUE
decadeBack == Jump("previous", "decade") /\ TRUE
decadeOn == Jump("next", "decade") /\ TRUE

jump == yearBack \/ yearOn \/ decadeBack \/ decadeOn

yearsKey ==
  /\ focus # "outside"
  /\ level = "month"
  /\ IF HasLabel(level)
       THEN Ask("year", date, "nothing", focus)
       ELSE asked' = Nothing /\ UNCHANGED <<level, date, focus, rules>>

enter ==
  /\ focus = "outside"
  /\ focus' = "grid"
  /\ UNCHANGED <<level, date, asked, rules>>

leave ==
  /\ focus # "outside"
  /\ focus' = "outside"
  /\ UNCHANGED <<level, date, asked, rules>>

accept ==
  /\ holder = "app"
  /\ asked.level # "none" \/ asked.date # Nowhere
  /\ level' = IF asked.level = "none" THEN level ELSE asked.level
  /\ date' = IF asked.date = Nowhere THEN date ELSE asked.date
  /\ focus' = FocusAt(focus, level', date')
  /\ asked' = Nothing
  /\ UNCHANGED rules

Give(at) ==
  /\ holder = "app"
  /\ at # level
  /\ Clamped(at) = at
  /\ level' = at
  /\ focus' = FocusAt(focus, at, date)
  /\ asked' = Nothing
  /\ UNCHANGED <<date, rules>>

give_month == Give("month") /\ TRUE
give_year == Give("year") /\ TRUE
give_decade == Give("decade") /\ TRUE

give == give_month \/ give_year \/ give_decade

press == label_1 \/ label_2 \/ previous \/ next \/ pick

Next == press \/ jump \/ yearsKey \/ enter \/ leave \/ accept \/ give

Spec == Init /\ [][Next]_vars

theStateIsTyped ==
  /\ level \in Levels
  /\ date \in Nat
  /\ focus \in Places
  /\ asked.level \in Levels \cup {"none"}
  /\ asked.date \in Nat \cup {Nowhere}

theLevelIsBetweenTheLowestAndTheHighest ==
  Rank(lowest) <= Rank(level) /\ Rank(level) <= Rank(highest)

aLabelHasFocusOnlyWhileItIsAButton == focus \in Labels => HasLabel(level)

aTurnButtonHasFocusOnlyWhileItIsEnabled ==
  focus \in Turns => CanTurn(focus, level, date)

aPageThatTheUserReachesHoldsADateInTheBounds ==
  holder = "calendar" =>
    /\ Page(date, level) <= Page(MaxDate, level)
    /\ Page(date, level) + Columns - 1 >= Page(MinDate, level)

whatTheAppHoldsChangesOnlyFromTheApp ==
  [][holder = "app" /\ (level' # level \/ date' # date) => accept \/ give]_vars

aCalendarThatHoldsItsOwnTakesWhatItAsksFor ==
  [][holder = "calendar" /\ (press \/ jump \/ yearsKey) =>
       /\ level' = IF asked'.level = "none" THEN level ELSE asked'.level
       /\ date' = IF asked'.date = Nowhere THEN date ELSE asked'.date]_vars

aLabelLeadsOneLevelUpAndKeepsTheDate ==
  [][label_1 \/ label_2 \/ yearsKey =>
       /\ asked'.date = Nowhere
       /\ asked'.level # "none" => Rank(asked'.level) = Rank(level) + 1]_vars

aPickLeadsOneLevelDownUnlessItIsTheLowest ==
  [][pick => asked'.level = IF level = lowest THEN "none" ELSE Below(level)]_vars

aPickThatStaysAtItsLevelKeepsTheDate ==
  [][pick /\ asked'.level = "none" => asked'.date = Nowhere]_vars

aTurnKeepsTheLevel == [][previous \/ next \/ jump => level' = level]_vars

aKeyNeverLeavesTheBounds ==
  [][jump /\ asked'.date # Nowhere => asked'.date \in MinDate..MaxDate]_vars

aPressedLabelHandsFocusToTheLabelOfItsColumn ==
  [][holder = "calendar" /\ (label_1 \/ label_2) =>
       /\ focus' \in Labels \cup {"grid"}
       /\ focus' \in Labels => (label_1 /\ focus' = "label_1") \/ (label_2 /\ focus' = "label_2")
       /\ focus' = "grid" => ~HasLabel(level')]_vars

focusLeavesOnlyWithTheUser ==
  [][focus # "outside" /\ focus' = "outside" => leave]_vars

theCalendarNeverTakesFocusFromElsewhere ==
  [][focus = "outside" /\ focus' # "outside" => press \/ enter]_vars
====
