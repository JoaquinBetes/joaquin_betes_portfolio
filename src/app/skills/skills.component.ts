import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageService } from '../services/language.service';
import { PortfolioService } from '../services/portfolio.service';
import { RevealDirective } from '../directives/reveal.directive';
import { TechChipComponent } from '../shared/tech-chip.component';

@Component({
  selector: 'app-skills',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RevealDirective, TechChipComponent],
  template: `
    <section id="skills" class="section">
      <div class="container-narrow">
        <header class="section-head" appReveal>
          <p class="eyebrow"><span class="num">03</span>{{ L.t('skills.eyebrow') }}</p>
          <h2 class="section-title">{{ L.t('skills.title') }}</h2>
          <p class="section-lead">{{ L.t('skills.lead') }}</p>
        </header>

        <div class="row g-4">
          @for (group of skillGroups; track group.title.es) {
            <div class="col-md-6 col-lg-4" appReveal>
              <div class="surface skill-group">
                <h3 class="skill-group-title">{{ L.pick(group.title) }}</h3>
                <div class="chip-list">
                  @for (tech of group.technologies; track tech.name) {
                    <app-tech-chip [tech]="tech" />
                  }
                </div>
              </div>
            </div>
          }
        </div>

        <h3 class="soft-title" appReveal>{{ L.t('skills.soft.title') }}</h3>
        <div class="row g-4">
          @for (soft of softSkills; track soft.title.es) {
            <div class="col-md-6 col-lg-4" appReveal>
              <div class="surface soft-card">
                <div class="soft-head">
                  <span class="soft-icon"><i class="bi {{ soft.bi }}" aria-hidden="true"></i></span>
                  <h4 class="soft-card-title">{{ L.pick(soft.title) }}</h4>
                </div>
                <p class="text-muted-2 soft-text mb-0">{{ L.pick(soft.description) }}</p>
              </div>
            </div>
          }
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .section-head {
        margin-bottom: 2.25rem;
      }
      .skill-group {
        height: 100%;
        padding: 1.35rem 1.4rem;
      }
      .skill-group-title {
        font-family: var(--jb-font-mono);
        font-size: 0.72rem;
        font-weight: 500;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: var(--jb-text-muted);
        margin-bottom: 1rem;
      }
      .soft-title {
        font-size: 1.35rem;
        margin: 3.25rem 0 1.5rem;
      }
      .soft-card {
        height: 100%;
        padding: 1.3rem 1.4rem;
      }
      .soft-head {
        display: flex;
        align-items: center;
        gap: 0.7rem;
        margin-bottom: 0.55rem;
      }
      .soft-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 34px;
        height: 34px;
        border-radius: 9px;
        background: var(--jb-accent-soft);
        color: var(--jb-accent);
        font-size: 1.05rem;
      }
      .soft-card-title {
        font-size: 1.02rem;
        margin: 0;
      }
      .soft-text {
        font-size: 0.92rem;
      }
    `,
  ],
})
export class SkillsComponent {
  protected readonly L = inject(LanguageService);
  private readonly portfolio = inject(PortfolioService);

  protected readonly skillGroups = this.portfolio.getSkillGroups();
  protected readonly softSkills = this.portfolio.getSoftSkills();
}
