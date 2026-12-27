#!/bin/bash
# Keep speaking and judging until every line passes, then put the best takes in the game.
# TAKES=3 WHO=mina voice/tools/dub.sh   (takes per failed line; only this character)
cd "E:/Project AI/date-receipt" || exit 1
P=E:/AI-Models/VoxCPM2/.venv/Scripts/python.exe
D=voice/output/dub
for round in 1 2 3 4 5 6; do
  while tasklist | grep -qi "^python.exe"; do sleep 5; done
  $P voice/tools/judge.py ${TAKES:-2} $WHO 2>&1 | grep -a -E "^judged|Error"
  [ "$(cat $D/todo.json)" = "[]" ] && break
  $P voice/tools/generate.py > $D/gen.log 2>&1 || { echo "generate failed"; tail -3 $D/gen.log; }
done
$P voice/tools/judge.py ${TAKES:-2} $WHO 2>&1 | grep -a -E "^judged|Error"
$P voice/tools/publish.py 2>&1 | grep -a -E "lines|Error"
