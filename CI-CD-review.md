# Лабораторна робота №3 — CI/CD: Міні-звіт

> **Студент:** <!--  Прізвище Ім'я Побатькові -->  
> **Репозиторій:** <!-- https://github.com/USERNAME/REPO -->  
> **Гілка з роботою:** `lab-3`  
> **Дата здачі:** <!-- YYYY-MM-DD -->

---

## Зміст

1. [PR, успішно злитий після проходження перевірок](#1-pr-успішно-злитий-після-проходження-перевірок)
2. [PR, який не може бути злитий через невдалі перевірки](#2-pr-який-не-може-бути-злитий-через-невдалі-перевірки)
3. [Успішне розгортання + успішна верифікація](#3-успішне-розгортання--успішна-верифікація)
4. [Успішне розгортання + неуспішна верифікація](#4-успішне-розгортання--неуспішна-верифікація)
5. [Звіт покриття коду тестами](#5-звіт-покриття-коду-тестами)
6. [Налаштування захисту гілок та GitHub Secrets](#6-налаштування-захисту-гілок-та-github-secrets)
7. [Налаштування Self-Hosted Runner](#7-налаштування-self-hosted-runner)

---

## 1. PR, успішно злитий після проходження перевірок

### 1.1 Посилання на PR

> PR: <!-- https://github.com/USERNAME/REPO/pull/NN -->

### 1.2 Список перевірок (Status Checks) — всі зелені

<!-- Вставте скріншот сторінки PR із зеленими галочками поруч із кожним check -->

![PR checks passed](screenshots/pr-success-checks.png)

### 1.3 Кнопка "Merge" активна

<!-- Вставте скріншот нижньої частини PR-сторінки з активною зеленою кнопкою "Merge pull request" -->

![PR merge enabled](screenshots/pr-success-merge-button.png)

### 1.4 Лог pipeline (lint + test + build)

<details>
<summary>Розгорнути лог</summary>

```
<!-- Вставте текстовий лог GitHub Actions із jobs: lint, test, build-and-push -->
```

</details>

---

## 2. PR, який не може бути злитий через невдалі перевірки

### 2.1 Посилання на PR

> PR: <!-- https://github.com/USERNAME/REPO/pull/NN -->

### 2.2 Список перевірок — є червоні хрестики

<!-- Вставте скріншот сторінки PR із червоними ✗ і заблокованою кнопкою Merge -->

![PR checks failed](screenshots/pr-fail-checks.png)

### 2.3 Повідомлення про заблокований merge

<!-- Вставте скріншот банера "Some checks were not successful / Merging is blocked" -->

![PR merge blocked](screenshots/pr-fail-merge-blocked.png)

### 2.4 Лог невдалого кроку

<details>
<summary>Розгорнути лог (наприклад, test job)</summary>

```
<!-- Вставте текстовий лог конкретного job, що впав (ESLint / тести / hadolint тощо) -->
```

</details>

---

## 3. Успішне розгортання + успішна верифікація

### 3.1 Тег, що запустив pipeline

```
<!-- Наприклад: v1.0.0 -->
```

### 3.2 Посилання на GitHub Actions Run

> Run: <!-- https://github.com/USERNAME/REPO/actions/runs/NNNNNNNNN -->

### 3.3 Скріншот — усі jobs зелені

<!-- Вставте скріншот сторінки Actions Run із зеленими кроками: lint → test → build → deploy → verify -->

![Deploy success all jobs](screenshots/deploy-success-all-jobs.png)

### 3.4 Лог job: deploy

<details>
<summary>Розгорнути лог deploy</summary>

```
<!-- Вставте текстовий лог кроку "Deploy to target node" (SSH + docker pull + systemctl restart) -->
```

</details>

### 3.5 Лог job: verify

<details>
<summary>Розгорнути лог verify</summary>

```
<!-- Вставте текстовий лог верифікаційного скрипта/testinfra.
     Очікуваний вигляд:
     [PASS] HTTP 200 on /
     [PASS] HTTP 200 on /notes
     [PASS] HTTP 404 on /health/alive (не проксіюється nginx)
     [PASS] nginx listening on port 80
     [PASS] Container mywebapp is running
-->
```

</details>

### 3.6 Підтвердження з target node (опціонально)

<!-- Вставте скріншот або лог `curl -I http://TARGET_IP/` з машини-раннера -->

![App reachable](screenshots/deploy-success-curl.png)

---

## 4. Успішне розгортання + неуспішна верифікація

### 4.1 Опис причини невдачі

> <!-- Опишіть, що навмисно зламали або що справді пішло не так.
>      Наприклад: nginx не запущено, контейнер впав, endpoint повернув 500 тощо. -->

### 4.2 Посилання на GitHub Actions Run

> Run: <!-- https://github.com/USERNAME/REPO/actions/runs/NNNNNNNNN -->

### 4.3 Скріншот — job verify червоний

<!-- Вставте скріншот сторінки Actions Run, де deploy зелений, але verify червоний -->

![Deploy ok verify fail](screenshots/deploy-ok-verify-fail-jobs.png)

### 4.4 Лог job: verify (з помилкою)

<details>
<summary>Розгорнути лог verify</summary>

```
<!-- Вставте текстовий лог верифікації з рядком типу:
     [FAIL] HTTP 502 on / — expected 200
     або
     [FAIL] Container mywebapp is not running
-->
```

</details>

### 4.5 Сповіщення (якщо налаштовано)

<!-- Якщо реалізували email/Telegram сповіщення — вставте скріншот повідомлення -->

![Notification](screenshots/deploy-fail-notification.png)

---

## 5. Звіт покриття коду тестами

### 5.1 Посилання на артефакт у GitHub Actions

> Artifact: <!-- https://github.com/USERNAME/REPO/actions/runs/NNNNNNNNN → Artifacts → coverage-report -->

### 5.2 Загальне покриття

| Метрика   | Значення |
|-----------|----------|
| Statements | <!-- XX% --> |
| Branches   | <!-- XX% --> |
| Functions  | <!-- XX% --> |
| Lines      | <!-- XX% --> |

### 5.3 Скріншот звіту (HTML або термінальний вивід)

<!-- Вставте скріншот HTML coverage report або виводу `npm test -- --coverage` -->

![Coverage report](screenshots/coverage-report.png)

### 5.4 Повний текстовий вивід coverage

<details>
<summary>Розгорнути</summary>

```
<!-- Вставте сюди термінальний вивід jest/vitest coverage table -->
```

</details>

---

## 6. Налаштування захисту гілок та GitHub Secrets

### 6.1 Branch Protection Rule для `master`

<!-- Вставте скріншот Settings → Branches → Branch protection rules для master -->

![Branch protection](screenshots/github-branch-protection.png)

**Налаштовані опції:**
- [x] Require a pull request before merging
- [x] Require status checks to pass before merging
  - `lint`
  - `test`
- [x] Require branches to be up to date before merging
- [x] Do not allow bypassing the above settings

### 6.2 GitHub Secrets

<!-- Вставте скріншот Settings → Secrets and variables → Actions (без значень, тільки назви) -->

![GitHub Secrets](screenshots/github-secrets.png)

| Secret | Призначення |
|--------|-------------|
| `GHCR_TOKEN` або `GITHUB_TOKEN` | Публікація образу в GitHub Container Registry |
| `TARGET_SSH_HOST` | IP/hostname цільової ВМ |
| `TARGET_SSH_USER` | SSH-користувач на цільовій ВМ |
| `TARGET_SSH_KEY` | Приватний SSH-ключ раннера до цільової ВМ |

---

## 7. Налаштування Self-Hosted Runner

### 7.1 Runner зареєстрований

<!-- Вставте скріншот Settings → Actions → Runners — runner зі статусом "Idle" або "Active" -->

![Self-hosted runner registered](screenshots/runner-registered.png)

### 7.2 Скрипт підготовки середовища runner VM

> Скрипт: [`scripts/setup-runner.sh`](scripts/setup-runner.sh) *(або інструкція нижче)*

### 7.3 Runner після виконання pipeline (лог)

<!-- Вставте скріншот або лог виводу раннера під час виконання deploy-job -->

![Runner log](screenshots/runner-job-log.png)

---

## Висновки

<!-- 3–5 речень: що було реалізовано, які труднощі виникли, що вдалося дізнатися нового -->

---

*Звіт сформовано для Лабораторної роботи №3 — CI/CD, КПІ.*
