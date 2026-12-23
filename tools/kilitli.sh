#!/bin/bash
# Ortak kilidi alır (alamazsa çıkar), komutu çalıştırır, kilidi her durumda bırakır.
KILIT="$(cd "$(dirname "$0")/../.." && pwd -W)/_ortak/kilit.ps1"
r=$(powershell -NoProfile -ExecutionPolicy Bypass -File "$KILIT" al akvaryum | tr -d '\r'); echo "$r"
case "$r" in ALINDI*) ;; *) exit 9 ;; esac
trap 'powershell -NoProfile -ExecutionPolicy Bypass -File "$KILIT" birak akvaryum | tr -d "\r"' EXIT
"$@"
