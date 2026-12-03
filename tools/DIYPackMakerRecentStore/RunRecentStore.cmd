@echo off
setlocal
set "APP=%~dp0bin\DIYPackMakerRecentStore.exe"
if not exist "%APP%" call "%~dp0build.cmd"
if not exist "%APP%" exit /b 1
"%APP%"
