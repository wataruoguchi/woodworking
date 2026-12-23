#!/bin/sh
# PostToolUse hook: re-run the plan checks when saw-station-plan.html (or the checks) changed.
# Exit 2 sends the failures back to Claude; silent when nothing changed or everything passes.
cd "$(dirname "$0")/.." || exit 0   # the project folder (projects/folding-workbench)
cat >/dev/null   # the hook's JSON input isn't needed
out=$(node checks/check-plan.js --if-changed 2>&1); rc=$?
[ $rc -eq 0 ] && exit 0
printf '%s\n' "$out" >&2
[ $rc -eq 1 ] && echo "Fix these before telling the user the plan is done (see checks/check-plan.js)." >&2
exit 2
