// Нейрон-Диагност: общается с LLM и возвращает unified diff
const LLM_ENDPOINT = "https://gen.pollinations.ai/v1/chat/completions";
const API_KEY = "sk_2Ez1hHtH6p4Kc3GCtuHP70oLGAfiR8no";

export async function getPatch(problemCode, currentCode, chatLog) {
    // Специализированные промпты для каждой проблемы
    const PROMPTS = {
        overload: `Ты — эксперт по JavaScript. Нейрон чат-бота выдаёт ошибку "⚠ Облачный разум временно перегружен". Это значит, что API не отвечает. Исправь код, добавив запасной API (OpenRouter) и увеличь таймаут. Верни ТОЛЬКО unified diff.`,
        context_lost: `Ты — эксперт по JavaScript. Нейрон чат-бота потерял контекст диалога и отвечает как в первый раз. Исправь код так, чтобы он хранил историю сообщений (conversationHistory) и передавал её в каждом запросе. Верни ТОЛЬКО unified diff.`,
        robotic: `Ты — эксперт по JavaScript. Нейрон чат-бота отвечает слишком сухо и без души. Измени системный промпт (system prompt) так, чтобы он был более дерзким и человечным. Верни ТОЛЬКО unified diff.`
    };

    const systemPrompt = PROMPTS[problemCode] || "Ты — эксперт по JavaScript. Исправь ошибку в коде нейрона. Верни ТОЛЬКО unified diff.";

    const fullPrompt = `${systemPrompt}\n\nВот лог чата:\n\`\`\`\n${chatLog.join('\n')}\n\`\`\`\n\nВот текущий код нейрона:\n\`\`\`javascript\n${currentCode}\n\`\`\``;

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);

        const response = await fetch(LLM_ENDPOINT, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${API_KEY}`
            },
            body: JSON.stringify({
                model: "openai/gpt-4o-mini", // <-- ИСПРАВЛЕНО
                messages: [{ role: "user", content: fullPrompt }],
                temperature: 0.2,
                max_tokens: 800
            }),
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (!response.ok) return null;
        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;
        return content && content.includes('@@') ? content : null;
    } catch {
        return null;
    }
}

// Функция применения патча (простая версия)
export function applyPatch(originalCode, diffText) {
    // ... (оставь без изменений, как было)
}
