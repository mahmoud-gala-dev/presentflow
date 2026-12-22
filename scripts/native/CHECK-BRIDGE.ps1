$ErrorActionPreference='Stop'
$manifest=Join-Path $env:LOCALAPPDATA 'PresentFlow\Native\com.presentflow.route.json'
$config=Get-Content -Path $manifest -Raw -Encoding UTF8 | ConvertFrom-Json
if ($config.name -ne 'com.presentflow.route' -or $config.path -ne (Join-Path $env:LOCALAPPDATA 'PresentFlow\Native\PresentFlowHost.exe')) {throw 'Unexpected host path'}
foreach($key in @('HKCU:\Software\Google\Chrome\NativeMessagingHosts\com.presentflow.route','HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\com.presentflow.route')){
 if((Get-Item $key).GetValue('') -ne $manifest){throw "Missing registration: $key"}
}
$p=New-Object System.Diagnostics.Process
$p.StartInfo.FileName=$config.path
$p.StartInfo.UseShellExecute=$false
$p.StartInfo.RedirectStandardOutput=$true
$p.StartInfo.RedirectStandardInput=$true
$p.StartInfo.CreateNoWindow=$true
try {
 [void]$p.Start()
 $bytes=[Text.Encoding]::UTF8.GetBytes('{"type":"ping"}')
 $stream=$p.StandardInput.BaseStream
 $stream.Write([BitConverter]::GetBytes([int]$bytes.Length),0,4)
 $stream.Write($bytes,0,$bytes.Length)
 $stream.Flush()
 if(-not $p.WaitForExit(6000)){ $p.Kill(); throw 'Bridge timeout' }
 $reader=[IO.BinaryReader]::new($p.StandardOutput.BaseStream)
 $n=$reader.ReadInt32()
 if($n -lt 1 -or $n -gt 1024){throw 'Invalid reply length'}
 $reply=[Text.Encoding]::UTF8.GetString($reader.ReadBytes($n)) | ConvertFrom-Json
 if($reply.ok -ne $true -or $reply.type -ne 'pong'){throw 'Start PresentFlow 1.1 and check registration'}
 Write-Host 'PASS: registry, host framing and desktop pipe. Verify Chrome sync separately.'
}finally{$p.Dispose()}
