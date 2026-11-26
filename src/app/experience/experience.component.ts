import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageService } from '../services/language.service';
import { PortfolioService } from '../services/portfolio.service';
import { TechChipComponent } from '../shared/tech-chip.component';

@Component({
  selector: 'app-experience',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TechChipComponent],
  template: `
    <section id="experience" class="section field-ink ruled" aria-labelledby="experience-title">
      <div class="wrap">
        <header class="section-head">
          <h2 id="experience-title" class="section-title">{{ L.t('experience.title') }}</h2>
          <p class="section-lead">{{ L.t('experience.lead') }}</p>
        </header>

        <ol class="roles">
          @for (job of items; track job.id) {
            <li class="role">
              <div class="role-when">
                @if (job.logo) {
                  <span class="role-logo">
                    <img [src]="job.logo.src" [alt]="job.logo.alt ?? ''" [width]="job.logo.width" [height]="job.logo.height" loading="lazy" />
                  </span>
                }
                <p class="role-period figure">{{ L.pick(job.period) }}</p>
                @if (job.location) {
                  <p class="label role-where">{{ L.pick(job.location) }}</p>
                }
              </div>

              <div class="role-main">
                <h3 class="role-title">{{ L.pick(job.role) }}</h3>
                <p class="role-company mono">{{ job.company }}</p>
                <p class="role-summary">{{ L.pick(job.summary) }}</p>
                <ul class="pixel-list role-highlights">
                  @for (h of L.pick(job.highlights); track h) {
                    <li>{{ h }}</li>
                  }
                </ul>
              </div>

              <ul class="chip-list role-tech" [attr.aria-label]="L.t('projects.technologies')">
                @for (tech of job.technologies; track tech.name) {
                  <li><app-tech-chip [tech]="tech" [small]="true" /></li>
                }
              </ul>
            </li>
          }
        </ol>
      </div>
    </section>
  `,
  styles: [
    `
      .roles {
        list-style: none;
        border: 1.5px solid var(--paper);
      }
      .role {
        display: grid;
        grid-template-columns: minmax(0, 3fr) minmax(0, 6fr) minmax(0, 3fr);
        background: var(--ink);
        transition: background-color var(--t-fast) linear;
      }
      .role + .role {
        border-top: 1.5px solid var(--paper);
      }
      .role > * {
        padding: clamp(1.25rem, 2.6vw, 2rem);
      }
      .role > * + * {
        border-left: 1px solid var(--rule-on-ink);
      }
      .role:hover {
        background: #1a333c;
      }
      .role-logo {
        display: flex;
        align-items: center;
        height: 48px;
        margin-bottom: 1.1rem;
        overflow: visible;
      }
      .role-logo img {
        display: block;
        flex-shrink: 0;
        max-width: 100%;
        height: auto;
      }
      /* Square logos with built-in transparent padding sit centred on the same 48px line */
      .role-logo:has(img[height='120']) {
        height: 64px;
      }
      .role-logo img[height='120'] {
        margin-block: -28px;
        margin-left: -18px;
      }
      .role-period {
        font-size: clamp(1.25rem, 2vw, 1.6rem);
        line-height: 1.15;
        color: var(--green);
      }
      .role-where {
        margin-top: 0.6rem;
        color: rgba(255, 252, 238, 0.75);
      }
      .role-title {
        font-size: clamp(1.25rem, 1.8vw, 1.5rem);
        font-weight: 600;
        line-height: 1.25;
      }
      .role-company {
        margin-top: 0.35rem;
        font-size: 0.875rem;
        color: var(--lilac);
      }
      .role-summary {
        margin-top: 1rem;
        max-width: 62ch;
        color: rgba(255, 252, 238, 0.9);
      }
      .role-highlights {
        margin-top: 1.1rem;
        max-width: 64ch;
        font-size: var(--t-small);
        color: rgba(255, 252, 238, 0.88);
      }
      .role-highlights li::before {
        background: var(--green);
      }
      .role-tech {
        align-content: start;
      }
      @media (max-width: 1080px) {
        .role {
          grid-template-columns: minmax(0, 3fr) minmax(0, 9fr);
        }
        .role-tech {
          grid-column: 2;
          border-top: 1px solid var(--rule-on-ink);
          padding-top: 1.25rem !important;
        }
      }
      @media (max-width: 760px) {
        .role {
          grid-template-columns: 1fr;
        }
        .role > * + * {
          border-left: 0;
        }
        .role-main {
          padding-top: 0 !important;
        }
        .role-tech {
          grid-column: 1;
        }
        .role-when {
          padding-bottom: 1rem !important;
        }
      }
    `,
  ],
})
export class ExperienceComponent {
  protected readonly L = inject(LanguageService);
  protected readonly items = inject(PortfolioService).getExperience();
}
