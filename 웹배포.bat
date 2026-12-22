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
echo [0/4] Checking GitHub for newer work...
git fetch origin > nul 2>&1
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
echo [0/4] Checking JS syntax...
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
echo [0/4] Grading year explorer...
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
echo [1/4] Updating deploy date...
powershell -NoProfile -Command "$q=[char]34; $d=Get-Date -Format 'yyyy-MM-dd'; $f=Join-Path (Get-Location).Path 'app.js'; $enc=New-Object System.Text.UTF8Encoding($false); $c=[System.IO.File]::ReadAllText($f,[System.Text.Encoding]::UTF8); $c=$c -replace ('date:\s*'+$q+'\d{4}-\d{2}-\d{2}'+$q), ('date: '+$q+$d+$q); [System.IO.File]::WriteAllText($f,$c,$enc); Write-Host (' app.js date -> ' + $d)"
echo       Done

:: 폰 앱 네비게이션 바 색 = manifest theme_color (설치 시 고정, 실행 중엔 못 바꿈).
:: 그래서 배포 때마다 그 계절 테마 배경색으로 맞춘다. 색은 styles.css 계절 테마(blossom/summer-night/autumn/winter) 배경과 같아야 함.
echo [1/4] Setting seasonal app bar color...
powershell -NoProfile -Command "$m=(Get-Date).Month; if($m -ge 3 -and $m -le 5){$c='#fbe8ef'}elseif($m -ge 6 -and $m -le 8){$c='#070d1a'}elseif($m -ge 9 -and $m -le 11){$c='#faf4e8'}else{$c='#eef3f8'}; $q=[char]34; $enc=New-Object System.Text.UTF8Encoding($false); $f=Join-Path (Get-Location).Path 'manifest.json'; $t=[System.IO.File]::ReadAllText($f,[System.Text.Encoding]::UTF8); $t=$t -replace ($q+'theme_color'+$q+':\s*'+$q+'#[0-9a-fA-F]{6}'+$q), ($q+'theme_color'+$q+': '+$q+$c+$q); [System.IO.File]::WriteAllText($f,$t,$enc); $f=Join-Path (Get-Location).Path 'index.html'; $t=[System.IO.File]::ReadAllText($f,[System.Text.Encoding]::UTF8); $t=$t -replace ('name='+$q+'theme-color'+$q+' content='+$q+'#[0-9a-fA-F]{6}'+$q), ('name='+$q+'theme-color'+$q+' content='+$q+$c+$q); [System.IO.File]::WriteAllText($f,$t,$enc); Write-Host (' theme color -> ' + $c)"
echo       Done

:: Copy source files to docs/ and www/
echo [2/4] Copying files to docs/ and www/...
if not exist docs mkdir docs
if not exist www  mkdir www

