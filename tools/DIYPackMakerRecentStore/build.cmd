@echo off
setlocal
dotnet publish "%~dp0DIYPackMakerRecentStore.csproj" -c Release -r win-x64 --self-contained false -o "%~dp0bin"
if errorlevel 1 exit /b %errorlevel%
echo.
echo 已生成：%~dp0bin\DIYPackMakerRecentStore.exe
