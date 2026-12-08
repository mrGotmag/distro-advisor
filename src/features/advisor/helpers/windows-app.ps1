$ErrorActionPreference = 'Stop'
$DistroName = '__DISTRO__'
$IsoUrl = '__ISO_URL__'
$PageUrl = '__PAGE_URL__'
$FileName = '__FILE__'
$Work = Join-Path $env:USERPROFILE 'distro-advisor-install'
New-Item -ItemType Directory -Force -Path $Work | Out-Null

$me = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
if (-not $me.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Start-Process powershell.exe -Verb RunAs -WindowStyle Hidden -ArgumentList "-STA -NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`""
  exit
}

Add-Type -AssemblyName PresentationFramework
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Net.Http

[xml]$xaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="Запись дистрибутива" Height="740" Width="560"
        WindowStartupLocation="CenterScreen" ResizeMode="CanMinimize"
        Background="#05070A" Foreground="#E6EDF5" FontFamily="Segoe UI">
  <ScrollViewer VerticalScrollBarVisibility="Auto">
    <StackPanel Margin="22">
      <TextBlock Text="DISTRO ADVISOR" Foreground="#00E5A0" FontSize="12" FontFamily="Consolas"/>
      <TextBlock x:Name="Headline" Text="Образ" FontSize="26" FontWeight="SemiBold" Margin="0,6,0,4"/>
      <TextBlock x:Name="Lead" TextWrapping="Wrap" Foreground="#8B98A8" Margin="0,0,0,16"/>
      <Border Background="#12171E" CornerRadius="14" Padding="16" Margin="0,0,0,12">
        <StackPanel>
          <TextBlock Text="1  Образ" FontWeight="SemiBold"/>
          <TextBlock x:Name="DlStatus" Text="Образ ещё не скачан." Foreground="#8B98A8" TextWrapping="Wrap" Margin="0,6,0,10"/>
          <ProgressBar x:Name="DlProgress" Height="8" Minimum="0" Maximum="100" Background="#1C2430" Foreground="#00E5A0" BorderThickness="0"/>
          <Button x:Name="DownloadBtn" Content="Скачать образ" Height="38" Margin="0,12,0,0" Background="#00E5A0" Foreground="#04140E" FontWeight="SemiBold" BorderThickness="0" Cursor="Hand"/>
        </StackPanel>
      </Border>
      <Border Background="#12171E" CornerRadius="14" Padding="16" Margin="0,0,0,12">
        <StackPanel>
          <TextBlock Text="2  Флешка" FontWeight="SemiBold"/>
          <TextBlock Text="В списке только съёмные USB. Системный диск сюда не попадает." Foreground="#8B98A8" TextWrapping="Wrap" Margin="0,6,0,8"/>
          <ListBox x:Name="UsbList" Height="120" Background="#0C1117" Foreground="#E6EDF5" BorderBrush="#243041">
            <ListBox.ItemContainerStyle>
              <Style TargetType="ListBoxItem">
                <Setter Property="Padding" Value="8,6"/>
                <Setter Property="Foreground" Value="#E6EDF5"/>
                <Style.Triggers>
                  <Trigger Property="IsSelected" Value="True">
                    <Setter Property="Background" Value="#00E5A0"/>
                    <Setter Property="Foreground" Value="#04140E"/>
                  </Trigger>
                </Style.Triggers>
              </Style>
            </ListBox.ItemContainerStyle>
          </ListBox>
          <StackPanel Orientation="Horizontal" Margin="0,10,0,0">
            <Button x:Name="RefreshBtn" Content="Обновить" Height="36" Width="120" Margin="0,0,8,0" Background="#1C2430" Foreground="#E6EDF5" BorderThickness="0"/>
            <Button x:Name="WriteBtn" Content="Записать на флешку" Height="36" Background="#00E5A0" Foreground="#04140E" FontWeight="SemiBold" BorderThickness="0" IsEnabled="False"/>
          </StackPanel>
          <TextBlock x:Name="WriteStatus" Text="" Foreground="#8B98A8" TextWrapping="Wrap" Margin="0,8,0,0"/>
          <ProgressBar x:Name="WriteProgress" Height="8" Margin="0,8,0,0" Background="#1C2430" Foreground="#00E5A0" BorderThickness="0"/>
        </StackPanel>
      </Border>
      <Border Background="#12171E" CornerRadius="14" Padding="16">
        <StackPanel>
          <TextBlock Text="3  Личные файлы" FontWeight="SemiBold"/>
          <TextBlock Text="Копия на другой раздел. Оригиналы не удаляются, пока вы сами не нажмёте кнопку внизу." Foreground="#8B98A8" TextWrapping="Wrap" Margin="0,6,0,8"/>
          <ComboBox x:Name="DestList" Height="32" Margin="0,0,0,8"/>
          <CheckBox x:Name="OptDocs" Content="Документы" Margin="0,2"/>
          <CheckBox x:Name="OptPics" Content="Изображения" Margin="0,2"/>
          <CheckBox x:Name="OptVideo" Content="Видео" Margin="0,2"/>
          <CheckBox x:Name="OptMusic" Content="Музыка" Margin="0,2"/>
          <CheckBox x:Name="OptDesk" Content="Рабочий стол" Margin="0,2"/>
          <DockPanel Margin="0,8,0,0">
            <Button x:Name="BrowseBtn" Content="Папка" Width="90" Height="32" DockPanel.Dock="Right" Margin="8,0,0,0" Background="#1C2430" Foreground="#E6EDF5" BorderThickness="0"/>
            <TextBox x:Name="ExtraPath" Height="32" Background="#0C1117" Foreground="#E6EDF5" BorderBrush="#243041" VerticalContentAlignment="Center"/>
          </DockPanel>
          <TextBox x:Name="ExtBox" Height="32" Margin="0,8,0,0" Background="#0C1117" Foreground="#E6EDF5" BorderBrush="#243041" VerticalContentAlignment="Center"/>
          <TextBlock Text="Необязательно: расширения через пробел, например jpg png pdf" Foreground="#8B98A8" FontSize="12" Margin="0,4,0,0"/>
          <Button x:Name="CopyBtn" Content="Скопировать выбранное" Height="38" Margin="0,12,0,0" Background="#00E5A0" Foreground="#04140E" FontWeight="SemiBold" BorderThickness="0"/>
          <Button x:Name="DeleteBtn" Content="Удалить оригиналы" Height="36" Margin="0,8,0,0" Background="#3A1C24" Foreground="#FF8B9A" BorderThickness="0" IsEnabled="False"/>
          <TextBlock x:Name="CopyStatus" Text="" Foreground="#8B98A8" TextWrapping="Wrap" Margin="0,8,0,0"/>
        </StackPanel>
      </Border>
    </StackPanel>
  </ScrollViewer>
