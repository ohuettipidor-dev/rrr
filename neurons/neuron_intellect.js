// Нейрон 3: Интеллект (актуальный эндпоинт Pollinations)
const conversationHistory = [];

const LLM_ENDPOINT = "https://gen.pollinations.ai/v1/chat/completions";
const API_KEY = "sk_2Ez1hHtH6p4Kc3GCtuHP70oLGAfiR8no"; // Твой ключ

export async function process(prompt) {
    conversationHistory.push({ role: "user", content: prompt });
    if (conversationHistory.length > 6) {
        conversationHistory.splice(0, conversationHistory.length - 6);
    }

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 секунд

        const response = await fetch(LLM_ENDPOINT, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${API_KEY}` // <-- Обязательный заголовок
            },
            body: JSON.stringify({
                model: "openai/gpt-4o-mini", // <-- Актуальный ID модели с префиксом
                messages: [
                    { role: "system", content: "Ты Кванто — дерзкий и умный ИИ-соратник. Говори только на русском. Отвечай кратко, по делу." },
                    ...conversationHistory
                ],
                temperature: 0.8,
                max_tokens: 300
            }),
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errText}`);
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;

        if (content) {
            conversationHistory.push({ role: "assistant", content: content });
            return content;
        }
        return "🤔 Что-то пошло не так. Спроси иначе.";
    } catch (error) {
        console.error("Ошибка нейрона Интеллект:", error);
        return `⚠ Ошибка: ${error.name} — ${error.message}`;
    }
}
