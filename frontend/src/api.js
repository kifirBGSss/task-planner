export async function request(path, method = 'GET', body) {
    const response = await fetch(path, {
        method,
        headers: body && { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error('Не удалось выполнить запрос');
    if (response.status !== 204) return response.json();
}
