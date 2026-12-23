@echo off
chcp 65001 >nul
title Trinh doc va sua Markdown - Tai lieu Luan Van
cd /d "%~dp0"
python "md_editor_server.py"
if %errorlevel% neq 0 (
    echo Loi khi khoi dong server. Hay kiem tra Python da duoc cai dat chua.
    pause
)
