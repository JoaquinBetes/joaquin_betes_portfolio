import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageService } from '../services/language.service';
import { PortfolioService } from '../services/portfolio.service';
import { RevealDirective } from '../directives/reveal.directive';

@Component({
  selector: 'app-profile',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RevealDirective],
  template: `
    <header id="hero" class="hero section">
      <div class="container-narrow">
        <div class="row align-items-center g-5">
          <div class="col-lg-7 order-2 order-lg-1" appReveal>
            <p class="eyebrow">{{ L.t('hero.greeting') }}</p>
            <h1 class="hero-name">Joaquín Betes<span class="dot">.</span></h1>
            <p class="hero-role">{{ L.t('hero.role') }}</p>
            <p class="hero-tagline">{{ L.t('hero.tagline') }}</p>

            <ul class="hero-meta">
              <li><i class="bi bi-braces" aria-hidden="true"></i>{{ L.t('hero.fact.role') }}</li>
              <li><i class="bi bi-patch-check" aria-hidden="true"></i>{{ L.t('hero.fact.aus') }}</li>
              <li><i class="bi bi-mortarboard" aria-hidden="true"></i>{{ L.t('hero.fact.study') }}</li>
            </ul>

            <div class="hero-cta">
              <a href="#projects" class="btn btn-primary">
                {{ L.t('hero.cta.projects') }} <i class="bi bi-arrow-right" aria-hidden="true"></i>
              </a>
              <a href="#contact" class="btn btn-outline">{{ L.t('hero.cta.contact') }}</a>
            </div>

            <div class="hero-stats">
              <div class="stat">
                <span class="stat-value">+3</span>
                <span class="stat-label">{{ L.t('hero.stat.exp') }}</span>
              </div>
              <div class="stat">
                <span class="stat-value">{{ projectCount }}</span>
                <span class="stat-label">{{ L.t('hero.stat.projects') }}</span>
              </div>
              <div class="stat">
                <span class="stat-value">ES · EN</span>
                <span class="stat-label">{{ L.t('hero.stat.langs') }}</span>
              </div>
            </div>
          </div>

          <div class="col-lg-5 order-1 order-lg-2 text-center" appReveal>
            <div class="hero-photo">
              <img src="assets/images/profile.jpg" alt="Joaquín Betes" />
              <span class="photo-caption">
                <i class="bi bi-geo-alt" aria-hidden="true"></i>{{ L.t('hero.fact.location') }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  `,
  styles: [
    `
      .hero {
        position: relative;
        padding-top: clamp(3.5rem, 10vh, 6.5rem);
        overflow: hidden;
      }
      /* Graph-paper backdrop, faded towards the edges */
      .hero::before {
        content: '';
        position: absolute;
        inset: 0;
        background-image:
          linear-gradient(var(--jb-bg-grid) 1px, transparent 1px),
          linear-gradient(90deg, var(--jb-bg-grid) 1px, transparent 1px);
        background-size: 42px 42px;
        -webkit-mask-image: radial-gradient(ellipse 90% 70% at 62% 0%, #000 28%, transparent 76%);
        mask-image: radial-gradient(ellipse 90% 70% at 62% 0%, #000 28%, transparent 76%);
        pointer-events: none;
        z-index: 0;
      }
      .hero > * {
        position: relative;
        z-index: 1;
      }
      .hero-name {
        font-size: clamp(2.7rem, 7vw, 4.5rem);
        font-weight: 700;
        margin: 0.5rem 0 0;
      }
      .hero-name .dot {
        color: var(--jb-accent);
      }
      .hero-role {
        font-family: var(--jb-font-display);
        font-weight: 600;
        font-size: clamp(1.1rem, 2.8vw, 1.55rem);
        color: var(--jb-accent);
        margin: 0.35rem 0 0;
      }
      .hero-tagline {
        color: var(--jb-text-muted);
        font-size: 1.08rem;
        max-width: 50ch;
        margin: 1.1rem 0 0;
      }
      .hero-meta {
        list-style: none;
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem 1.6rem;
        margin: 1.5rem 0 1.9rem;
        padding: 0;
      }
      .hero-meta li {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        font-family: var(--jb-font-mono);
        font-size: 0.78rem;
        letter-spacing: 0.02em;
        color: var(--jb-text-muted);
      }
      .hero-meta i {
        color: var(--jb-accent);
        font-size: 0.92rem;
      }
      .hero-cta {
        display: flex;
        flex-wrap: wrap;
        gap: 0.8rem;
      }
      .hero-stats {
        display: flex;
        flex-wrap: wrap;
        gap: clamp(1.6rem, 4.5vw, 3.2rem);
        margin-top: 2.4rem;
        padding-top: 1.5rem;
        border-top: 1px solid var(--jb-border);
      }
      .stat {
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
      }
      .stat-value {
        font-family: var(--jb-font-display);
        font-weight: 700;
        font-size: 1.55rem;
        letter-spacing: -0.02em;
        color: var(--jb-heading);
        line-height: 1;
      }
      .stat-label {
        font-family: var(--jb-font-mono);
        font-size: 0.68rem;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        color: var(--jb-text-muted);
      }
      /* Editorial portrait with offset frame */
      .hero-photo {
        position: relative;
        display: inline-block;
        margin: 0.75rem 1rem 1rem 0;
      }
      .hero-photo img {
        position: relative;
        z-index: 1;
        width: min(295px, 66vw);
        aspect-ratio: 4 / 5;
        object-fit: cover;
        border-radius: 18px;
        border: 1px solid var(--jb-border-strong);
        box-shadow: var(--jb-shadow);
        filter: saturate(0.92);
      }
      .hero-photo::after {
        content: '';
        position: absolute;
        top: 16px;
        left: 16px;
        right: -14px;
        bottom: -14px;
        border: 1px solid var(--jb-accent);
        border-radius: 18px;
        opacity: 0.5;
        z-index: 0;
      }
      .photo-caption {
        position: absolute;
        z-index: 2;
        left: -12px;
        bottom: 20px;
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        padding: 0.45rem 0.7rem;
        font-family: var(--jb-font-mono);
        font-size: 0.72rem;
        color: var(--jb-text);
        background: var(--jb-surface);
        border: 1px solid var(--jb-border-strong);
        border-radius: var(--jb-radius-xs);
        box-shadow: var(--jb-shadow-soft);
      }
      .photo-caption i {
        color: var(--jb-accent);
      }
    `,
  ],
})
export class ProfileComponent {
  protected readonly L = inject(LanguageService);
  protected readonly projectCount = inject(PortfolioService).getProjects().length;
}
