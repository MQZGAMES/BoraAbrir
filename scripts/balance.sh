#!/bin/sh
# Plays every shop with the bot, in parallel. Usage: sh scripts/balance.sh [minutes] [seed]
node node_modules/esbuild/bin/esbuild scripts/balance.ts --bundle --platform=node --format=esm --outfile=qa-out/balance.mjs --log-level=warning
for b in ${3:-cart burger bakery beach market cafe pizza restaurant}; do timeout 55 node qa-out/balance.mjs $b ${1:-35} ${2:-1} $4 > qa-out/bal-$b.txt 2>&1 & done; wait
for b in ${3:-cart burger bakery beach market cafe pizza restaurant}; do cat qa-out/bal-$b.txt; echo; done
