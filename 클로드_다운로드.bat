@echo off
chcp 65001 > nul
title Claude Folder Download
set "DL_BAT=%~f0"
powershell -NoProfile -InputFormat None -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:DL_BAT,[Text.Encoding]::UTF8); iex ($t.Substring($t.LastIndexOf('#PS'+'#')+4))" & pause & exit /b
#PS#
# GitHub에 있는 claude 폴더 전체를 받는다. 이 파일 하나만 있으면 새 컴퓨터에서도 된다.
#  - claude 폴더 안에서 실행: 그 폴더를 최신으로
#  - 그 밖의 자리에서 실행: 옆에 claude 폴더를 만들어 전부 받음
$ErrorActionPreference = 'Continue'
[Console]::OutputEncoding = New-Object Text.UTF8Encoding($false)
$url = 'https://github.com/carrotcakehope/claude.git'
$base = (Split-Path -Parent $env:DL_BAT).TrimEnd('\')
$stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$utf8 = New-Object Text.UTF8Encoding($false)

function Stop-Here($msg) { Write-Host ''; Write-Host "[중단] $msg"; Write-Host ''; exit 1 }
function Get-GitList($dir) { $o = (& git -C $dir @args) -join "`n"; if ($LASTEXITCODE) { throw '바뀐 파일 목록을 읽지 못했습니다.' }; @($o -split "`0" | Where-Object { $_ }) }

# 저장소 하나를 받는다. 문제가 있으면 이유를, 잘 되면 빈 값을 돌려준다
function Receive-Repo($dir, $repoUrl, $backup) {
    if (-not (Test-Path -LiteralPath "$dir\.git")) {
        if ((Test-Path -LiteralPath $dir) -and @(Get-ChildItem -LiteralPath $dir -Force).Count) { return "$dir 폴더가 이미 있는데 GitHub에서 받은 폴더가 아닙니다. 이름을 바꾼 뒤 다시 실행해 주세요." }
        Write-Host '      처음 받습니다 (몇 분 걸릴 수 있음)'
        git clone -q -c core.longpaths=true $repoUrl $dir | Out-Null
        if ($LASTEXITCODE) { return '받지 못했습니다. 인터넷 연결과 GitHub 로그인(carrotcakehope 계정)을 확인해 주세요.' }
        git -C $dir rev-parse -q --verify HEAD | Out-Null
        if ($LASTEXITCODE) {   # 빈 저장소: 방금 만든 빈 폴더를 치워야 다음에 다시 받을 수 있다
            Remove-Item -LiteralPath $dir -Recurse -Force
            return 'GitHub 저장소가 비어 있습니다. 원래 컴퓨터에서 클로드_업로드.bat 을 먼저 실행해 주세요.'
        }
        return ''
    }
    if ((git -C $dir config --get remote.origin.url) -ne $repoUrl) { return "$dir 이 다른 저장소에 연결되어 있습니다." }
    if ([string](git -C $dir symbolic-ref -q --short HEAD) -ne 'main') { return '지금 main이 아닌 다른 작업 갈래에 있습니다. Claude에게 정리해 달라고 해 주세요.' }
    git -C $dir rev-parse -q --verify HEAD | Out-Null
    if ($LASTEXITCODE) { return '아직 올린 적이 없는 폴더입니다. 클로드_업로드.bat 을 먼저 실행해 주세요.' }
    git -C $dir fetch -q origin main
    if ($LASTEXITCODE) { return 'GitHub에 연결하지 못했습니다. 인터넷 연결과 GitHub 로그인을 확인해 주세요.' }
    $behind = [int](git -C $dir rev-list --count HEAD..origin/main)
    $ahead = [int](git -C $dir rev-list --count origin/main..HEAD)

    # 이 컴퓨터에만 있는 것: 고친 파일 + 새 파일 + 커밋했지만 안 올린 파일
    $mine = @(Get-GitList $dir diff -z --name-only --no-renames HEAD) + @(Get-GitList $dir ls-files -z --others --exclude-standard)
    if ($ahead) { $mine += @(Get-GitList $dir diff -z --name-only --no-renames origin/main...HEAD) }
    $mine = @($mine | Where-Object { $_ } | Sort-Object -Unique)

    if (-not $behind) {
        Write-Host '      이미 최신입니다.'
        if ($mine.Count -or $ahead) { Write-Host "      아직 안 올린 이 컴퓨터의 작업(파일 $($mine.Count)개)은 그대로 뒀습니다." }
        return ''
    }
    if ($mine.Count -or $ahead) {
        Write-Host ''
        Write-Host "      GitHub에 새 작업이 있고, 이 컴퓨터에도 안 올린 작업이 있습니다 (파일 $($mine.Count)개):"
        $mine | Select-Object -First 15 | ForEach-Object { Write-Host "        $_" }
        if ($mine.Count -gt 15) { Write-Host "        ... 외 $($mine.Count - 15)개" }
        Write-Host ''
        Write-Host '      N = 그대로 둠. 그다음 클로드_업로드.bat 을 누르면 양쪽 작업을 합쳐 줍니다 (추천)'
        Write-Host '      Y = 위 파일을 아래 폴더에 복사해 두고 GitHub 내용으로 바꿈'
        Write-Host "          $backup"
        Write-Host '      Y 또는 N 입력 후 Enter: ' -NoNewline
        $answer = [string][Console]::In.ReadLine()
        if ($answer.Trim() -ne 'Y') { return '받지 않고 그대로 뒀습니다. 클로드_업로드.bat 을 누르면 양쪽 작업을 합쳐 줍니다.' }
        try {
            [IO.Directory]::CreateDirectory($backup) | Out-Null
            foreach ($f in $mine) {
                $from = Join-Path $dir $f
                if (-not (Test-Path -LiteralPath $from -PathType Leaf)) { continue }   # 지운 파일은 복사할 것이 없다
                $to = Join-Path $backup $f
                [IO.Directory]::CreateDirectory((Split-Path -Parent $to)) | Out-Null
                Copy-Item -LiteralPath $from -Destination $to -ErrorAction Stop
            }
        } catch { return "백업하지 못했습니다: $_  원래 폴더는 바꾸지 않았습니다." }
        if ($ahead) {
            git -C $dir branch "backup-$stamp" HEAD
            if ($LASTEXITCODE) { return '안 올린 기록을 백업하지 못했습니다. 원래 폴더는 바꾸지 않았습니다.' }
        }
        Write-Host '      백업 완료'
        git -C $dir -c core.longpaths=true checkout -q -f -B main origin/main | Out-Null
    } else {
        git -C $dir -c core.longpaths=true merge -q --ff-only origin/main | Out-Null
    }
    if ($LASTEXITCODE) { return '파일을 바꾸지 못했습니다. 이 폴더의 파일을 연 프로그램을 닫고 다시 실행해 주세요.' }
    if (@(Get-GitList $dir diff -z --name-only origin/main).Count) { return 'GitHub과 다른 파일이 남아 있습니다. 다시 실행해 주세요.' }
    Write-Host "      새 작업 $behind 개를 받았습니다."
    return ''
}
function Try-Receive($dir, $repoUrl, $backup) { try { Receive-Repo $dir $repoUrl $backup | Select-Object -Last 1 } catch { "$_" } }

Write-Host ''
Write-Host '================================'
Write-Host ' claude 폴더 전체 다운로드'
Write-Host '================================'
Write-Host ''

if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Stop-Here '이 컴퓨터에 git이 없습니다. https://git-scm.com 에서 설치한 뒤 다시 실행해 주세요.' }

