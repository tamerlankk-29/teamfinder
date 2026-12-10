# Архитектура TeamFinder

## Схема системы (трёхуровневая архитектура)

```mermaid
flowchart LR
    subgraph Client["Presentation / Frontend"]
        B["Браузер<br/>(десктоп и телефон)"]
        R["React SPA (Vite)<br/>pages, components,<br/>AuthContext, api/client.js"]
        B --> R
    end

    subgraph Server["Application / Backend (Django)"]
        U["urls.py<br/>(routes)"]
        M["Middleware<br/>CORS, JWT-аутентификация,<br/>permissions"]
        V["views.py<br/>(controllers)"]
        S["serializers.py<br/>(validators)"]
        SV["services.py<br/>(бизнес-логика)"]
        E["exceptions.py<br/>(единый формат ошибок)"]
        U --> M --> V
        V --> S
        V --> SV
        V -.-> E
    end

    subgraph Data["Data Layer"]
        O["Django ORM<br/>models.py + migrations"]
        P[("PostgreSQL 16<br/>(Docker)")]
        F[["media/<br/>аватарки, студбилеты"]]
        O --> P
    end

    R -- "HTTP/JSON (REST)<br/>GET POST PATCH DELETE<br/>Authorization: Bearer JWT" --> U
    SV --> O
    S --> O
    V --> F
    A["Django Admin<br/>(администратор)"] --> O
```

## Слои и модули

| Слой | Модуль | Что делает |
|---|---|---|
| Presentation | `frontend/src/pages` | Страницы: вход, регистрация, команды, тиммейты, преподаватели, заявки, профиль |
| Presentation | `frontend/src/components` | Переиспользуемые компоненты: `Layout`, `FormField`, `StateViews` (загрузка/ошибка/пусто), `Pagination`, `TeamCard`, `StatusBadge` |
| Presentation | `frontend/src/api/client.js` | Единая точка запросов к API, JWT-токены, обновление токена, понятные сообщения об ошибках |
| Presentation | `frontend/src/config.js` | Адрес API и настройки (из `frontend/.env`), без повторения в коде |
| Application | `backend/api/urls.py` | Маршруты REST API |
| Application | `backend/api/views.py` | Контроллеры: принимают запрос, вызывают сервис, возвращают JSON |
| Application | `backend/api/serializers.py` | Валидация входных данных и формат ответа |
| Application | `backend/api/services.py` | Бизнес-логика: команды, заявки, приглашения, лимит участников |
| Application | `backend/api/permissions.py` | Права: только преподаватель создаёт темы, только владелец меняет команду |
| Application | `backend/api/exceptions.py` | Централизованная обработка ошибок, безопасные сообщения без деталей сервера |
| Application | `backend/api/filters.py`, `pagination.py` | Поиск, фильтры, сортировка, пагинация |
| Data | `backend/core/models.py` | Сущности, связи, ограничения уникальности, индексы |
| Data | `backend/core/migrations` | Миграции схемы БД |
| Data | `backend/core/management/commands/seed_demo.py` | Начальные (демо) данные |
| Authentication | `djangorestframework-simplejwt` | Вход, выдача и обновление JWT; пароли хранятся как хэш (PBKDF2) |
| Testing | `backend/tests`, `frontend/e2e` | Unit, API/интеграционные, тесты авторизации, E2E (Playwright) |
| Infrastructure | `docker-compose.yml`, `.env` | PostgreSQL в Docker, секреты в переменных окружения |

## Модель данных (ER-диаграмма)

```mermaid
erDiagram
    UNIVERSITY ||--o{ USER : "учится / работает"
    USER ||--o{ TOPIC : "преподаватель предлагает"
    USER ||--o{ TEAM : "создаёт (owner)"
    TEAM ||--o{ TEAM_MEMBER : "состав"
    USER ||--o{ TEAM_MEMBER : "участвует"
    TEAM ||--o{ TEACHER_APPLICATION : "отправляет"
    USER ||--o{ TEACHER_APPLICATION : "получает (teacher)"
    TOPIC |o--o{ TEACHER_APPLICATION : "по теме"
    TEAM ||--o{ JOIN_REQUEST : "получает"
    USER ||--o{ JOIN_REQUEST : "подаёт"
    TEAM ||--o{ INVITATION : "отправляет"
    USER ||--o{ INVITATION : "приглашённый"

    UNIVERSITY {
        bigint id PK
        varchar name UK
        varchar city
    }
    USER {
        bigint id PK
        varchar username UK
        varchar email UK
        varchar password "хэш"
        varchar role "student | teacher"
        bigint university_id FK
        varchar school
        varchar specialty
        varchar gender
        text bio
        varchar student_card "файл"
        bool is_verified
        bool is_staff "администратор"
    }
    TOPIC {
        bigint id PK
        bigint teacher_id FK
        varchar title "UK вместе с teacher"
        text description
        bool is_open
    }
    TEAM {
        bigint id PK
        varchar name UK
        varchar avatar "файл"
        varchar project_topic
        text description
        text requirements
        varchar chat_link
        smallint max_members
        bool is_open
        bigint owner_id FK
    }
    TEAM_MEMBER {
        bigint id PK
        bigint team_id FK
        bigint user_id FK
        varchar role "owner | member"
    }
    TEACHER_APPLICATION {
        bigint id PK
        bigint team_id FK
        bigint teacher_id FK
        bigint topic_id FK "nullable"
        varchar topic_title
        text letter
        bigint sender_id FK
        varchar status
    }
    JOIN_REQUEST {
        bigint id PK
        bigint team_id FK
        bigint user_id FK
        text message
        varchar status
    }
    INVITATION {
        bigint id PK
        bigint team_id FK
        bigint invited_user_id FK
        bigint invited_by_id FK
        varchar status
    }
```

**Ограничения и индексы**

- Уникальные: `User.username`, `User.email`, `University.name`, `Team.name`, пара `(team, user)` в `TeamMember`, пара `(teacher, title)` в `Topic`.
- Частичные уникальные (только для `status = pending`): одна активная заявка команды к одному преподавателю, одна активная заявка студента в команду, одно активное приглашение.
- Индексы: `User.role`, `User.specialty`, `User.school` (поиск тиммейтов), `Team(is_open, created_at)` (список команд), `(teacher, status)`, `(team, status)`, `(invited_user, status)` (входящие).
- Внешние ключи с `CASCADE` (удаление команды удаляет её участников и заявки) и `SET NULL` (университет, тема).
