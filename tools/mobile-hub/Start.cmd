@echo off
setlocal
cd /d "%~dp0"
title CRADLE - Mobile Hub 2
echo CRADLE   /   MOBILE HUB   Windows 11 x64
echo.
echo This launcher uses portable Python and optional scrcpy, in this folder only.
echo No administrator rights needed. Use a trusted, writable folder.
if not exist "runtime\python.exe" (
  choice /m "Download Python 3.13.12 from python.org and verify SHA256"
  if errorlevel 2 goto end
  call :download "https://www.python.org/ftp/python/3.13.12/python-3.13.12-embed-amd64.zip" "76f238f606250c87c6beac75dccd35ee99070a13490555936abb6cb64ecce3d0" "runtime"
  if errorlevel 1 goto fail
)
if not exist "mirror\scrcpy-win64-v5.1\scrcpy.exe" (
  choice /m "Download scrcpy 5.1 with Android ADB from Genymobile GitHub and verify SHA256"
  if not errorlevel 2 (
    call :download "https://github.com/Genymobile/scrcpy/releases/download/v5.1/scrcpy-win64-v5.1.zip" "c605b06a5875f54dcceecc499dcee0eca0e3102ecfacf738660c12dbcbdc78d4" "mirror"
    if errorlevel 1 goto fail
  )
)
"runtime\python.exe" -I -u cradle_bridge.py --open
goto end
:download
set "SOURCE=%~1"
set "DIGEST=%~2"
set "DEST=%~3"
powershell.exe -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; $tmp=Join-Path $env:TEMP ([guid]::NewGuid().ToString()+'.zip'); try { Invoke-WebRequest -UseBasicParsing -Uri $env:SOURCE -OutFile $tmp; if((Get-FileHash -Algorithm SHA256 -LiteralPath $tmp).Hash -ne $env:DIGEST){throw 'SHA256 mismatch'}; Expand-Archive -LiteralPath $tmp -DestinationPath $env:DEST -Force } finally { Remove-Item -LiteralPath $tmp -ErrorAction SilentlyContinue }"
exit /b %errorlevel%
:fail
echo Download failed. Check the connection and verify the official release before retrying.
:end
pause
