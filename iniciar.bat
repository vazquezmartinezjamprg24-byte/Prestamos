@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ================================================
echo  PRESTAMOS DEL LABORATORIO DE COMPUTACION
echo ================================================
where node >nul 2>nul
if errorlevel 1 (
  echo No se encontro Node.js. Instala Node.js 22.5 o superior y vuelve a intentar.
  pause
  exit /b 1
)
echo Abriendo el navegador en http://localhost:3000
start "" /min cmd /c "timeout /t 2 >nul & start http://localhost:3000"
echo.
echo Para cerrar el servidor, presiona Ctrl + C en esta ventana.
echo Clave inicial del encargado: computacion200
echo.
node servidor.mjs
pause
