export interface ReleaseNoteSection {
        title: string;
        items: string[];
}



export function extractReleaseNoteSections(body?: string): ReleaseNoteSection[] {
        const sections: ReleaseNoteSection[] = [];
        let currentSection: ReleaseNoteSection | null = null;
        let sawReleaseTitle = false;
        let sawSectionHeading = false;

        for (const rawLine of (body || '').split('\n')) {
                if (rawLine.trim() === '---') {
                        break;
                }
                if (/^#\s+/.test(rawLine)) {
                        if (sawReleaseTitle) {
                                break;
                        }
                        sawReleaseTitle = true;
                        continue;
                }
                const headingMatch = rawLine.match(/^##\s+(.+?)\s*$/);

                if (headingMatch) {
                        sawSectionHeading = true;
                        const title = headingMatch[1].trim();
                        const isChangeSection = /^(highlights|added|changed|fixed|improvements(?: since .+)?|new since .+|also included\b.*)$/i.test(title);
                        currentSection = isChangeSection ? {title, items: []} : null;

                        if (currentSection) {
                                sections.push(currentSection);
                        }

                        continue;
                }

                const itemMatch = rawLine.match(/^-\s+(.+?)\s*$/);
                if (!itemMatch) {
                        continue;
                }

                if (!currentSection && !sawSectionHeading) {
                        currentSection = {title: 'Changes', items: []};
                        sections.push(currentSection);
                }
                currentSection?.items.push(cleanReleaseNoteMarkdown(itemMatch[1]));
        }

        return sections.filter(section => section.items.length > 0);
}



export function extractReleaseSummary(body?: string): string {
        const lines: string[] = [];
        for (const rawLine of (body || '').split('\n')) {
                const line = rawLine.trim();
                if (!lines.length && (!line || /^#\s/.test(line))) {
                        continue;
                }
                if (line === '---' || /^(?:#+|[-*+])\s/.test(line)) {
                        break;
                }
                if (line) {
                        lines.push(line);
                }
        }
        return cleanReleaseNoteMarkdown(lines.join(' '));
}



function cleanReleaseNoteMarkdown(value: string): string {
        return value
            .replace(/\*\*(.+?)\*\*/g, '$1')
            .replace(/`(.+?)`/g, '$1')
            .replace(/\s+—\s+/g, ' — ')
            .trim();
}