</Window>
'@

$reader = New-Object System.Xml.XmlNodeReader $xaml
$window = [Windows.Markup.XamlReader]::Load($reader)
function Find([string]$name) { $window.FindName($name) }
$headline = Find 'Headline'
$lead = Find 'Lead'
$dlStatus = Find 'DlStatus'
$dlProgress = Find 'DlProgress'
$downloadBtn = Find 'DownloadBtn'
$usbList = Find 'UsbList'
$refreshBtn = Find 'RefreshBtn'
$writeBtn = Find 'WriteBtn'
$writeStatus = Find 'WriteStatus'
$writeProgress = Find 'WriteProgress'
$destList = Find 'DestList'
$browseBtn = Find 'BrowseBtn'
$extraPath = Find 'ExtraPath'
$extBox = Find 'ExtBox'
$copyBtn = Find 'CopyBtn'
$deleteBtn = Find 'DeleteBtn'
$copyStatus = Find 'CopyStatus'
$optDocs = Find 'OptDocs'
$optPics = Find 'OptPics'
$optVideo = Find 'OptVideo'
$optMusic = Find 'OptMusic'
$optDesk = Find 'OptDesk'

$headline.Text = $DistroName
$lead.Text = 'Окно само скачает образ, запишет его на выбранную флешку и, если нужно, унесёт файлы на другой диск. Ручной гид на сайте никуда не делся.'
$extBox.ToolTip = 'jpg png pdf'
$script:isoPath = $null
$script:lastCopy = $null

