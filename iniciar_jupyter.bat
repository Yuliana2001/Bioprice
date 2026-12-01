@echo off
REM Start Jupyter Lab - Desde navegador
REM Este archivo inicia Jupyter en tu navegador automáticamente

echo.
echo ========================================
echo   BioPrice - Jupyter Lab Launcher
echo ========================================
echo.

cd /d "%~dp0"

echo Iniciando Jupyter Lab...
echo.
echo Se abrirá automáticamente en tu navegador en:
echo   http://localhost:8888
echo.
echo Para detener: Presiona Ctrl+C en esta ventana
echo.

REM Usar la ruta completa a jupyter-lab.exe
"C:\Users\yulia\AppData\Local\Python\pythoncore-3.15-64\Scripts\jupyter-lab.exe" --notebook-dir="notebook" --open

pause
