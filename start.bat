@echo off
cd /d "%~dp0backend"
echo Starting Python-C Converter server...

where py >nul 2>&1 && (py server.py & goto :done)
where python3 >nul 2>&1 && (python3 server.py & goto :done)
where python >nul 2>&1 && (python server.py & goto :done)

echo.
echo Python not found. Install Python 3 from https://www.python.org/downloads/
echo Or use Node: cd backend ^&^& npm install ^&^& npm start
pause
exit /b 1

:done
if errorlevel 1 pause
