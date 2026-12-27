#!/bin/bash
# The tests, for the "Site" action (ACC Boss 22.12, Ofir's OK): the publish stops when
#   - test_app.js exits with an error or crashes part way (before, `|| true` let a crash through as long as 400 tests had passed),
#   - any test says FAIL,
#   - fewer tests pass than in the last published version (its commit says "N tests"), unless the commit that removed tests
#     says so with "[fewer tests]" in its message.
# Writes test.log and prints the PASS count on its last line. Usage: bash tools/check_tests.sh
set -u
node src/app/test_app.js > test.log 2>&1; rc=$?
pass=$(grep -c '^PASS' test.log); fail=$(grep -c '^FAIL' test.log)
grep '^FAIL' test.log
if [ "$rc" -ne 0 ]; then echo "the tests stopped with exit code $rc (a crash, or a FAIL):"; grep -v '^PASS' test.log | tail -15; exit 1; fi
if [ "$fail" -ne 0 ]; then echo "$fail tests failed"; exit 1; fi
# the last published count: the newest "Site: version … (built and tested from …, N tests)" on main
git fetch -q --depth=200 origin main 2>/dev/null
before=$(git log FETCH_HEAD -200 --format=%s 2>/dev/null | grep -m1 -o '^Site: version .*, [0-9]* tests)' | grep -o '[0-9]* tests)' | grep -o '[0-9]*')
if [ -n "$before" ] && [ "$pass" -lt "$before" ]; then
  if git log -1 --format=%B | grep -qF '[fewer tests]'; then echo "fewer tests than before ($pass < $before), as the commit says"
  else echo "only $pass tests passed, $before did in the last published version (a commit that removes tests on purpose says [fewer tests])"; exit 1; fi
fi
test "$pass" -gt 400 || { echo "only $pass tests passed"; exit 1; }
echo "$pass"
