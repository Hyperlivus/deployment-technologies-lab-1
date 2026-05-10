# Лабораторна робота №1 — mywebapp (Notes Service)

## Розрахунок варіанту (N = 21)

| Формула | Розрахунок | Значення | Опис |
|---------|-----------|----------|------|
| V2 = (N % 2) + 1 | (21 % 2) + 1 | **2** | Конфіг: YAML-файл · БД: PostgreSQL |
| V3 = (N % 3) + 1 | (21 % 3) + 1 | **1** | Застосунок: Notes Service |
| V5 = (N % 5) + 1 | (21 % 5) + 1 | **2** | Порт: **5200** |

### Підсумок варіанту

| Параметр | Значення |
|----------|----------|
| Застосунок | Notes Service |
| Порт застосунку | 5200 (слухає на 127.0.0.1) |
| Конфігурація | `/etc/mywebapp/config.yaml` |
| База даних | PostgreSQL (слухає на 127.0.0.1:5432) |
| Reverse proxy | nginx на 0.0.0.0:80 |

---

## Веб-застосунок

### Призначення

Простий REST-сервіс для збереження та перегляду текстових нотаток.

### Технологічний стек

| Компонент | Технологія |
|-----------|-----------|
| Мова | TypeScript (Node.js 20) |
| Фреймворк | Fastify 4 |
| База даних | PostgreSQL (драйвер `pg`) |
| Конфігурація | YAML (`js-yaml`) |

### Структура проєкту

```
app/
├── scripts/
│   └── copy-html.js                  # копіює *.html з src/ → dist/ після tsc
├── src/
│   ├── index.ts                      # точка входу, socket activation
│   ├── app.ts                        # Fastify-екземпляр, реєстрація роутів
│   ├── config.ts                     # читає config.yaml
│   ├── db/
│   │   ├── client.ts                 # pg.Pool (singleton)
│   │   └── migrate.ts                # скрипт міграції БД
│   └── modules/
│       ├── notes/
│       │   ├── dal.ts                # SQL-запити
│       │   ├── service.ts            # бізнес-логіка і валідація
│       │   ├── route.ts              # Fastify-роути, обробка Accept
│       │   └── templates/
│       │       ├── list.html         # список нотаток
│       │       ├── detail.html       # детальний перегляд нотатки
│       │       └── created.html      # підтвердження створення
│       ├── health/
│       │   ├── route.ts              # GET /health/alive, /health/ready
│       │   └── service.ts            # перевірка з'єднання з БД
│       └── root/
│           ├── route.ts              # GET /
│           └── templates/
│               └── index.html        # список ендпоінтів
├── package.json
└── tsconfig.json
```

### Модель даних

| Поле | Тип | Опис |
|------|-----|------|
| `id` | integer | Первинний ключ (auto-increment) |
| `title` | varchar(255) | Заголовок нотатки |
| `content` | text | Вміст нотатки |
| `created_at` | timestamptz | Час створення (UTC) |

### API-ендпоінти

| Метод | Шлях | Опис |
|-------|------|------|
| GET | `/` | HTML-сторінка зі списком усіх ендпоінтів (тільки HTML) |
| GET | `/notes` | Список усіх нотаток (id, title) |
| POST | `/notes` | Створити нову нотатку |
| GET | `/notes/:id` | Повний вміст нотатки |
| GET | `/health/alive` | Liveness probe — завжди повертає 200 OK |
| GET | `/health/ready` | Readiness probe — 200 якщо БД доступна, інакше 500 |

#### Узгодження формату відповіді (Accept header)

Усі бізнес-ендпоінти перевіряють заголовок `Accept`:

- `Accept: text/html` → проста HTML-сторінка (без JS, без стилів; списки — у `<table>`)
- `Accept: application/json` (за замовчуванням) → JSON

#### POST /notes — тіло запиту

```json
{ "title": "Моя нотатка", "content": "Текст нотатки" }
```

Також підтримується `application/x-www-form-urlencoded` з полями `title` та `content`.

---

## Налаштування середовища розробки

### Вимоги

- Node.js 20+
- PostgreSQL 14+

### Локальний запуск

```bash
# 1. Перейти до директорії застосунку
cd app

# 2. Встановити залежності
npm install

# 3. Створити локальний конфіг
cp ../config/config.yaml.template /tmp/mywebapp-config.yaml
# Відредагувати /tmp/mywebapp-config.yaml — вказати пароль до локальної БД

# 4. Створити локальну БД
createdb mywebapp_dev

# 5. Вказати шлях до конфігу через змінну середовища
export MYWEBAPP_CONFIG=/tmp/mywebapp-config.yaml

# 6. Виконати міграцію
npm run dev:migrate

# 7. Запустити застосунок у режимі розробки
npm run dev
# Застосунок доступний на http://127.0.0.1:5200
```

