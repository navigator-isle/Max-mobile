@echo off
REM Max-Social deploy. Run from this folder after the one-time setup in README.md
call npm install
call npx wrangler deploy
pause
