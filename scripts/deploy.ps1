<#
  Duo: deploy ขึ้น Cloudflare + เก็บขึ้น GitHub ในคำสั่งเดียว

  วิธีใช้ (ในโฟลเดอร์โปรเจกต์):
    npm run ship
    npm run ship -- -Message "แก้ปฏิทิน"
  หรือ:
    powershell -ExecutionPolicy Bypass -File .\scripts\deploy.ps1 [-Message "..."] [-SkipGit] [-RotateKeys]

  ขั้นตอน:
    1) ตรวจว่าอยู่ในโฟลเดอร์ Duo
    2) ถ้ายังไม่มีคีย์แจ้งเตือน (VAPID) ใน Cloudflare → สร้างแล้วตั้งเป็น secret ให้เอง (ไม่แสดงคีย์ส่วนตัวบนจอ)
    3) ตั้งเลขเวอร์ชัน (ปี.เดือน.วัน-ครั้งที่ เช่น 2026.12.03-1) + เปลี่ยนหัวข้อ "ยังไม่ได้ deploy" ใน CHANGELOG.md เป็นเลขเวอร์ชัน
       แล้ว git add / commit (ถ้ามีไฟล์เปลี่ยน) เพื่อให้รู้ commit ของโค้ดที่ deploy
    4) npm run deploy (ฝังเลขเวอร์ชัน/commit/เวลา ลงในแอป → ดูได้ท้ายหน้าตั้งค่า)
    5) git tag v<เวอร์ชัน> + push
