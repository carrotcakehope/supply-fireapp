@echo off
chcp 65001 > nul
title GitHub Download
set "DL_BAT=%~f0"
powershell -NoProfile -InputFormat None -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:DL_BAT,[Text.Encoding]::UTF8); iex ($t.Substring($t.LastIndexOf('#PS'+'#')+4))" & pause & exit /b
::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
echo Done! & pause & exit /b
#PS#
# 위 콜론 줄은 지우지 말 것: 2026-12-22 이전 배치로 받으면 실행 도중 이 파일로 바뀌는데,
# 그때 cmd가 이어 읽는 자리가 콜론 줄이라야 아래 내용을 명령으로 잘못 실행하지 않는다.
$ErrorActionPreference = 'Continue'
[Console]::OutputEncoding = New-Object Text.UTF8Encoding($false)
$url = 'https://github.com/carrotcakehope/supply-fireapp.git'
$base = Split-Path -Parent $env:DL_BAT

function Stop-Here($msg) { Write-Host ''; Write-Host "[중단] $msg"; Write-Host ''; exit 1 }
function Get-GitList { $o = (& git -C $dir @args) -join "`n"; if ($LASTEXITCODE) { Stop-Here '바뀐 파일 목록을 읽지 못했습니다. 아무것도 바꾸지 않았습니다.' }; @($o -split "`0" | Where-Object { $_ }) }

Write-Host ''
Write-Host '================================'
Write-Host ' GitHub 다운로드 (supply-fireapp)'
Write-Host '================================'
Write-Host ''

if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Stop-Here '이 컴퓨터에 git이 없습니다. https://git-scm.com 에서 설치한 뒤 다시 실행해 주세요.' }

# 이 폴더가 저장소면 여기를 갱신, 아니면 옆에 supply-fireapp 폴더를 만들어 받는다
$dir = $base
if (-not (Test-Path -LiteralPath "$dir\.git")) { $dir = Join-Path $base 'supply-fireapp' }

if (-not (Test-Path -LiteralPath "$dir\.git")) {
    if (Test-Path -LiteralPath $dir) { Stop-Here "$dir 폴더가 이미 있는데 GitHub에서 받은 폴더가 아닙니다. 이름을 바꾼 뒤 다시 실행해 주세요." }
    Write-Host "[1/2] 처음 받습니다 (몇 분 걸릴 수 있음)"
    Write-Host "      $dir"
    git clone -c core.longpaths=true $url $dir
    if ($LASTEXITCODE) { Stop-Here '받지 못했습니다. 인터넷 연결과 GitHub 로그인을 확인해 주세요.' }
} else {
    Write-Host '[1/2] GitHub 최신본 확인 중...'
    if ((git -C $dir remote get-url origin) -notmatch 'supply-fireapp') { Stop-Here "$dir 은 supply-fireapp 저장소가 아닙니다." }
    git -C $dir rev-parse -q --verify HEAD | Out-Null
    if ($LASTEXITCODE) { Stop-Here "$dir 폴더의 git 기록이 비어 있습니다. 폴더 이름을 바꾼 뒤 새로 받아 주세요." }
    git -C $dir fetch -q origin main
    if ($LASTEXITCODE) { Stop-Here 'GitHub에 연결하지 못했습니다. 인터넷 연결과 GitHub 로그인을 확인해 주세요. 아무것도 바꾸지 않았습니다.' }

    # 이 컴퓨터에만 있는 것: 고친 파일 + 새 파일 + 커밋했지만 안 올린 파일
    $ahead = [int](git -C $dir rev-list --count origin/main..HEAD)
    $new = Get-GitList ls-files -z --others --exclude-standard
    $mine = @(Get-GitList diff -z --name-only --no-renames HEAD) + $new
    if ($ahead) { $mine += Get-GitList diff -z --name-only --no-renames origin/main...HEAD }
    $mine = @($mine | Sort-Object -Unique)

    if ($mine.Count -or $ahead) {
        $stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
        $backup = $dir.TrimEnd('\') + "_백업_$stamp"
        Write-Host ''
        Write-Host " 이 컴퓨터에만 있는 내용이 있습니다 ($($mine.Count)개 파일):"
        $mine | Select-Object -First 20 | ForEach-Object { Write-Host "   $_" }
        if ($mine.Count -gt 20) { Write-Host "   ... 외 $($mine.Count - 20)개" }
        Write-Host ''
        Write-Host ' 계속하면 위 파일을 아래 폴더에 복사해 둔 뒤, GitHub 내용으로 맞춥니다.'
        Write-Host "   $backup"
        Write-Host ' 계속하려면 Y 입력 후 Enter: ' -NoNewline
        $answer = [string][Console]::In.ReadLine()
        if ($answer.Trim() -ne 'Y') { Stop-Here '취소했습니다. 아무것도 바꾸지 않았습니다.' }
        try {
            New-Item -ItemType Directory -Path $backup -ErrorAction Stop | Out-Null
            foreach ($f in $mine) {
                $from = Join-Path $dir $f
                if (-not (Test-Path -LiteralPath $from -PathType Leaf)) { continue }   # 지운 파일은 복사할 것이 없다
                $to = Join-Path $backup $f
                [IO.Directory]::CreateDirectory((Split-Path -Parent $to)) | Out-Null
                Copy-Item -LiteralPath $from -Destination $to -ErrorAction Stop
            }
        } catch { Stop-Here "백업하지 못했습니다: $_  원래 폴더는 바꾸지 않았습니다." }
        if ($ahead) {
            git -C $dir branch "backup-$stamp" HEAD
            if ($LASTEXITCODE) { Stop-Here '안 올린 기록을 백업하지 못했습니다. 원래 폴더는 바꾸지 않았습니다.' }
        }
        Write-Host ' 백업 완료'
    }

    git -C $dir rev-parse -q --verify refs/heads/main | Out-Null
    if (-not $LASTEXITCODE -and [int](git -C $dir rev-list --count main --not origin/main HEAD)) { git -C $dir branch "backup-main-$(Get-Date -Format 'yyyyMMdd_HHmmss')" main }
    git -C $dir checkout -q -f -B main origin/main
    if ($LASTEXITCODE) { Stop-Here '파일을 바꾸지 못했습니다. 이 폴더의 파일을 연 프로그램을 닫고 다시 실행해 주세요.' }
}

Write-Host '[2/2] GitHub과 똑같은지 확인 중...'
$changed = Get-GitList diff -z --name-only origin/main
$extra = Get-GitList ls-files -z --others --exclude-standard
if ($changed.Count) { Stop-Here "GitHub과 다른 파일이 $($changed.Count)개 있습니다: $($changed[0]) 등. 다시 실행해 주세요." }

Write-Host ''
Write-Host '================================'
Write-Host " [완료] GitHub과 똑같이 받았습니다 (파일 $(@(Get-GitList ls-files -z).Count)개)"
Write-Host "   폴더: $dir"
Write-Host "   버전: $(git -C $dir log -1 --date=format:'%Y-%m-%d %H:%M' --format=%cd)"
if ($extra.Count) { Write-Host "   이 컴퓨터에만 있는 새 파일 $($extra.Count)개는 지우지 않고 그대로 뒀습니다." }
Write-Host '================================'
Write-Host ''
exit 0
