@echo off
rem Opens NICKO from this folder without installing it.
if not exist "%~dp0files\nicko-windows.ps1" (
  echo NICKO cannot find its files. Unzip NICKO first: right-click the zip file,
  echo choose Extract All, then open this file from the folder that makes.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0files\nicko-windows.ps1" run
