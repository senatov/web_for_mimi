import {bootstrapApplication} from '@angular/platform-browser';
import {AppComponent} from './app/app';
import {appConfig} from './app.config';



bootstrapApplication(AppComponent, appConfig(document.querySelector('app-root[ng-server-context]') !== null))
    .catch((error: unknown) => console.error('Bootstrap failed', error));