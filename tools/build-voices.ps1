$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$synth = New-Object 'Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType=WindowsRuntime'
$voices = [Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]::AllVoices
$task = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation' + [char]96 + '1' }
$await = $task.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime])
$source = Get-Content -Raw -Encoding UTF8 public/conversation.js
$lines = @([regex]::Matches($source,"'([^'\r\n]{18,}[.?!])'") | ForEach-Object { $_.Groups[1].Value } | Select-Object -Unique)
$lines += 'Practice has stopped. Take a break. Please speak to your trainer before starting again.'
$data = New-Object System.IO.MemoryStream
$index = @{}
foreach ($line in $lines) {
  $trainer = $line -eq $lines[-1]
  $name = if ($trainer) { 'Microsoft George' } else { 'Microsoft Hazel' }
  $synth.Voice = $voices | Where-Object DisplayName -eq $name
  $synth.Options.SpeakingRate = if ($trainer) { 1 } else { 0.91 }
  $stream = $await.Invoke($null,@($synth.SynthesizeTextToStreamAsync($line))).GetAwaiter().GetResult()
  $start = $data.Position
  $reader = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream)
  $reader.CopyTo($data)
  $reader.Dispose()
  $index[$line] = @($start,$data.Position)
}
[IO.File]::WriteAllBytes("$pwd/public/voices.bin",$data.ToArray())
$js = "export const guidance = '" + $lines[-1] + "';`nexport const clips = " + ($index | ConvertTo-Json -Compress)
[IO.File]::WriteAllText("$pwd/public/clips.js",$js)
$data.Dispose()
$synth.Dispose()
$lines.Count
