import { ChangeDetectionStrategy, Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { LanguageService } from '../services/language.service';
import { PortfolioService } from '../services/portfolio.service';
import { Project } from '../interfaces/models';
import { CARD_ENTRANCE, CardsProyectsComponent } from '../cards-proyects/cards-proyects.component';
import { ProjectModalComponent } from '../project-modal/project-modal.component';

@Component({
  selector: 'app-proyects',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CardsProyectsComponent, ProjectModalComponent],
  providers: [{ provide: CARD_ENTRANCE, useFactory: () => ({ live: false }) }],
  template: `
    <section id="projects" class="section ruled" aria-labelledby="projects-title">
      <div class="wrap">
        <header class="section-head">
          <h2 id="projects-title" class="section-title">{{ L.t('projects.title') }}</h2>
          <p class="section-lead">{{ L.t('projects.lead') }}</p>
        </header>

        <div class="toolbar">
          <div class="filters" role="group" [attr.aria-label]="L.t('projects.filter.label')">
            <button type="button" class="filter" [attr.aria-pressed]="selected().length === 0" (click)="clear()">
              {{ L.t('projects.filter.all') }}
            </button>
            @for (tech of filters; track tech.name) {
              <button type="button" class="filter" [attr.aria-pressed]="isSelected(tech.name)" (click)="toggle(tech.name)">
                @if (tech.icon) {
                  <img [src]="tech.icon" alt="" width="16" height="16" />
                }
                {{ tech.label }}
              </button>
            }
          </div>
          <p class="count label" aria-live="polite">
            <span class="count-n figure">{{ visible().length }}</span>/{{ filtered().length }} {{ L.t('projects.count') }}
          </p>
        </div>

        @if (visible().length) {
          <div class="grid">
            @for (project of visible(); track project.id; let first = $first; let i = $index) {
              <app-cards-proyects
                [style.--i]="i % 3"
                [project]="project"
                [wide]="first && selected().length === 0"
                (view)="open(project)"
              />
            }
          </div>
        } @else {
          <div class="empty">
            <p>{{ L.t('projects.empty') }}</p>
            <button type="button" class="btn btn--sm" (click)="clear()">{{ L.t('projects.reset') }}</button>
          </div>
        }

        @if (filtered().length > INITIAL) {
          <div class="more">
            <button type="button" class="btn btn--paper" (click)="toggleShowAll()" [attr.aria-expanded]="showAll()">
              {{ showAll() ? L.t('projects.showLess') : L.t('projects.showMore') }}
              <i class="bi" [class.bi-plus-lg]="!showAll()" [class.bi-dash-lg]="showAll()" aria-hidden="true"></i>
            </button>
          </div>
        }
      </div>

      @if (selectedProject(); as project) {
        <app-project-modal
          [project]="project"
          [prev]="prevProject()"
          [next]="nextProject()"
          [position]="position()"
          [direction]="direction()"
          (step)="step($event)"
          (close)="closeModal()"
        />
      }
    </section>
  `,
  styles: [
    `
      .toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: space-between;
        gap: 1rem 2rem;
        margin-bottom: 1.5rem;
      }
      .filters {
        display: flex;
        flex-wrap: wrap;
        /* One joined bar: neighbours share a hairline, like the tabs and the ledger */
        padding: 0 1.5px 1.5px 0;
      }
      .filter {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        min-height: 44px;
        margin: 0 -1.5px -1.5px 0;
        padding: 0 0.75rem;
        font-family: var(--f-mono);
        font-size: 0.75rem;
        font-weight: 500;
        background: var(--paper);
        color: var(--ink);
        border: 1.5px solid var(--ink);
        cursor: pointer;
        /* Only the fill eases; the focus ring and the pressed colour are there at once */
        transition: background-color var(--t-fast) ease;
      }
      .filter:active {
        box-shadow: inset 0 2px 0 rgba(21, 42, 50, 0.14);
      }
      .filter:focus-visible {
        z-index: 1;
      }
      .filter img {
        width: 16px;
        height: 16px;
        object-fit: contain;
      }
      @media (hover: hover) and (pointer: fine) {
        .filter:hover {
          background: var(--cream);
        }
      }
      .filter[aria-pressed='true'] {
        background: var(--ink);
        color: var(--green);
      }
      .count {
        white-space: nowrap;
        color: var(--ink-soft);
      }
      .count-n {
        font-size: 1.35rem;
        color: var(--ink);
        text-transform: none;
        letter-spacing: 0;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        border-top: 1.5px solid var(--ink);
        border-left: 1.5px solid var(--ink);
      }
      /* Select lights, the rest recede: hovering one card desaturates its neighbours */
      @media (hover: hover) {
        .grid > * {
          transition: filter var(--t-med) ease;
        }
        .grid:has(> :hover) > :not(:hover) {
          filter: grayscale(1) contrast(0.92);
        }
      }
      .empty {
        display: grid;
        justify-items: start;
        gap: 1rem;
        padding: 2.5rem 2rem;
        background: var(--paper);
        border: 1.5px solid var(--ink);
      }
      .more {
        display: flex;
        justify-content: center;
        margin-top: 2.25rem;
      }
      @media (max-width: 1080px) {
        .grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 640px) {
        .grid {
          grid-template-columns: minmax(0, 1fr);
        }
        .filters {
          flex-wrap: nowrap;
          overflow-x: auto;
          margin-inline: calc(var(--gutter) * -1);
          padding: 0 var(--gutter) 0.5rem;
          scrollbar-width: thin;
        }
        .filter {
          flex-shrink: 0;
        }
        .more .btn {
          width: 100%;
        }
      }
    `,
  ],
})
export class ProyectsComponent {
  protected readonly L = inject(LanguageService);
  private readonly portfolio = inject(PortfolioService);

