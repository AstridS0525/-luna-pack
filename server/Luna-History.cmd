@echo off
chcp 65001 >nul
cd /d "%~dp0"
node "Luna-Backup.mjs" --history
pause