#!/bin/sh
# Proteção provisória, até o sistema ter login: com SENHA_ACESSO no ambiente, o nginx pede usuário
# e senha para tudo (telas e /api). Sem a variável (desenvolvimento e e2e), nada é pedido.
# A imagem do nginx roda este arquivo antes de iniciar; se ele falha, o container não sobe.
set -eu

if [ -z "${SENHA_ACESSO+definida}" ]; then
    echo "Senha de entrada: desligada (SENHA_ACESSO não definida)."
    exit 0
fi

# Definida mas vazia é erro de configuração: melhor não subir do que subir aberto.
if [ -z "$SENHA_ACESSO" ]; then
    echo "SENHA_ACESSO está vazia." >&2
    exit 1
fi

DESTINO=/etc/nginx/acesso
mkdir -p "$DESTINO"

# {SHA} aceita qualquer caractere (com {PLAIN}, o nginx corta a senha no ":"). Um hash lento não
# ajudaria: a senha já está no ambiente deste container e a conta seria refeita a cada arquivo.
resumo=$(printf '%s' "$SENHA_ACESSO" | sha1sum | cut -d' ' -f1 | xxd -r -p | base64)
printf '%s:{SHA}%s\n' "${USUARIO_ACESSO:-ministryhub}" "$resumo" > "$DESTINO/usuarios"
chown root:nginx "$DESTINO/usuarios"
chmod 640 "$DESTINO/usuarios"

cat > "$DESTINO/senha.conf" <<CONF
auth_basic "MinistryHub";
auth_basic_user_file $DESTINO/usuarios;
CONF
echo "Senha de entrada: ligada."
