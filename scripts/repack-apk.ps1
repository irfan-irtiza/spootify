$ErrorActionPreference = "Stop"

$sdkTools = "C:\Users\pc\AppData\Local\Android\Sdk\build-tools\34.0.0"
$zipalign = Join-Path $sdkTools "zipalign.exe"
$apksigner = Join-Path $sdkTools "apksigner.bat"
$keystore = (Resolve-Path "spootify-release.keystore").Path
$baseApk = if (Test-Path "scratch\Spootify-signed.apk") {
    (Resolve-Path "scratch\Spootify-signed.apk").Path
} else {
    (Resolve-Path "public\spootify.apk").Path
}

$workDir = Join-Path $env:TEMP "spootify_work_$([System.IO.Path]::GetRandomFileName())"
$extractDir = Join-Path $workDir "extracted"
$unalignedApk = Join-Path $workDir "unaligned.apk"
$alignedApk = Join-Path $workDir "aligned.apk"

New-Item -ItemType Directory -Path $extractDir -Force | Out-Null
Write-Host "Repack working directory: $workDir"

try {
    # 1. Unpack APK skipping old META-INF signatures (normalize '/' and '\' cleanly)
    Write-Host "Unpacking APK..."
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [System.IO.Compression.ZipFile]::OpenRead($baseApk)
    foreach ($entry in $zip.Entries) {
        $normName = $entry.FullName.Replace('\', '/')
        if ($normName.StartsWith("META-INF/") -or $normName.EndsWith("/")) {
            continue
        }
        $targetPath = Join-Path $extractDir ($normName.Replace('/', '\'))
        $targetDir = [System.IO.Path]::GetDirectoryName($targetPath)
        if (-not (Test-Path $targetDir)) {
            New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
        }
        [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $targetPath, $true)
    }
    $zip.Dispose()

    # 2. Clean old web assets and copy fresh dist (strictly excluding any APK or bin downloads)
    $publicDir = Join-Path $extractDir "assets\public"
    if (Test-Path $publicDir) {
        Remove-Item -Path $publicDir -Recurse -Force
    }
    New-Item -ItemType Directory -Path $publicDir -Force | Out-Null

    Get-ChildItem -Path "dist" | Where-Object {
        $_.Name -notlike "*.apk" -and
        $_.Name -notlike "*.bin" -and
        $_.Name -ne "downloads"
    } | ForEach-Object {
        Copy-Item -Path $_.FullName -Destination $publicDir -Recurse -Force
    }

    # Remove any stray nested APKs or binary files anywhere in extracted assets
    Get-ChildItem -Path $extractDir -Recurse -Include "*.apk", "*.bin" | Remove-Item -Force

    # Ensure capacitor.config.json has NO remote server URL, SplashScreen auto-hides, and CapacitorHttp is disabled
    $capConfig = Join-Path $extractDir "assets\capacitor.config.json"
    if (Test-Path $capConfig) {
        $json = Get-Content $capConfig -Raw | ConvertFrom-Json
        if ($json.server) {
            $json.PSObject.Properties.Remove('server')
        }
        if (-not $json.plugins) {
            $json | Add-Member -MemberType NoteProperty -Name "plugins" -Value ([PSCustomObject]@{})
        }
        if (-not $json.plugins.CapacitorHttp) {
            $json.plugins | Add-Member -MemberType NoteProperty -Name "CapacitorHttp" -Value ([PSCustomObject]@{ enabled = $false })
        } else {
            $json.plugins.CapacitorHttp.enabled = $false
        }
        if ($json.plugins.SplashScreen) {
            $json.plugins.SplashScreen.launchAutoHide = $true
            $json.plugins.SplashScreen.launchShowDuration = 500
        }
        $json | ConvertTo-Json -Depth 5 | Set-Content $capConfig -Encoding utf8
    }

    # 2a. Rebuild native Java classes (classes8.dex) & Spotify vector drawables
    Write-Host "Building native Android DEX & vector drawables overlay..."
    & (Join-Path $PSScriptRoot "build-native-apk-overlay.ps1") -ExtractDir $extractDir
    if ($LASTEXITCODE -ne 0) {
        throw "build-native-apk-overlay.ps1 failed"
    }

    # 2b. Patch compiled DEX OAuth Client ID to match firebase-applet-config.json (spootify-v2)
    Write-Host "Patching APK DEX OAuth Client ID..."
    node scripts/patch-apk-oauth.mjs $extractDir
    if ($LASTEXITCODE -ne 0) {
        throw "patch-apk-oauth.mjs failed"
    }

    # 3. Pack into unaligned zip using Node pack-apk-zip.mjs (guarantees POSIX '/' paths & method 0 STORED resources.arsc!)
    Write-Host "Creating Android 11-16 compliant unaligned APK zip..."
    node scripts/pack-apk-zip.mjs $extractDir $unalignedApk
    if ($LASTEXITCODE -ne 0) {
        throw "pack-apk-zip.mjs failed"
    }

    # 4. Align with zipalign 4 (including 4096-byte page alignment for .so libs)
    Write-Host "Running zipalign..."
    & $zipalign -v -p 4 $unalignedApk $alignedApk | Out-Null

    # 5. Sign with apksigner (enforcing V1, V2, and V3 signature schemes from Android 5.0+)
    Write-Host "Signing APK with apksigner..."
    $ksPass = $env:SPOOTIFY_KEYSTORE_PASS
    if (-not $ksPass) { throw "Missing SPOOTIFY_KEYSTORE_PASS environment variable" }
    $outApk = (Resolve-Path "public\spootify.apk").Path
    & $apksigner sign --min-sdk-version 21 --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --ks $keystore --ks-key-alias spootify --ks-pass "pass:$ksPass" --key-pass "pass:$ksPass" --out $outApk $alignedApk

    # 6. Verify signature
    Write-Host "Verifying APK..."
    & $apksigner verify --verbose --min-sdk-version 21 $outApk

    # 7. Copy to all target download paths (both public/downloads and dist/downloads so future builds stay in sync)
    New-Item -ItemType Directory -Path "public\downloads", "dist\downloads" -Force | Out-Null
    Copy-Item "public\spootify.apk" "public\downloads\spootify-android.bin" -Force
    Copy-Item "public\spootify.apk" "public\downloads\Spootify.apk" -Force
    Copy-Item "public\spootify.apk" "dist\downloads\spootify-android.bin" -Force
    Copy-Item "public\spootify.apk" "dist\downloads\Spootify.apk" -Force

    # Post-copy integrity verification on dist\downloads\spootify-android.bin
    $distBinPath = "dist\downloads\spootify-android.bin"
    $apkFile = Get-Item "public\spootify.apk"
    $distBinItem = Get-Item $distBinPath
    if ($distBinItem.Length -ne $apkFile.Length) {
        throw "Post-copy size mismatch: $distBinPath ($($distBinItem.Length)) != public\spootify.apk ($($apkFile.Length))"
    }

    & $zipalign -c -p 4 $distBinPath | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "Post-copy zipalign check failed on $distBinPath"
    }

    & $apksigner verify --min-sdk-version 21 $distBinPath | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "Post-copy apksigner verify failed on $distBinPath"
    }

    $aapt2 = Join-Path $sdkTools "aapt2.exe"
    $badgingOut = (& $aapt2 dump badging $distBinPath 2>&1) -join "`n"
    if ($LASTEXITCODE -ne 0) {
        throw "Post-copy aapt2 dump badging failed on $distBinPath"
    }
    if ($badgingOut -match "no such path exists") {
        throw "Post-copy aapt2 detected invalid zip entry paths ('no such path exists') in $distBinPath"
    }

    # 8. Get final file size
    $sizeBytes = $apkFile.Length
    $sizeFormatted = "{0:N1} MB" -f ($sizeBytes / 1MB)
    Write-Host "APK Built successfully: $sizeBytes bytes ($sizeFormatted)"

    # 9. Update version JSONs with exact size
    $versionData = Get-Content "public\version.json" -Raw | ConvertFrom-Json
    $versionData.fileSizeBytes = $sizeBytes
    $versionData.formattedSize = $sizeFormatted
    $versionJsonContent = $versionData | ConvertTo-Json -Depth 5
    Set-Content "public\version.json" -Value $versionJsonContent -Encoding utf8
    Set-Content "public\downloads\version.json" -Value $versionJsonContent -Encoding utf8
    Set-Content "dist\version.json" -Value $versionJsonContent -Encoding utf8
    Set-Content "dist\downloads\version.json" -Value $versionJsonContent -Encoding utf8

    Write-Host "All version files synced!"
} finally {
    Remove-Item -Path $workDir -Recurse -Force -ErrorAction SilentlyContinue
}