function Get-UsbDisks {
  $system = $env:SystemDrive.TrimEnd(':')
  $systemDisk = (Get-Partition -ErrorAction SilentlyContinue | Where-Object { $_.DriveLetter -eq $system }).DiskNumber
  @(Get-Disk | Where-Object {
    $_.BusType -eq 'USB' -and -not $_.IsBoot -and -not $_.IsSystem -and $_.Number -ne $systemDisk -and $_.Size -gt 4GB
  })
}

function Refresh-Usb {
  $usbList.Items.Clear()
  $disks = Get-UsbDisks
  foreach ($disk in $disks) {
    $item = New-Object System.Windows.Controls.ListBoxItem
    $item.Content = ('{0}   {1:N1} ГБ' -f $disk.FriendlyName, ($disk.Size / 1GB))
    $item.Tag = $disk.Number
    [void]$usbList.Items.Add($item)
  }
  if ($usbList.Items.Count -eq 0) {
    $item = New-Object System.Windows.Controls.ListBoxItem
    $item.Content = 'Флешка не найдена. Вставьте её и нажмите «Обновить».'
    $item.IsEnabled = $false
    [void]$usbList.Items.Add($item)
  }
  $writeBtn.IsEnabled = $false
}

function Refresh-Destinations {
  $destList.Items.Clear()
  $volumes = @(Get-Volume | Where-Object { $_.DriveLetter -and $_.DriveType -eq 'Fixed' -and ($_.DriveLetter.ToString() + ':') -ne $env:SystemDrive })
  foreach ($volume in $volumes) {
    $label = $volume.FileSystemLabel
    if (-not $label) { $label = 'Раздел' }
    [void]$destList.Items.Add(('{0}:  {1}  ·  свободно {2:N0} ГБ' -f $volume.DriveLetter, $label, ($volume.SizeRemaining / 1GB)))
  }
  if ($destList.Items.Count -gt 0) { $destList.SelectedIndex = 0 }
  else { [void]$destList.Items.Add('Нет другого раздела') }
}

function Start-Worker($work, $argument, $onProgress, $onDone) {
  $worker = New-Object System.ComponentModel.BackgroundWorker
  $worker.WorkerReportsProgress = $true
  $worker.add_DoWork($work)
  $worker.add_ProgressChanged({ param($sender, $e) & $onProgress $e })
  $worker.add_RunWorkerCompleted({ param($sender, $e) & $onDone $e })
  $worker.RunWorkerAsync($argument)
}

if (-not ('RawDiskWriter' -as [type])) {
  Add-Type -TypeDefinition @"
using System;
using System.IO;
using System.Runtime.InteropServices;
public class RawDiskWriter {
  [DllImport("kernel32", SetLastError=true, CharSet=CharSet.Unicode)]
  static extern IntPtr CreateFile(string name, uint access, uint share, IntPtr sec, uint disp, uint flags, IntPtr template);
  public static FileStream Open(string path) {
    IntPtr handle = CreateFile(path, 0xC0000000, 3, IntPtr.Zero, 3, 0, IntPtr.Zero);
    if (handle == new IntPtr(-1)) throw new IOException("open failed " + Marshal.GetLastWin32Error());
    return new FileStream(handle, FileAccess.ReadWrite, 4 * 1024 * 1024, true);
  }
}
"@
}

