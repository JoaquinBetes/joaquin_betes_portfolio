import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

// iOS Safari only paints :active press states once the page listens for touches.
// Registered before bootstrap, outside Angular's zone, so a touch never runs change detection.
document.addEventListener('touchstart', () => undefined, { passive: true });

bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));
