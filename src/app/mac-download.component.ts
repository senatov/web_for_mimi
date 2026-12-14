import {ChangeDetectionStrategy, Component, input} from '@angular/core';

@Component({
    selector: 'a[appMacDownload]',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'button button-primary mac-download-button',
        target: '_blank',
        rel: 'noopener noreferrer',
        '[attr.aria-label]': "'Download ' + product() + ' for ' + platform() + ' or newer'"
    },
    template: `
        <span>Download for Mac</span>
        <span class="download-platform-badge">{{ platform() }}+</span>
    `,
    styles: `
        .download-platform-badge {
            flex: 0 0 auto;
            padding: 3px 7px;
            border: 1px solid #9fa8b0;
            border-radius: 999px;
            background: linear-gradient(180deg, #e8ebee, #c2c9cf);
            box-shadow: inset 0 1px 0 rgb(255 255 255 / 75%);
            color: #27313a;
            font-size: .6875rem;
            font-weight: 750;
        }
    `
})
export class MacDownloadComponent {
    readonly product = input.required<string>();
    readonly platform = input.required<string>();
}
