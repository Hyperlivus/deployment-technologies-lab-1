# Ручне налаштування на GitHub

Цей документ описує кроки, які **не можна автоматизувати через код** і які потрібно виконати вручну в інтерфейсі GitHub.

---

## 1. Branch Protection Rules (захист гілки `master`)

**Навіщо:** заборонити merge PR, якщо lint/тести не пройшли.

1. Відкрийте репозиторій → **Settings** → **Branches**
2. Натисніть **Add branch ruleset** (або **Add rule** для classic rules)
3. У полі **Branch name pattern** введіть: `master`
4. Увімкніть такі опції:

   | Опція | Значення |
   |-------|----------|
   | Require a pull request before merging | ✅ |
   | Require status checks to pass before merging | ✅ |
   | → Status checks (додайте вручну після першого запуску CI): | `lint`, `test` |
   | Require branches to be up to date before merging | ✅ |
   | Do not allow bypassing the above settings | ✅ |
   | Restrict who can push to matching branches | опціонально |

5. Натисніть **Create** / **Save changes**

> **Важливо:** поля "lint" і "test" з'являться у випадаючому списку лише після того, як хоча б один раз запустяться відповідні GitHub Actions jobs. Спочатку збережіть правило без них, запустіть pipeline будь-яким комітом, а потім поверніться і додайте їх.

---

## 2. GitHub Secrets (для CI/CD pipeline)

**Навіщо:** зберігати чутливі дані (SSH-ключ, хости) поза кодом.

1. Відкрийте репозиторій → **Settings** → **Secrets and variables** → **Actions**
2. Натисніть **New repository secret** для кожного з наведених нижче:

| Назва секрету | Що вписати | Де взяти |
|---------------|-----------|----------|
| `TARGET_SSH_HOST` | IP-адреса або hostname вашої target VM | Панель керування ВМ (VirtualBox/cloud) |
| `TARGET_SSH_USER` | Ім'я SSH-користувача на target VM (напр. `ubuntu`) | Ви самі встановлюєте під час налаштування ВМ |
| `TARGET_SSH_KEY` | Вміст **приватного** SSH-ключа (`~/.ssh/id_ed25519`) | Генерується командою нижче |
| `TARGET_SSH_PORT` | SSH-порт (зазвичай `22`) | Стандарт або ваш custom порт |

**Генерація SSH-ключа для раннера → target VM:**

```bash
# На машині-раннері (або локально):
ssh-keygen -t ed25519 -C "github-runner-deploy" -f ~/.ssh/deploy_key -N ""

# Скопіювати публічний ключ на target VM:
ssh-copy-id -i ~/.ssh/deploy_key.pub USER@TARGET_VM_IP

# Вміст приватного ключа — вставити в секрет TARGET_SSH_KEY:
cat ~/.ssh/deploy_key
```

> **Ніколи** не комітьте приватний ключ у репозиторій.

---

## 3. Реєстрація Self-Hosted Runner

**Навіщо:** runner повинен мати SSH-доступ до target VM — hosted runners GitHub такого доступу не мають.

### Крок 1 — Отримати токен реєстрації

1. Відкрийте репозиторій → **Settings** → **Actions** → **Runners**
2. Натисніть **New self-hosted runner**
3. Оберіть **Linux** / **x64**
4. GitHub покаже команди — **скопіюйте токен** з рядка `--token XXXXXXXXXXXXXXXXXXXXXXXX`  
   (токен живе ~1 годину)

### Крок 2 — Підготувати ВМ-раннер

Підключіться до ВМ-раннера по SSH і виконайте:

```bash
# Встановити залежності
sudo apt-get update && sudo apt-get install -y curl jq

# Завантажити та розпакувати GitHub Actions Runner
mkdir -p ~/actions-runner && cd ~/actions-runner
RUNNER_VERSION=$(curl -s https://api.github.com/repos/actions/runner/releases/latest | jq -r '.tag_name' | sed 's/v//')
curl -o actions-runner-linux-x64.tar.gz -L \
  "https://github.com/actions/runner/releases/download/v${RUNNER_VERSION}/actions-runner-linux-x64-${RUNNER_VERSION}.tar.gz"
tar xzf actions-runner-linux-x64.tar.gz

# Налаштувати runner (замініть URL і токен своїми!)
./config.sh \
  --url https://github.com/YOUR_USERNAME/YOUR_REPO \
  --token YOUR_REGISTRATION_TOKEN \
  --name "my-deploy-runner" \
  --labels "self-hosted,linux,deploy" \
  --unattended

# Встановити як systemd-сервіс та запустити
sudo ./svc.sh install
sudo ./svc.sh start
```

### Крок 3 — Перевірити реєстрацію

Поверніться до **Settings → Actions → Runners** — новий runner повинен мати статус **Idle** (зелений).

### Крок 4 — Після демонстрації зупинити runner

```bash
# На ВМ-раннері:
sudo ./svc.sh stop
sudo ./svc.sh uninstall

# Або видалити runner з GitHub:
# Settings → Actions → Runners → ваш runner → Remove
```

---

## 4. Налаштування GitHub Container Registry (GHCR)

`GITHUB_TOKEN` вже має права на push у GHCR за замовчуванням, але переконайтеся:

1. **Settings** → **Actions** → **General** → **Workflow permissions**
2. Виберіть **Read and write permissions**
3. Натисніть **Save**

Якщо використовуєте окремий PAT замість `GITHUB_TOKEN`:
- **Settings** → **Developer settings** → **Personal access tokens** → **Generate new token**
- Scope: `write:packages`, `read:packages`, `delete:packages`
- Додайте як секрет `GHCR_TOKEN`

---

## 5. Створення анотованого тегу для деплою

GitHub Actions деплоїть тільки на **annotated** теги (не lightweight).

```bash
# Локально в терміналі:
git tag -a v1.0.0 -m "Release v1.0.0 — initial production deploy"
git push origin v1.0.0
```

Після цього pipeline автоматично:
1. Запустить lint + test
2. Збере Docker-образ і опублікує як `stable` та `v1.0.0` в GHCR
3. Розгорне на target VM через SSH з раннера
4. Запустить верифікацію

---

## 6. Перевірка після налаштування (чеклист)

- [ ] Branch protection rule для `master` створено з потрібними status checks
- [ ] Secrets `TARGET_SSH_HOST`, `TARGET_SSH_USER`, `TARGET_SSH_KEY`, `TARGET_SSH_PORT` додано
- [ ] Self-hosted runner зареєстровано і має статус Idle
- [ ] Workflow permissions для Actions встановлено на Read & Write
- [ ] Тестовий PR відкрито і pipeline запустився автоматично
- [ ] Анотований тег створено і deploy pipeline запустився
- [ ] Після завершення демонстрації — runner зупинено/видалено
