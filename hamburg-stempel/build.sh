#!/bin/sh
# Wickelt die Artifact-Quelle (Titel + Styles + Markup + Script, ohne
# doctype/html/head/body) in ein vollstaendiges Dokument, damit die Seite auch
# als einzelne Datei im Browser laeuft - dann mit localStorage statt
# Artifact-Datenbank.
set -e
dir=$(cd "$(dirname "$0")" && pwd)
out=${1:-"$dir/index.html"}
{
  printf '<!doctype html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n'
  printf '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
  printf '<style>:root{color-scheme:light dark}body{margin:0}img{max-width:100%%}[hidden]{display:none!important}</style>\n'
  printf '</head>\n<body>\n'
  cat "$dir/stempelbuch.html"
  printf '\n</body>\n</html>\n'
} > "$out"
echo "geschrieben: $out"
