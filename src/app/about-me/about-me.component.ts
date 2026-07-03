import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageService } from '../services/language.service';
import { RevealDirective } from '../directives/reveal.directive';

interface NowItem {
  bi: string;
  key: string;
}

@Component({
  selector: 'app-about-me',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RevealDirective],
  template: `
    <section id="about" class="section">
      <div class="container-narrow">
        <div class="row g-5 align-items-start">
          <div class="col-lg-7" appReveal>
            <p class="eyebrow"><span class="num">01</span>{{ L.t('about.eyebrow') }}</p>
            <h2 class="section-title">{{ L.t('about.title') }}</h2>
            <p class="about-p">{{ L.t('about.p1') }}</p>
            <p class="about-p">{{ L.t('about.p2') }}</p>
            <p class="about-p">{{ L.t('about.p3') }}</p>
          </div>

          <div class="col-lg-5" appReveal>
            <div class="surface now-card">
              <h3 class="now-title">
                <span class="now-pulse" aria-hidden="true"></span>{{ L.t('about.now') }}
              </h3>
              <ul class="now-list">
                @for (item of nowItems; track item.key) {
                  <li><i class="bi {{ item.bi }}" aria-hidden="true"></i>{{ L.t(item.key) }}</li>
                }
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .about-p {
        color: var(--jb-text);
        margin-bottom: 1rem;
        max-width: 62ch;
      }
      .now-card {
        padding: 1.5rem 1.6rem;
      }
      .now-title {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        font-family: var(--jb-font-mono);
        font-size: 0.72rem;
        font-weight: 500;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        color: var(--jb-text-muted);
        margin-bottom: 0.4rem;
      }
      .now-pulse {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--jb-accent);
        animation: now-pulse 3s ease-out infinite;
      }
      @keyframes now-pulse {
        0% { box-shadow: 0 0 0 0 var(--jb-accent-soft); }
        70% { box-shadow: 0 0 0 7px transparent; }
        100% { box-shadow: 0 0 0 0 transparent; }
      }
      .now-list {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      .now-list li {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.7rem 0;
        font-size: 0.95rem;
        font-weight: 500;
        border-top: 1px solid var(--jb-border);
      }
      .now-list li:first-child {
        border-top: none;
        padding-top: 0.9rem;
      }
      .now-list li:last-child {
        padding-bottom: 0;
      }
      .now-list i {
        color: var(--jb-accent);
        font-size: 1.05rem;
        width: 1.3rem;
        text-align: center;
      }
    `,
  ],
})
export class AboutMeComponent {
  protected readonly L = inject(LanguageService);

  protected readonly nowItems: NowItem[] = [
    { bi: 'bi-briefcase', key: 'about.now.work' },
    { bi: 'bi-patch-check', key: 'about.now.aus' },
    { bi: 'bi-mortarboard', key: 'about.now.study' },
    { bi: 'bi-geo-alt', key: 'about.now.location' },
    { bi: 'bi-translate', key: 'about.now.lang' },
  ];
}
