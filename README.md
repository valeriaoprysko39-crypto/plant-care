# Зелёный уход — сервис ухода за растениями (УП05 + УП08, вариант 092)

Стек: FastAPI + SQLAlchemy + SQLite (бэкенд), React + Vite (интерфейс).

## Запуск (два терминала)
```bash
# 1. Бэкенд
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m uvicorn backend.main:app --reload

# 2. Фронтенд
cd frontend && npm install && npm run dev
```
Сайт: http://localhost:5173, админка: http://localhost:5173/#admin (пароль `admin123`), API: http://127.0.0.1:8000/docs

## Сборка в один сервер
`cd frontend && npm run build`, затем только бэкенд: http://127.0.0.1:8000

## Тесты
`python -m pytest -v tests`

## Таблицы
clients, services, specialists, slots, bookings (backend/db.py).
