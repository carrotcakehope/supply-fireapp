@echo off
chcp 65001 > nul
title Web Deploy

cd /d "%~dp0"

echo.
echo ================================
echo  Web Deploy Start
echo ================================
echo.

:: 다른 컴퓨터에서 올린 최신 작업이 GitHub에 있는데 이 컴퓨터가 안 받은 상태면 중단.
:: (안 받고 배포하면 이 컴퓨터의 옛 파일이 최신 작업을 덮어쓴다. 2026-12-08 날씨 기능이 이렇게 사라졌었음)
:: GitHub Action이 자동으로 고치는 docs/holidays.json 은 예외.
echo [1/5] Checking GitHub for newer work...
git fetch origin > nul 2>&1
if errorlevel 1 (
    echo.
    echo [STOP] GitHub에 연결하지 못했습니다. 인터넷 연결이나 GitHub 로그인을 확인해 주세요.
    echo        아직 아무것도 바꾸지 않았습니다.
    pause
    exit /b 1
)
set REMOTE_NEW=0
for /f %%C in ('git diff --name-only HEAD...origin/main -- . ":(exclude)docs/holidays.json" 2^>nul ^| find /c /v ""') do set REMOTE_NEW=%%C
if not "%REMOTE_NEW%"=="0" (
    echo.
    echo [STOP] GitHub에 이 컴퓨터에 없는 최신 작업이 있습니다 ^(%REMOTE_NEW%개 파일^).
    echo        github다운로드.bat 을 먼저 실행한 뒤 다시 웹배포 해주세요.
    git diff --name-only HEAD...origin/main -- . ":(exclude)docs/holidays.json"
    pause
    exit /b 1
)
echo       OK
echo.

:: Syntax check before deploying (broken JS makes the whole site dead)
echo [1/5] Checking JS syntax...
where node > nul 2>&1
if %errorlevel% neq 0 (
    echo  [WARN] node not found - syntax check skipped
) else (
    for %%F in (app.js citizen.js sw.js facilities.js facilities-data.js facilities-data-v2.js layout-learn.js) do (
        if exist %%F (
            node --check %%F
            if errorlevel 1 (
                echo.
                echo [ERROR] Syntax error in %%F - deploy aborted
                pause
                exit /b 1
            )
        )
    )
    echo       OK
)
echo.

:: Grade the year explorer against tests\정답지.md (wrong answers must never reach the phone app)
echo [1/5] Grading year explorer...
where node > nul 2>&1
if %errorlevel% neq 0 goto grade_skip
node tests\grade.js
if errorlevel 2 goto grade_changed
if errorlevel 1 goto grade_failed
goto grade_done
:grade_failed
echo.
echo [ERROR] Grading failed - deploy aborted. Fix app.js or review tests\정답지.md
pause
exit /b 1
:grade_changed
echo.
choice /C YN /M "Approve the answer-sheet changes above and deploy"
if errorlevel 2 (
    echo  Deploy aborted - answer sheet not approved
    pause
    exit /b 1
)
node tests\grade.js --approve
goto grade_done
:grade_skip
echo  [WARN] node not found - grading skipped
:grade_done
echo.

:: Stamp deploy date into app.js (version stays manual)
echo [2/5] Updating deploy date...
powershell -NoProfile -Command "$q=[char]34; $d=Get-Date -Format 'yyyy-MM-dd'; $f=Join-Path (Get-Location).Path 'app.js'; $enc=New-Object System.Text.UTF8Encoding($false); $c=[System.IO.File]::ReadAllText($f,[System.Text.Encoding]::UTF8); $c=$c -replace ('date:\s*'+$q+'\d{4}-\d{2}-\d{2}'+$q), ('date: '+$q+$d+$q); [System.IO.File]::WriteAllText($f,$c,$enc); Write-Host (' app.js date -> ' + $d)"
echo       Done

:: 폰 앱 네비게이션 바 색 = manifest theme_color (설치 시 고정, 실행 중엔 못 바꿈).
:: 그래서 배포 때마다 그 계절 테마 배경색으로 맞춘다. 색은 styles.css 계절 테마(blossom/summer-night/autumn/winter) 배경과 같아야 함.
echo [2/5] Setting seasonal app bar color...
powershell -NoProfile -Command "$m=(Get-Date).Month; if($m -ge 3 -and $m -le 5){$c='#fbe8ef'}elseif($m -ge 6 -and $m -le 8){$c='#070d1a'}elseif($m -ge 9 -and $m -le 11){$c='#faf4e8'}else{$c='#eef3f8'}; $q=[char]34; $enc=New-Object System.Text.UTF8Encoding($false); $f=Join-Path (Get-Location).Path 'manifest.json'; $t=[System.IO.File]::ReadAllText($f,[System.Text.Encoding]::UTF8); $t=$t -replace ($q+'theme_color'+$q+':\s*'+$q+'#[0-9a-fA-F]{6}'+$q), ($q+'theme_color'+$q+': '+$q+$c+$q); [System.IO.File]::WriteAllText($f,$t,$enc); $f=Join-Path (Get-Location).Path 'index.html'; $t=[System.IO.File]::ReadAllText($f,[System.Text.Encoding]::UTF8); $t=$t -replace ('name='+$q+'theme-color'+$q+' content='+$q+'#[0-9a-fA-F]{6}'+$q), ('name='+$q+'theme-color'+$q+' content='+$q+$c+$q); [System.IO.File]::WriteAllText($f,$t,$enc); Write-Host (' theme color -> ' + $c)"
echo       Done

