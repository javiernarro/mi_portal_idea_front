#!/bin/bash
# Copia el contenido exacto de la rama del repositorio personal a la misma rama del institucional.
# Lo llama el flujo "Espejo institucional". Variables: DESTINO LLAVE NOMBRE CORREO RAMA MENSAJE.
set -euo pipefail
[ -n "${LLAVE:-}" ] && [ -n "${NOMBRE:-}" ] && [ -n "${CORREO:-}" ] || { echo "Faltan los secretos ESPEJO_LLAVE, ESPEJO_NOMBRE o ESPEJO_CORREO"; exit 1; }
mkdir -p ~/.ssh
printf '%s\n' "$LLAVE" > ~/.ssh/espejo; chmod 600 ~/.ssh/espejo
echo "github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl" >> ~/.ssh/known_hosts
export GIT_SSH_COMMAND="ssh -i $HOME/.ssh/espejo -o IdentitiesOnly=yes"
URL="git@github.com:$DESTINO.git"

if git ls-remote --exit-code --heads "$URL" "$RAMA" >/dev/null; then
  git clone -q --depth 1 -b "$RAMA" "$URL" inst
else
  git clone -q --depth 1 "$URL" inst
  git -C inst checkout -q -b "$RAMA"
fi

# Contenido exacto: se borra todo lo del institucional y se pone lo que tiene la rama personal
find inst -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
git -C personal archive --format=tar HEAD | tar -x -C inst
git -C inst add -A

# Mensaje: el del ultimo commit sin su bloque final de lineas "Clave: valor" (coautorias y similares)
LIMPIO=$(printf '%s\n' "$MENSAJE" | awk '
  { l[NR]=$0 } END {
    n=NR; while (n>0 && l[n] ~ /^[[:space:]]*$/) n--
    i=n; while (i>0 && l[i] ~ /^[A-Za-z][A-Za-z-]*: /) i--
    if (i<n && i>0 && l[i] ~ /^[[:space:]]*$/) n=i
    while (n>0 && l[n] ~ /^[[:space:]]*$/) n--
    for (k=1;k<=n;k++) print l[k] }')
[ -n "$LIMPIO" ] || LIMPIO="Actualización"

if git -C inst diff --cached --quiet; then
  echo "El institucional ya tiene el mismo contenido."
else
  GIT_AUTHOR_NAME="$NOMBRE" GIT_AUTHOR_EMAIL="$CORREO" GIT_COMMITTER_NAME="$NOMBRE" GIT_COMMITTER_EMAIL="$CORREO" \
    git -C inst commit -q -m "$LIMPIO"
fi
A=$(git -C personal rev-parse HEAD^{tree}); B=$(git -C inst rev-parse HEAD^{tree})
[ "$A" = "$B" ] || { echo "ALTO: el contenido no quedo identico ($A / $B)"; exit 1; }
git -C inst push -q origin "$RAMA"
echo "Espejo listo: $DESTINO $RAMA $(git -C inst log -1 --format=%h) = personal $(git -C personal log -1 --format=%h)"
