param([Parameter(Mandatory = $true)] [string] $ApiBase)

$ErrorActionPreference = 'Stop'
$AppVersion = '1.0.8'
$AppRoot = Join-Path $env:LOCALAPPDATA 'BohaUnitBackfill'
$SettingsPath = Join-Path $AppRoot 'settings.json'
$LogPath = Join-Path $AppRoot 'unit-backfill.log'
$VersionPath = Join-Path $AppRoot 'software-version.json'
$UpdateLogPath = Join-Path $AppRoot 'software-update.log'
$backfillUri = $null
if (-not [Uri]::TryCreate($ApiBase, [UriKind]::Absolute, [ref] $backfillUri) -or
    ($backfillUri.Scheme -ne 'https' -and -not ($backfillUri.Scheme -eq 'http' -and $backfillUri.IsLoopback)) -or
    -not [string]::IsNullOrWhiteSpace($backfillUri.UserInfo) -or
    -not [string]::IsNullOrWhiteSpace($backfillUri.Query) -or
    -not [string]::IsNullOrWhiteSpace($backfillUri.Fragment)) { throw 'Supply your own HTTPS API URL (loopback HTTP is allowed), without credentials, query, or fragment.' }
[void] [IO.Directory]::CreateDirectory($AppRoot)

Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Security

function Read-SecretSettings {
    if (!(Test-Path -LiteralPath $SettingsPath)) { throw 'Unit Backfill settings are missing.' }
    $settings = Get-Content -LiteralPath $SettingsPath -Raw | ConvertFrom-Json
    $protected = [Convert]::FromBase64String([string]$settings.protectedToken)
    [Text.Encoding]::UTF8.GetString([Security.Cryptography.ProtectedData]::Unprotect(
        $protected, $null, [Security.Cryptography.DataProtectionScope]::CurrentUser
    ))
}

function Write-Activity([string]$Text) {
    $line = '[{0}] {1}' -f (Get-Date -Format 'MM-dd HH:mm:ss'), $Text
    Add-Content -LiteralPath $LogPath -Value $line -Encoding UTF8
    $Activity.AppendText($line + [Environment]::NewLine)
    $Activity.ScrollToEnd()
}

$previousVersion = $null
if (Test-Path -LiteralPath $VersionPath) {
    try { $previousVersion = (Get-Content -LiteralPath $VersionPath -Raw | ConvertFrom-Json).version } catch {}
}
@{ version = $AppVersion; name = 'Boha Unit Backfill Analyzer' } |
    ConvertTo-Json | Set-Content -LiteralPath $VersionPath -Encoding UTF8