### Збірка для production

```bash
cd app
npm run build
# Компільований JS знаходиться у dist/
# HTML-шаблони автоматично копіюються з src/ → dist/
```

### Змінні середовища

| Змінна | За замовчуванням | Опис |
|--------|-----------------|------|
| `MYWEBAPP_CONFIG` | `/etc/mywebapp/config.yaml` | Шлях до YAML-конфігу |

### Формат конфігураційного файлу

```yaml
host: 127.0.0.1
port: 5200

database:
  host: 127.0.0.1
  port: 5432
  name: mywebapp
  user: mywebapp
  password: секрет
```

---

## Запуск через Docker Compose

### Вимоги

- [Docker](https://docs.docker.com/get-docker/) 24+
- [Docker Compose](https://docs.docker.com/compose/) v2 (вбудований у Docker Desktop та сучасні версії Docker)

### Структура Docker-файлів

```
lab_1/
├── docker-compose.yml          # оркестрація трьох сервісів
├── .env.example                # шаблон змінних середовища
├── app/
│   ├── Dockerfile              # multi-stage build (builder → production)
│   └── entrypoint.sh           # генерує config.yaml з env, запускає migrate → app
└── docker/
    └── nginx/
        └── nginx.conf          # конфіг nginx для Docker-мережі
```

### Архітектура в Docker

```
Клієнт
  │
  ▼ :80 (відкритий назовні)
nginx (контейнер)
  │  відкриває: /  та  /notes*
  ▼ app:5200 (тільки всередині мережі mywebapp-net)
app (контейнер, Fastify)
  │  міграція виконується при старті
  ▼ db:5432 (тільки всередині мережі mywebapp-net)
db (контейнер, PostgreSQL 16)
  │
  ▼ named volume: postgres-data
```

Всі три сервіси ізольовані в окремій мережі `mywebapp-net`. Порт 5432 та 5200 недоступні з хост-машини.

### Запуск

```bash
# 1. Скопіювати шаблон змінних та задати пароль БД
cp .env.example .env
# Відредагувати .env — змінити DB_PASSWORD на довільний надійний пароль

# 2. Підняти всі сервіси
docker compose up -d

# 3. Перевірити, що всі контейнери запущені
docker compose ps
```

Після старту застосунок доступний на `http://localhost`.

Перший запуск будує Docker-образ застосунку (~1-2 хв). Повторні запуски використовують кеш.

### Зупинка та перезапуск

```bash
# Зупинити контейнери (дані БД зберігаються)
docker compose down

# Перезапустити конкретний сервіс
docker compose restart app

# Переглянути логи
docker compose logs -f
docker compose logs -f app
```

### Персистентність даних

Дані PostgreSQL зберігаються у named volume `postgres-data`, що відповідає директорії `/var/lib/docker/volumes/` на хост-машині.

| Подія | Чи зберігаються дані |
|-------|----------------------|
| `docker compose down` | Так |
| `docker compose restart` | Так |
| `docker rm` (видалення контейнера) | Так |
| Перезавантаження системи | Так |
| `docker compose down -v` | **Ні** — явне видалення volume |

### Перезбірка образу після змін у коді

```bash
docker compose build app
docker compose up -d
```

### Тестування Docker-розгортання

```bash
# Кореневий ендпоінт — HTML
curl -H 'Accept: text/html' http://localhost/

# Список нотаток — JSON
curl -H 'Accept: application/json' http://localhost/notes

# Створення нотатки
curl -X POST http://localhost/notes \
     -H 'Content-Type: application/json' \
     -d '{"title":"Docker нотатка","content":"Працює!"}'

# Перевірка readiness (напряму до контейнера app, минаючи nginx)
docker compose exec app wget -qO- http://localhost:5200/health/ready

# Health-ендпоінти НЕ доступні через nginx
curl http://localhost/health/alive   # очікується: 404

# Підключення до БД всередині контейнера
docker compose exec db psql -U mywebapp -d mywebapp
```

---

## Розгортання

### Базовий образ ВМ

Офіційний образ **Ubuntu 24.04 LTS**:

- ISO для встановлення: <https://releases.ubuntu.com/24.04/ubuntu-24.04-live-server-amd64.iso>
- Cloud-образ (QEMU/KVM): <https://cloud-images.ubuntu.com/noble/current/noble-server-cloudimg-amd64.img>

### Вимоги до ресурсів ВМ

| Ресурс | Мінімум |
|--------|---------|
| CPU | 1 vCPU |
| RAM | 1 ГБ |
| Диск | 10 ГБ |
| Мережа | 1 мережевий адаптер (NAT або bridged) |

Спеціального розбиття диску не потрібно — стандартне розбиття Ubuntu підходить.

### Облікові записи на ВМ

Після запуску скрипта встановлення обліковий запис `ubuntu` блокується. Доступні лише:

| Користувач | Пароль за замовчуванням | Доступ |
|------------|------------------------|--------|
| `student` | `12345678` (змінити при першому вході) | sudo |
| `teacher` | `12345678` (змінити при першому вході) | sudo |
| `operator` | `12345678` (змінити при першому вході) | обмежений sudo |

Підключення по SSH:

```bash
ssh student@<IP-адреса-ВМ>
```

### Запуск скрипта встановлення

```bash
# 1. Скопіювати репозиторій на ВМ (з хост-машини)
scp -r lab_1/ student@<IP-адреса-ВМ>:~/lab_1

# 2. Підключитися до ВМ
ssh student@<IP-адреса-ВМ>

# 3. Запустити скрипт встановлення
cd ~/lab_1
sudo bash deploy/install.sh
```

Скрипт виконує наступні дії:
1. Встановлює Node.js 20 (через NodeSource), nginx, postgresql
2. Створює користувачів: `student`, `teacher`, `mywebapp`, `operator`
3. Створює БД PostgreSQL та окремого DB-користувача з випадковим паролем
4. Копіює файли застосунку до `/opt/mywebapp`, встановлює npm-залежності та збирає TypeScript
5. Записує `/etc/mywebapp/config.yaml`
6. Встановлює та запускає `mywebapp.socket` + `mywebapp.service` (systemd socket activation)
7. Налаштовує nginx як reverse proxy на порту 80
8. Налаштовує обмежені sudo-права для `operator`
9. Створює `/home/student/gradebook` зі значенням `21`
10. Блокує обліковий запис `ubuntu`

---

## Архітектура системи

```
Клієнт
  │
  ▼ :80
nginx (0.0.0.0:80)
  │  відкриває назовні: /  та  /notes*
  ▼ :5200
mywebapp — Fastify (127.0.0.1:5200)
  │  запускається через systemd socket activation
  ▼ :5432
PostgreSQL (127.0.0.1:5432)
```

### Systemd socket activation

`mywebapp.socket` створює TCP-сокет на `127.0.0.1:5200`.  
`mywebapp.service` запускається за першим вхідним з'єднанням.  
Node.js-процес отримує вже відкритий сокет через `LISTEN_FDS=1` (fd 3) і не виконує `bind()` самостійно.

### Користувачі системи

| Користувач | Shell | Призначення |
|------------|-------|-------------|
| `student` | bash | Розробник; повний sudo |
| `teacher` | bash | Перевіряючий; повний sudo |
| `mywebapp` | nologin | Системний користувач для запуску застосунку |
| `operator` | bash | Керування сервісом; обмежений sudo |

#### Дозволені команди для operator

```bash
sudo systemctl start   mywebapp
sudo systemctl stop    mywebapp
sudo systemctl restart mywebapp
sudo systemctl status  mywebapp
sudo systemctl reload  nginx
```

---

## Тестування розгорнутої системи

```bash
# Liveness probe (напряму до застосунку)
curl http://127.0.0.1:5200/health/alive

# Readiness probe
curl http://127.0.0.1:5200/health/ready

# Кореневий ендпоінт (через nginx) — HTML
curl -H 'Accept: text/html' http://<IP-адреса-ВМ>/

# Список нотаток — JSON (через nginx)
curl -H 'Accept: application/json' http://<IP-адреса-ВМ>/notes

# Список нотаток — HTML (через nginx)
curl -H 'Accept: text/html' http://<IP-адреса-ВМ>/notes

# Створення нотатки (JSON)
curl -X POST http://<IP-адреса-ВМ>/notes \
     -H 'Content-Type: application/json' \
     -d '{"title":"Перша нотатка","content":"Привіт, світ!"}'

# Створення нотатки (form-encoded)
curl -X POST http://<IP-адреса-ВМ>/notes \
     -d 'title=Друга нотатка&content=Вміст нотатки'

# Отримання нотатки за id — JSON
curl -H 'Accept: application/json' http://<IP-адреса-ВМ>/notes/1

# Отримання нотатки за id — HTML
curl -H 'Accept: text/html' http://<IP-адреса-ВМ>/notes/1

# Health-ендпоінти НЕ повинні бути доступні через nginx
curl http://<IP-адреса-ВМ>/health/alive   # очікується: 404
curl http://<IP-адреса-ВМ>/health/ready   # очікується: 404

# Керування сервісом від імені operator
ssh operator@<IP-адреса-ВМ>
sudo systemctl status  mywebapp
sudo systemctl restart mywebapp
sudo systemctl reload  nginx

# Перевірка gradebook
cat /home/student/gradebook   # має вивести: 21

# Перевірка блокування ubuntu
sudo passwd -S ubuntu | grep -E ' L '
```