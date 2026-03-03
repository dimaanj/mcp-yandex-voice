# Настройка доступа к Yandex Cloud для MCP Yandex Voice

Пошаговая инструкция по получению доступа к **Yandex GPT** (AI Studio) и **SpeechKit TTS** для работы MCP-сервера `yandex-voice`.

---

## Что потребуется

- Аккаунт [Yandex Cloud](https://console.cloud.yandex.ru/)
- Каталог (folder) в Yandex Cloud
- Сервисный аккаунт с [ролями, добавленными в каталоге](#роли-для-сервисного-аккаунта)
- API-ключ сервисного аккаунта (рекомендуется) или IAM-токен

---

## Роли для сервисного аккаунта

Необходимо **добавить роли в каталоге** для сервисного аккаунта — назначить ему две роли на уровне каталога (folder):

| Роль | Назначение |
|------|------------|
| `ai.languageModels.user` | Доступ к Yandex GPT (AI Studio) |
| `ai.speechkit-tts.user` | Доступ к SpeechKit TTS |

Обе роли назначаются **в каталоге** (в настройках каталога или через `folder add-access-binding`), в котором включены AI Studio и SpeechKit.

---

## Шаг 1. Регистрация и создание каталога

1. Перейдите на [console.cloud.yandex.ru](https://console.cloud.yandex.ru/).
2. Войдите через Яндекс ID или зарегистрируйтесь.
3. Создайте **каталог** (folder), если его ещё нет:
   - В левом меню выберите **Все сервисы** → **Resource Manager** → **Каталоги**.
   - Нажмите **Создать каталог**, укажите имя и нажмите **Создать**.

4. **Запомните ID каталога** — он понадобится как `YANDEX_FOLDER_ID`:
   - Откройте нужный каталог.
   - ID отображается вверху страницы или в URL: `console.cloud.yandex.ru/folders/<FOLDER_ID>`.

---

## Шаг 2. Включение AI Studio (Yandex GPT)

1. В консоли выберите ваш каталог.
2. В левом меню найдите **AI Studio** (или **Yandex GPT**).
3. Перейдите в AI Studio — сервис активируется автоматически при первом входе.
4. Документация: [Yandex GPT API](https://cloud.yandex.com/en/docs/yandexgpt/).

---

## Шаг 3. Включение SpeechKit (TTS)

1. В том же каталоге откройте **SpeechKit** в левом меню.
2. Сервис включается при первом обращении.
3. Документация: [SpeechKit TTS](https://cloud.yandex.com/en/docs/speechkit/tts/).

---

## Шаг 4. Создание сервисного аккаунта

Сервисный аккаунт — это технический аккаунт для доступа к API без использования личного логина.

### Через веб-консоль

1. **Service Accounts** → **Создать сервисный аккаунт**:
   - Меню слева: **IAM** → **Сервисные аккаунты** (или **Service Accounts**).
   - Либо: **Все сервисы** → **IAM** → **Сервисные аккаунты**.

2. Нажмите **Создать сервисный аккаунт**.

3. Заполните:
   - **Имя**: например, `mcp-yandex-voice`
   - **Описание** (опционально): `Доступ к Yandex GPT и SpeechKit для MCP`

4. Нажмите **Создать**.

### Через YC CLI

```bash
yc iam service-account create \
  --name mcp-yandex-voice \
  --description "Доступ к Yandex GPT и SpeechKit для MCP"
```

---

## Шаг 5. Добавление ролей в каталоге для сервисного аккаунта

Сервисному аккаунту нужны роли для доступа к Yandex GPT и SpeechKit. Роли добавляются **в каталоге** — см. [Роли для сервисного аккаунта](#роли-для-сервисного-аккаунта).

### Через веб-консоль

1. Откройте созданный сервисный аккаунт.
2. Перейдите на вкладку **Роли**.
3. Нажмите **Назначить роль**.
4. Добавьте роли **в каталоге** по очереди:
   - **Роль**: `ai.languageModels.user` (Yandex GPT)
   - **Назначить на**: выберите ваш каталог
   - Нажмите **Сохранить**.

5. Повторите для второй роли:
   - **Роль**: `ai.speechkit-tts.user` (SpeechKit TTS)
   - **Назначить на**: ваш каталог
   - Нажмите **Сохранить**.

### Через YC CLI

Добавление ролей в каталоге:

```bash
# Замените <SERVICE_ACCOUNT_ID> и <FOLDER_ID> на реальные значения
yc resource-manager folder add-access-binding <FOLDER_ID> \
  --role ai.languageModels.user \
  --subject serviceAccount:<SERVICE_ACCOUNT_ID>

yc resource-manager folder add-access-binding <FOLDER_ID> \
  --role ai.speechkit-tts.user \
  --subject serviceAccount:<SERVICE_ACCOUNT_ID>
```

Узнать ID сервисного аккаунта:

```bash
yc iam service-account list
```

---

## Шаг 6. Создание API-ключа

API-ключ — долгоживущий способ аутентификации (рекомендуется для MCP).

### Через веб-консоль

1. Откройте сервисный аккаунт.
2. Перейдите на вкладку **API-ключи**.
3. Нажмите **Создать API-ключ**.
4. Укажите описание (например, `MCP yandex-voice`).
5. Нажмите **Создать**.
6. **Скопируйте секретный ключ** — он показывается один раз. Сохраните его в надёжном месте (например, в `.env`).

### Через YC CLI

```bash
yc iam api-key create --service-account-name mcp-yandex-voice
```

Вывод содержит `id` и `secret` — `secret` и есть `YANDEX_API_KEY`.

---

## Шаг 7. Альтернатива: IAM-токен

IAM-токен действует ~12 часов. Подходит для кратковременной проверки.

```bash
yc iam create-token
```

Скопируйте токен и используйте как `YANDEX_IAM_TOKEN`. При IAM-токене обязательно указывайте `YANDEX_FOLDER_ID`.

---

## Шаг 8. Настройка MCP Yandex Voice

1. Скопируйте `.env.example` в `.env`:

```bash
cd mcp-yandex-voice
cp .env.example .env
```

2. Отредактируйте `.env`:

```env
# API-ключ (рекомендуется)
YANDEX_API_KEY=ваш_секретный_ключ_из_шага_6
YANDEX_FOLDER_ID=ваш_id_каталога

# Или IAM-токен (действует ~12 ч)
# YANDEX_IAM_TOKEN=ваш_iam_токен
# YANDEX_FOLDER_ID=ваш_id_каталога
```

3. Установите зависимости и соберите проект:

```bash
npm install
npm run build
```

4. Настройте Cursor MCP (см. [README](../README.md#подключение-в-cursor)).

---

## Проверка доступа

### Локальный запуск

```bash
export YANDEX_API_KEY=ваш_ключ
export YANDEX_FOLDER_ID=ваш_folder_id
npm run dev
```

### curl-проверка Yandex GPT

```bash
curl -X POST "https://llm.api.cloud.yandex.net/foundationModels/v1/completion" \
  -H "Authorization: Api-Key $YANDEX_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "modelUri": "gpt://'"$YANDEX_FOLDER_ID"'/yandexgpt-lite",
    "completionOptions": {"temperature": 0.6, "maxTokens": "200"},
    "messages": [{"role": "user", "text": "Привет"}]
  }'
```

### curl-проверка SpeechKit TTS

```bash
curl -X POST "https://tts.api.cloud.yandex.net/speech/v1/tts:synthesize" \
  -H "Authorization: Api-Key $YANDEX_API_KEY" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "text=Привет&folderId=${YANDEX_FOLDER_ID}&lang=ru-RU&voice=alena&format=oggopus" \
  -o /tmp/test.ogg && echo "OK: /tmp/test.ogg"
```

Воспроизвести: `afplay /tmp/test.ogg` (macOS) или `aplay /tmp/test.ogg` (Linux).

---

## Частые ошибки

| Ошибка | Причина | Решение |
|--------|---------|---------|
| `401 Unauthorized` | Неверный API-ключ или истёкший IAM-токен | Проверьте ключ, обновите IAM-токен |
| `403 Forbidden` | Нет нужных ролей | Назначьте `ai.languageModels.user` и `ai.speechkit-tts.user` |
| `404` / `Resource not found` | Неверный `folderId` или сервис не включён | Проверьте ID каталога, зайдите в AI Studio и SpeechKit |
| Пустой ответ от GPT | Модель недоступна в каталоге | Убедитесь, что AI Studio активирован в каталоге |

---

## Безопасность

- **Не коммитьте** `.env` и файлы с ключами в git.
- API-ключ храните только в переменных окружения или защищённом хранилище.
- Для production рассмотрите ротацию ключей.
- Файл `.env` уже в `.gitignore` — не удаляйте его оттуда.

---

## Ссылки

- [Yandex Cloud Console](https://console.cloud.yandex.ru/)
- [Yandex GPT (AI Studio)](https://cloud.yandex.com/en/docs/yandexgpt/)
- [SpeechKit TTS](https://cloud.yandex.com/en/docs/speechkit/tts/)
- [IAM: сервисные аккаунты](https://cloud.yandex.com/en/docs/iam/operations/sa/create)
- [IAM: API-ключи](https://cloud.yandex.com/en/docs/iam/operations/api-key/create)
- [YC CLI](https://cloud.yandex.com/en/docs/cli/quickstart)