copy /Y index.html   docs\index.html   > nul  &  copy /Y index.html   www\index.html   > nul
copy /Y styles.css   docs\styles.css   > nul  &  copy /Y styles.css   www\styles.css   > nul
copy /Y app.js       docs\app.js       > nul  &  copy /Y app.js       www\app.js       > nul
copy /Y manifest.json docs\manifest.json > nul &  copy /Y manifest.json www\manifest.json > nul
copy /Y sw.js        docs\sw.js        > nul  &  copy /Y sw.js        www\sw.js        > nul
copy /Y citizen.js   docs\citizen.js   > nul  &  copy /Y citizen.js   www\citizen.js   > nul
copy /Y manifest-citizen.json docs\manifest-citizen.json > nul & copy /Y manifest-citizen.json www\manifest-citizen.json > nul
if exist ilgu xcopy /Y /E /I ilgu docs\ilgu > nul
if exist ilgu xcopy /Y /E /I ilgu www\ilgu  > nul
if exist icon-192.png      copy /Y icon-192.png       docs\icon-192.png       > nul  &  copy /Y icon-192.png       www\icon-192.png       > nul
if exist icon-512.png      copy /Y icon-512.png       docs\icon-512.png       > nul  &  copy /Y icon-512.png       www\icon-512.png       > nul
if exist facilities.js     copy /Y facilities.js       docs\facilities.js      > nul  &  copy /Y facilities.js       www\facilities.js      > nul
if exist facilities-data.js copy /Y facilities-data.js docs\facilities-data.js > nul  &  copy /Y facilities-data.js www\facilities-data.js > nul
if exist facilities-data-v2.js copy /Y facilities-data-v2.js docs\facilities-data-v2.js > nul  &  copy /Y facilities-data-v2.js www\facilities-data-v2.js > nul
if exist layout-learn.js   copy /Y layout-learn.js   docs\layout-learn.js   > nul  &  copy /Y layout-learn.js   www\layout-learn.js   > nul
if exist pdf.min.js        copy /Y pdf.min.js          docs\pdf.min.js         > nul  &  copy /Y pdf.min.js          www\pdf.min.js         > nul
if exist pdf.worker.min.js copy /Y pdf.worker.min.js  docs\pdf.worker.min.js  > nul  &  copy /Y pdf.worker.min.js  www\pdf.worker.min.js  > nul
if exist report-guide.pdf  copy /Y report-guide.pdf   docs\report-guide.pdf   > nul  &  copy /Y report-guide.pdf   www\report-guide.pdf   > nul
if exist image xcopy /Y /E /I image docs\image > nul
if exist image xcopy /Y /E /I image www\image  > nul
if exist assets xcopy /Y /E /I assets docs\assets > nul
if exist assets xcopy /Y /E /I assets www\assets  > nul
if exist video xcopy /Y /E /I video docs\video > nul
if exist video xcopy /Y /E /I video www\video  > nul
if exist loading xcopy /Y /E /I loading docs\loading > nul
if exist loading xcopy /Y /E /I loading www\loading  > nul
if exist documents xcopy /Y /E /I documents docs\documents > nul
if exist documents xcopy /Y /E /I documents www\documents  > nul
if not exist .nojekyll     type nul > .nojekyll
if not exist docs\.nojekyll type nul > docs\.nojekyll
if not exist www\.nojekyll  type nul > www\.nojekyll
echo       Done

:: Bump service worker cache version
echo [3/4] Updating cache version...
powershell -NoProfile -Command "$f=Join-Path (Get-Location).Path 'sw.js'; $enc=New-Object System.Text.UTF8Encoding($false); $c=[System.IO.File]::ReadAllText($f,[System.Text.Encoding]::UTF8); if($c -match 'fireapp-v(\d+)'){$n=[int]$matches[1]+1; $r='fireapp-v'+$n; $c=$c -replace 'fireapp-v\d+', $r; [System.IO.File]::WriteAllText($f,$c,$enc); Write-Host (' sw.js -> ' + $r)}"
powershell -NoProfile -Command "$f=Join-Path (Get-Location).Path 'docs\sw.js'; $enc=New-Object System.Text.UTF8Encoding($false); $c=[System.IO.File]::ReadAllText($f,[System.Text.Encoding]::UTF8); if($c -match 'fireapp-v(\d+)'){$n=[int]$matches[1]+1; $r='fireapp-v'+$n; $c=$c -replace 'fireapp-v\d+', $r; [System.IO.File]::WriteAllText($f,$c,$enc); Write-Host (' docs\sw.js -> ' + $r)}"
powershell -NoProfile -Command "$f=Join-Path (Get-Location).Path 'www\sw.js'; if(Test-Path $f){$enc=New-Object System.Text.UTF8Encoding($false); $c=[System.IO.File]::ReadAllText($f,[System.Text.Encoding]::UTF8); if($c -match 'fireapp-v(\d+)'){$n=[int]$matches[1]+1; $r='fireapp-v'+$n; $c=$c -replace 'fireapp-v\d+', $r; [System.IO.File]::WriteAllText($f,$c,$enc); Write-Host (' www\sw.js -> ' + $r)}}"
echo       Done

:: Git commit and push
echo [4/4] Pushing to GitHub...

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

git commit -m "update: web deploy" --allow-empty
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

echo.
echo ================================
echo  Done! Reflected in 1-2 min
echo  https://fire-assistant.github.io/app
echo ================================
echo.
pause
