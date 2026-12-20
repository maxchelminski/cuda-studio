<#
.SYNOPSIS
  Builds a standalone, GitHub-ready portfolio case-study folder under build\portfolio\.
  Runs the milestone benchmarks, captures raw output to runs.txt, copies all referenced
  source files into src\, and writes a self-contained replay script so the folder can be
  published as its own repository or dropped into a CUDA portfolio repo.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\scripts\build-portfolio.ps1 -Week 2
  powershell -ExecutionPolicy Bypass -File .\scripts\build-portfolio.ps1 -Week 2 -CustomK 256
  powershell -ExecutionPolicy Bypass -File .\scripts\build-portfolio.ps1 -Week 4 -Gate 0.25
#>
param(
    [Parameter(Mandatory = $true)]
    [ValidateSet(2, 4)]
    [int]$Week,

    [int]$CustomK = 256,
    [string]$Gate = '0.25'
)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

& .\Course-Environment.ps1 -RuntimeOnly

if ($Week -eq 2) {
    $OutDir = Join-Path $Root 'build\portfolio\week2-digit-search'
    $SrcDir = Join-Path $OutDir 'src'
    $DataDir = Join-Path $SrcDir 'data'
    New-Item -ItemType Directory -Force $DataDir | Out-Null

    $ComputeFiles = @(
        'CMakeLists.txt',
        'main.cu',
        'common.cuh',
        'inputs.hpp',
        'learner.cuh',
        'solutions.cuh',
        'gemm.cuh',
        'verification.hpp',
        'chain.cuh',
        'other_labs.cuh'
    )
    foreach ($f in $ComputeFiles) {
        Copy-Item -Force (Join-Path $Root "labs\compute\$f") (Join-Path $SrcDir $f)
    }
    Copy-Item -Force (Join-Path $Root 'labs\compute\data\digits.txt') (Join-Path $DataDir 'digits.txt')

    # Extract digit dataset credit & checksum into src/data/DIGITS-CREDIT.md
    $SourcesMd = Get-Content (Join-Path $Root 'labs\compute\data\SOURCES.md') -Encoding UTF8
    $CreditLine = ($SourcesMd | Where-Object { $_ -like '**digits.txt.**' -or $_ -match '^\*\*digits\.txt\.\*\*' } | Select-Object -First 1)
    if (-not $CreditLine) {
        $CreditLine = 'E. Alpaydin and C. Kaynak, Optical Recognition of Handwritten Digits, UCI Machine Learning Repository (CC BY 4.0, DOI 10.24432/C50P49).'
    }
    @(
        '# Digit dataset credit',
        '',
        $CreditLine
    ) | Set-Content -Encoding UTF8 (Join-Path $DataDir 'DIGITS-CREDIT.md')

    # Write a standalone replay script inside the export folder (zero dependency on CUDA Studio repo)
    $ReplayScript = @"
<#
.SYNOPSIS
  Standalone build & benchmark script for this case study (Windows + NVIDIA CUDA Toolkit + VS C++ Build Tools).
  Run from inside this folder using x64 Native Tools Command Prompt for VS (or any shell with cl.exe, nvcc.exe, cmake, ninja on PATH).
#>
param([int]`$CustomK = $CustomK)
`$ErrorActionPreference = 'Stop'
if (`$env:CUDA_PATH) {
    `$env:Path = (Join-Path `$env:CUDA_PATH 'bin') + ';' + `$env:Path
}
`$nvcc = (Get-Command nvcc.exe -ErrorAction Stop).Source
`$cl   = (Get-Command cl.exe   -ErrorAction Stop).Source
cmake -S src -B build -G Ninja "-DCMAKE_CUDA_COMPILER=`$nvcc" "-DCMAKE_CXX_COMPILER=`$cl" -DCMAKE_CUDA_ARCHITECTURES=native -DCMAKE_BUILD_TYPE=Release -DBUILD_TESTING=OFF
if (`$LASTEXITCODE) { throw 'CMake configuration failed.' }
cmake --build build --parallel
if (`$LASTEXITCODE) { throw 'Build failed.' }
`$lab = '.\build\compute_lab.exe'
@(
    '=== digits 1797 ===';            & `$lab digits 1797
    if (`$LASTEXITCODE) { throw 'digits 1797 failed.' }
    '=== gemm 360 1437 64 ===';       & `$lab gemm 360 1437 64
    if (`$LASTEXITCODE) { throw 'gemm 360 1437 64 failed.' }
    "=== gemm 360 1437 `$CustomK ==="; & `$lab gemm 360 1437 `$CustomK
    if (`$LASTEXITCODE) { throw "gemm 360 1437 `$CustomK failed." }
) | Tee-Object -FilePath '.\runs.txt'
"@
    Set-Content -Encoding UTF8 -Path (Join-Path $OutDir 'build-and-run.ps1') -Value $ReplayScript

    $LabExe = Join-Path $Root 'build\compute\Release\compute_lab.exe'
    if (-not (Test-Path $LabExe)) {
        throw "Native binary not found at $LabExe. Run 'powershell -ExecutionPolicy Bypass -File .\Build-Native.ps1' first."
    }

    $RunsPath = Join-Path $OutDir 'runs.txt'
    Write-Host "Running Week 2 portfolio benchmarks (digits 1797, 360x1437x64, 360x1437x$CustomK)..." -ForegroundColor Cyan
    @(
        '=== digits 1797 ===';            & $LabExe digits 1797
        if ($LASTEXITCODE) { throw 'digits 1797 failed.' }
        '=== gemm 360 1437 64 ===';       & $LabExe gemm 360 1437 64
        if ($LASTEXITCODE) { throw 'gemm 360 1437 64 failed.' }
        "=== gemm 360 1437 $CustomK ==="; & $LabExe gemm 360 1437 $CustomK
        if ($LASTEXITCODE) { throw "gemm 360 1437 $CustomK failed." }
    ) | Tee-Object -FilePath $RunsPath

    Write-Host ""
    Write-Host "Portfolio folder ready: $OutDir" -ForegroundColor Green
    Write-Host "  - runs.txt           (import this file in Step 3 to auto-fill tables & GPU info)"
    Write-Host "  - src\learner.cuh    (your edited student_gemm)"
    Write-Host "  - src\gemm.cuh       (your edited launch grid)"
    Write-Host "  - build-and-run.ps1  (standalone rebuild & replay script)"
    Write-Host "Save your downloaded README.md into this folder to finish."
    exit 0
}

if ($Week -eq 4) {
    $OutDir = Join-Path $Root 'build\portfolio\week4-sluice09'
    $SrcDir = Join-Path $OutDir 'src'
    $AssetDir = Join-Path $SrcDir 'assets'
    New-Item -ItemType Directory -Force $AssetDir | Out-Null

    $NightshiftFiles = @(
        'nightshift.py',
        'engine.py',
        'creature_counts.py',
        'creature_material.py',
        'common.cuh',
        'creature.cuh',
        'frame.cu'
    )
    foreach ($f in $NightshiftFiles) {
        Copy-Item -Force (Join-Path $Root "labs\nightshift\$f") (Join-Path $SrcDir $f)
    }
    Copy-Item -Force (Join-Path $Root 'labs\render\cuda_host.py') (Join-Path $SrcDir 'cuda_host.py')
    Copy-Item -Force (Join-Path $Root 'labs\nightshift\assets\painted-concrete-512.rgba.zlib') (Join-Path $AssetDir 'painted-concrete-512.rgba.zlib')
    Copy-Item -Force (Join-Path $Root 'labs\nightshift\assets\painted-concrete-source.txt') (Join-Path $AssetDir 'painted-concrete-source.txt')

    $Scene = Join-Path $Root 'labs\nightshift\nightshift.py'
    $Counter = Join-Path $Root 'labs\nightshift\creature_counts.py'
    $Shot = @('--width', '640', '--height', '360', '--time', '2', '--yaw', '0', '--pitch', '0')
    $RunsPath = Join-Path $OutDir 'runs.txt'

    Write-Host "Running Week 4 Sluice 09 benchmarks (gates 0.25 and 0.8)..." -ForegroundColor Cyan
    @(
        foreach ($g in '0.25', '0.8') {
            "=== gate $g counter ==="; python -B $Counter @Shot --control $g
            if ($LASTEXITCODE) { throw "Primary hit check failed at gate $g." }
            "=== gate $g beauty ===";  python -B $Scene @Shot --scene creature --control $g --features 7 --samples 1 --view beauty --bench --trials 9
            if ($LASTEXITCODE) { throw "Beauty check failed at gate $g." }
        }
    ) | Tee-Object -FilePath $RunsPath

    Write-Host "Exporting three panels at gate $Gate..." -ForegroundColor Cyan
    foreach ($panel in 'student-beauty', 'reference-work', 'student-work') {
        $mode, $view = $panel.Split('-')
        python -B $Scene @Shot --scene creature --control $Gate --features 7 --samples 1 --mode $mode --view $view --save (Join-Path $OutDir ($panel + '.png'))
        if ($LASTEXITCODE) { throw "Frame export failed for $panel." }
    }

    $ReplayScript = @"
<#
.SYNOPSIS
  Standalone replay script for the Sluice 09 traversal case study (Python 3.10+ + NVIDIA CUDA Toolkit NVRTC).
#>
param([string]`$Gate = '$Gate')
`$ErrorActionPreference = 'Stop'
if (`$env:CUDA_PATH) { `$env:Path = (Join-Path `$env:CUDA_PATH 'bin') + ';' + `$env:Path }
`$env:PYTHONPATH = (Resolve-Path '.\src').Path
`$shot = @('--width','640','--height','360','--time','2','--yaw','0','--pitch','0')
@(
    foreach (`$g in '0.25','0.8') {
        "=== gate `$g counter ==="; python -B .\src\creature_counts.py @shot --control `$g
        if (`$LASTEXITCODE) { throw 'Hit check failed.' }
        "=== gate `$g beauty ===";  python -B .\src\nightshift.py @shot --scene creature --control `$g --features 7 --samples 1 --view beauty --bench --trials 9
        if (`$LASTEXITCODE) { throw 'Beauty check failed.' }
    }
) | Tee-Object -FilePath '.\runs.txt'
"@
    Set-Content -Encoding UTF8 -Path (Join-Path $OutDir 'run-study.ps1') -Value $ReplayScript

    Write-Host ""
    Write-Host "Portfolio folder ready: $OutDir" -ForegroundColor Green
    Write-Host "  - runs.txt           (import this file in Step 3 to auto-fill tables)"
    Write-Host "  - student-beauty.png, reference-work.png, student-work.png"
    Write-Host "  - src\creature.cuh   (your edited studentVisitsGroup)"
    Write-Host "  - run-study.ps1      (standalone replay script)"
    Write-Host "Save your downloaded README.md into this folder to finish."
}
