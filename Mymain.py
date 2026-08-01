import requests
import json

# ========== ТВОИ КЛЮЧИ (ВСТАВЬ ИХ СЮДА) ==========
TELEGRAM_TOKEN = "8762147354:AAEbhpYXCBmMWmQKwa7xTkEQ40nawjqpbfQ"
NOWPAYMENTS_API_KEY = "HA6V9J6-PZH4ERF-KAN0ZDR-FTM71RW"
# ===============================================

# Функция для отправки сообщений в Telegram
def send_telegram_message(chat_id, text):
    url = f"https://api.telegram.org/bot{TELEGRAM_TOKEN}/sendMessage"
    payload = {
        'chat_id': chat_id,
        'text': text,
        'parse_mode': 'HTML'
    }
    response = requests.post(url, json=payload)
    return response.json()

# Функция для создания счёта на NOWPayments
def create_invoice(amount, currency='TON'):
    url = "https://api.nowpayments.io/v1/invoice"
    headers = {
        'x-api-key': NOWPAYMENTS_API_KEY,
        'Content-Type': 'application/json'
    }
    payload = {
        'price_amount': amount,
        'price_currency': 'usd',  # Базовая валюта для расчёта
        'pay_currency': currency,  # То, чем тебе заплатят (TON, USDT)
        'ipn_callback_url': 'https://your-domain.com/ipn'  # Заглушка, можешь пока не менять
    }
    response = requests.post(url, headers=headers, json=payload)
    return response.json()

# Основная логика
def process_message(message):
    chat_id = message['chat']['id']
    text = message.get('text', '')

    # Команда /start
    if text == '/start':
        welcome_text = (
            "🐻 <b>Добро пожаловать в BearChange!</b>\n\n"
            "Я — быстрый и безопасный обменник криптовалют.\n"
            "Чтобы узнать курс и создать счёт на оплату, просто введи сумму в долларах.\n\n"
            "<i>Пример: 10</i>"
        )
        send_telegram_message(chat_id, welcome_text)

    # Обработка чисел
    else:
        try:
            amount = float(text)
            invoice = create_invoice(amount)
            if 'invoice_url' in invoice:
                response_text = (
                    f"✅ <b>Счёт создан!</b>\n\n"
                    f"Сумма: <b>{amount} USD</b>\n"
                    f"Ссылка для оплаты: {invoice['invoice_url']}"
                )
            else:
                response_text = "❌ Произошла ошибка при создании счёта. Проверьте сумму."
            send_telegram_message(chat_id, response_text)
        except ValueError:
            send_telegram_message(chat_id, "❌ Пожалуйста, введите число. Например: 10")

# ========== ЗАПУСК БОТА (БЕСКОНЕЧНЫЙ ОПРОС) ==========
print("🐻 BearChange Bot запущен и ждёт сообщений...")
last_update_id = 0

while True:
    url = f"https://api.telegram.org/bot{TELEGRAM_TOKEN}/getUpdates?offset={last_update_id + 1}"
    try:
        response = requests.get(url)
        data = response.json()
        if data['ok']:
            for update in data['result']:
                last_update_id = update['update_id']
                if 'message' in update:
                    process_message(update['message'])
    except Exception as e:
        print(f"Ошибка: {e}")
        time.sleep(5) # Если ошибка — подождать 5 секунд и попробовать снова
