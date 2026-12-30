param(
  [Parameter(Position = 0)]
  [string]$Message = ""
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($Message)) {
  $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
  $Message = "chore: update sky-building ($timestamp)"
}

Write-Host "==> Checking repository status..." -ForegroundColor Cyan
git status -s

Write-Host "==> Staging changes..." -ForegroundColor Cyan
git add .

# Safety check: never allow secret .env files to be committed
$envLeaks = git diff --cached --name-only | Where-Object { $_ -match '(^|/)\.env($|\.)' -and $_ -notmatch '\.env\.example$' }
if ($envLeaks) {
  Write-Host "ERROR: Refusing to commit secret env file(s):" -ForegroundColor Red
  $envLeaks | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
  git reset | Out-Null
  exit 1
}

$staged = git diff --cached --name-only
if (-not $staged) {
  Write-Host "==> No new changes to commit." -ForegroundColor Yellow
} else {
  Write-Host "==> Committing with message: $Message" -ForegroundColor Cyan
  git commit -m "$Message"
}

Write-Host "==> Pushing to origin main..." -ForegroundColor Cyan
git push origin main

Write-Host "==> Done! GitHub updated and Vercel auto-deploy triggered." -ForegroundColor Green
