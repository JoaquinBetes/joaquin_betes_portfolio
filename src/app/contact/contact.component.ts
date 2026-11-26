import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageService } from '../services/language.service';
import { PixelArtComponent } from '../shared/pixel-art.component';

@Component({
  selector: 'app-contact',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PixelArtComponent],
  template: `
    <section id="contact" class="section field-ink ruled" aria-labelledby="contact-title">
      <div class="wrap contact-grid">
        <div class="mark">
          <div class="mark-checker"></div>
          <app-pixel-art name="monogram" class="mark-glyph" />
        </div>

        <div class="contact-copy">
          <h2 id="contact-title" class="contact-title">{{ L.t('contact.title') }}</h2>
          <p class="contact-lead">{{ L.t('contact.lead') }}</p>
          <a class="contact-email link-draw mono" href="mailto:betesjoaquin@gmail.com">betesjoaquin&#64;gmail.com</a>

          <ul class="contact-actions">
            <li>
              <a class="btn" href="mailto:betesjoaquin@gmail.com">
                <i class="bi bi-envelope-fill" aria-hidden="true"></i>{{ L.t('contact.cta') }}
              </a>
            </li>
            <li>
              <a class="btn btn--ghost" href="https://www.linkedin.com/in/joaquin-betes/" target="_blank" rel="noopener">
                <i class="bi bi-linkedin" aria-hidden="true"></i>LinkedIn
                <span class="sr-only">({{ newTab() }})</span>
              </a>
            </li>
            <li>
              <a class="btn btn--ghost" href="https://github.com/JoaquinBetes" target="_blank" rel="noopener">
                <i class="bi bi-github" aria-hidden="true"></i>GitHub
                <span class="sr-only">({{ newTab() }})</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .contact-grid {
        display: grid;
        grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
        gap: clamp(2rem, 5vw, 4.5rem);
        align-items: center;
      }
      .mark {
        position: relative;
        aspect-ratio: 1;
        border: 1.5px solid var(--green);
        display: grid;
        place-items: center;
        overflow: hidden;
        background:
          repeating-conic-gradient(var(--green) 0 25%, transparent 0 50%) 0 0 / 48px 48px;
      }
      .mark-checker {
        position: absolute;
        inset: 48px;
        background: var(--ink);
        border: 1.5px solid var(--green);
      }
      .mark-glyph {
        position: relative;
        width: 66%;
        aspect-ratio: 13 / 7;
        color: var(--green);
      }
      .contact-title {
        font-family: var(--f-pixel);
        font-weight: 500;
        font-size: clamp(2.6rem, 6vw, 5rem);
        line-height: 0.95;
        text-transform: uppercase;
        color: var(--paper);
      }
      .contact-lead {
        margin-top: 1.25rem;
        max-width: 46ch;
        font-size: clamp(1.0625rem, 1.5vw, 1.25rem);
        color: rgba(255, 252, 238, 0.9);
      }
      .contact-email {
        display: inline-block;
        margin-top: 1.75rem;
        font-size: clamp(1.1rem, 2.6vw, 1.9rem);
        font-weight: 500;
        color: var(--green);
        padding-bottom: 4px;
        word-break: break-all;
      }
      .contact-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
        list-style: none;
        margin-top: 2rem;
      }
      .field-ink :focus-visible {
        outline-color: var(--paper);
      }
      @media (max-width: 860px) {
        .contact-grid {
          grid-template-columns: 1fr;
        }
        .mark {
          order: 2;
          aspect-ratio: 2 / 1;
          background-size: 24px 24px;
        }
        .mark-checker {
          inset: 24px;
        }
        .mark-glyph {
          width: 46%;
        }
      }
      @media (max-width: 560px) {
        .contact-actions li,
        .contact-actions .btn {
          width: 100%;
        }
      }
    `,
  ],
})
export class ContactComponent {
  protected readonly L = inject(LanguageService);
  protected newTab(): string {
    return this.L.lang() === 'es' ? 'abre en una pestaña nueva' : 'opens in a new tab';
  }
}
