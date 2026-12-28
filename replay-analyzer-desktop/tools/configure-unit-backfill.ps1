param()
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security
$dataRoot = Join-Path $env:LOCALAPPDATA 'BohaUnitBackfill'
$secret = Read-Host 'Your own backfill worker token' -AsSecureString
$pointer = [IntPtr]::Zero
$bytes = $null
try {
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
    $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    if ([string]::IsNullOrWhiteSpace($plain)) { throw 'A token is required.' }
    $bytes = [Text.Encoding]::UTF8.GetBytes($plain)
    $protected = [Security.Cryptography.ProtectedData]::Protect(
        $bytes, $null, [Security.Cryptography.DataProtectionScope]::CurrentUser
    )
    [void] [IO.Directory]::CreateDirectory($dataRoot)
    $json = @{ protectedToken = [Convert]::ToBase64String($protected) } | ConvertTo-Json
    [IO.File]::WriteAllText((Join-Path $dataRoot 'settings.json'), $json, (New-Object Text.UTF8Encoding($false)))
    Write-Output 'Saved local backfill settings for the current Windows user.'
} finally {
    if ($null -ne $bytes) { [Array]::Clear($bytes, 0, $bytes.Length) }
    $plain = $null
    if ($pointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
    if ($null -ne $secret) { $secret.Dispose() }
}
