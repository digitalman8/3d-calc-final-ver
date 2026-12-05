@echo off
chcp 65001 >nul
title Calc3D — Calculadora de Custos de Impressao 3D
cd /d "%~dp0"

echo ==================================================
echo   Calc3D — Iniciando servidor local de producao
echo ==================================================
echo.

if not exist "dist\index.html" (
  echo [1/2] Build de producao nao encontrado. Compilando...
  call npm run build
  if errorlevel 1 (
    echo Erro ao compilar o projeto. Verifique se o Node.js esta instalado.
    pause
    exit /b 1
  )
)

echo [2/2] Abrindo http://localhost:3001 no navegador...
echo       Mantenha esta janela aberta enquanto usar o Calc3D.
echo       Para encerrar, feche esta janela ou pressione Ctrl+C.
echo.

start "" /b cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3001"
call npm start
pause
