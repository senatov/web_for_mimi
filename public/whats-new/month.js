const today = new Date();
const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 29));
for (const item of document.querySelectorAll('[data-day]')) {
    const date = new Date(item.dataset.day);
    item.hidden = date < start || date > today;
}

const updates = document.querySelector('#updates');
const more = document.querySelector('#more');
const dateFormat = new Intl.DateTimeFormat('en-GB', {dateStyle: 'medium', timeZone: 'UTC'});
let page = 1;
async function loadChanges() {
    more.hidden = true;
    try {
        const response = await fetch('/api/github/commits?period=month&page=' + page);
        if (!response.ok) throw new Error();
        const entries = await response.json();
        if (page === 1) updates.replaceChildren();
        for (const entry of entries) {
            const date = new Date(entry.time);
            if (!(date >= start && date <= today) || !entry.url.startsWith('https://github.com/senatov/MiMiNavigator/commit/')) continue;
            const link = document.createElement('a');
            const time = document.createElement('time');
            time.dateTime = entry.time;
            time.textContent = dateFormat.format(date);
            link.href = entry.url;
            link.target = '_blank';
            link.rel = 'noopener';
            link.append(time, entry.message);
            updates.append(link);
        }
        if (!updates.childElementCount) updates.textContent = 'No published changes in this period.';
        more.hidden = entries.length < 50;
        page++;
    } catch {
        if (page === 1) updates.textContent = 'The live log is unavailable. See the full history below.';
        more.hidden = false;
        more.textContent = 'Retry';
    }
}
more.onclick = loadChanges;
loadChanges();