#>
param(
  [string]$Message = "",
  [switch]$SkipGit,
  [switch]$RotateKeys
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Worker = "couple-app"

function Step($text) { Write-Host "`n==> $text" -ForegroundColor Magenta }
function Ok($text) { Write-Host "    $text" -ForegroundColor Green }
function Fail($text) { Write-Host "`n[x] $text" -ForegroundColor Red; exit 1 }
function Run($exe, [string[]]$argv) {
  & $exe @argv
  if ($LASTEXITCODE -ne 0) {
    $shown = if ($argv -contains "--text") { "$exe $($argv[0..4] -join ' ') ..." } else { "$exe $($argv -join ' ')" }
    $hint = if ($argv -contains "cf") { " (ถ้ายังไม่ได้ล็อกอิน ให้รัน: npx cf auth login)" } else { "" }
    Fail "$shown ล้มเหลว (exit $LASTEXITCODE)$hint"
  }
}

# 1) ตรวจโฟลเดอร์
Set-Location (Split-Path -Parent $PSScriptRoot)
if (-not (Test-Path "package.json") -or -not (Select-String -Path "package.json" -Pattern '"duo-couple-app"' -Quiet)) {
  Fail "ไม่พบโปรเจกต์ Duo (package.json) ในโฟลเดอร์ $(Get-Location)"
}
Step "โปรเจกต์: $(Get-Location)"
if (-not (Test-Path "node_modules")) { Step "ติดตั้งแพ็กเกจ (ครั้งแรก)"; Run "npm" @("install") }

# 2) คีย์แจ้งเตือน (VAPID)
Step "ตรวจคีย์แจ้งเตือนใน Cloudflare"
# Windows PowerShell 5.1 มองข้อความ stderr เป็น error เมื่อ redirect → ปิด Stop ชั่วคราว
$ErrorActionPreference = "Continue"
$secretList = (& npx cf workers secrets list --worker $Worker 2>&1 | Out-String)
$ErrorActionPreference = "Stop"
$hasKeys = ($secretList -match "VAPID_PRIVATE_KEY") -and ($secretList -match "VAPID_PUBLIC_KEY")
if ($hasKeys -and -not $RotateKeys) {
  Ok "มีคีย์แล้ว ข้ามขั้นนี้"
} else {
  if ($RotateKeys) {
    Write-Host "    สร้างคีย์ใหม่ (-RotateKeys): ทุกเครื่องต้องกด 'เปิดการแจ้งเตือน' ใหม่หลัง deploy" -ForegroundColor Yellow
  }
  $json = (& node scripts/generate-vapid.mjs --json)
  if ($LASTEXITCODE -ne 0 -or -not $json) { Fail "สร้างคีย์ไม่สำเร็จ" }
  $keys = $json | ConvertFrom-Json
  Run "npx" @("cf", "workers", "secrets", "update", "VAPID_PUBLIC_KEY", "--worker", $Worker, "--type", "secret_text", "--text", $keys.publicKey)
  Run "npx" @("cf", "workers", "secrets", "update", "VAPID_PRIVATE_KEY", "--worker", $Worker, "--type", "secret_text", "--text", $keys.privateKey)
  $keys = $null; $json = $null
  Ok "ตั้งคีย์เรียบร้อย"
}

# 3) เลขเวอร์ชัน + CHANGELOG + commit
Step "ตั้งเลขเวอร์ชัน"
$inv = [System.Globalization.CultureInfo]::InvariantCulture
$today = (Get-Date).ToString("yyyy.MM.dd", $inv)
$ErrorActionPreference = "Continue"
$tags = @(& git tag --list "v$today-*" 2>$null)
$ErrorActionPreference = "Stop"
$n = 1
foreach ($t in $tags) {
  if ($t -match ("^v" + [regex]::Escape($today) + "-(\d+)$")) {
    $k = [int]$Matches[1]
    if ($k -ge $n) { $n = $k + 1 }
  }
}
$Version = "$today-$n"
Ok "เวอร์ชัน $Version"

$clPath = Join-Path (Get-Location) "CHANGELOG.md"
if (Test-Path $clPath) {
  $utf8 = New-Object System.Text.UTF8Encoding $false
  $cl = [System.IO.File]::ReadAllText($clPath, $utf8)
  $pending = "## ยังไม่ได้ deploy"
  $idx = $cl.IndexOf($pending)
  if ($idx -ge 0) {
    $after = $cl.Substring($idx + $pending.Length)
    $next = $after.IndexOf("`n## ")
    $body = if ($next -ge 0) { $after.Substring(0, $next) } else { $after }
    if ($body -match "(?m)^\s*- ") {
      $cl = $cl.Substring(0, $idx) + "$pending`n`n## $Version · $((Get-Date).ToString('yyyy-MM-dd HH:mm', $inv))" + $after
      [System.IO.File]::WriteAllText($clPath, $cl, $utf8)
      Ok "อัปเดต CHANGELOG.md (มีอะไรใหม่)"
    }
  }
}

$Commit = ""
if (-not $SkipGit) {
  Step "commit โค้ดที่จะ deploy"
  $changes = (& git status --porcelain)
  if (-not $changes) {
    Ok "ไม่มีไฟล์เปลี่ยน ไม่ต้อง commit"
  } else {
    if (-not $Message) { $Message = "Deploy $Version" }
    Run "git" @("add", "-A")
    Run "git" @("commit", "-m", $Message)
  }
  $Commit = ((& git rev-parse --short HEAD) | Out-String).Trim()
}

# 4) Deploy
Step "Deploy ขึ้น Cloudflare"
$env:DUO_VERSION = $Version
$env:DUO_COMMIT = $Commit
$env:DUO_BUILT_AT = (Get-Date).ToUniversalTime().ToString("o")
Run "npm" @("run", "deploy")
Ok "Deploy สำเร็จ → https://$Worker.peem.workers.dev (เวอร์ชัน $Version)"

# 5) GitHub
if ($SkipGit) { Step "ข้าม git (-SkipGit)"; exit 0 }
Step "เก็บขึ้น GitHub"
Run "git" @("tag", "-a", "v$Version", "-m", "Deploy $Version")
Run "git" @("push")
Run "git" @("push", "origin", "v$Version")
Ok "Push เรียบร้อย (แท็ก v$Version)"

Write-Host "`nเสร็จแล้ว 🎉 เปิดแอปบนมือถือแล้วรีเฟรช 1-2 ครั้งเพื่อโหลดเวอร์ชันใหม่" -ForegroundColor Cyan
