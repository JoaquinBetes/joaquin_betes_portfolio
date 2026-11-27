import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HeaderComponent } from './header/header.component';
import { HomeComponent } from './home/home.component';
import { FooterComponent } from './footer/footer.component';
import { AssistantComponent } from './assistant/assistant.component';
import { LanguageService } from './services/language.service';

@Component({
  selector: 'app-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HeaderComponent, HomeComponent, FooterComponent, AssistantComponent],
  template: `
    <app-header />
    <app-home />
    <app-footer />
    <app-assistant />
  `,
})
export class AppComponent {
  // Eagerly instantiate so the persisted language is applied on load.
  private readonly language = inject(LanguageService);
}
