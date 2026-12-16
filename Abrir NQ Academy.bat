@echo off
rem Abre NQ Academy en este equipo: enciende el puente local si hace falta y abre la pagina. No envia ordenes.
title NQ Academy - puente local (no cierres esta ventana)
cd /d "%~dp0"
netstat -ano | findstr /C:":8765 " | findstr LISTENING >nul && (start "" http://127.0.0.1:8765/ & exit /b)
start "" /b cmd /c "timeout /t 2 >nul & start http://127.0.0.1:8765/"
node bridge\puente.mjs --grabar C:\datos-locales\eventos
echo El puente se cerro. Si fue un error, copia el mensaje de arriba.
pause
