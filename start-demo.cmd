@echo off
title MODANO
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\run-demo.ps1" %*
if "%~1"=="" pause
