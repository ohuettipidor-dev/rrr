import requests
import time

# ========== ТВОИ КЛЮЧИ ==========
TELEGRAM_TOKEN = "8762147354:AAEbhpYXCBmMWmQKwa7xTkEQ40nawjqpbfQ"
NOWPAYMENTS_API_KEY = "HA6V9J6-PZH4ERF-KAN0ZDR-FTM71RW"
HUOBI_REFERRAL = "w99se223"
# ================================

def send_telegram_message(chat_id, text):
    url = f"https://api.telegram.org/bot{TELEGRAM_TOKEN}/sendMessage"
    payload = {
        'chat_id': chat_id,
        'text': text,
        'parse_mode': 'HTML'
    }
    try:
        response = requests.post(url, json=payload)
        return response.json()
    except Exception as e:
        print(f"Ошибка Telegram: {e}")

def create_invoice(amount, currency='TON'):
    url = "https://api.nowpayments.io/v1/invoice"
    headers = {
        'x-api-key': NOWPAYMENTS_API_KEY,
        'Content-Type': 'application/json'
    }
    payload = {
        'price_amount': amount,
        'price_currency': 'usd',
        'pay_currency': currency,
        'ipn_callback_url': 'https://your-domain.com/ipn'
    }
    try:
        response = requests.post(url, headers=headers, json=payload)
        return response.json()
    except Exception as e:
        return {'error': str(e)}

def process_message(message):
    chat_id = message['chat']['id']
    text = message.get('text', '').strip()

    if text == '/start':
        welcome_text = (
            "🐻 <b>Добро пожаловать в BearChange!</b>\n\n"
            "Я — твой быстрый обменник криптовалют.\n\n"
            "Выберите, что вы хотите обменять:\n\n"
            "1️⃣ <b>Рубли (RUB) на TON (Gram)</b>\n"
            "2️⃣ <b>TON (Gram) на USDT</b>\n\n"
            "Просто введите <b>1</b> или <b>2</b>."
        )
        send_telegram_message(chat_id, welcome_text)

    elif text == '1':
        rub_text = (
            "🔹 <b>Обмен Рублей на TON (Gram)</b>\n\n"
            "Для покупки TON за рубли перейдите на биржу Huobi по моей партнёрской ссылке:\n"
            f"👉 <a href='https://www.htx.com/invite/en-us/1f?invite_code={HUOBI_REFERRAL}'>Купить TON (Gram) на Huobi</a>\n\n"
            "После покупки возвращайтесь ко мне и введите сумму в TON, чтобы обменять их на USDT.\n"
            "<i>Пример: 5</i>"
        )
        send_telegram_message(chat_id, rub_text)

    elif text == '2':
        ton_text = (
            "🔹 <b>Обмен TON (Gram) на USDT</b>\n\n"
            "Введите сумму в TON, которую хотите обменять.\n"
            "<i>Пример: 5</i>"
        )
        send_telegram_message(chat_id, ton_text)

    else:
        try:
            amount = float(text)
            invoice = create_invoice(amount, 'TON')
            if 'invoice_url' in invoice:
                response_text = (
                    f"✅ <b>Счёт создан!</b>\n\n"
                    f"Сумма: <b>{amount} USD</b>\n"
                    f"Ссылка для оплаты: {invoice['invoice_url']}"
                )
            else:
                response_text = f"❌ Ошибка при создании счёта. Проверьте сумму."
            send_telegram_message(chat_id, response_text)
        except ValueError:
            send_telegram_message(chat_id, "❌ Пожалуйста, введите число. Например: 5")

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
        time.sleep(5)
