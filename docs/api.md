# REST API

- Базовый адрес: `http://localhost:8000/api/`
- Интерактивная документация (Swagger UI): `http://localhost:8000/api/docs/`
- Спецификация OpenAPI 3: [`openapi.yaml`](openapi.yaml) (обновить: `python manage.py spectacular --file ../docs/openapi.yaml`)

## Авторизация

1. `POST /api/auth/login/` с `{"username": "...", "password": "..."}` → `{"access": "...", "refresh": "..."}`.
2. Во все закрытые запросы добавляется заголовок `Authorization: Bearer <access>`.
3. Access-токен живёт 2 часа, refresh 7 дней: `POST /api/auth/refresh/` с `{"refresh": "..."}`.

## Эндпоинты

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| POST | `/auth/register/` | все | Регистрация студента (multipart: можно приложить `student_card`) |
| POST | `/auth/login/` | все | Вход, выдача JWT |
| POST | `/auth/refresh/` | все | Обновление access-токена |
| GET, PATCH | `/auth/me/` | авторизованный | Мой профиль |
| GET | `/universities/` | все | Список университетов |
| GET | `/students/` | авторизованный | Найти тиммейта. Фильтры: `specialty`, `school`, `gender`, `university`, `search`, `ordering`, `page` |
| GET | `/students/{id}/` | авторизованный | Профиль студента |
| GET | `/teachers/`, `/teachers/{id}/` | авторизованный | Преподаватели и их темы |
| GET, POST | `/topics/` | POST только преподаватель | Темы преподавателей |
| GET, PUT, PATCH, DELETE | `/topics/{id}/` | изменять может автор | Тема |
| GET, POST | `/teams/` | авторизованный | Команды. Фильтры: `search`, `is_open`, `has_places`, `mine`, `ordering`, `page`, `page_size` |
| GET, PUT, PATCH, DELETE | `/teams/{id}/` | изменять может создатель | Команда |
| POST | `/teams/{id}/join/` | студент | Подать заявку на вступление `{"message": "..."}` |
| POST | `/teams/{id}/invite/` | создатель команды | Пригласить студента `{"username": "..."}` |
| POST | `/teams/{id}/leave/` | участник | Выйти из команды |
| POST | `/teams/{id}/remove-member/` | создатель | Исключить участника: `{"user": <id>}` |
| GET, POST | `/applications/` | авторизованный | Заявки преподавателю (преподаватель видит входящие, студент — заявки своих команд) |
| GET, PATCH | `/applications/{id}/` | PATCH только преподаватель-адресат | `{"status": "accepted" \| "rejected"}` |
| GET | `/join-requests/?box=incoming\|outgoing` | авторизованный | Заявки на вступление |
| GET, PATCH | `/join-requests/{id}/` | PATCH только создатель команды | Принять / отклонить |
| GET | `/invitations/?box=incoming\|outgoing` | авторизованный | Приглашения |
| GET, PATCH | `/invitations/{id}/` | PATCH только приглашённый | Принять / отклонить |

## Формат ответов

Список с пагинацией:
```json
{"count": 12, "next": "http://localhost:8000/api/teams/?page=2", "previous": null, "results": [ ... ]}
```

Ошибка (всегда одинаковая структура):
```json
{"error": {"code": "validation_error", "message": "Название должно быть не короче 3 символов.", "details": {"name": ["..."]}}}
```

| Код | Когда |
|---|---|
| 200 / 201 / 204 | Успех / создано / удалено |
| 400 | Ошибка валидации (`validation_error`) |
| 401 | Нет или истёк токен (`not_authenticated`) |
| 403 | Нет прав (`permission_denied`) |
| 404 | Не найдено (`not_found`) |
| 409 | Конфликт уникальности (`conflict`) |
| 500 | Внутренняя ошибка (`server_error`, без деталей) |
