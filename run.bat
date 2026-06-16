@echo off
rem Start Vite dev server in a new Command Prompt window from the repository root
cd /d "%~dp0"
start "2Kgame Dev" cmd /k "npm run dev"
