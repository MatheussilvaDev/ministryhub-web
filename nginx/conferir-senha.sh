#!/usr/bin/env bash
# Confere a senha de entrada numa imagem já construída: ./nginx/conferir-senha.sh <imagem>
set -euo pipefail

imagem=$1
nome=conferir-senha-$$
trap 'docker rm -f "$nome" >/dev/null 2>&1 || true' EXIT

# Não há backend aqui: com a senha certa, /api responde 502, o que mostra que passou da senha.
subir() {
  docker rm -f "$nome" >/dev/null 2>&1 || true
  docker run -d --name "$nome" -p 127.0.0.1:8099:8000 \
    -e PORT=8000 -e BACKEND_URL=http://127.0.0.1:9 "$@" "$imagem" >/dev/null
}

esperar() {
  curl -s -o /dev/null --noproxy 127.0.0.1 --retry 20 --retry-delay 1 --retry-all-errors http://127.0.0.1:8099/
}

conferir() {
  local esperado=$1 caminho=$2
  shift 2
  local codigo
  codigo=$(curl -s -o /dev/null --noproxy 127.0.0.1 -w '%{http_code}' "$@" "http://127.0.0.1:8099$caminho")
  if [ "$codigo" != "$esperado" ]; then
    echo "FALHOU: $caminho devolveu $codigo, esperado $esperado" >&2
    exit 1
  fi
  echo "ok: $caminho $codigo"
}

# shellcheck disable=SC2016
senha='uma senha: de $teste'

echo "Com senha"
subir -e SENHA_ACESSO="$senha"
esperar
for caminho in / /index.html /m/1/escalas /apple-touch-icon.png /api/v1/funcoes; do
  conferir 401 "$caminho"
  conferir 401 "$caminho" -u 'ministryhub:errada'
done
conferir 200 / -u "ministryhub:$senha"
conferir 200 /m/1/escalas -u "ministryhub:$senha"
conferir 502 /api/v1/funcoes -u "ministryhub:$senha"

echo "Sem a variável (desenvolvimento)"
subir
esperar
conferir 200 /

echo "Variável vazia: não pode subir"
subir -e SENHA_ACESSO=
codigo=$(timeout 20 docker wait "$nome")
[ "$codigo" != 0 ] || { echo "FALHOU: subiu com a senha vazia" >&2; exit 1; }
echo "ok: container saiu com $codigo"
