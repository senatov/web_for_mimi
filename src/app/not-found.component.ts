import {ChangeDetectionStrategy, Component} from '@angular/core';
import {RouterLink} from '@angular/router';

@Component({
        selector: 'app-not-found',
        standalone: true,
        imports: [RouterLink],
        template: `
            <main class="not-found">
                <p class="not-found-code">404</p>
                <h1>Page not found</h1>
                <p>The requested page does not exist on the MiMi software portal.</p>
                <a routerLink="/" class="button button-primary">Back to MiMiNavigator</a>
            </main>
        `,
        styles: [`
            .not-found { max-width: 42rem; margin: 0 auto; padding: 18vh 1.5rem; text-align: center; }
            .not-found-code { color: #254f79; font-weight: 700; letter-spacing: .12em; }
            .not-found h1 { margin-block: .5rem 1rem; }
            .not-found a { display: inline-block; margin-top: 1rem; }
        `],
        changeDetection: ChangeDetectionStrategy.OnPush
})
export class NotFoundComponent {
}
