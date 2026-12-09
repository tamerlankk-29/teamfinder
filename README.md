# TeamFinder

Веб-приложение для поиска тиммейтов к дипломному проекту и хакатону.

> Проект в разработке. Готовы база данных (PostgreSQL) и REST API с JWT-авторизацией. Фронтенд (React) в работе.

## Быстрый старт (база данных)

```bat
copy .env.example .env
docker compose up -d db
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

- Админка: http://127.0.0.1:8000/admin/ (логин `admin`, пароль `admin12345`).
- Документация API (Swagger): http://127.0.0.1:8000/api/docs/

## Фронтенд

```bat
cd frontend
copy .env.example .env
npm install
npm run dev
```

Откройте http://localhost:5173/ (демо-логин `tamerlan`, пароль `demo12345`).

## Тесты бэкенда

База данных должна быть запущена (`docker compose up -d db`).

```bat
cd backend
venv\Scripts\activate
pip install -r requirements-dev.txt
pytest
```

Команда и роли: [ROLES.md](ROLES.md).
