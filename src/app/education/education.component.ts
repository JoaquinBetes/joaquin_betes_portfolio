import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChildren } from '@angular/core';
import { LanguageService } from '../services/language.service';
import { PortfolioService } from '../services/portfolio.service';

@Component({
  selector: 'app-education',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section id="education" class="section field-cream ruled" aria-labelledby="education-title">
      <div class="wrap">
        <header class="section-head">
          <h2 id="education-title" class="section-title">{{ L.t('education.title') }}</h2>
          <p class="section-lead">{{ L.t('education.lead') }}</p>
        </header>

        <div class="tabs" role="tablist" [attr.aria-label]="L.t('education.tabs')" (keydown)="onTabKey($event)">
          @for (tab of tabs; track tab.id) {
            <button
              #tabButton
              type="button"
              role="tab"
              class="tab"
              [id]="'edu-tab-' + tab.id"
              [attr.aria-controls]="'edu-panel-' + tab.id"
              [attr.aria-selected]="active() === tab.id"
              [attr.tabindex]="active() === tab.id ? 0 : -1"
              (click)="select(tab.id)"
            >
              {{ L.t(tab.key) }}<span class="tab-count figure">{{ tab.id === 'degrees' ? items.length : courses.length }}</span>
            </button>
          }
        </div>

        @if (active() === 'degrees') {
        <ol class="edu" [class.is-swap]="switched()" id="edu-panel-degrees" role="tabpanel" aria-labelledby="edu-tab-degrees" tabindex="0">
          @for (item of items; track item.id; let first = $first) {
            <li class="edu-row" [class.is-current]="first">
              <p class="edu-period figure">{{ item.period ? L.pick(item.period) : '' }}</p>
              <div class="edu-main">
                <h3 class="edu-degree">{{ L.pick(item.degree) }}</h3>
                <p class="edu-inst mono">{{ item.institution }}</p>
                @if (item.detail) {
                  <p class="edu-detail">{{ L.pick(item.detail) }}</p>
                }
              </div>
              <p class="edu-status">
                @if (item.status) {
                  <span class="status label" [attr.data-kind]="item.statusKind">{{ L.pick(item.status) }}</span>
                }
              </p>
            </li>
          }
        </ol>
        } @else {
          <ol class="edu" [class.is-swap]="switched()" id="edu-panel-courses" role="tabpanel" aria-labelledby="edu-tab-courses" tabindex="0">
            @for (course of courses; track course.id) {
              <li class="edu-row">
                <p class="edu-period figure">{{ L.pick(course.date) }}</p>
                <div class="edu-main">
                  <h3 class="edu-degree">{{ L.pick(course.title) }}</h3>
                  <p class="edu-inst mono">{{ course.issuer }}</p>
                  <ul class="chip-list course-skills" [attr.aria-label]="L.t('projects.technologies')">
                    @for (skill of course.skills; track skill) {
                      <li class="chip chip--sm">{{ skill }}</li>
                    }
                  </ul>
                </div>
                <p class="edu-status">
                  @if (course.credentialUrl) {
                    <a class="btn btn--paper btn--sm" [href]="course.credentialUrl" target="_blank" rel="noopener">
                      {{ L.t('education.credential') }}<i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
                      <span class="sr-only">({{ L.t('education.newTab') }})</span>
                    </a>
                  }
                </p>
              </li>
            }
          </ol>
        }
      </div>
    </section>
  `,
  styles: [
    `
      .tabs {
        display: flex;
        margin-bottom: -1.5px;
      }
      .tab {
        display: inline-flex;
        align-items: center;
        gap: 0.6rem;
        min-height: 48px;
        padding: 0 1.25rem;
        border: 1.5px solid var(--ink);
        background: var(--cream);
        color: var(--ink);
        font-family: var(--f-mono);
        font-size: 0.8125rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        cursor: pointer;
        transition:
          background-color var(--t-fast) linear,
          transform 90ms var(--ease-out);
      }
      .tab + .tab {
        border-left: 0;
      }
      @media (hover: hover) and (pointer: fine) {
        .tab:hover {
          background: var(--paper);
        }
        .edu-row:hover {
          background: var(--cream);
        }
      }
      .tab:active {
        transform: translateY(1px);
      }
      .tab[aria-selected='true'] {
        background: var(--ink);
        color: var(--green);
      }
      .tab-count {
        font-size: 0.75rem;
        padding: 0.1rem 0.4rem;
        border: 1px solid currentColor;
      }
      .course-skills {
        margin-top: 0.75rem;
      }
      .edu-status .btn {
        white-space: nowrap;
      }
      .edu {
        list-style: none;
        border: 1.5px solid var(--ink);
        background: var(--paper);
      }
      /* A tab switch settles the new panel in place instead of swapping it cold;
         the panel shown on load stands still */
      .edu.is-swap > li {
        animation: panel-in 240ms var(--ease-out) backwards;
      }
      .edu.is-swap > li:nth-child(2) {
        animation-delay: 30ms;
      }
      .edu.is-swap > li:nth-child(3) {
        animation-delay: 60ms;
      }
      .edu.is-swap > li:nth-child(n + 4) {
        animation-delay: 90ms;
      }
      @keyframes panel-in {
        from {
          opacity: 0;
          transform: translateY(6px);
        }
      }
      .edu-row {
        display: grid;
        grid-template-columns: minmax(0, 3fr) minmax(0, 7fr) minmax(0, 2fr);
        transition: background-color var(--t-fast) linear;
      }
      .edu-row + .edu-row {
        border-top: 1.5px solid var(--ink);
      }
      .edu-row > * {
        padding: clamp(1.1rem, 2.2vw, 1.6rem) clamp(1.1rem, 2.2vw, 1.75rem);
      }
      .edu-row > * + * {
        border-left: 1px solid var(--rule);
      }
      .edu-period {
        font-size: clamp(1.1rem, 1.7vw, 1.4rem);
        line-height: 1.2;
      }
      .edu-row.is-current {
        background: var(--green);
      }
      .edu-degree {
        font-size: var(--t-h3);
        font-weight: 650;
        line-height: 1.3;
      }
      .edu-inst {
        margin-top: 0.3rem;
        font-size: 0.875rem;
        color: var(--ink-soft);
      }
      .is-current .edu-inst {
        color: var(--ink);
      }
      .edu-detail {
        margin-top: 0.6rem;
        font-size: var(--t-small);
        max-width: 60ch;
      }
      .edu-status {
        display: flex;
        align-items: flex-start;
        justify-content: flex-end;
      }
      /* A status reads as a data marker, not a control: a square before the word,
         filled when the degree is under way or finished, hollow when it was left */
      .status {
        display: inline-flex;
        align-items: center;
        gap: 0.55rem;
        min-height: 1.75rem;
        white-space: nowrap;
      }
      .status::before {
        content: '';
        flex: none;
        width: 9px;
        height: 9px;
        background: var(--ink);
      }
      .status[data-kind='partial'] {
        color: var(--ink-soft);
      }
      .status[data-kind='partial']::before {
        background: transparent;
        box-shadow: inset 0 0 0 1.5px currentColor;
      }
      @media (max-width: 760px) {
        .edu-row {
          grid-template-columns: 1fr auto;
        }
        .edu-row > * + * {
          border-left: 0;
        }
        .edu-period {
          padding-bottom: 0 !important;
        }
        .edu-main {
          grid-column: 1 / -1;
          grid-row: 2;
        }
        .edu-status {
          grid-row: 1;
          grid-column: 2;
          padding-bottom: 0 !important;
        }
      }
    `,
  ],
})
export class EducationComponent {
  protected readonly L = inject(LanguageService);
  private readonly portfolio = inject(PortfolioService);
  protected readonly items = this.portfolio.getEducation();
  protected readonly courses = this.portfolio.getCourses();

  protected readonly tabs = [
    { id: 'degrees', key: 'education.tab.degrees' },
    { id: 'courses', key: 'education.tab.courses' },
  ] as const;
  protected readonly active = signal<'degrees' | 'courses'>('degrees');
  /** Becomes true on the first switch, so only panels a click brings in animate. */
  protected readonly switched = signal(false);
  private readonly tabButtons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');

  protected select(id: 'degrees' | 'courses'): void {
    if (id === this.active()) return;
    this.switched.set(true);
    this.active.set(id);
  }

  /** WAI-ARIA tabs: arrows, Home and End move between tabs and select them. */
  protected onTabKey(event: KeyboardEvent): void {
    const ids = this.tabs.map((t) => t.id);
    const current = ids.indexOf(this.active());
    let next = current;
    if (event.key === 'ArrowRight') next = (current + 1) % ids.length;
    else if (event.key === 'ArrowLeft') next = (current - 1 + ids.length) % ids.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = ids.length - 1;
    else return;
    event.preventDefault();
    this.select(ids[next]);
    this.tabButtons()[next]?.nativeElement.focus();
  }
}