$downloadBtn.Add_Click({
  $downloadBtn.IsEnabled = $false
  $dlProgress.IsIndeterminate = $true
  $dlStatus.Text = 'Скачиваю образ…'
  $dest = Join-Path $Work $FileName
  Start-Worker {
    param($sender, $e)
    $dest = $e.Argument.Dest
    $url = $e.Argument.Url
    if ((Test-Path $dest) -and ((Get-Item $dest).Length -gt 200MB)) { $e.Result = $dest; return }
    if (-not $url) { $e.Result = ''; return }
    $client = [System.Net.Http.HttpClient]::new()
    $client.Timeout = [TimeSpan]::FromHours(6)
    $resp = $client.GetAsync($url, [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead).GetAwaiter().GetResult()
    $resp.EnsureSuccessStatusCode() | Out-Null
    $total = [int64]$resp.Content.Headers.ContentLength
    $inputStream = $resp.Content.ReadAsStreamAsync().GetAwaiter().GetResult()
    $output = [System.IO.File]::Create($dest)
    try {
      $buffer = New-Object byte[] 1048576
      $done = [int64]0
      while (($read = $inputStream.Read($buffer, 0, $buffer.Length)) -gt 0) {
        $output.Write($buffer, 0, $read)
        $done += $read
        $pct = 0
        if ($total -gt 0) { $pct = [int](100 * $done / $total) }
        $sender.ReportProgress($pct)
      }
    } finally {
      $output.Dispose()
      $inputStream.Dispose()
      $client.Dispose()
    }
    if ((Get-Item $dest).Length -lt 200MB) { throw 'Файл скачался не полностью.' }
    $e.Result = $dest
  } @{ Dest = $dest; Url = $IsoUrl } {
    param($e)
    $dlProgress.IsIndeterminate = $false
    $dlProgress.Value = $e.ProgressPercentage
  } {
    param($e)
    $downloadBtn.IsEnabled = $true
    $dlProgress.IsIndeterminate = $false
    if ($e.Error -or -not $e.Result) {
      $dlStatus.Text = 'Автозагрузка не вышла. Выберите уже скачанный ISO.'
      Start-Process $PageUrl
      $dialog = New-Object System.Windows.Forms.OpenFileDialog
      $dialog.Filter = 'Образ (*.iso)|*.iso'
      $dialog.InitialDirectory = $Work
      if ($dialog.ShowDialog() -eq 'OK') {
        $script:isoPath = $dialog.FileName
        $dlStatus.Text = $script:isoPath
        $dlProgress.Value = 100
      }
      return
    }
    $script:isoPath = $e.Result
    $dlStatus.Text = $script:isoPath
    $dlProgress.Value = 100
  }
})

$refreshBtn.Add_Click({ Refresh-Usb })
$usbList.Add_SelectionChanged({
  $selected = $usbList.SelectedItem
  $writeBtn.IsEnabled = ($selected -and $selected.Tag -ne $null)
})

$writeBtn.Add_Click({
  if (-not $script:isoPath) { $writeStatus.Text = 'Сначала скачайте образ.'; return }
  $selected = $usbList.SelectedItem
  if (-not $selected -or $null -eq $selected.Tag) { return }
  $disk = Get-Disk -Number $selected.Tag
  if ($disk.BusType -ne 'USB' -or $disk.IsBoot -or $disk.IsSystem) { $writeStatus.Text = 'Это не съёмная флешка.'; return }
  $ask = New-Object System.Windows.Window
  $ask.Title = 'Подтверждение'
  $ask.Width = 420
  $ask.Height = 240
  $ask.WindowStartupLocation = 'CenterOwner'
  $ask.Owner = $window
  $ask.Background = '#05070A'
  $ask.Foreground = '#E6EDF5'
  $panel = New-Object System.Windows.Controls.StackPanel
  $panel.Margin = '20'
  $title = New-Object System.Windows.Controls.TextBlock
  $title.Text = 'Флешка будет полностью стёрта'
  $title.FontSize = 18
  $title.FontWeight = 'SemiBold'
  $info = New-Object System.Windows.Controls.TextBlock
  $info.Text = ('{0}, {1:N1} ГБ. Внутренний диск не выбран.' -f $disk.FriendlyName, ($disk.Size / 1GB))
  $info.TextWrapping = 'Wrap'
  $info.Margin = '0,8,0,12'
  $info.Foreground = '#8B98A8'
  $check = New-Object System.Windows.Controls.CheckBox
  $check.Content = 'Я понимаю, что все файлы на этой флешке удалятся'
  $go = New-Object System.Windows.Controls.Button
  $go.Content = 'Записать'
  $go.Height = 36
  $go.Margin = '0,16,0,0'
  $go.IsEnabled = $false
  $go.Background = '#00E5A0'
  $go.Foreground = '#04140E'
  $go.BorderThickness = '0'
  $check.Add_Checked({ $go.IsEnabled = $true })
  $check.Add_Unchecked({ $go.IsEnabled = $false })
  $go.Add_Click({ $ask.DialogResult = $true; $ask.Close() })
  $panel.Children.Add($title)
  $panel.Children.Add($info)
  $panel.Children.Add($check)
  $panel.Children.Add($go)
  $ask.Content = $panel
  if (-not $ask.ShowDialog()) { return }
  $writeBtn.IsEnabled = $false
  $writeStatus.Text = 'Записываю образ. Флешку не вынимайте.'
  $number = $disk.Number
  $iso = $script:isoPath
  Start-Worker {
    param($sender, $e)
    $number = $e.Argument.Number
    $iso = $e.Argument.Iso
    Get-Partition -DiskNumber $number -ErrorAction SilentlyContinue | ForEach-Object {
      if ($_.DriveLetter) { & mountvol ($_.DriveLetter.ToString() + ':\') /p | Out-Null }
    }
    $inputStream = [System.IO.File]::OpenRead($iso)
    $output = [RawDiskWriter]::Open(('\\.\PhysicalDrive' + $number))
    try {
      $buffer = New-Object byte[] (4MB)
      $done = [int64]0
      $total = $inputStream.Length
      while (($read = $inputStream.Read($buffer, 0, $buffer.Length)) -gt 0) {
        $write = $read
        if ($write % 512 -ne 0) {
          $write = [int]([Math]::Ceiling($write / 512.0) * 512)
          for ($i = $read; $i -lt $write; $i++) { $buffer[$i] = 0 }
        }
        $output.Write($buffer, 0, $write)
        $done += $read
        $sender.ReportProgress([int](100 * $done / $total))
      }
      $output.Flush()
    } finally {
      $output.Dispose()
      $inputStream.Dispose()
    }
  } @{ Number = $number; Iso = $iso } {
    param($e)
    $writeProgress.Value = $e.ProgressPercentage
  } {
    param($e)
    $writeBtn.IsEnabled = $true
    if ($e.Error) { $writeStatus.Text = $e.Error.Message; return }
    $writeStatus.Text = 'Готово. Можно загружаться с этой флешки.'
    $writeProgress.Value = 100
  }
})

$browseBtn.Add_Click({
  $dialog = New-Object System.Windows.Forms.FolderBrowserDialog
  $dialog.Description = 'Папка, которую нужно сохранить'
  if ($dialog.ShowDialog() -eq 'OK') { $extraPath.Text = $dialog.SelectedPath }
})

$copyBtn.Add_Click({
  if ($destList.SelectedItem -notmatch '^([A-Z]):') { $copyStatus.Text = 'Выберите другой раздел.'; return }
  $letter = $Matches[1]
  $jobs = @()
  $map = @{
    docs = [Environment]::GetFolderPath('MyDocuments')
    pics = [Environment]::GetFolderPath('MyPictures')
    video = [Environment]::GetFolderPath('MyVideos')
    music = [Environment]::GetFolderPath('MyMusic')
    desk = [Environment]::GetFolderPath('Desktop')
  }
  if ($optDocs.IsChecked) { $jobs += $map.docs }
  if ($optPics.IsChecked) { $jobs += $map.pics }
  if ($optVideo.IsChecked) { $jobs += $map.video }
  if ($optMusic.IsChecked) { $jobs += $map.music }
  if ($optDesk.IsChecked) { $jobs += $map.desk }
  if ($extraPath.Text -and (Test-Path $extraPath.Text)) { $jobs += $extraPath.Text }
  $filter = @($extBox.Text -split '\s+' | Where-Object { $_ } | ForEach-Object { '*.' + $_.TrimStart('.') })
  if ($jobs.Count -eq 0 -and $filter.Count -gt 0) { $jobs = @($map.docs, $map.pics, $map.desk) }
  $jobs = @($jobs | Where-Object { $_ -and (Test-Path $_) })
  if ($jobs.Count -eq 0) { $copyStatus.Text = 'Отметьте, что копировать.'; return }
  $copyBtn.IsEnabled = $false
  $copyStatus.Text = 'Копирую…'
  $root = Join-Path ($letter + ':\') ('linux-move\' + (Get-Date -Format 'yyyyMMdd-HHmm'))
  Start-Worker {
    param($sender, $e)
    $jobs = @($e.Argument.Jobs)
    $filter = @($e.Argument.Filter)
    $root = $e.Argument.Root
    New-Item -ItemType Directory -Force -Path $root | Out-Null
    $doneJobs = @()
    foreach ($src in $jobs) {
      $name = Split-Path $src -Leaf
      $target = Join-Path $root $name
      New-Item -ItemType Directory -Force -Path $target | Out-Null
      $robo = @($src, $target, '/E', '/COPY:DAT', '/XJ', '/R:1', '/W:1', '/NFL', '/NDL', '/NP')
      if ($filter.Count -gt 0 -and $filter[0]) { $robo += '/IF:'; $robo += $filter }
      & robocopy @robo | Out-Null
      if ($LASTEXITCODE -ge 8) { throw "Не удалось скопировать $name" }
      & robocopy $src $target /E /XJ /L /NFL /NDL /NP /NJH | Out-Null
      if ($LASTEXITCODE -ge 8) { throw "Проверка $name не сошлась" }
      $doneJobs += $src
    }
    $e.Result = @{ root = $root; jobs = $doneJobs }
  } @{ Jobs = $jobs; Filter = $filter; Root = $root } { param($e) } {
    param($e)
    $copyBtn.IsEnabled = $true
    if ($e.Error) { $copyStatus.Text = $e.Error.Message; return }
    $script:lastCopy = $e.Result
    $deleteBtn.IsEnabled = $true
    $copyStatus.Text = 'Скопировано в ' + $e.Result.root
  }
})

$deleteBtn.Add_Click({
  if (-not $script:lastCopy) { return }
  $answer = [System.Windows.MessageBox]::Show('Удалить оригиналы, у которых копия совпала по размеру?', 'Удаление', 'YesNo', 'Warning')
  if ($answer -ne 'Yes') { return }
  $payload = $script:lastCopy
  $deleteBtn.IsEnabled = $false
  Start-Worker {
    param($sender, $e)
    $payload = $e.Argument
    foreach ($src in @($payload.jobs)) {
      $name = Split-Path $src -Leaf
      $target = Join-Path $payload.root $name
      Get-ChildItem $src -Recurse -File -ErrorAction SilentlyContinue | ForEach-Object {
        $rel = $_.FullName.Substring($src.Length).TrimStart('\')
        $copy = Join-Path $target $rel
        if ((Test-Path $copy) -and ((Get-Item $copy).Length -eq $_.Length)) { Remove-Item -LiteralPath $_.FullName -Force }
      }
    }
  } $payload { param($e) } {
    param($e)
    $copyStatus.Text = if ($e.Error) { $e.Error.Message } else { 'Оригиналы с проверенной копией удалены.' }
  }
})

Refresh-Usb
Refresh-Destinations
$window.ShowDialog() | Out-Null
