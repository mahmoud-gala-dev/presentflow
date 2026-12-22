foreach($root in @('HKCU:\Software\Google\Chrome\NativeMessagingHosts','HKCU:\Software\Microsoft\Edge\NativeMessagingHosts')){
 Remove-Item (Join-Path $root 'com.presentflow.route') -ErrorAction SilentlyContinue
}
Remove-Item (Join-Path $env:LOCALAPPDATA 'PresentFlow\Native') -Recurse -Force -ErrorAction SilentlyContinue
