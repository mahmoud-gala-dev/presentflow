param([string]$ExtensionId)
$ErrorActionPreference = 'Stop'
if (-not $ExtensionId) { $ExtensionId = Read-Host 'Chrome/Edge extension ID from chrome://extensions' }
if ($ExtensionId -notmatch '^[a-p]{32}$') { throw 'Invalid extension ID' }
$dir = Join-Path $env:LOCALAPPDATA 'PresentFlow\Native'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$exe= Join-Path $dir 'PresentFlowHost.exe'
if(Test-Path $exe){ Remove-Item $exe -Force }
Add-Type -TypeDefinition (Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'Host.cs')) -Language CSharp -OutputAssembly $exe -OutputType ConsoleApplication
$manifest = Join-Path $dir 'com.presentflow.route.json'
$json = @{name='com.presentflow.route';description='PresentFlow local route bridge';path=$exe;type='stdio';allowed_origins=@("chrome-extension://$ExtensionId/")} | ConvertTo-Json
[IO.File]::WriteAllText($manifest,$json,[Text.UTF8Encoding]::new($false))
foreach($root in @('HKCU:\Software\Google\Chrome\NativeMessagingHosts','HKCU:\Software\Microsoft\Edge\NativeMessagingHosts')){
 $key=Join-Path $root 'com.presentflow.route'
 New-Item -Path $key -Force | Out-Null
 Set-Item -Path $key -Value $manifest
}
Write-Host 'Registered. Start PresentFlow and use Save & sync in the extension.'
