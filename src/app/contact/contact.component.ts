import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { LanguageService } from '../services/language.service';

const EMAIL = 'betesjoaquin@gmail.com';

interface Channel {
  id: string;
  label: string;
  value: string;
  href: string;
}

/** The close: a heading with one action, beside a ledger of channels that share hairlines. */
@Component({
  selector: 'app-contact',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section id="contact" class="section field-ink ruled contact" aria-labelledby="contact-title">
      <div class="wrap contact-grid">
        <div class="contact-head">
          <h2 id="contact-title" class="contact-title">{{ L.t('contact.title') }}</h2>
          <p class="contact-lead">{{ L.t('contact.lead') }}</p>
          <a class="btn contact-cta" [href]="'mailto:' + email">
            {{ L.t('contact.cta') }}<i class="bi bi-arrow-right" aria-hidden="true"></i>
          </a>
        </div>

        <ul class="ledger" [attr.aria-label]="L.t('contact.channels')">
          <li class="row">
            <span class="row-key label">{{ L.t('contact.email') }}</span>
            <a class="row-value mono" [href]="'mailto:' + email">{{ email }}</a>
            <button type="button" class="copy label" (click)="copy()" [attr.aria-label]="L.t('contact.copyLabel')">
              <i class="bi" [class.bi-copy]="!copied()" [class.bi-check2]="copied()" aria-hidden="true"></i>
              <span class="copy-text">{{ copied() ? L.t('contact.copied') : L.t('contact.copy') }}</span>
            </button>
          </li>
          @for (c of channels; track c.id) {
            <li class="row row--link">
              <span class="row-key label">{{ c.label }}</span>
              <a class="row-value mono" [href]="c.href" target="_blank" rel="noopener">
                {{ c.value }}<span class="sr-only"> ({{ newTab() }})</span>
              </a>
              <i class="bi bi-arrow-up-right row-go" aria-hidden="true"></i>
            </li>
          }
          <li class="row">
            <span class="row-key label">{{ L.t('contact.location') }}</span>
            <span class="row-value mono">{{ L.t('hero.location') }} <span class="row-aside mono">UTC−3</span></span>
          </li>
        </ul>
        <p class="sr-only" aria-live="polite">{{ copied() ? L.t('contact.copiedAnnounce') : '' }}</p>
      </div>
    </section>
  `,
  styles: [
    `
      .contact {
        --rule: rgba(0, 212, 127, 0.06);
      }
      .contact-grid {
        display: grid;
        grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
        gap: clamp(2.5rem, 6vw, 6rem);
        align-items: start;
      }
      .contact-head {
        display: grid;
        justify-items: start;
      }
      .contact-title {
        font-family: var(--f-pixel);
        font-weight: 500;
        /* The section h2 scale, so the close never outranks the name in the hero */
        font-size: var(--t-h2);
        line-height: 0.95;
        text-transform: uppercase;
        color: var(--paper);
      }
      .contact-lead {
        margin-top: 1.25rem;
        max-width: 40ch;
        font-size: clamp(1.0625rem, 1.35vw, 1.2rem);
        line-height: 1.6;
        color: rgba(255, 252, 238, 0.78);
      }
      .contact-cta {
        margin-top: 2rem;
      }
      .contact-cta .bi {
        transition: transform 220ms var(--ease-out);
      }
      @media (hover: hover) and (pointer: fine) {
        .contact-cta:hover .bi {
          transform: translateX(3px);
        }
      }

      /* Ledger --------------------------------------------------------- */
      .ledger {
        list-style: none;
        border-top: 1px solid rgba(255, 252, 238, 0.22);
      }
      .row {
        position: relative;
        display: grid;
        grid-template-columns: 8.5rem minmax(0, 1fr) auto;
        align-items: center;
        gap: 1rem;
        min-height: 76px;
        padding: 0 0.25rem;
        border-bottom: 1px solid rgba(255, 252, 238, 0.22);
        transition: background-color var(--t-fast) ease;
      }
      .row-key {
        color: var(--green);
      }
      .row-value {
        min-width: 0;
        font-size: clamp(1.05rem, 1.6vw, 1.35rem);
        font-weight: 500;
        letter-spacing: -0.01em;
        color: var(--paper);
        text-decoration: none;
        overflow-wrap: anywhere;
        transition: color var(--t-fast) ease;
      }
      .row-value.mono {
        font-size: clamp(0.95rem, 1.35vw, 1.15rem);
        letter-spacing: 0;
      }
      .row-aside {
        margin-left: 0.5rem;
        font-size: 0.75rem;
        color: rgba(255, 252, 238, 0.6);
      }
      /* Link rows: the whole row is the target, and it answers the press before the
         new tab opens. The email link, beside its copy button, is itself 44px tall. */
      .row--link .row-value::after {
        content: '';
        position: absolute;
        inset: 0;
      }
      a.row-value {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
      }
      .row--link:active,
      .row:has(a.row-value:active) {
        background: rgba(255, 252, 238, 0.06);
      }
      .row-go {
        font-size: 1.1rem;
        color: var(--green);
        transition: transform 220ms var(--ease-out);
      }
      @media (hover: hover) and (pointer: fine) {
        .row--link:hover,
        .row:has(.row-value:hover) {
          background: rgba(255, 252, 238, 0.04);
        }
        .row--link:hover .row-value,
        .row-value:hover {
          color: var(--green);
        }
        .row--link:hover .row-go {
          transform: translate(2px, -2px);
        }
      }
      .row-value:focus-visible {
        outline: none;
        box-shadow: none;
      }
      .row:has(.row-value:focus-visible) {
        outline: 2px solid var(--lime);
        outline-offset: -2px;
      }

      .copy {
        position: relative;
        z-index: 1;
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        min-height: 36px;
        padding: 0 0.8rem;
        color: var(--paper);
        background: transparent;
        border: 1px solid rgba(255, 252, 238, 0.32);
        cursor: pointer;
        transition:
          border-color var(--t-fast) ease,
          background-color var(--t-fast) ease,
          transform var(--t-press) var(--ease-out);
      }
      .copy .bi {
        font-size: 0.85rem;
      }
      @media (hover: hover) and (pointer: fine) {
        .copy:hover {
          border-color: var(--paper);
          background: rgba(255, 252, 238, 0.06);
        }
      }
      .copy:active {
        transform: scale(0.97);
      }
      .field-ink :focus-visible {
        outline-color: var(--paper);
      }

      @media (max-width: 860px) {
        .contact-grid {
          grid-template-columns: 1fr;
        }
      }
      @media (max-width: 560px) {
        .row {
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 0.2rem 0.75rem;
          padding-block: 0.9rem;
        }
        .row-key {
          grid-column: 1 / -1;
        }
        /* Scales down on the narrowest phones so the address never breaks mid-word */
        .row-value.mono {
          font-size: min(0.95rem, 4.1vw);
        }
        /* The address keeps one line; the copy control folds to its icon (the aria-label still names it) */
        .copy {
          justify-content: center;
          width: 44px;
          min-height: 44px;
          padding: 0;
        }
        .copy .bi {
          font-size: 1rem;
        }
        .copy-text {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip-path: inset(50%);
          white-space: nowrap;
        }
        .contact-cta {
          width: 100%;
        }
      }
    `,
  ],
})
export class ContactComponent {
  protected readonly L = inject(LanguageService);
  protected readonly email = EMAIL;
  protected readonly copied = signal(false);
  protected readonly channels: Channel[] = [
    { id: 'linkedin', label: 'LinkedIn', value: 'in/joaquin-betes', href: 'https://www.linkedin.com/in/joaquin-betes/' },
    { id: 'github', label: 'GitHub', value: 'github.com/JoaquinBetes', href: 'https://github.com/JoaquinBetes' },
  ];
  private resetTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.resetTimer));
  }

  protected newTab(): string {
    return this.L.lang() === 'es' ? 'abre en una pestaña nueva' : 'opens in a new tab';
  }

  /** Copies the address; the label confirms for two seconds, then returns. */
  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(EMAIL);
    } catch {
      return;
    }
    this.copied.set(true);
    clearTimeout(this.resetTimer);
    this.resetTimer = setTimeout(() => this.copied.set(false), 2000);
  }
}