  protected readonly INITIAL = 8;
  protected readonly filters = this.portfolio.getProjectFilters();
  private readonly allProjects = this.portfolio.getProjects();

  protected readonly selected = signal<string[]>([]);
  protected readonly showAll = signal(false);
  protected readonly selectedProject = signal<Project | null>(null);
  /** Which way the last page turn inside the modal went; null when it was opened from a card. */
  protected readonly direction = signal<'prev' | 'next' | null>(null);

  constructor() {
    const entrance = inject(CARD_ENTRANCE);
    afterNextRender(() => (entrance.live = true));
  }

  protected readonly filtered = computed(() => {
    const sel = this.selected();
    if (sel.length === 0) {
      return this.allProjects;
    }
    return this.allProjects.filter((project) =>
      sel.every((name) => project.technologies.some((tech) => tech.name === name)),
    );
  });

  protected readonly visible = computed(() => {
    const list = this.filtered();
    return this.showAll() ? list : list.slice(0, this.INITIAL);
  });

  /** The modal pages through the list the filters left, the cards under "show more" included. */
  private readonly pageIndex = computed(() => {
    const current = this.selectedProject();
    return current ? this.filtered().findIndex((p) => p.id === current.id) : -1;
  });
  protected readonly prevProject = computed(() => this.filtered()[this.pageIndex() - 1] ?? null);
  protected readonly nextProject = computed(() => {
    const i = this.pageIndex();
    return i < 0 ? null : (this.filtered()[i + 1] ?? null);
  });
  protected readonly position = computed(() => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(this.pageIndex() + 1)} / ${pad(this.filtered().length)}`;
  });

  protected step(delta: -1 | 1): void {
    const target = delta < 0 ? this.prevProject() : this.nextProject();
    if (!target) return;
    this.direction.set(delta < 0 ? 'prev' : 'next');
    this.selectedProject.set(target);
  }

  protected isSelected(name: string): boolean {
    return this.selected().includes(name);
  }

  protected toggle(name: string): void {
    this.selected.update((current) =>
      current.includes(name) ? current.filter((n) => n !== name) : [...current, name],
    );
  }

  protected clear(): void {
    this.selected.set([]);
  }

  protected toggleShowAll(): void {
    this.showAll.update((value) => !value);
  }

  protected open(project: Project): void {
    this.direction.set(null);
    this.selectedProject.set(project);
  }

  protected closeModal(): void {
    this.selectedProject.set(null);
  }
}
