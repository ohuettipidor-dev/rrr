// Диспетчер Роя
import { process as reflex } from './neuron_reflex.js';
import { process as sensors } from './neuron_sensors.js';
import { process as intellect } from './neuron_intellect.js';
import { process as mentor } from './neuron_mentor.js';
import { autoHealFromText, logToChat } from './neuron_analyzer.js';

const NEURONS = [
    { name: "reflex", process: reflex, priority: 1 },
    { name: "sensors", process: sensors, priority: 2 },
    { name: "mentor", process: mentor, priority: 3 },
    { name: "intellect", process: intellect, priority: 4 },
];

export async function dispatch(prompt) {
    const sorted = [...NEURONS].sort((a, b) => a.priority - b.priority);

    for (const neuron of sorted) {
        try {
            const result = await neuron.process(prompt);
            if (result !== null && result !== undefined) {
                const resStr = String(result);

                // Если это ошибка — запускаем цепочку Авто-Доктора
                if (resStr.includes('⚠') || resStr.includes('Ошибка') || resStr.includes('перегружен')) {
                    autoHealFromText(resStr, prompt).catch(e =>
                        console.error('AutoHeal error:', e)
                    );
                }
                return resStr;
            }
        } catch (e) {
            console.error(`Ошибка в нейроне ${neuron.name}:`, e);
            const errText = `⚠ Ошибка в ${neuron.name}: ${e.message}`;
            logToChat('bot', errText);
            autoHealFromText(errText, prompt).catch(() => {});
            return errText;
        }
    }

    return "🤔 Ни один нейрон не смог ответить. Попробуй переформулировать.";
}
