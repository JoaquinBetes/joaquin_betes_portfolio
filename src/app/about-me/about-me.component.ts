import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageService } from '../services/language.service';

@Component({
  selector: 'app-about-me',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section id="about" class="section ruled" aria-labelledby="about-title">
      <div class="wrap">
        <header class="section-head">
          <h2 id="about-title" class="section-title">{{ L.t('about.title') }}</h2>
          <p class="section-lead">{{ L.t('about.lead') }}</p>
        </header>

        <div class="about-grid">
          <div class="about-text">
            <p>{{ L.t('about.p1') }}</p>
            <p>{{ L.t('about.p2') }}</p>
            <p>{{ L.t('about.p3') }}</p>
          </div>

          <aside class="now" aria-labelledby="now-title">
            <h3 id="now-title" class="now-title">{{ L.t('about.now') }}</h3>
            <dl class="now-list">
              @for (row of rows; track row.k) {
                <div class="now-row">
                  <dt class="label">{{ L.t(row.k) }}</dt>
                  <dd>{{ L.t(row.v) }}</dd>
                </div>
              }
            </dl>
          </aside>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .about-grid {
        display: grid;
        grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
        gap: clamp(2rem, 5vw, 4.5rem);
        align-items: start;
      }
      .about-text {
        display: grid;
        gap: 1.25rem;
        max-width: 64ch;
        font-size: clamp(1.0625rem, 1.3vw, 1.175rem);
        line-height: 1.7;
        background: var(--paper);
      }
      .about-text p:first-child {
        font-size: 1.15em;
        line-height: 1.55;
        font-weight: 500;
      }
      .now {
        border: 1.5px solid var(--ink);
        background: var(--paper);
      }
      .now-title {
        font-family: var(--f-pixel);
        font-weight: 500;
        font-size: 1.6rem;
        line-height: 1;
        text-transform: uppercase;
        padding: 1rem 1.25rem;
        background: var(--green);
        border-bottom: 1.5px solid var(--ink);
      }
      .now-row {
        display: grid;
        grid-template-columns: 8.5rem 1fr;
        gap: 1rem;
        align-items: baseline;
        padding: 0.9rem 1.25rem;
        transition: background-color var(--t-fast) linear;
      }
      .now-row + .now-row {
        border-top: 1px solid var(--rule);
      }
      @media (hover: hover) and (pointer: fine) {
        .now-row:hover {
          background: var(--cream);
        }
      }
      .now-row dt {
        color: var(--ink-soft);
      }
      .now-row dd {
        font-weight: 500;
      }
      @media (max-width: 900px) {
        .about-grid {
          grid-template-columns: 1fr;
        }
      }
      @media (max-width: 420px) {
        .now-row {
          grid-template-columns: 1fr;
          gap: 0.2rem;
        }
      }
    `,
  ],
})
export class AboutMeComponent {
  protected readonly L = inject(LanguageService);
  protected readonly rows = [
    { k: 'about.now.k.work', v: 'about.now.work' },
    { k: 'about.now.k.degree', v: 'about.now.aus' },
    { k: 'about.now.k.study', v: 'about.now.study' },
    { k: 'about.now.k.location', v: 'about.now.location' },
    { k: 'about.now.k.lang', v: 'about.now.lang' },
  ];
}
