import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageService } from '../services/language.service';
import { PortfolioService } from '../services/portfolio.service';

@Component({
  selector: 'app-skills',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section id="skills" class="section field-lilac ruled" aria-labelledby="skills-title">
      <div class="wrap">
        <header class="section-head">
          <h2 id="skills-title" class="section-title">{{ L.t('skills.title') }}</h2>
          <p class="section-lead">{{ L.t('skills.lead') }}</p>
        </header>

        <div class="matrix">
          @for (group of groups; track group.title.es) {
            <div class="row">
              <h3 class="row-title label">{{ L.pick(group.title) }}</h3>
              <ul class="row-cells">
                @for (tech of group.technologies; track tech.name) {
                  <li class="tech">
                    <span class="tech-icon">
                      @if (tech.icon) {
                        <img [src]="tech.icon" alt="" width="28" height="28" loading="lazy" />
                      } @else {
                        <i class="bi {{ tech.bi }}" aria-hidden="true"></i>
                      }
                    </span>
                    <span class="tech-name">{{ tech.label }}</span>
                  </li>
                }
              </ul>
            </div>
          }
        </div>

      </div>
    </section>
  `,
  styles: [
    `
      .matrix {
        border: 1.5px solid var(--ink);
        background: var(--paper);
      }
      .row {
        display: grid;
        grid-template-columns: 13rem minmax(0, 1fr);
      }
      .row + .row {
        border-top: 1.5px solid var(--ink);
      }
      .row-title {
        display: flex;
        align-items: center;
        padding: 1rem 1.25rem;
        border-right: 1.5px solid var(--ink);
        background: var(--cream);
      }
      /* The row's unused slots stay ruled, so a short row reads as a table with room left,
         not a gap. Each filled cell covers the ruling with paper. */
      .row-cells {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr));
        list-style: none;
        background-image:
          linear-gradient(var(--rule) 1px, transparent 1px),
          linear-gradient(90deg, var(--rule) 1px, transparent 1px);
        background-size: 12px 12px;
      }
      .tech {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        min-height: 64px;
        padding: 0.75rem 1rem;
        box-shadow:
          1px 0 0 var(--rule),
          0 1px 0 var(--rule);
        background: var(--paper);
        transition: background-color var(--t-fast) ease;
      }
      .tech-icon {
        display: grid;
        place-items: center;
        flex: 0 0 28px;
        height: 28px;
      }
      .tech-icon img {
        width: 28px;
        height: 28px;
        object-fit: contain;
        transition: transform var(--t-fast) var(--ease-out);
      }
      /* A quiet tint under the pointer: these cells are records, not controls */
      @media (hover: hover) and (pointer: fine) {
        .tech:hover {
          background: var(--cream);
        }
        .tech:hover .tech-icon img {
          transform: scale(1.06);
        }
      }
      .tech-icon .bi {
        font-size: 1.35rem;
      }
      .tech-name {
        font-family: var(--f-mono);
        font-size: 0.875rem;
        font-weight: 500;
        line-height: 1.25;
      }

      @media (max-width: 900px) {
        .row {
          grid-template-columns: 1fr;
        }
        .row-title {
          border-right: 0;
          border-bottom: 1.5px solid var(--ink);
          padding-block: 0.75rem;
        }
      }
      @media (max-width: 560px) {
        .row-cells {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .tech {
          padding-inline: 0.75rem;
          gap: 0.55rem;
        }
      }
    `,
  ],
})
export class SkillsComponent {
  protected readonly L = inject(LanguageService);
  private readonly portfolio = inject(PortfolioService);
  protected readonly groups = this.portfolio.getSkillGroups();
}
