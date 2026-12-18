#!/bin/bash
# Basliksiz Chrome ile ekran goruntusu: tools/cek.sh <cikti.png (oyun klasorune gore)> <sorgu> [genislik] [yukseklik] [sure_ms]
# Once sunucu: python -m http.server 8768 --bind 127.0.0.1 (oyun klasorunde)
cd "$(dirname "$0")/.." || exit 1
out="$(pwd -W)/$1"; q="$2"; w="${3:-1280}"; h="${4:-720}"; t="${5:-15000}"
rm -rf "/c/Users/furki/AppData/Local/Temp/balta_chrome_prof"
timeout 90 "/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --hide-scrollbars --mute-audio \
  --user-data-dir="C:\\Users\\furki\\AppData\\Local\\Temp\\balta_chrome_prof" \
  --window-size="$w,$h" --virtual-time-budget="$t" --screenshot="$out" \
  "http://127.0.0.1:8768/index.html?$q" 2>&1 | grep -E "written|rror: [^M]" | grep -v registry
