#!/bin/bash
# Шаблон curl-запросов к Yandex Cloud API
# Документация: https://yandex.cloud/en/docs/ai-studio/text-generation/api-ref/TextGeneration/completion

TOKEN=""      # IAM-токен (yc iam create-token), действует ~12 ч
API_KEY=""    # API-ключ сервисного аккаунта (долгоживущий)
FOLDER_ID=""  # ID каталога в Yandex Cloud

# --- TextGeneration/completion (Yandex GPT) с IAM-токеном ---
# POST /foundationModels/v1/completion
curl -X POST "https://llm.api.cloud.yandex.net/foundationModels/v1/completion" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "modelUri": "gpt://'"$FOLDER_ID"'/yandexgpt-lite",
    "completionOptions": {
      "stream": false,
      "temperature": 0.6,
      "maxTokens": "2000"
    },
    "messages": [
      {"role": "user", "text": "Привет, ответь одним словом"}
    ]
  }'

# --- TextGeneration/completion с API-ключом ---
# curl -X POST "https://llm.api.cloud.yandex.net/foundationModels/v1/completion" \
#   -H "Authorization: Api-Key $API_KEY" \
#   -H "Content-Type: application/json" \
#   -d '{
#     "modelUri": "gpt://'"$FOLDER_ID"'/yandexgpt-lite",
#     "completionOptions": {
#       "stream": false,
#       "temperature": 0.6,
#       "maxTokens": "2000"
#     },
#     "messages": [
#       {"role": "system", "text": "Ты помощник."},
#       {"role": "user", "text": "Привет!"}
#     ]
#   }'

# --- SpeechKit TTS с IAM-токеном ---
# curl -X POST "https://tts.api.cloud.yandex.net/speech/v1/tts:synthesize" \
#   -H "Authorization: Bearer $TOKEN" \
#   -d "text=Привет&folderId=${FOLDER_ID}&lang=ru-RU&voice=alena" \
#   -o /tmp/test.ogg && echo "OK: /tmp/test.ogg"

# --- SpeechKit TTS с API-ключом (проверка 401) ---
# API_KEY="твой_api_ключ"
# FOLDER_ID="твой_folder_id"
# curl -v -X POST "https://tts.api.cloud.yandex.net/speech/v1/tts:synthesize" \
#   -H "Authorization: Api-Key $API_KEY" \
#   -H "Content-Type: application/x-www-form-urlencoded" \
#   -d "text=Привет&folderId=${FOLDER_ID}&lang=ru-RU&voice=alena&format=oggopus" \
#   -o /tmp/test.ogg && echo "OK: /tmp/test.ogg"
