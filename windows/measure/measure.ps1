# Times one game in several settings, one run at a time, without a window: two rounds, the second in opposite order.
#   powershell -NoProfile -ExecutionPolicy Bypass -File measure.ps1 -Exe build\a.exe -Sets sets.txt -Out out\1080 -Size 1920x1080
# Start it in the folder that the game expects. Each line of -Sets is a name and what differs:   fsr-0.5  UP=fsr SCALE=0.5
# Writes per run a picture, the log and the card's memory, and table.csv. Slots are those of BONES_TIMES; name them with -Slots, for example "up=27;rays=40+41".
param([string]$Exe, [string]$Sets, [string]$Out, [string]$Size = '1920x1080', [int]$Frames = 300, [int]$Rounds = 2, [string]$Slots = 'up=27', [string]$Busy = '', [int]$Wait = 100)
$smi = 'C:\Windows\System32\nvidia-smi.exe'; New-Item -ItemType Directory -Force $Out | Out-Null; $Out = (Resolve-Path $Out).Path; $Exe = (Resolve-Path $Exe).Path
$list = @(Get-Content $Sets | Where-Object { $_.Trim() -and -not $_.StartsWith('#') } | ForEach-Object { $w = $_.Trim() -split '\s+'; ,@($w[0], @($w | Select-Object -Skip 1)) })
$names = @($list | ForEach-Object { $_[1] } | ForEach-Object { ($_ -split '=', 2)[0] } | Sort-Object -Unique)
$env:BONES_HEADLESS = 1; $env:BONES_TIMES = 1; $env:BONES_QUALITY = 2; $env:BONES_FRAMES = $Frames; $env:BONES_SIZE = $Size
function Used { [int](& $smi --query-gpu=memory.used --format=csv,noheader,nounits) }
# -Busy names a file that tells others on this PC to hold heavy work. It goes again when a run fails.
if ($Busy) { New-Item -ItemType File -Force $Busy | Out-Null }
try {
  $quiet = 0; for ($i = 0; $i -lt $Wait -and $quiet -lt 3; $i++) { $c = (Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average; $g = [int](& $smi --query-gpu=utilization.gpu --format=csv,noheader,nounits); if ($c -lt 15 -and $g -lt 15) { $quiet++ } else { $quiet = 0 }; Start-Sleep -Milliseconds 700 }
  "quiet before the start: $($quiet -ge 3) (processor $c %, card $g %)"
  $rows = foreach ($round in 1..$Rounds) { $order = @(0..($list.Count - 1)); if ($round % 2 -eq 0) { [array]::Reverse($order) }
    foreach ($o in $order) { $n = "$($list[$o][0])-$round"; foreach ($v in $names) { Remove-Item "env:$v" -ErrorAction Ignore }; foreach ($p in $list[$o][1]) { $k, $v = $p -split '=', 2; Set-Item "env:$k" $v }
      if ($Busy) { (Get-Item $Busy).LastWriteTime = Get-Date }
      $env:BONES_SHOT = "$Out\$n.png"; $before = Used
      $mon = Start-Process $smi -ArgumentList '--query-gpu=memory.used', '--format=csv,noheader,nounits', '-lms', '50' -RedirectStandardOutput "$Out\$n.vram" -WindowStyle Hidden -PassThru
      $game = Start-Process $Exe -RedirectStandardError "$Out\$n.err" -RedirectStandardOutput "$Out\$n.out" -WindowStyle Hidden -PassThru; $null = $game.Handle
      $late = -not $game.WaitForExit(120000); if ($late) { $game.Kill(); $game.WaitForExit() }; Stop-Process -Id $mon.Id -Confirm:$false; $mon.WaitForExit()
      $peak = (Get-Content "$Out\$n.vram" | Where-Object { $_ -match '^\d+$' } | ForEach-Object { [int]$_ } | Measure-Object -Maximum).Maximum; $err = @(Get-Content "$Out\$n.err"); $any = ("$($err | Select-String '^any pass')" -split '\s+')
      $row = [ordered]@{ set = $list[$o][0]; round = $round; exit = $game.ExitCode; late = $late; least = $any[2]; median = $any[3]; before = $before; peak = $peak; gpuErrors = @($err | Select-String '\[bones gpu\]').Count }
      # A slot counts by its median times the share of the pictures in which it ran.
      foreach ($s in $Slots -split ';') { $k, $ids = $s -split '=', 2; $sum = 0.0; foreach ($id in $ids -split '\+') { $m = $err | Select-String "^slot\s+$id\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)"; if ($m) { $q = $m.Matches[0].Groups; $sum += [double]::Parse($q[2].Value, [cultureinfo]::InvariantCulture) * [double]::Parse($q[3].Value, [cultureinfo]::InvariantCulture) } }; $row[$k] = [math]::Round($sum, 2).ToString([cultureinfo]::InvariantCulture) }
      [pscustomobject]$row; Start-Sleep -Milliseconds 400 } }
} finally { if ($Busy) { Remove-Item $Busy -ErrorAction Ignore }; foreach ($v in $names) { Remove-Item "env:$v" -ErrorAction Ignore } }
$rows | Format-Table -Property * -AutoSize | Out-String -Width 220; $rows | Export-Csv "$Out\table.csv" -NoTypeInformation
