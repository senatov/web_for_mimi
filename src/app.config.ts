import {ApplicationConfig, DOCUMENT, inject} from '@angular/core';
import {provideClientHydration} from '@angular/platform-browser';
import {provideRouter, withInMemoryScrolling, withViewTransitions} from '@angular/router';
import {routes} from './app/app.routes';



export function appConfig(hydrate: boolean): ApplicationConfig {
        return {
                providers: [
                        ...(hydrate ? [provideClientHydration()] : []),
                        provideRouter(routes, withInMemoryScrolling({
                                anchorScrolling: 'enabled',
                                scrollPositionRestoration: 'enabled'
                        }), withViewTransitions({
                                skipInitialTransition: true,
                                onViewTransitionCreated: ({transition, from, to}) => {
                                        const window = inject(DOCUMENT).defaultView;
                                        if (from.firstChild?.routeConfig === to.firstChild?.routeConfig
                                            || window?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
                                                transition.skipTransition();
                                        }
                                }
                        }))
                ]
        };
}