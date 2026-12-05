$ErrorActionPreference = "Stop"

$Repo = if ($env:HIVECODE_REPO) { $env:HIVECODE_REPO } else { "GabrielCirqueira/HiveCode" }
$Destino = if ($env:HIVECODE_BIN) { $env:HIVECODE_BIN } else { Join-Path $env:LOCALAPPDATA "hivecode" }
$Arch = if ([Environment]::Is64BitOperatingSystem) { "x64" } else { throw "Arquitetura 32 bits não suportada." }
$Asset = "hivecode-windows-$Arch.exe"

function Obter-TagEstavel {
  if ($env:HIVECODE_VERSAO) {
    $limpa = $env:HIVECODE_VERSAO -replace '^(hivecode-)?v', ''
    return "hivecode-v$limpa"
  }
  $releases = Invoke-RestMethod -Uri "https://api.github.com/repos/$Repo/releases" -Headers @{ "User-Agent" = "hivecode-installer" }
  foreach ($rel in $releases) {
    if ($rel.tag_name -like "hivecode-v*" -and -not $rel.draft -and -not $rel.prerelease) {
      return $rel.tag_name
    }
  }
  throw "Nenhuma release estável hivecode-v* encontrada em $Repo."
}

$Tag = Obter-TagEstavel
$BaseUrl = "https://github.com/$Repo/releases/download/$Tag"
$TmpBin = Join-Path $env:TEMP "hivecode-$Tag.exe"
$TmpSum = Join-Path $env:TEMP "hivecode-$Tag-SHA256SUMS"

try {
  Write-Host "Baixando $BaseUrl/$Asset"
  Invoke-WebRequest -Uri "$BaseUrl/$Asset" -OutFile $TmpBin
  Invoke-WebRequest -Uri "$BaseUrl/SHA256SUMS" -OutFile $TmpSum

  $Esperado = $null
  foreach ($linha in Get-Content $TmpSum) {
    $partes = $linha.Trim() -split '\s+'
    if ($partes.Length -ge 2 -and ($partes[1] -eq $Asset -or $partes[1] -eq "*$Asset")) {
      $Esperado = $partes[0].ToLowerInvariant()
      break
    }
  }
  if (-not $Esperado) {
    throw "Checksum para $Asset não encontrado em SHA256SUMS. Instalação abortada."
  }
  $Obtido = (Get-FileHash -Path $TmpBin -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($Obtido -ne $Esperado) {
    throw "Divergência de SHA256! Esperado: $Esperado, obtido: $Obtido. Instalação abortada."
  }

  New-Item -ItemType Directory -Force -Path $Destino | Out-Null
  $BinarioFinal = Join-Path $Destino "hivecode.exe"
  Move-Item -Path $TmpBin -Destination $BinarioFinal -Force

  $UserPath = [Environment]::GetEnvironmentVariable("Path", "User")
  if (-not ($UserPath -split ';' | Where-Object { $_ -eq $Destino })) {
    [Environment]::SetEnvironmentVariable("Path", "$UserPath;$Destino", "User")
    Write-Host "Adicionado $Destino ao PATH do usuário (abra um novo terminal)."
  }

  Write-Host "Instalado em $BinarioFinal (SHA256 verificado)"
  & $BinarioFinal --version
} finally {
  Remove-Item -Path $TmpBin -ErrorAction SilentlyContinue
  Remove-Item -Path $TmpSum -ErrorAction SilentlyContinue
}
