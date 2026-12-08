# TeamFinder

Веб-приложение для поиска тиммейтов к дипломному проекту и хакатону.

> Проект в разработке. Сейчас готова база данных (PostgreSQL) с моделями, миграциями и тестовыми данными.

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

Админка: http://127.0.0.1:8000/admin/ (логин `admin`, пароль `admin12345`).

Команда и роли: [ROLES.md](ROLES.md).
