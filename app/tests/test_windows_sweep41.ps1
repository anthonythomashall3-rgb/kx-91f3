# Sweep 41 (28 Nov 2026), Windows engine, off-Windows: the REAL function loaded by AST (nothing else runs).
#   C  the browsers without LOCKqz policies are read from LOCKqz's own folder while that copy is under 10 minutes
#      old (PowerShell 5.1 and 7 both read the list back as separate names); an older copy is not used.
$ErrorActionPreference = "Stop"
$Win = Join-Path $PSScriptRoot "..\windows"
$pass = 0; $fail = 0
function Check($m, $c) { if ($c) { $script:pass++; Write-Host "  ok: $m" } else { $script:fail++; Write-Host "  FAIL: $m" } }
function FuncTexts($file, $names) {
  $ast = [System.Management.Automation.Language.Parser]::ParseFile((Join-Path $Win $file), [ref]$null, [ref]$null)
  @($ast.EndBlock.Statements | Where-Object { $_ -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $names -contains $_.Name } | ForEach-Object { $_.Extent.Text })
}
$errs = $null; [void][System.Management.Automation.Language.Parser]::ParseFile((Join-Path $Win "lockqz.ps1"), [ref]$null, [ref]$errs)
Check "lockqz.ps1 parses" ($errs.Count -eq 0)
foreach ($t in (FuncTexts "lockqz.ps1" @("Get-UnpolicedPaths"))) { . ([scriptblock]::Create($t)) }
$PolicedBrowsers = @("chrome","msedge","brave","vivaldi","firefox","librewolf","waterfox","floorp","zen","mullvadbrowser","iexplore")
$StateDir = Join-Path ([IO.Path]::GetTempPath()) ("lq41-" + [guid]::NewGuid().ToString("N")); New-Item -ItemType Directory -Path $StateDir | Out-Null
$cache = Join-Path $StateDir "browsers.json"

Write-Host "C the registered browsers without policies, kept for 10 minutes"
[IO.File]::WriteAllText($cache, '["C:\\Program Files\\Thorium\\thorium.exe","C:\\Users\\a\\AppData\\Local\\Yandex\\browser.exe"]')
$s = Get-UnpolicedPaths
Check "a fresh copy is used: two separate names" (($s.Count -eq 2) -and $s.Contains("C:\Program Files\Thorium\thorium.exe") -and $s.Contains("c:\users\a\appdata\local\yandex\browser.exe"))
[IO.File]::WriteAllText($cache, '["C:\\One\\only.exe"]')
$s = Get-UnpolicedPaths
Check "one name reads back as one name" (($s.Count -eq 1) -and $s.Contains("C:\One\only.exe"))
[IO.File]::WriteAllText($cache, '[]')
$s = Get-UnpolicedPaths
Check "an empty copy: none (a set, never null)" (($null -ne $s) -and ($s.Count -eq 0))
[IO.File]::WriteAllText($cache, '["C:\\Old\\stale.exe"]'); (Get-Item -LiteralPath $cache).LastWriteTime = (Get-Date).AddMinutes(-11)
$s = Get-UnpolicedPaths
Check "a copy over 10 minutes old is read again (here: no registry, so none) and written fresh" ((-not $s.Contains("C:\Old\stale.exe")) -and (((Get-Date) - (Get-Item -LiteralPath $cache).LastWriteTime).TotalMinutes -lt 1))
Remove-Item -LiteralPath $StateDir -Recurse -Force -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "RESULT: $pass passed, $fail failed"
if ($fail) { exit 1 }
