import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageService } from '../services/language.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="footer">
      <div class="wrap footer-inner">
        <p class="mono">© {{ year }} Joaquín Betes · {{ L.t('footer.built') }}</p>
        <a class="mono top link-draw" href="#hero">{{ L.t('footer.top') }}<i class="bi bi-arrow-up" aria-hidden="true"></i></a>
      </div>
    </footer>
  `,
  styles: [
    `
      .footer {
        background: var(--ink);
        color: var(--green);
        border-top: 1.5px solid var(--green);
      }
      .footer-inner {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem 1.5rem;
        min-height: 72px;
        padding-block: 1rem;
        font-size: 0.8125rem;
      }
      .top {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        min-height: 44px;
        background-position: 0 calc(100% - 10px);
      }
      .top:focus-visible {
        outline-color: var(--paper);
      }
    `,
  ],
})
export class FooterComponent {
  protected readonly L = inject(LanguageService);
  protected readonly year = new Date().getFullYear();
}
