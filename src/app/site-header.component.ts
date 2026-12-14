import {ChangeDetectionStrategy, Component, Input} from '@angular/core';
import {RouterLink} from '@angular/router';
import {ProjectSwitcherComponent} from './project-switcher.component';

@Component({
    selector: 'header[appSiteHeader]',
    imports: [RouterLink, ProjectSwitcherComponent],
    host: {class: 'site-header'},
    template: `
        <div class="topbar">
            <a routerLink="/" class="brand">miminavi.tech</a>
            <app-project-switcher />
            <nav aria-label="On this page" class="topnav">
                @if (navigator) {
                    <a href="/whats-new" class="nav-news" aria-haspopup="dialog">What’s new</a>
                }
                <a routerLink="." fragment="features">Features</a>
                <a routerLink="." fragment="preview">Screenshots</a>
                <a routerLink="." fragment="faq">FAQ</a>
                <a routerLink="." fragment="download" class="topnav-download">Download</a>
                <a class="site-source" href="https://github.com/senatov/web_for_mimi" target="_blank"
                   rel="noopener noreferrer" aria-label="View website source on GitHub" title="View website source on GitHub">
                    <span>Site on GitHub ↗</span>
                </a>
            </nav>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SiteHeaderComponent {
    @Input() navigator = false;
}
