#!/usr/bin/env bash
set -euo pipefail

REPO="${HIVECODE_REPO:-GabrielCirqueira/HiveCode}"
DESTINO="${HIVECODE_BIN:-$HOME/.local/bin}"
BINARIO="hivecode"

detectar_alvo() {
  local os arch
  os="$(uname -s | tr '[:upper:]' '[:lower:]')"
  arch="$(uname -m)"
  case "$os" in
    linux) os="linux" ;;
    darwin) os="darwin" ;;
    mingw*|msys*|cygwin*) os="windows" ;;
    *) echo "Sistema não suportado: $os" >&2; exit 1 ;;
  esac
  case "$arch" in
    x86_64|amd64) arch="x64" ;;
    arm64|aarch64) arch="arm64" ;;
    *) echo "Arquitetura não suportada: $arch" >&2; exit 1 ;;
  esac
  if [[ "$os" == "windows" ]]; then
    echo "hivecode-windows-${arch}.exe"
  else
    echo "hivecode-${os}-${arch}"
  fi
}

obter_tag_latest() {
  curl -fsSL "https://api.github.com/repos/${REPO}/releases" \
    | grep -oE '"tag_name":[[:space:]]*"hivecode-v[^"]+"' \
    | head -n 1 \
    | sed -E 's/.*"hivecode-v([^"]+)".*/hivecode-v\1/'
}

main() {
  local asset tag url tmp
  asset="$(detectar_alvo)"
  tag="$(obter_tag_latest)"
  if [[ -z "$tag" ]]; then
    echo "Nenhuma release hivecode-v* encontrada em ${REPO}." >&2
    exit 1
  fi
  url="https://github.com/${REPO}/releases/download/${tag}/${asset}"
  mkdir -p "$DESTINO"
  tmp="$(mktemp)"
  echo "Baixando ${url}"
  curl -fsSL "$url" -o "$tmp"
  install -m 755 "$tmp" "${DESTINO}/${BINARIO}"
  rm -f "$tmp"
  echo "Instalado em ${DESTINO}/${BINARIO}"
  if ! command -v hivecode >/dev/null 2>&1; then
    echo "Adicione ${DESTINO} ao PATH para usar o comando hivecode."
  fi
  "${DESTINO}/${BINARIO}" --version
}

main "$@"
