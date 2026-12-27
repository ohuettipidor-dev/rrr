import { writeFile } from './neuron_github.js';
import { getPatch, applyPatch, validateJS } from './neuron_diagnost.js';

let lastErrorFixed = 0;
const chatLog = [];

export function logToChat(role, text) {
    chatLog.push(`${role}: ${text}`);
    if (chatLog.length > 50) chatLog.splice(0, chatLog.length - 50);

    const chatEl = document.getElementById("chat");
    if (!chatEl) return;
    const div = document.createElement("div");
    div.className = `msg ${role}`;
    const b = document.createElement("div");
    b.className = "bubble";
    b.textContent = text;
    div.appendChild(b);
    chatEl.appendChild(div);
    chatEl.scrollTop = chatEl.scrollHeight;
}

function detectProblem(text) {
    const t = (text || '').toLowerCase();
    if (t.includes('aborterror') || t.includes('перегружен') || t.includes('облачный разум') ||
        t.includes('failed to fetch') || t.includes('http 5') || t.includes('таймаут') || t.includes('timeout')) {
        return 'overload';
    }
    if (t.includes('not defined') || t.includes('referenceerror') || t.includes('syntaxerror') || t.includes('не удалось')) {
        return 'context_lost';
    }
    if (t.includes('без души') || t.includes('слишком робот') || t.includes('не как человек')) {
        return 'robotic';
    }
    return null;
}

async function fetchCurrentCode(filePath = 'neurons/neuron_intellect.js') {
    try {
        const url = `https://raw.githubusercontent.com/ohuettipidor-dev/rrr/main/${filePath}?v=${Date.now()}`;
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) return null;
        return await res.text();
    } catch {
        return null;
    }
}

export async function autoHealFromText(errorText, userPrompt = '') {
    const problemCode = detectProblem(errorText);
    if (!problemCode) return null;

    const now = Date.now();
    if (now - lastErrorFixed < 60000) return null;
    lastErrorFixed = now;

    logToChat('bot', `🛠 Авто-Доктор: проблема "${problemCode}". Запрашиваю код...`);

    const filePath = 'neurons/neuron_intellect.js';
    const currentCode = await fetchCurrentCode(filePath);
    if (!currentCode) {
        logToChat('bot', '🛠 Авто-Доктор: ❌ не могу получить текущий код.');
        return null;
    }

    const diff = await getPatch(problemCode, currentCode, [...chatLog.slice(-10), userPrompt]);
    if (!diff) {
        logToChat('bot', '🛠 Авто-Доктор: ❌ не удалось сгенерировать diff.');
        return null;
    }

    const newCode = applyPatch(currentCode, diff);
    if (!newCode) {
        logToChat('bot', '🛠 Авто-Доктор: ❌ патч не прошёл проверку синтаксиса/не изменил код.');
        return null;
    }

    if (!validateJS(newCode)) {
        logToChat('bot', '🛠 Авто-Доктор: ❌ синтаксис сломан, отмена записи.');
        return null;
    }

    const writeResult = await writeFile(filePath, newCode, `🛠 Авто-фикс: ${problemCode}`);
    logToChat('bot', `🛠 Авто-Доктор: ${writeResult}`);

    return newCode;
}

export function startAnalyzer() {
    if (window.__analyzerStarted) return;
    window.__analyzerStarted = true;

    setInterval(async () => {
        const botMessages = document.querySelectorAll('.bot .bubble');
        const lastMsg = botMessages[botMessages.length - 1];
        if (!lastMsg) return;

        const text = lastMsg.textContent;
        if (!detectProblem(text)) return;

        await autoHealFromText(text);
    }, 5000);
}
