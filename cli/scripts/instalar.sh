#!/usr/bin/env bash
set -euo pipefail

REPO="${HIVECODE_REPO:-GabrielCirqueira/HiveCode}"
DESTINO="${HIVECODE_BIN:-$HOME/.local/bin}"
API_BASE="${HIVECODE_API_BASE:-https://api.github.com}"
DOWNLOAD_BASE="${HIVECODE_DOWNLOAD_BASE:-https://github.com}"
TMP_BIN=""
TMP_SUM=""
limpar_temporarios() {
  rm -f "${TMP_BIN}" "${TMP_SUM}"
}
trap limpar_temporarios EXIT

detectar_sistema() {
  local os
  os="$(uname -s | tr '[:upper:]' '[:lower:]')"
  case "$os" in
    linux) echo "linux" ;;
    darwin) echo "darwin" ;;
    mingw*|msys*|cygwin*) echo "windows" ;;
    *) echo "Sistema não suportado: $os" >&2; exit 1 ;;
  esac
}

detectar_arquitetura() {
  local arch
  arch="$(uname -m)"
  case "$arch" in
    x86_64|amd64) echo "x64" ;;
    arm64|aarch64) echo "arm64" ;;
    *) echo "Arquitetura não suportada: $arch" >&2; exit 1 ;;
  esac
}

calcular_sha256() {
  local arquivo="$1"
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$arquivo" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$arquivo" | awk '{print $1}'
  else
    echo "Ferramenta sha256sum ou shasum não encontrada para verificar integridade." >&2
    exit 1
  fi
}

baixar_arquivo() {
  local url="$1"
  local destino="$2"
  local status
  status="$(curl -sSL -w '%{http_code}' -o "$destino" "$url" || true)"
  if [[ "$status" == "403" || "$status" == "429" ]]; then
    echo "Limite de requisições da API do GitHub atingido (HTTP $status). Tente novamente mais tarde ou defina HIVECODE_VERSAO." >&2
    exit 1
  fi
  if [[ "$status" != "200" ]]; then
    echo "Falha ao baixar ${url} (HTTP ${status:-erro de rede})." >&2
    exit 1
  fi
}

obter_tag_estavel() {
  if [[ -n "${HIVECODE_VERSAO:-}" ]]; then
    local limpa="${HIVECODE_VERSAO#hivecode-v}"
    limpa="${limpa#v}"
    echo "hivecode-v${limpa}"
    return
  fi
  local tmp_json
  tmp_json="$(mktemp)"
  baixar_arquivo "${API_BASE}/repos/${REPO}/releases" "$tmp_json"
  local tag=""
  if command -v python3 >/dev/null 2>&1; then
    tag="$(python3 -c '
import json, sys
with open(sys.argv[1], "r", encoding="utf-8") as f:
    releases = json.load(f)
for rel in releases:
    name = rel.get("tag_name", "")
    if name.startswith("hivecode-v") and not rel.get("draft") and not rel.get("prerelease"):
        print(name)
        break
' "$tmp_json")"
  else
    tag="$(grep -oE '"tag_name":[[:space:]]*"hivecode-v[^"-]+"' "$tmp_json" | head -n 1 | sed -E 's/.*"hivecode-v([^"]+)".*/hivecode-v\1/')"
  fi
  rm -f "$tmp_json"
  echo "$tag"
}

main() {
  local os arch asset binario tag base_url esperado obtido
  os="$(detectar_sistema)"
  arch="$(detectar_arquitetura)"
  if [[ "$os" == "windows" ]]; then
    asset="hivecode-windows-${arch}.exe"
    binario="hivecode.exe"
  else
    asset="hivecode-${os}-${arch}"
    binario="hivecode"
  fi
  tag="$(obter_tag_estavel)"
  if [[ -z "$tag" ]]; then
    echo "Nenhuma release estável hivecode-v* encontrada em ${REPO}." >&2
    exit 1
  fi
  base_url="${DOWNLOAD_BASE}/${REPO}/releases/download/${tag}"
  TMP_BIN="$(mktemp)"
  TMP_SUM="$(mktemp)"
  echo "Baixando ${base_url}/${asset}"
  baixar_arquivo "${base_url}/${asset}" "$TMP_BIN"
  baixar_arquivo "${base_url}/SHA256SUMS" "$TMP_SUM"
  esperado="$(awk -v alvo="$asset" '$2 == alvo || $2 == "*"alvo {print $1; exit}' "$TMP_SUM")"
  if [[ -z "$esperado" ]]; then
    echo "Checksum para ${asset} não encontrado em SHA256SUMS. Instalação abortada." >&2
    exit 1
  fi
  obtido="$(calcular_sha256 "$TMP_BIN")"
  if [[ "$obtido" != "$esperado" ]]; then
    echo "Divergência de SHA256 para ${asset}! Esperado: ${esperado}, obtido: ${obtido}. Instalação abortada." >&2
    exit 1
  fi
  mkdir -p "$DESTINO"
  install -m 755 "$TMP_BIN" "${DESTINO}/${binario}"
  echo "Instalado em ${DESTINO}/${binario} (SHA256 verificado)"
  if ! command -v hivecode >/dev/null 2>&1; then
    echo "Adicione ${DESTINO} ao PATH para usar o comando hivecode."
  fi
  "${DESTINO}/${binario}" --version
}

main "$@"