if ($previousVersion -ne $AppVersion) {
    Add-Content -LiteralPath $UpdateLogPath -Encoding UTF8 -Value (
        '[{0}] v{1} - Added automatic retry handling for failed replay downloads and submissions.' -f
        (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $AppVersion
    )
}

[xml]$Xaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        Title="Boha Unit Backfill Analyzer" Width="1140" Height="820"
        MinWidth="900" MinHeight="650" Background="#09121D" Foreground="#DCEBFA"
        FontFamily="Segoe UI" WindowStartupLocation="CenterScreen">
  <Window.Resources>
    <Style TargetType="Button">
      <Setter Property="Foreground" Value="#07111B"/><Setter Property="Background" Value="#59D5EE"/>
      <Setter Property="BorderBrush" Value="#82EAFF"/><Setter Property="Padding" Value="22,12"/>
      <Setter Property="Margin" Value="0,0,12,0"/><Setter Property="FontSize" Value="16"/>
    </Style>
    <Style TargetType="ProgressBar">
      <Setter Property="Height" Value="12"/><Setter Property="Foreground" Value="#55D6F0"/>
      <Setter Property="Background" Value="#E9EDF0"/><Setter Property="Margin" Value="0,6,0,12"/>
    </Style>
  </Window.Resources>
  <Grid Margin="28">
    <Grid.RowDefinitions>
      <RowDefinition Height="Auto"/><RowDefinition Height="Auto"/><RowDefinition Height="Auto"/>
      <RowDefinition Height="Auto"/><RowDefinition Height="*"/><RowDefinition Height="Auto"/>
    </Grid.RowDefinitions>
    <Grid Grid.Row="0">
      <Grid.ColumnDefinitions><ColumnDefinition/><ColumnDefinition Width="Auto"/></Grid.ColumnDefinitions>
      <StackPanel>
        <StackPanel Orientation="Horizontal">
          <TextBlock Text="Boha Unit Backfill Analyzer" FontSize="34" FontWeight="SemiBold"/>
          <Border Margin="18,4,0,4" Padding="12,4" BorderBrush="#526274" BorderThickness="1">
            <TextBlock Name="VersionLabel" Foreground="#5DDDF7" FontWeight="Bold"/>
          </Border>
        </StackPanel>
        <TextBlock Text="Downloads Bohan replays, extracts manufactured units locally, and publishes unit-only metadata."
                   Foreground="#86A8C8" FontSize="16" Margin="0,6,0,0"/>
      </StackPanel>
      <StackPanel Grid.Column="1" Orientation="Horizontal" VerticalAlignment="Center">
        <TextBlock Text="WORKERS" Foreground="#86A8C8" VerticalAlignment="Center" Margin="0,0,10,0"/>
        <ComboBox Name="WorkerCount" Width="70" SelectedIndex="1" FontSize="16">
          <ComboBoxItem Content="1"/><ComboBoxItem Content="2"/><ComboBoxItem Content="3"/><ComboBoxItem Content="4"/>
        </ComboBox>
      </StackPanel>
    </Grid>
    <Border Grid.Row="1" BorderBrush="#526274" BorderThickness="1" Background="#101C2A" Padding="20" Margin="0,22,0,18">
      <Grid>
        <Grid.ColumnDefinitions><ColumnDefinition/><ColumnDefinition/><ColumnDefinition/><ColumnDefinition/></Grid.ColumnDefinitions>
        <StackPanel><TextBlock Text="STATUS" Foreground="#86A8C8"/><TextBlock Name="StatusText" Text="Ready" FontSize="25" Foreground="#5DDDF7"/></StackPanel>
        <StackPanel Grid.Column="1"><TextBlock Text="PENDING" Foreground="#86A8C8"/><TextBlock Name="PendingText" Text="--" FontSize="25"/></StackPanel>
        <StackPanel Grid.Column="2"><TextBlock Text="COMPLETED" Foreground="#86A8C8"/><TextBlock Name="CompletedText" Text="0" FontSize="25" Foreground="#75DC84"/></StackPanel>
        <StackPanel Grid.Column="3"><TextBlock Text="FAILED" Foreground="#86A8C8"/><TextBlock Name="FailedText" Text="0" FontSize="25" Foreground="#FF8080"/></StackPanel>
      </Grid>
    </Border>
    <StackPanel Grid.Row="2" Name="WorkerPanel" Margin="0,0,0,10">
      <TextBlock Name="WorkerLabel1" Text="Worker 1: idle" Foreground="#8FB4D6"/><ProgressBar Name="WorkerProgress1"/>
      <TextBlock Name="WorkerLabel2" Text="Worker 2: idle" Foreground="#8FB4D6"/><ProgressBar Name="WorkerProgress2"/>
      <TextBlock Name="WorkerLabel3" Text="Worker 3: idle" Foreground="#8FB4D6"/><ProgressBar Name="WorkerProgress3"/>
      <TextBlock Name="WorkerLabel4" Text="Worker 4: idle" Foreground="#8FB4D6"/><ProgressBar Name="WorkerProgress4"/>
    </StackPanel>
    <StackPanel Grid.Row="3" Orientation="Horizontal" Margin="0,4,0,18">
      <Button Name="StartButton" Content="Start backfill"/>
      <Button Name="StopButton" Content="Stop" Background="#FFC05A" BorderBrush="#FFD58A" IsEnabled="False"/>
      <Button Name="WebsiteButton" Content="Open website" Background="#7199C4" BorderBrush="#8DB3DB"/>
      <Button Name="LogsButton" Content="Open logs" Background="#7199C4" BorderBrush="#8DB3DB"/>
    </StackPanel>
    <StackPanel Grid.Row="4">
      <TextBlock Text="RECENT ACTIVITY" Foreground="#86A8C8" Margin="0,0,0,8"/>
      <TextBox Name="Activity" IsReadOnly="True" AcceptsReturn="True" TextWrapping="Wrap"
               VerticalScrollBarVisibility="Auto" Background="#050D15" Foreground="#BCD8EF"
               BorderBrush="#526274" FontFamily="Consolas" FontSize="13" Padding="10"/>
    </StackPanel>
    <TextBlock Grid.Row="5" Text="Resume is automatic. Completed metadata is skipped; failed transfers are retried up to 3 times."
               Foreground="#86A8C8" Margin="0,14,0,0"/>
  </Grid>
</Window>
'@

$Reader = New-Object Xml.XmlNodeReader $Xaml
$Window = [Windows.Markup.XamlReader]::Load($Reader)
$Xaml.SelectNodes('//*[@Name]') | ForEach-Object { Set-Variable -Name $_.Name -Value $Window.FindName($_.Name) }
$VersionLabel.Text = 'v' + $AppVersion
$WorkerLabels = @($WorkerLabel1, $WorkerLabel2, $WorkerLabel3, $WorkerLabel4)
$WorkerBars = @($WorkerProgress1, $WorkerProgress2, $WorkerProgress3, $WorkerProgress4)

$script:Runs = @()
$script:Pool = $null
$script:Cancellation = $null
$script:MessageQueue = $null
$script:InitialPending = 0
$script:Completed = 0
$script:Failed = 0

$WorkerCode = @'
param($WorkerId, $Jobs, $Messages, $Cancellation, $ApiBase, $Token)
$ErrorActionPreference = 'Stop'
function U16([byte[]]$b,[int]$o){ if($o -lt 0 -or $o+2 -gt $b.Length){throw 'Replay is truncated.'}; ([uint32]$b[$o] -shl 8) -bor [uint32]$b[$o+1] }
function U32([byte[]]$b,[int]$o){ if($o -lt 0 -or $o+4 -gt $b.Length){throw 'Replay is truncated.'}; ([uint32]$b[$o] -shl 24) -bor ([uint32]$b[$o+1] -shl 16) -bor ([uint32]$b[$o+2] -shl 8) -bor [uint32]$b[$o+3] }
function Range([int]$o,[int]$s,[int]$t,[string]$label){ if($o -lt 0 -or $s -lt 0 -or $o+$s -gt $t){throw ('Replay is truncated while reading '+$label+'.')} }
function VarU32([byte[]]$b,[ref]$o,[int]$end){
  $factors=@(78,95,32,70,0);$multipliers=@(1,78,7410,237120,16598400);[long]$value=0
  for($i=0;$i -lt $factors.Count;$i++){
    if($o.Value -ge $end){throw 'Compressed integer is truncated.'}
    $byte=[int]$b[$o.Value];$o.Value++;$last=$byte -lt (256-$factors[$i])
    $digit=if($last){$byte}else{256-$factors[$i]+255-$byte};$value+=$digit*$multipliers[$i]
    if($last){return [uint32]$value}
  }
  throw 'Invalid compressed integer.'
}
function Decode-Unit([byte[]]$b,[int]$start,[int]$length){
  $end=$start+$length
  try{
    if($length -lt 2){return $null};$p=$start;$player=$b[$p];$p++
    $structureId=VarU32 $b ([ref]$p) $end;if($p -ge $end){return $null};$action=$b[$p];$p++
    if($action -ne 0){return $null}
    $nameLength=[int](VarU32 $b ([ref]$p) $end);Range $p $nameLength $end 'unit name'
    $name=[Text.Encoding]::UTF8.GetString($b,$p,$nameLength).Trim();$p+=$nameLength
    $template=VarU32 $b ([ref]$p) $end;$encodedType=[long](VarU32 $b ([ref]$p) $end)
    $droidType=if(($encodedType%2)-eq 0){[long]($encodedType/2)}else{-[long](($encodedType+1)/2)}
    Range $p 8 $end 'unit template';$body=$b[$p];$brain=$b[$p+1];$prop=$b[$p+2];$repair=$b[$p+3]
    $ecm=$b[$p+4];$sensor=$b[$p+5];$construct=$b[$p+6];$weaponCount=[int]$b[$p+7];$p+=8
    if($weaponCount -gt 16){return $null};$weapons=@()
    for($i=0;$i -lt $weaponCount;$i++){$weapons+=,[uint32](VarU32 $b ([ref]$p) $end)}
    if($p -ne $end){return $null}
    $signature=($droidType,$body,$brain,$prop,$repair,$ecm,$sensor,$construct -join ':')+':'+($weapons -join ',')
    return [ordered]@{player=[int]$player;signature=$signature;name=$(if($name){$name}else{'Template #'+$template});bodyId=[int]$body;propulsionId=[int]$prop;weaponIds=$weapons}
  }catch{return $null}
}
function Parse-Units([byte[]]$b){
  if($b.Length -lt 16 -or [Text.Encoding]::ASCII.GetString($b,0,4) -ne 'WZrp'){throw 'Invalid replay header.'}
  $hl=[int](U32 $b 4); Range 8 $hl $b.Length 'header'; $header=([Text.Encoding]::UTF8.GetString($b,8,$hl)|ConvertFrom-Json)
  $cursor=8+$hl; if([int]$header.replayFormatVer -ge 2){Range $cursor 8 $b.Length 'embedded map header';$map=[int](U32 $b ($cursor+4));$cursor+=8;Range $cursor $map $b.Length 'embedded map';$cursor+=$map}
  $el=[int](U32 $b ($b.Length-4));$eo=$b.Length-4-$el;Range ($eo-4) ($el+8) $b.Length 'end information';if((U32 $b ($eo-4)) -ne $el){throw 'Replay end information is malformed.'};$end=$eo-4
  $result=@{}
  while($cursor -lt $end){Range $cursor 4 $end 'message header';$type=$b[$cursor+1];$len=[int](U16 $b ($cursor+2));$cursor+=4;Range $cursor $len $end 'message payload'
    if($type -eq 113){$unit=Decode-Unit $b $cursor $len;if($null -ne $unit){$pk=[string]$unit.player;$sig=[string]$unit.signature;if(!$result.ContainsKey($pk)){$result[$pk]=@{}};if(!$result[$pk].ContainsKey($sig)){$result[$pk][$sig]=[ordered]@{signature=$sig;name=$unit.name;bodyId=$unit.bodyId;propulsionId=$unit.propulsionId;weaponIds=$unit.weaponIds;count=0}};$result[$pk][$sig].count++}}
    $cursor+=$len
  }
  if($cursor -ne $end){throw 'Replay message stream does not end cleanly.'};$out=[ordered]@{};foreach($pk in @($result.Keys|Sort-Object {[int]$_})){$out[$pk]=@($result[$pk].Values|Sort-Object @{Expression='count';Descending=$true},name)};return $out
}
while(!$Cancellation.IsCancellationRequested){$job=$null;if(!$Jobs.TryDequeue([ref]$job)){break};$Messages.Enqueue([pscustomobject]@{kind='started';worker=$WorkerId;id=$job.id;name=$job.filename})
  $maxAttempts=3;$attempt=0;$lastError=$null
  while($attempt -lt $maxAttempts -and !$Cancellation.IsCancellationRequested){$attempt++
    try{$wc=New-Object Net.WebClient;$wc.Headers['User-Agent']='MaWay2000-UnitBackfill/1.0';$bytes=$wc.DownloadData([string]$job.sourceUrl);$wc.Dispose();$units=Parse-Units $bytes;$json=@{replayId=[long]$job.id;unitProduction=$units}|ConvertTo-Json -Depth 12 -Compress;$bodyBytes=(New-Object Text.UTF8Encoding($false)).GetBytes($json);$uri=$ApiBase+'?mode=submit&key='+[Uri]::EscapeDataString($Token);$response=Invoke-RestMethod -UseBasicParsing -Method Post -Uri $uri -ContentType 'application/json; charset=utf-8' -Body $bodyBytes -TimeoutSec 120;$Messages.Enqueue([pscustomobject]@{kind='completed';worker=$WorkerId;id=$job.id;name=$job.filename;designs=@($units.Values|ForEach-Object{$_}).Count});$lastError=$null;break}
    catch{$detail=[string]$_.ErrorDetails.Message;if(!$detail -and $_.Exception.Response){try{$reader=New-Object IO.StreamReader($_.Exception.Response.GetResponseStream());$detail=$reader.ReadToEnd();$reader.Dispose()}catch{}};$lastError=$_.Exception.Message;if($detail){$lastError+=' | '+$detail.Trim()};if($attempt -lt $maxAttempts -and !$Cancellation.IsCancellationRequested){$Messages.Enqueue([pscustomobject]@{kind='retrying';worker=$WorkerId;id=$job.id;name=$job.filename;attempt=($attempt+1);max=$maxAttempts;error=$lastError});Start-Sleep -Seconds ([Math]::Min(5,$attempt*2))}}
  }
  if($lastError){$Messages.Enqueue([pscustomobject]@{kind='failed';worker=$WorkerId;id=$job.id;name=$job.filename;error=$lastError})}
}
$Messages.Enqueue([pscustomobject]@{kind='stopped';worker=$WorkerId})
'@

$Timer = New-Object Windows.Threading.DispatcherTimer
$Timer.Interval = [TimeSpan]::FromMilliseconds(150)
$Timer.Add_Tick({
    if ($script:MessageQueue) {
        $message = $null
        while ($script:MessageQueue.TryDequeue([ref]$message)) {
            $index = [int]$message.worker - 1
            switch ($message.kind) {
                'started' { $WorkerLabels[$index].Text = 'Worker {0}: replay #{1} | {2}' -f $message.worker,$message.id,$message.name; $WorkerBars[$index].IsIndeterminate=$true }
                'retrying' { $WorkerLabels[$index].Text = 'Worker {0}: retry {1}/{2} | replay #{3}' -f $message.worker,$message.attempt,$message.max,$message.id; $WorkerBars[$index].IsIndeterminate=$true; Write-Activity ('Worker {0} retrying replay #{1} (attempt {2}/{3}): {4}' -f $message.worker,$message.id,$message.attempt,$message.max,$message.error) }
                'completed' { $script:Completed++; $CompletedText.Text=[string]$script:Completed; $PendingText.Text=[string][Math]::Max(0,$script:InitialPending-$script:Completed-$script:Failed); $WorkerBars[$index].IsIndeterminate=$false; Write-Activity ('Worker {0} completed replay #{1} ({2} unit designs).' -f $message.worker,$message.id,$message.designs) }
                'failed' { $script:Failed++; $FailedText.Text=[string]$script:Failed; $PendingText.Text=[string][Math]::Max(0,$script:InitialPending-$script:Completed-$script:Failed); $WorkerBars[$index].IsIndeterminate=$false; Write-Activity ('Worker {0} failed replay #{1}: {2}' -f $message.worker,$message.id,$message.error) }
                'stopped' { $WorkerLabels[$index].Text = 'Worker {0}: stopped' -f $message.worker; $WorkerBars[$index].IsIndeterminate=$false }
            }
        }
    }
    if ($script:Runs.Count -gt 0 -and @($script:Runs | Where-Object { -not $_.Handle.IsCompleted }).Count -eq 0) {
        foreach ($run in $script:Runs) { try { $run.PowerShell.EndInvoke($run.Handle) } catch {}; $run.PowerShell.Dispose() }
        if ($script:Pool) { $script:Pool.Close(); $script:Pool.Dispose() }
        $script:Runs=@();$script:Pool=$null;$StartButton.IsEnabled=$true;$StopButton.IsEnabled=$false;$WorkerCount.IsEnabled=$true
        $StatusText.Text = if($script:Failed -gt 0){'Completed with errors'}else{'Backfill complete'}
        Write-Activity ('Backfill stopped. Completed: {0}; failed: {1}.' -f $script:Completed,$script:Failed)
    }
})
$Timer.Start()

$StartButton.Add_Click({
    try {
        $token=Read-SecretSettings;$StatusText.Text='Loading jobs';$Window.Cursor=[Windows.Input.Cursors]::Wait
        $uri=$ApiBase+'?mode=jobs&limit=5000&key='+[Uri]::EscapeDataString($token)
        $response=Invoke-RestMethod -UseBasicParsing -Uri $uri -TimeoutSec 60
        $jobs=@($response.jobs);$script:InitialPending=[int]$response.pending;$script:Completed=0;$script:Failed=0
        $PendingText.Text=[string]$script:InitialPending;$CompletedText.Text='0';$FailedText.Text='0'
        if($jobs.Count -eq 0){$StatusText.Text='Nothing pending';Write-Activity 'No replay records require unit backfill.';return}
        $queue=[Collections.Concurrent.ConcurrentQueue[object]]::new();foreach($job in $jobs){$queue.Enqueue($job)}
        $script:MessageQueue=[Collections.Concurrent.ConcurrentQueue[object]]::new();$script:Cancellation=[Threading.CancellationTokenSource]::new()
        $count=[int]$WorkerCount.SelectedItem.Content;$script:Pool=[RunspaceFactory]::CreateRunspacePool(1,$count);$script:Pool.Open();$script:Runs=@()
        for($i=1;$i -le 4;$i++){$WorkerLabels[$i-1].Visibility=if($i -le $count){'Visible'}else{'Collapsed'};$WorkerBars[$i-1].Visibility=$WorkerLabels[$i-1].Visibility}
        for($i=1;$i -le $count;$i++){$ps=[PowerShell]::Create();$ps.RunspacePool=$script:Pool;$null=$ps.AddScript($WorkerCode).AddArgument($i).AddArgument($queue).AddArgument($script:MessageQueue).AddArgument($script:Cancellation.Token).AddArgument($ApiBase).AddArgument($token);$script:Runs+=,[pscustomobject]@{PowerShell=$ps;Handle=$ps.BeginInvoke()}}
        $StatusText.Text='Processing';$StartButton.IsEnabled=$false;$StopButton.IsEnabled=$true;$WorkerCount.IsEnabled=$false;Write-Activity ('Started {0} workers for {1} pending replay records.' -f $count,$script:InitialPending)
    } catch { $StatusText.Text='Start failed';Write-Activity ('Unable to start: '+$_.Exception.Message) } finally { $Window.Cursor=$null }
})
$StopButton.Add_Click({ if($script:Cancellation){$script:Cancellation.Cancel();$StatusText.Text='Stopping';Write-Activity 'Stop requested; active downloads will finish first.'} })
$WebsiteButton.Add_Click({ Start-Process 'https://maway2000.github.io/boha/' })
$LogsButton.Add_Click({ if(!(Test-Path $LogPath)){New-Item -ItemType File -Path $LogPath|Out-Null};Start-Process notepad.exe -ArgumentList ('"'+$LogPath+'"') })
$Window.Add_Closing({ if($script:Cancellation){$script:Cancellation.Cancel()} })
Write-Activity ('Unit Backfill Analyzer v'+$AppVersion+' ready.')
$null=$Window.ShowDialog()