:: 캐시 버전 올리기 (복사 전에 한 번만 → docs, www 에도 같은 번호가 들어간다. 맨 끝 반영 확인도 이 번호로 한다)
echo [2/5] Updating cache version...
powershell -NoProfile -Command "$f=Join-Path (Get-Location).Path 'sw.js'; $enc=New-Object System.Text.UTF8Encoding($false); $c=[System.IO.File]::ReadAllText($f,[System.Text.Encoding]::UTF8); if($c -match 'fireapp-v(\d+)'){$n=[int]$matches[1]+1; $r='fireapp-v'+$n; $c=$c -replace 'fireapp-v\d+', $r; [System.IO.File]::WriteAllText($f,$c,$enc); Write-Host (' sw.js -> ' + $r)}"
echo       Done

:: docs(사이트)와 www(앱 빌드용)에 복사. 새 파일이나 폴더가 생기면 아래 목록에 이름만 추가하면 된다.
echo [3/5] Copying files to docs/ and www/...
for %%D in (docs www) do (
    if not exist %%D mkdir %%D
    for %%F in (index.html styles.css app.js citizen.js sw.js manifest.json manifest-citizen.json facilities.js facilities-data.js facilities-data-v2.js layout-learn.js icon-192.png icon-512.png pdf.min.js pdf.worker.min.js report-guide.pdf) do (
        if exist %%F copy /Y %%F %%D\%%F > nul || goto copy_failed
    )
    for %%G in (ilgu image assets video loading documents) do (
        if exist %%G xcopy /Y /E /I /Q %%G %%D\%%G > nul || goto copy_failed
    )
    if not exist %%D\.nojekyll type nul > %%D\.nojekyll
)
if not exist .nojekyll type nul > .nojekyll
goto copy_done
:copy_failed
echo.
echo [ERROR] 파일 복사에 실패했습니다. 열려 있는 파일이 있으면 닫고 다시 실행해 주세요. 아직 올리지 않았습니다.
pause
exit /b 1
:copy_done
echo       Done

:: Git commit and push
echo [4/5] Pushing to GitHub...

:: Git 사용자 정보 자동 설정
git config user.name "carrotcakehope" > nul 2>&1
git config user.email "carrotcakehpe@gmail.com" > nul 2>&1

:: appsite remote (사이트 주소 fire-assistant/app) 없으면 자동 추가
git remote get-url appsite > nul 2>&1
if %errorlevel% neq 0 (
    git remote add appsite https://github.com/fire-assistant/app.git
    echo  appsite remote added
)

git fetch origin
git reset --soft origin/main

:: docs/holidays.json 은 GitHub Action(fetch-holidays.yml)이 원격에서 자동 갱신한다.
:: reset --soft 는 인덱스를 그대로 두므로, 아래 git add 가 로컬의 낡은 복사본을
:: 스테이징해 원격의 최신 공휴일을 되돌려버린다(실제로 발생했었음).
:: 그래서 add 전에 원격 최신본을 작업트리로 먼저 가져온다.
git checkout origin/main -- docs/holidays.json

:: 폴더 전체를 올린다 (목업·메모 포함). 빼고 싶은 건 .gitignore 에 적을 것.
git add -A

:: 중간 서버(worker: 날씨·건축물대장·의견보내기)도 같이 올린다.
:: 코드가 GitHub과 달라졌을 때만 Cloudflare에 배포하고, 배포가 실패하면 GitHub에도 안 올린다.
if exist worker\src (
    git add worker/src worker/wrangler.toml
    git diff --cached --quiet origin/main -- worker
    if errorlevel 1 (
        echo  Middle server code changed - deploying to Cloudflare...
        pushd worker
        call npx wrangler deploy
        if errorlevel 1 (
            popd
            echo.
            echo [ERROR] Middle server deploy failed - nothing was pushed to GitHub
            pause
            exit /b 1
        )
        popd
    ) else (
        echo  Middle server unchanged - skip Cloudflare deploy
    )
)

git commit -q -m "update: web deploy" --allow-empty
if errorlevel 1 (
    echo [ERROR] commit failed - nothing was pushed
    pause
    exit /b 1
)
git push origin main
if %errorlevel% neq 0 (
    echo [ERROR] supply-fireapp push failed
    pause
    exit /b 1
)
git push appsite main --force
if %errorlevel% neq 0 (
    echo [ERROR] appsite push failed
    pause
    exit /b 1
)

:: 올린 버전이 실제 사이트에 나올 때까지 확인 (방문 통계에는 안 잡힘)
echo.
echo [5/5] Waiting for the site to update...
where node > nul 2>&1
if errorlevel 1 (
    echo  [WARN] node not found - 반영 확인은 건너뜁니다. 보통 1-2분, 늦으면 6분쯤 걸립니다.
) else (
    node tools\check-live.js
)

echo.
echo ================================
echo  https://fire-assistant.github.io/app
echo ================================
echo.
pause
