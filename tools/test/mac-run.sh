#!/bin/bash
# One command for a test round on Meem's Mac (real GPU, about six times faster than the cloud).
#
#   tools/test/mac-run.sh <branch> <label> <chapter> [chapter ...]
#   e.g.  tools/test/mac-run.sh claude/project-thread-089179 v120 22 23 24
#         tools/test/mac-run.sh - now 22          ("-" = test what is checked out, as it is)
#
# It notes the branch you are on and sets local changes aside (git stash), fetches <branch> from GitHub
# and checks it out (detached), and plays each chapter with kids-test.js under GPU=1, JOBS at a time, with
# caffeinate keeping the Mac awake. Pictures are taken at every story moment (new scene or narration line,
# named <chapter>_<order>_<scene>@<line>.jpg) and every SHOT_EVERY ms. Then it writes
#   _check/<label>/summary.txt       each chapter's result, its FAIL lines, and stretches of black pictures
#   _check/<label>/sheets/           one contact sheet per chapter (16 pictures each, with a list of names)
#   _check/<label>/k<n>/, k<n>.log   the pictures and the full log
# and finally puts back the branch and the local changes.
#
# Settings (environment): JOBS=4 (more saturates the Mac), SHOT_EVERY=2500 (0 = story moments only),
# CLIP=1 also runs clip-test.js per chapter (bodies through seats, floating feet), TEST=kids-test.js.

# (git checkout replaces this file while it runs, so run from a copy)
if [ -z "$MAC_RUN_COPY" ]; then
  ROOT=$(cd "$(dirname "$0")/../.." && pwd)
  TMP=$(mktemp -t mac-run); cp "$0" "$TMP"
  MAC_RUN_COPY=1 ROOT="$ROOT" exec bash "$TMP" "$@"
fi

main() {
  [ $# -ge 3 ] || { sed -n '2,19p' "$0" | sed 's/^# \{0,1\}//'; exit 2; }
  local REF=$1 LABEL=$2; shift 2
  local CHAPTERS="$*" JOBS=${JOBS:-4} EVERY=${SHOT_EVERY:-2500} TEST=${TEST:-kids-test.js}
  cd "$ROOT" || exit 1
  local OUT="$ROOT/_check/$LABEL"; mkdir -p "$OUT"
  ORIG= STASHED= SWITCHED=   # (globals: the EXIT trap runs restore after main has returned)
  ORIG=$(git symbolic-ref -q --short HEAD || git rev-parse HEAD)

  restore() {
    cd "$ROOT"
    if [ -n "$SWITCHED" ]; then git checkout -q -- . 2>/dev/null; git checkout -q "$ORIG" && echo "Back on $ORIG."; fi
    if [ -n "$STASHED" ]; then
      if git stash pop -q; then echo "Local changes put back."
      else echo "!! Could not put the local changes back cleanly: they are still saved in 'git stash list' ($LABEL)."; fi
    fi
    rm -f "$0"
  }
  trap restore EXIT
  trap 'exit 130' INT TERM

  if [ "$REF" != "-" ]; then
    if [ -n "$(git status --porcelain --untracked-files=no)" ]; then git stash push -q -m "mac-run $LABEL" && STASHED=1 && echo "Local changes set aside (git stash)."; fi
    git fetch -q origin "$REF" || { echo "!! Could not fetch $REF"; exit 1; }
    git checkout -q --detach FETCH_HEAD || exit 1; SWITCHED=1
  fi
  local HEADSHA VERSION; HEADSHA=$(git log -1 --format='%h %s'); VERSION=$(sed -n 's/^export const VERSION = \([0-9]*\);/\1/p' js/version.js)
  if [ ! -f tools/test/launch.js ] && ! grep -q 'process.env.GPU' "tools/test/$TEST"; then
    echo "!! This branch is from before the GPU switch (tools/test/launch.js): the run will use software graphics and be slow."
  fi
  echo "Testing $REF at $HEADSHA (VERSION $VERSION): chapters $CHAPTERS, $JOBS at a time -> _check/$LABEL"

  cd tools/test
  local T0=$SECONDS
  echo $CHAPTERS | tr ' ' '\n' | GPU=1 SHOT_EVERY=$EVERY OUT="$OUT" TEST="$TEST" CLIP="$CLIP" caffeinate -i xargs -n 1 -P "$JOBS" bash -c '
    n=$1; rm -rf "$OUT/k$n"
    SHOTS="$OUT/k$n" node "$TEST" $n > "$OUT/k$n.log" 2>&1
    echo "  chapter $n: $(tail -1 "$OUT/k$n.log")"
    if [ "$CLIP" = 1 ]; then node clip-test.js $n > "$OUT/clip$n.log" 2>&1; echo "  chapter $n clipping: $(tail -1 "$OUT/clip$n.log")"; fi' _
  cd "$OUT"

  # summary
  {
    echo "Branch $REF at $HEADSHA, VERSION $VERSION, tested $(date '+%Y-%m-%d %H:%M'), $((SECONDS - T0)) s"
    for n in $CHAPTERS; do
      echo; echo "Chapter $n: $(tail -1 k$n.log)   ($(ls k$n 2>/dev/null | wc -l | tr -d ' ') pictures)"
      grep -E '^(FAIL|NOTE)' k$n.log | sed 's/^/  /'
      [ -f clip$n.log ] && { echo "  clipping: $(tail -1 clip$n.log)"; grep -E '^  \[' clip$n.log | sed 's/^/  /'; }
      # stretches of 3+ black pictures in a row (single dark frames are the fades between scenes)
      if command -v ffmpeg >/dev/null && [ -d k$n ]; then
        local run=0 first= f y
        for f in k$n/*.jpg; do
          y=$(ffmpeg -hide_banner -nostats -i "$f" -vf signalstats,metadata=print:key=lavfi.signalstats.YAVG -f null - 2>&1 | sed -n 's/.*YAVG=\([0-9]*\).*/\1/p' | head -1)
          if [ -n "$y" ] && [ "$y" -lt 20 ]; then run=$((run + 1)); [ $run = 1 ] && first=$(basename "$f")
          else [ $run -ge 3 ] && echo "  BLACK  $run pictures in a row from $first"; run=0; fi
        done
        [ $run -ge 3 ] && echo "  BLACK  $run pictures in a row from $first (to the end)"
      fi
    done
  } > summary.txt
  cat summary.txt

  # contact sheets: 16 pictures each, in order, with the list of names beside them
  if command -v ffmpeg >/dev/null; then
    mkdir -p sheets; rm -f sheets/k*_*.jpg sheets/k*_names.txt
    local n i
    for n in $CHAPTERS; do
      [ -d k$n ] || continue
      ls k$n | grep '\.jpg$' | awk '{ printf "%2d  %s\n", NR, $0 }' > sheets/k${n}_names.txt
      ffmpeg -hide_banner -loglevel error -y -framerate 1 -pattern_type glob -i "k$n/*.jpg" \
        -vf "scale=480:270,tile=4x4:padding=4:color=white" -q:v 3 "sheets/k${n}_%d.jpg"
    done
    echo "Contact sheets in _check/$LABEL/sheets/ (pictures numbered left to right, top to bottom, as in k<n>_names.txt)"
  fi
}
main "$@"; exit $?
