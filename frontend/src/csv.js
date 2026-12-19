const columns = ['id', 'title', 'description', 'status', 'created_at'];

function cell(value) {
    const text = String(value ?? '');
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function downloadCsv(tasks) {
    const rows = tasks.map(task => columns.map(key => cell(task[key])).join(','));
    const csv = [columns.join(','), ...rows].join('\r\n') + '\r\n';
    const file = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'tasks.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
