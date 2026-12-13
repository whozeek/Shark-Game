#!/bin/sh
# Test build: index.html plus window.__S / window.__dbg hooks for the Playwright scripts in this folder.
set -e
cd "$(dirname "$0")/.."
./build.sh
sed 's#  window.claude?.hot?.snapshot#  window.__S = () => S; window.__dbg = { planStack: () => planStack(), planDig: () => planDig(), boxFree: (x, y) => boxFree(x, y), PREF: () => PREF, startGame: () => startGame(), die: k => die(k), worldTick: d => worldTick(d) }; window.__startGame = () => startGame(); window.__dbg.conjurePlan = () => conjurePlan();\n  window.claude?.hot?.snapshot#' index.html | sed "s/const mo = currentMotion();/const mo = currentMotion(); window.__lastMotion = mo.name;/" > tests/debug.html