$root = $base
if (-not (Test-Path -LiteralPath "$base\.git") -or (git -C $base config --get remote.origin.url) -ne $url) {
    if (Test-Path -LiteralPath "$base\클로드_업로드.bat") { Stop-Here '이 claude 폴더는 아직 GitHub에 올린 적이 없습니다. 클로드_업로드.bat 을 먼저 실행해 주세요.' }
    $root = Join-Path $base 'claude'
}
$backupRoot = $root + "_백업_$stamp"

Write-Host '[1/3] claude 폴더'
Write-Host "      $root"
$why = Try-Receive $root $url $backupRoot
$failed = @()
if ($why) {
    if (-not (Test-Path -LiteralPath "$root\.git\HEAD")) { Stop-Here $why }
    $failed += "claude : $why"   # 바깥 폴더를 그대로 두더라도 안쪽 저장소는 계속 받는다
}
$repos = [ordered]@{}
$listFile = Join-Path $root '.github-repos.txt'
if (Test-Path -LiteralPath $listFile) {
    foreach ($l in [IO.File]::ReadAllLines($listFile)) { $p = $l.Split('|'); if ($p.Count -eq 2) { $repos[$p[0].Trim()] = $p[1].Trim() } }
}
[IO.File]::WriteAllLines("$root\.git\info\exclude", [string[]]@($repos.Keys | ForEach-Object { "/$_/" }), $utf8)

