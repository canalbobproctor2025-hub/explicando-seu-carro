#!/bin/bash
# folha de contato: folha.sh saida.jpg CxL
ls out/q/*.jpeg | while read f; do echo "file '$(cygpath -m "$PWD/$f")'"; done > out/lista.txt
ffmpeg -v error -y -f concat -safe 0 -i out/lista.txt -vf "scale=380:-1,tile=$2" -frames:v 1 "$1"
