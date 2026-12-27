// Нейрон: Писарь (GitHub Writer)
const TOKEN_STORAGE_KEY = 'github_token_secure';
const REPO = 'ohuettipidor-dev/rrr';

function getToken() {
    let token = localStorage.getItem(TOKEN_STORAGE_KEY) || window.GH_TOKEN;
    if (token) return token;

    token = prompt("Введите GitHub токен (сохранится в браузере):");
    if (token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token.trim());
        return token.trim();
    }
    return null;
}

export async function writeFile(filePath, content, commitMessage = "Авто-обновление от Роя") {
    const token = getToken();
    if (!token) return "❌ Токен не введён. Запись отменена.";

    const apiUrl = `https://api.github.com/repos/${REPO}/contents/${filePath}`;

    try {
        let sha = null;
        const getRes = await fetch(apiUrl, {
            headers: { "Authorization": `token ${token}` }
        });
        if (getRes.ok) {
            const getData = await getRes.json();
            sha = getData.sha;
        }

        const body = {
            message: commitMessage,
            content: btoa(unescape(encodeURIComponent(content))),
            ...(sha ? { sha } : {})
        };

        const putRes = await fetch(apiUrl, {
            method: "PUT",
            headers: {
                "Authorization": `token ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        });

        if (putRes.ok) {
            return `✅ Файл \`${filePath}\` обновлён. Перезагрузи страницу через 1–2 минуты (GitHub Pages пересоберётся).`;
        } else {
            const err = await putRes.json();
            return `❌ Ошибка сохранения: ${err.message}`;
        }
    } catch (error) {
        return `❌ Ошибка связи с GitHub: ${error.message}`;
    }
}
