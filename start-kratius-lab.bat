@echo off
title Kratius Security Lab Server
cd /d "%~dp0"
echo Starting Kratius Security Lab on http://127.0.0.1:8090 ...
start "" "http://127.0.0.1:8090"
node server.js
pause
