@echo off
setlocal enabledelayedexpansion

echo.
echo   Food Ordering POS - Single Command Setup
echo   =========================================
echo.

:: ── Check prerequisites ────────────────────────────────────
where docker >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo   [ERROR] Docker is not installed.
    echo   Install Docker Desktop from: https://www.docker.com/products/docker-desktop
    exit /b 1
)

docker info >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo   [ERROR] Docker daemon is not running.
    echo   Please start Docker Desktop and try again.
    exit /b 1
)

:: ── Setup .env ─────────────────────────────────────────────
if not exist .env (
    copy .env.example .env >nul
    echo   [OK] Created .env from .env.example
) else (
    echo   [OK] .env already exists
)

:: ── Start containers ───────────────────────────────────────
echo   [..] Building and starting containers...
docker compose up --build -d

:: ── Wait for backend health check ──────────────────────────
echo   [..] Waiting for services to be ready...
set READY=false
for /L %%i in (1,1,30) do (
    curl -sf http://localhost:3000/api/health >nul 2>nul
    if !ERRORLEVEL! equ 0 (
        set READY=true
        goto :health_ok
    )
    timeout /t 2 /nobreak >nul
)

if "%READY%"=="false" (
    echo   [ERROR] Backend did not become healthy within 60 seconds.
    echo   Check logs: docker compose logs backend
    exit /b 1
)

:health_ok
echo   [OK] Backend is healthy!

:: ── Seed database ──────────────────────────────────────────
echo   [..] Seeding database with sample data...
docker compose exec -T backend npm run seed

:: ── Done ───────────────────────────────────────────────────
echo.
echo   ================================================
echo     Food Ordering POS is running!
echo   ================================================
echo.
echo   API Base URL:  http://localhost:3000/api
echo   Health Check:  http://localhost:3000/api/health
echo.
echo   Mock Users (POST /api/auth/login):
echo     admin1   - Charlie Admin  (ADMIN, full access)
echo     manager1 - Alice Manager  (MANAGER, Downtown branch)
echo     manager2 - Diana Manager  (MANAGER, Mall branch)
echo     staff1   - Bob Staff      (STAFF, Downtown branch)
echo.
echo   Seeded Data:
echo     1 Store, 2 Branches, 11 Items, 27+ Variants
echo.
echo   API Collections:
echo     Bruno:   Open bruno/ folder in Bruno app
echo     Postman: Import postman-collection\*.json
echo.
echo   Commands:
echo     Run tests:  docker compose exec backend npm test
echo     View logs:  docker compose logs -f backend
echo     Stop:       docker compose down
echo     Stop+wipe:  docker compose down -v
echo   ================================================
echo.

endlocal
