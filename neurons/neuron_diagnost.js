// Нейрон-Диагност: генерирует патч через LLM, проверяет синтаксис
const LLM_ENDPOINT = "https://gen.pollinations.ai/openai";
const MODEL = "openai-fast";

export async function getPatch(problemCode, currentCode, chatLog) {
    const PROMPTS = {
        overload: `Ты — эксперт по JavaScript. Нейрон падает по таймауту/сети/CORS или пишет "перегружен". Исправь код: убери прокси, используй актуальный endpoint https://gen.pollinations.ai/openai, модель openai-fast, таймаут 30000, обработку ошибок. Верни ТОЛЬКО unified diff без markdown.`,
        context_lost: `Ты — эксперт по JavaScript. Нейрон потерял контекст или выдаёт ReferenceError/SyntaxError. Исправь код, чтобы история conversationHistory и импорты были корректны. Верни ТОЛЬКО unified diff без markdown.`,
        robotic: `Ты — эксперт по JavaScript. Ответы слишком сухие. Измени system prompt на более дерзкий и человечный. Верни ТОЛЬКО unified diff без markdown.`
    };

    const systemPrompt = PROMPTS[problemCode] || "Ты — эксперт по JavaScript. Исправь ошибку в коде. Верни ТОЛЬКО unified diff без markdown.";

    const fullPrompt = `${systemPrompt}

Лог чата:
\`\`\`
${(chatLog || []).join('\n')}
\`\`\`

Текущий код файла:
\`\`\`javascript
${currentCode}
\`\`\``;

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000);

        const response = await fetch(LLM_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                model: MODEL,
                messages: [{ role: "user", content: fullPrompt }],
                temperature: 0.2,
                max_tokens: 1200
            }),
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (!response.ok) return null;
        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;
        return cleanDiff(content);
    } catch {
        return null;
    }
}

export function cleanDiff(raw) {
    if (!raw) return null;
    let text = raw.replace(/```diff/gi, '').replace(/```/g, '').trim();
    const start = text.indexOf('@@');
    if (start !== -1) text = text.slice(start);
    return text.includes('@@') ? text : null;
}

export function applyPatch(originalCode, diffText) {
    const originalLines = originalCode.split('\n');
    const diffLines = diffText.split('\n');
    const patchedLines = [];
    let originalIdx = 0;

    for (const line of diffLines) {
        if (line.startsWith('@@')) {
            const match = line.match(/@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
            if (match) {
                const startLine = Math.max(0, parseInt(match[1], 10) - 1);
                while (originalIdx < startLine && originalIdx < originalLines.length) {
                    patchedLines.push(originalLines[originalIdx++]);
                }
            }
        } else if (line.startsWith('-')) {
            originalIdx++;
        } else if (line.startsWith('+')) {
            patchedLines.push(line.substring(1));
        } else if (line.startsWith(' ') || line === '') {
            if (originalIdx < originalLines.length) {
                patchedLines.push(originalLines[originalIdx++]);
            }
        }
    }

    while (originalIdx < originalLines.length) {
        patchedLines.push(originalLines[originalIdx++]);
    }

    const result = patchedLines.join('\n');
    if (!result || result === originalCode) return null;
    if (!validateJS(result)) return null;
    return result;
}

// Проверка синтаксиса ES-модуля без запуска
export function validateJS(code) {
    try {
        const stripped = code
            .replace(/^\s*import\s+.*?from\s+['"][^'"]+['"];?/gm, '')
            .replace(/^\s*export\s+default\s+/gm, 'const __default__ = ')
            .replace(/^\s*export\s+(async\s+)?function\s+/gm, '$1function ')
            .replace(/^\s*export\s+(const|let|var)\s+/gm, '$1 ');
        new Function(stripped);
        return true;
    } catch (e) {
        console.warn("Патч не прошёл проверку синтаксиса:", e.message);
        return false;
    }
}