Write-Host '[2/3] 안쪽 저장소'
foreach ($r in @($repos.Keys)) {
    Write-Host "   - $r"
    $dir = Join-Path $root $r.Replace('/', '\')
    $why = Try-Receive $dir $repos[$r] (Join-Path $backupRoot $r.Replace('/', '\'))
    if ($why) { $failed += "$r : $why" } else { Write-Host '      완료' }

    # 따로 보관한 .claude 설정: 이 컴퓨터에 없는 파일만 채운다
    $saved = Join-Path $root ".repo-settings\$($r.Replace('/', '\'))\.claude"
    if ((Test-Path -LiteralPath $saved) -and (Test-Path -LiteralPath "$dir\.git")) {
        robocopy $saved "$dir\.claude" /E /XC /XN /XO /R:1 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
        if ($LASTEXITCODE -ge 8) { $failed += "$r : .claude 설정을 복사하지 못했습니다." }
    }
}

Write-Host '[3/3] 필요한 도구 설치 확인'
$npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
foreach ($r in @($repos.Keys)) {
    $dir = Join-Path $root $r.Replace('/', '\')
    if (-not (Test-Path -LiteralPath "$dir\package.json") -or (Test-Path -LiteralPath "$dir\node_modules")) { continue }
    if (-not $npm) { $failed += "$r : Node.js가 없어 도구를 설치하지 못했습니다. https://nodejs.org 에서 설치한 뒤 다시 실행해 주세요."; continue }
    Write-Host "   - $r 도구 설치 중 (몇 분 걸릴 수 있음)"
    Push-Location -LiteralPath $dir
    if (Test-Path -LiteralPath 'package-lock.json') { & $npm.Source ci --no-audit --no-fund --loglevel=error | Out-Null } else { & $npm.Source install --no-package-lock --no-audit --no-fund --loglevel=error | Out-Null }
    if ($LASTEXITCODE) { $failed += "$r : 도구 설치(npm)에 실패했습니다. 파일은 다 받았습니다." }
    Pop-Location
}

Write-Host ''
Write-Host '================================'
if ($failed.Count) {
    Write-Host ' [주의] 아래는 끝나지 않았습니다. 나머지는 받았습니다.'
    $failed | ForEach-Object { Write-Host "   $_" }
} else { Write-Host ' [완료] claude 폴더 전체를 받았습니다. 바로 작업하면 됩니다.' }
Write-Host "   폴더: $root"
if (Test-Path -LiteralPath $backupRoot) { Write-Host "   백업: $backupRoot" }
Write-Host '================================'
Write-Host ''
if ($failed.Count) { exit 1 }
exit 0
