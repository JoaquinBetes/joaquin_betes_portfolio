import { ChangeDetectionStrategy, Component, InjectionToken, computed, inject, input, output } from '@angular/core';
import { LanguageService } from '../services/language.service';
import { Project } from '../interfaces/models';

const MAX_ICONS = 5;

/** Shared by the grid: `live` turns true after its first render, so only cards a filter
    or "show all" brings in later unroll; the cards the page loads with stand still. */
export const CARD_ENTRANCE = new InjectionToken<{ live: boolean }>('CARD_ENTRANCE');

@Component({
  selector: 'app-cards-proyects',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'project', '[class.is-wide]': 'wide()', '[class.is-entering]': 'entering' },
  template: `
    <div class="cover" [class]="'ctx-' + project().context" aria-hidden="true">
      @if (project().image) {
        <div class="duotone cover-media">
          <img [src]="project().image" alt="" loading="lazy" width="1391" height="748" [style.object-position]="project().imageFocus ?? null" />
        </div>
      } @else {
        <ul class="cover-media cover-stack">
          @for (tech of stackTechs(); track $index) {
            @if (tech) {
              <li>
                @if (tech.icon) {
                  <img [src]="tech.icon" alt="" width="28" height="28" loading="lazy" />
                } @else {
                  <i class="bi {{ tech.bi }}"></i>
                }
                <span class="mono">{{ tech.label }}</span>
              </li>
            } @else {
              <li class="is-empty"></li>
            }
          }
        </ul>
      }
    </div>

    <div class="body">
      <h3 class="title">
        <button type="button" class="stretch" (click)="view.emit()" [attr.aria-haspopup]="'dialog'">
          {{ L.pick(project().title) }}
        </button>
      </h3>
      <p class="role mono">{{ L.pick(project().role) }} <span aria-hidden="true">·</span> {{ L.t('context.' + project().context) }}</p>
      <p class="summary">{{ L.pick(project().summary) }}</p>
      <div class="foot">
        @if (project().image) {
        <ul class="icons" [attr.aria-label]="L.t('projects.technologies')">
          @for (tech of shownTechs(); track tech.name) {
            <li [title]="tech.label">
              @if (tech.icon) {
                <img [src]="tech.icon" [alt]="tech.label" width="18" height="18" loading="lazy" />
              } @else {
                <i class="bi {{ tech.bi }}" role="img" [attr.aria-label]="tech.label"></i>
              }
            </li>
          }
          @if (extraTechs() > 0) {
            <li class="more-count mono">+{{ extraTechs() }}</li>
          }
        </ul>
        }
        <span class="open label" aria-hidden="true">{{ L.t('projects.viewMore') }}<i class="bi bi-arrow-up-right"></i></span>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        position: relative;
        display: flex;
        flex-direction: column;
        background: var(--paper);
        border-right: 1.5px solid var(--ink);
        border-bottom: 1.5px solid var(--ink);
        transition: background-color var(--t-fast) linear;
      }
      /* A card that enters the grid (filter, "show all") unrolls top-down; cards already there stay still */
      :host(.is-entering) {
        animation: card-in 260ms var(--ease-out) backwards;
        animation-delay: calc(var(--i, 0) * 40ms);
      }
      @keyframes card-in {
        from {
          clip-path: inset(0 0 100% 0);
        }
        to {
          clip-path: inset(0 0 0 0);
        }
      }
      /* Keyboard focus lights the card as hover does; a touch lights it on press, so the
         tap is answered before the sheet arrives and nothing stays lit after it closes */
      :host(:has(.stretch:focus-visible)),
      :host(:has(.stretch:active)) {
        background: var(--cream);
      }
      .cover {
        border-bottom: 1.5px solid var(--ink);
        overflow: hidden;
      }
      .cover-media {
        aspect-ratio: 16 / 9;
      }
      .ctx-work .duotone,
      .ctx-work .cover-stack {
        --duo-light: var(--green);
        background-color: var(--green);
      }
      .ctx-freelance .duotone,
      .ctx-freelance .cover-stack {
        --duo-light: var(--lilac);
        background-color: var(--lilac);
      }
      .ctx-academic .duotone,
      .ctx-academic .cover-stack {
        --duo-light: var(--cream);
        background-color: var(--cream);
      }
      .ctx-personal .duotone {
        --duo-light: var(--green);
      }
      .duotone img {
        object-position: top center;
      }
      :host(:has(.stretch:focus-visible)) .duotone img {
        filter: none;
        mix-blend-mode: normal;
        transform: scale(1.03);
      }
      :host(:has(.stretch:focus-visible)) .duotone::after {
        opacity: 0;
      }
      /* Confidential work: the cover is the real stack, one cell per tool */
      .cover-stack {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        grid-auto-rows: 1fr;
        list-style: none;
        gap: 1.5px;
        padding: 0;
        background-image: none;
        border: 0;
      }
      .cover-stack li {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        justify-content: space-between;
        gap: 0.5rem;
        min-width: 0;
        padding: 0.75rem;
        background: var(--paper);
        transition: background-color var(--t-fast) linear;
      }
      .cover-stack img,
      .cover-stack .bi {
        width: 32px;
        height: 32px;
        object-fit: contain;
        font-size: 1.5rem;
        line-height: 1;
      }
      .cover-stack span {
        max-width: 100%;
        overflow-wrap: anywhere;
        line-height: 1.25;
        font-size: 0.75rem;
        font-weight: 500;
      }
      .cover .cover-stack {
        background-color: var(--ink);
      }
      .cover-stack li.is-empty {
        background: var(--paper);
        background-image:
          linear-gradient(var(--rule) 1px, transparent 1px),
          linear-gradient(90deg, var(--rule) 1px, transparent 1px);
        background-size: 12px 12px;
      }
      :host(:has(.stretch:focus-visible)) .cover-stack li:not(.is-empty) {
        background: var(--cream);
      }

      .body {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        flex: 1;
        padding: 1.25rem 1.35rem 1.1rem;
      }
      .title {
        font-size: var(--t-h3);
        font-weight: 650;
        line-height: 1.25;
      }
      .stretch {
        padding: 0;
        border: 0;
        background: none;
        text-align: left;
        font: inherit;
        cursor: pointer;
      }
      .stretch::after {
        content: '';
        position: absolute;
        inset: 0;
        z-index: 1;
      }
      .stretch:focus-visible {
        outline: none;
        box-shadow: none;
      }
      :host(:has(.stretch:focus-visible)) {
        outline: 3px solid var(--ink);
        outline-offset: -6px;
        box-shadow: inset 0 0 0 9px var(--lime);
      }
      .role {
        font-size: 0.8125rem;
        color: var(--ink-soft);
      }
      .summary {
        font-size: var(--t-small);
        line-height: 1.55;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .foot {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        min-height: 48px;
        gap: 1rem;
        margin-top: auto;
        padding-top: 0.85rem;
      }
      .icons {
        display: flex;
        list-style: none;
        border: 1px solid var(--ink);
      }
      .icons li {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        background: var(--paper);
      }
      .icons li + li {
        border-left: 1px solid var(--ink);
      }
      .icons img {
        width: 18px;
        height: 18px;
        object-fit: contain;
      }
      .more-count {
        font-size: 0.75rem;
      }
      .open {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        white-space: nowrap;
      }
      .open .bi {
        transition: transform 220ms var(--ease-out);
      }
      @media (hover: hover) and (pointer: fine) {
        :host(:hover) {
          background: var(--cream);
        }
        :host(:hover) .duotone img {
          filter: none;
          mix-blend-mode: normal;
          transform: scale(1.03);
        }
        :host(:hover) .duotone::after {
          opacity: 0;
        }
        :host(:hover) .cover-stack li:not(.is-empty) {
          background: var(--cream);
        }
        :host(:hover) .open .bi {
          transform: translate(2px, -2px);
        }
      }

      /* Featured: spans two columns, cover beside the copy */
      @media (min-width: 1081px) {
        :host(.is-wide) {
          grid-column: span 2;
          flex-direction: row;
        }
        :host(.is-wide) .cover {
          flex: 0 0 48%;
          border-bottom: 0;
          border-right: 1.5px solid var(--ink);
        }
        :host(.is-wide) .cover-media {
          height: 100%;
          aspect-ratio: auto;
          min-height: 100%;
        }
        :host(.is-wide) .title {
          font-size: clamp(1.35rem, 2vw, 1.75rem);
        }
        :host(.is-wide) .summary {
          -webkit-line-clamp: 5;
        }
      }
    `,
  ],
})
export class CardsProyectsComponent {
  protected readonly L = inject(LanguageService);
  readonly project = input.required<Project>();
  readonly wide = input(false);
  readonly view = output<void>();
  /** Read once, at creation: whether this card arrived after the grid first rendered. */
  protected readonly entering = inject(CARD_ENTRANCE, { optional: true })?.live ?? false;

  /** Six cells: the first six tools, padded with empty ruled cells so the grid always closes. */
  protected readonly stackTechs = computed(() => {
    const techs: (Project['technologies'][number] | null)[] = this.project().technologies.slice(0, 6);
    while (techs.length < 6) techs.push(null);
    return techs;
  });
  protected readonly shownTechs = computed(() => this.project().technologies.slice(0, MAX_ICONS));
  protected readonly extraTechs = computed(() => Math.max(0, this.project().technologies.length - MAX_ICONS));
}
