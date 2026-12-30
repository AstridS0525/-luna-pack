@echo off
chcp 65001 >nul
cd /d "%~dp0"
node "Luna-Restore.mjs" %1
pause