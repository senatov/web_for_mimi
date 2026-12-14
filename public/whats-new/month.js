const today = new Date();
const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 29));
for (const item of document.querySelectorAll('[data-day]')) {
    const date = new Date(item.dataset.day);
    item.hidden = date < start || date > today;
}

document.querySelector('#no-updates').hidden = !!document.querySelector('[data-day]:not([hidden])');
