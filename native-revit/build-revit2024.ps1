param(
    [string]$RevitHome = 'C:\Program Files\Autodesk\Revit 2024',
    [Parameter(Mandatory=$true)][string]$OutputDirectory,
    [switch]$Register
)
$ErrorActionPreference = 'Stop'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$api = Join-Path $RevitHome 'RevitAPI.dll'
$uiApi = Join-Path $RevitHome 'RevitAPIUI.dll'
$dll = Join-Path $OutputDirectory 'BimRevitPilot.dll'
[IO.Directory]::CreateDirectory($OutputDirectory) | Out-Null
& $compiler /nologo /target:library /platform:x64 ("/out:$dll") ("/r:$api") ("/r:$uiApi") /r:System.Web.Extensions.dll (Join-Path $PSScriptRoot 'PilotApplication.cs')
if ($LASTEXITCODE -ne 0) { throw "Add-in compilation failed ($LASTEXITCODE)" }
if ($Register) {
    $folder = Join-Path $env:APPDATA 'Autodesk\Revit\Addins\2024'
    [IO.Directory]::CreateDirectory($folder) | Out-Null
    $manifest = Join-Path $folder 'BIM-skills-SyntheticPilot.addin'
    $xml = @"
<?xml version="1.0" encoding="utf-8"?>
<RevitAddIns>
  <AddIn Type="Application">
    <Name>BIM-skills Synthetic Pilot</Name>
    <Assembly>$([Security.SecurityElement]::Escape($dll))</Assembly>
    <AddInId>37e9d09c-9746-48c8-856c-f3fa16e2fb1f</AddInId>
    <FullClassName>BimRevitPilot.PilotApplication</FullClassName>
    <VendorId>BIMS</VendorId>
    <VendorDescription>BIM-skills synthetic 3D pilot</VendorDescription>
  </AddIn>
</RevitAddIns>
"@
    if (Test-Path -LiteralPath $manifest) {
        if ([IO.File]::ReadAllText($manifest) -ne $xml) { throw "Existing manifest belongs to a different build: $manifest" }
    } else { [IO.File]::WriteAllText($manifest,$xml,[Text.UTF8Encoding]::new($false)) }
}
Write-Output $dll