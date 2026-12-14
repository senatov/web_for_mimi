(() => {
    const guides = new Map([
        ['/whats-new', 'What’s new'], ['/cleanup', 'Mac Cleanup'],
        ['/photo-metadata', 'Photo metadata'], ['/media-converter', 'Media converter'],
        ['/share-link', 'Share+Link'], ['/developers', 'Developer guide']
    ]);
    if (window.parent !== window) {
        try {
            if (!window.frameElement?.closest('.guide-dialog')) return;
        } catch { return; }
        document.documentElement.classList.add('embedded-guide');
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') window.parent.postMessage('close-guide', location.origin);
        });
        document.addEventListener('click', event => {
            const link = event.target.closest('a[href]');
            if (!link || link.target || guides.has(link.pathname)) return;
            link.target = '_top';
            window.parent.postMessage('close-guide', location.origin);
        });
        return;
    }
    const modal = document.createElement('dialog');
    modal.className = 'guide-dialog';
    modal.innerHTML = '<div class="guide-bar"><strong>MiMiNavigator</strong><a target="_blank" rel="noopener">Open page ↗</a><button type="button" autofocus aria-label="Close guide">×</button></div><iframe title="MiMiNavigator guide"></iframe>';
    const frame = modal.querySelector('iframe');
    const page = modal.querySelector('a');
    const close = modal.querySelector('button');
    close.onclick = () => modal.close();
    modal.addEventListener('click', event => {
        if (event.target === modal) modal.close();
    });
    modal.addEventListener('close', () => modal.remove());
    window.addEventListener('message', event => {
        if (event.origin === location.origin && event.source === frame.contentWindow && event.data === 'close-guide') modal.close();
    });
    frame.addEventListener('load', () => {
        const path = frame.contentDocument?.location.pathname.replace(/\/$/, '');
        if (!guides.has(path)) return;
        frame.title = guides.get(path);
        modal.setAttribute('aria-label', frame.title);
        page.href = path;
    });
    document.addEventListener('click', event => {
        if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target.closest('a[href]');
        if (!link || link.target || link.origin !== location.origin || !guides.has(link.pathname)) return;
        event.preventDefault();
        page.href = link.href;
        frame.src = link.href;
        frame.title = guides.get(link.pathname);
        modal.setAttribute('aria-label', frame.title);
        document.body.append(modal);
        modal.showModal();
    });
})();
