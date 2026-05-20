#!/bin/bash
T=$(cat /tmp/tok.txt)
echo "=== daily-check ==="
curl -s -H "Authorization: Bearer $T" http://localhost:3000/api/match3/daily-check
echo ""
echo "=== random-words ==="
curl -s -H "Authorization: Bearer $T" "http://localhost:3000/api/match3/random-words?count=2&book=%E5%BF%85%E4%BF%AE%E4%B8%80&unit=1"
echo ""
