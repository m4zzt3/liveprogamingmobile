$devs = Get-PnpDevice -PresentOnly -ErrorAction SilentlyContinue | Where-Object { $_.InstanceId -match 'VID_12D1' }
$found = $false

foreach ($d in $devs) {
    $svc = ($d | Get-PnpDeviceProperty -KeyName DEVPKEY_Device_Service -ErrorAction SilentlyContinue).Data
    $inf = ($d | Get-PnpDeviceProperty -KeyName DEVPKEY_Device_DriverInfPath -ErrorAction SilentlyContinue).Data
    if ($svc -match 'WinUSB' -and $inf -match '^oem\d+\.inf$') {
        $found = $true
        Write-Host "Menghapus driver bermasalah: $inf ($($d.FriendlyName))..." -ForegroundColor Yellow
        pnputil /delete-driver $inf /uninstall /force
    }
}

if (-not $found) {
    Write-Host "Tidak ditemukan driver WinUSB yang menimpa USB-Audio (kemungkinan sudah normal)." -ForegroundColor Green
}

Write-Host ""
Write-Host "Memindai ulang perangkat USB..." -ForegroundColor Cyan
pnputil /scan-devices | Out-Null
Start-Sleep -Seconds 2

Write-Host ""
Write-Host "Perangkat Audio Aktif Sekarang:" -ForegroundColor Green
Get-PnpDevice -PresentOnly -Class AudioEndpoint -ErrorAction SilentlyContinue | Select-Object Status, FriendlyName | Format-Table -AutoSize
