@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto no_node

node server.js --open
goto :eof

:no_node
echo.
echo  未找到 Node.js，将直接用默认浏览器打开本地文件。
echo  功能可正常使用，历史记录仍保存在本机浏览器。
echo.
start "" "%~dp0index.html"
