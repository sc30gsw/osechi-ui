---- MODULE MaskEdit ----
EXTENDS Naturals, Sequences

Takes == <<{}, {1}, {}, {1, 2}>>
Size == Len(Takes)
Chars == {1, 2}
Carets == 0..Size
Hole == 0

VARIABLES raw, start, end
vars == <<raw, start, end>>

Min(a, b) == IF a <= b THEN a ELSE b
Max(a, b) == IF a >= b THEN a ELSE b
First(slots) == CHOOSE at \in slots : \A other \in slots : at <= other
Last(slots) == CHOOSE at \in slots : \A other \in slots : at >= other

IsToken(at) == Takes[at] # {}
TokensFrom(caret) == {at \in (caret + 1)..Size : IsToken(at)}
TokensTo(caret) == {at \in 1..caret : IsToken(at)}
Taking(char, caret) == {at \in (caret + 1)..Size : char \in Takes[at]}
OverLiterals(caret) ==
  IF TokensFrom(caret) = {} THEN Size ELSE First(TokensFrom(caret)) - 1
FirstPlace == OverLiterals(0)

Nothing == [cells |-> [at \in 1..Size |-> Hole], caret |-> 0]

RECURSIVE Placed(_, _)
Placed(held, value) ==
  IF value = <<>> THEN held
  ELSE LET slots == Taking(Head(value), held.caret)
       IN Placed(IF slots = {} THEN held
                 ELSE [cells |-> [held.cells EXCEPT ![First(slots)] = Head(value)],
                       caret |-> First(slots)],
                 Tail(value))

Cells(value) == Placed(Nothing, value).cells
Read(cells) == SelectSeq(cells, LAMBDA char : char # Hole)
Limit(value) == OverLiterals(Placed(Nothing, value).caret)

Raws == {value \in UNION {[1..n -> Chars] : n \in 0..2} : Read(Cells(value)) = value}

Init ==
  /\ raw \in Raws
  /\ start \in Carets
  /\ end \in Carets
  /\ start <= end

From == Min(start, Limit(raw))
To == Min(end, Limit(raw))

UpTo(caret) == [at \in 1..Size |-> IF at <= caret THEN Cells(raw)[at] ELSE Hole]
Behind(caret) == [at \in 1..Size |-> IF at > caret THEN Cells(raw)[at] ELSE Hole]

RECURSIVE Moved(_, _, _)
Moved(held, behind, at) ==
  IF at > Size THEN held
  ELSE LET char == behind[at]
           next == IF at > held.caret THEN Taking(char, held.caret)
                   ELSE {slot \in Taking(char, held.caret) : slot = First(TokensFrom(held.caret))}
       IN Moved(IF char = Hole \/ next = {} THEN held
                ELSE [cells |-> [held.cells EXCEPT ![First(next)] = char], caret |-> First(next)],
                behind, at + 1)

Become(value, caret) ==
  /\ raw' = value
  /\ start' = Min(caret, Limit(value))
  /\ end' = Min(caret, Limit(value))

Kept(caret) == Placed(Nothing, Read(UpTo(caret)))

Insert(chars) ==
  LET fitting == Read(Placed([Nothing EXCEPT !.caret = From], chars).cells)
      with == Placed(Kept(From), fitting)
  IN IF fitting = <<>>
     THEN UNCHANGED vars
     ELSE Become(Read(Moved(with, Behind(To), 1).cells), OverLiterals(with.caret))

Erase(from, to, caret) == Become(Read(Moved(Kept(from), Behind(to), 1).cells), caret)

EraseSelection == Erase(From, To, Max(From, FirstPlace))

EraseBefore ==
  IF TokensTo(From) = {}
  THEN UNCHANGED vars
  ELSE LET at == Last(TokensTo(From)) IN Erase(at - 1, at, at - 1)

backspace == IF start < end THEN EraseSelection ELSE EraseBefore

deleteKey ==
  IF start < end
  THEN EraseSelection
  ELSE LET ahead == TokensFrom(start)
       IN IF ahead = {} \/ First(ahead) > Limit(raw)
          THEN UNCHANGED vars
          ELSE Erase(First(ahead) - 1, First(ahead), start)

eraseToStart == IF start < end THEN EraseSelection ELSE Erase(0, From, FirstPlace)

cut == start < end /\ EraseSelection

phoneBackspace ==
  /\ start = end
  /\ start > 0
  /\ IF TokensTo(From) = {}
     THEN start' = start - 1 /\ UNCHANGED <<raw, end>>
     ELSE EraseBefore

Go(caret) == start' = caret /\ end' = caret /\ UNCHANGED raw

arrowRight ==
  /\ start = end
  /\ Go(IF start = Size THEN Size ELSE OverLiterals(start + 1))

arrowLeft ==
  /\ start = end
  /\ IF start = 0 THEN UNCHANGED vars
     ELSE IF TokensTo(start) = {} THEN Go(start - 1)
     ELSE IF Last(TokensTo(start)) = start THEN Go(start - 1)
     ELSE Go(Last(TokensTo(start)))

click ==
  /\ start = end
  /\ Go(IF start > Limit(raw) \/ start < FirstPlace THEN Limit(raw) ELSE start)

type_1 == Insert(<<1>>) /\ TRUE
type_2 == Insert(<<2>>) /\ TRUE
paste == Insert(<<1, 2>>) /\ TRUE

Next ==
  \/ type_1
  \/ type_2
  \/ paste
  \/ backspace
  \/ deleteKey
  \/ eraseToStart
  \/ cut
  \/ phoneBackspace
  \/ arrowRight
  \/ arrowLeft
  \/ click

Spec == Init /\ [][Next]_vars

theValueFitsTheMask == raw \in Raws /\ start \in Carets /\ end \in Carets /\ start <= end

aChangeLeavesOneCaretInTheValue ==
  [][raw' # raw => start' = end' /\ end' <= Limit(raw')]_vars

aSelectionLosesOnlyItsOwnCharacters ==
  [][(start < end /\ (backspace \/ deleteKey \/ eraseToStart \/ cut))
     => raw' = Read(UpTo(start)) \o Read(Behind(end))]_vars

LastBefore(value, caret) == Cells(value)[Last(TokensTo(caret))]

aTypedCharacterStandsBeforeTheCaret ==
  [][\A char \in Chars :
       (Insert(<<char>>) /\ raw' # raw) =>
         TokensTo(start') # {} /\ LastBefore(raw', start') = char]_vars

aCharacterNoSlotTakesChangesNothing ==
  [][\A char \in Chars :
       (Insert(<<char>>) /\ Taking(char, From) = {}) => UNCHANGED vars]_vars

HasOneBefore == start = end /\ TokensTo(From) # {} /\ LastBefore(raw, From) # Hole

backspaceTakesAtMostOneCharacterFromACaret ==
  [][(start = end /\ (backspace \/ phoneBackspace)) => Len(raw) - Len(raw') \in {0, 1}]_vars

backspaceNeverSticksOnALiteral ==
  HasOneBefore =>
    /\ ENABLED <<backspace>>_vars
    /\ ENABLED <<phoneBackspace>>_vars

backspaceTakesTheCharacterBeforeTheCaret ==
  [][(HasOneBefore /\ (backspace \/ phoneBackspace)) => Len(raw') = Len(raw) - 1]_vars
====
