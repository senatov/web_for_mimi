import {ChangeDetectionStrategy, Component} from '@angular/core';
import {RouterLink, RouterLinkActive} from '@angular/router';



@Component({
        selector: 'app-project-switcher',
        imports: [RouterLink, RouterLinkActive],
        template: `
            <nav aria-label="MiMi projects">
                @for (project of projects; track project.path) {
                    <a [routerLink]="project.path" routerLinkActive="active"
                       [routerLinkActiveOptions]="matchProject" ariaCurrentWhenActive="page">
                        {{ project.name }}
                    </a>
                }
            </nav>
        `,
        styleUrl: './project-switcher.component.css',
        changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectSwitcherComponent {
        protected readonly projects = [
                {path: '/', name: 'MiMiNavigator'},
                {path: '/mimitrendsios', name: 'mimiTrendsIOS'}
        ] as const;

        protected readonly matchProject = {
                paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored'
        } as const;
}