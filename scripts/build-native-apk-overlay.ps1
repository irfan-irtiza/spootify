param(
    [Parameter(Mandatory = $true)]
    [string]$ExtractDir
)

$ErrorActionPreference = "Stop"

$sdkTools = "C:\Users\pc\AppData\Local\Android\Sdk\build-tools\34.0.0"
$aapt2 = Join-Path $sdkTools "aapt2.exe"
$d8 = Join-Path $sdkTools "d8.bat"
$androidJar = "C:\Users\pc\AppData\Local\Android\Sdk\platforms\android-34\android.jar"

$javacCandidates = @(
    "C:\Users\pc\.jdks\ms-25.0.5.1\bin\javac.exe",
    "C:\Users\pc\.jdks\openjdk-25.0.2\bin\javac.exe",
    "C:\Users\pc\.jdks\openjdk-27.0.1.0.3\bin\javac.exe"
)
$javac = $javacCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $javac) {
    $found = Get-ChildItem -Path "C:\Users\pc\.jdks", "C:\Program Files\Java", "C:\Program Files\Android\Android Studio\jbr" -Recurse -Filter "javac.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($found) {
        $javac = $found.FullName
    }
}
if (-not $javac) {
    throw "javac.exe not found on this machine"
}

$javaBinDir = Split-Path -Parent $javac
$env:JAVA_HOME = Split-Path -Parent $javaBinDir
$env:PATH = "$javaBinDir;$env:PATH"

$nativeRoot = Join-Path $PSScriptRoot "..\android-native"
$stubsSrcDir = Join-Path $nativeRoot "stubs"
$appSrcDir = Join-Path $nativeRoot "src"
$drawableSrcDir = Join-Path $nativeRoot "res\drawable"

$tmpDir = Join-Path $env:TEMP "spootify_native_overlay_$([System.IO.Path]::GetRandomFileName())"
$stubsClassesDir = Join-Path $tmpDir "stubs-classes"
$appClassesDir = Join-Path $tmpDir "app-classes"
$dexOutDir = Join-Path $tmpDir "dex-out"
$resFlatDir = Join-Path $tmpDir "res-flat"
$resApk = Join-Path $tmpDir "res-overlay.apk"
$resExtractDir = Join-Path $tmpDir "res-extracted"

New-Item -ItemType Directory -Path $stubsClassesDir, $appClassesDir, $dexOutDir, $resFlatDir, $resExtractDir -Force | Out-Null

try {
    Write-Host "Using javac: $javac"

    # 1. Compile compile-only stubs (never packaged into classes8.dex)
    $stubSources = Get-ChildItem -Path $stubsSrcDir -Recurse -Filter "*.java" | Select-Object -ExpandProperty FullName
    & $javac --release 11 -cp $androidJar -d $stubsClassesDir @stubSources
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to compile Java stubs"
    }

    # 2. Compile Spootify native app classes
    $appSources = Get-ChildItem -Path $appSrcDir -Recurse -Filter "*.java" | Select-Object -ExpandProperty FullName
    $compileCp = "$androidJar;$stubsClassesDir"
    & $javac --release 11 -cp $compileCp -d $appClassesDir @appSources
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to compile native Java sources"
    }

    # 3. Dex only app-classes (excluding stubs) into classes.dex -> overwrite classes8.dex
    $appClassFiles = Get-ChildItem -Path $appClassesDir -Recurse -Filter "*.class" | Select-Object -ExpandProperty FullName
    & $d8 --release --min-api 24 --lib $androidJar --classpath $stubsClassesDir --output $dexOutDir @appClassFiles
    if ($LASTEXITCODE -ne 0) {
        throw "d8 failed to build classes.dex"
    }

    $builtDex = Join-Path $dexOutDir "classes.dex"
    if (-not (Test-Path $builtDex)) {
        throw "d8 did not emit classes.dex"
    }
    Copy-Item -Path $builtDex -Destination (Join-Path $ExtractDir "classes8.dex") -Force
    Write-Host "Updated classes8.dex ($((Get-Item $builtDex).Length) bytes)"

    # 4. Compile 7 crisp Spotify vector drawables into binary AXML and overlay into res/drawable/
    $manifestPath = Join-Path $tmpDir "AndroidManifest.xml"
    @'
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.spootify.overlay">
    <uses-sdk android:minSdkVersion="24" android:targetSdkVersion="36" />
    <application />
</manifest>
'@ | Set-Content -Path $manifestPath -Encoding utf8

    & $aapt2 compile --dir (Join-Path $nativeRoot "res") -o (Join-Path $resFlatDir "compiled.zip")
    if ($LASTEXITCODE -ne 0) {
        throw "aapt2 compile failed"
    }

    & $aapt2 link --manifest $manifestPath -I $androidJar -o $resApk (Join-Path $resFlatDir "compiled.zip")
    if ($LASTEXITCODE -ne 0) {
        throw "aapt2 link failed"
    }

    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [System.IO.Compression.ZipFile]::OpenRead($resApk)
    $destDrawableDir = Join-Path $ExtractDir "res\drawable"
    New-Item -ItemType Directory -Path $destDrawableDir -Force | Out-Null

    $expectedNames = @(
        "ic_call_answer.xml",
        "ic_call_answer_low.xml",
        "ic_call_answer_video.xml",
        "ic_call_answer_video_low.xml",
        "ic_call_decline.xml",
        "ic_call_decline_low.xml",
        "test_level_drawable.xml"
    )
    $copiedCount = 0
    foreach ($name in $expectedNames) {
        $entry = $zip.GetEntry("res/drawable/$name")
        if (-not $entry) {
            throw "Compiled drawable missing from overlay apk: res/drawable/$name"
        }
        $destFile = Join-Path $destDrawableDir $name
        [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $destFile, $true)
        $copiedCount++
    }
    $zip.Dispose()
    Write-Host "Overlaid $copiedCount binary vector drawables into res/drawable/"
} finally {
    Remove-Item -Path $tmpDir -Recurse -Force -ErrorAction SilentlyContinue
}
