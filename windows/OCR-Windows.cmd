@echo off
powershell.exe -NoProfile -STA -File "%~dp0OCR-Windows.ps1"
if errorlevel 1 pause
