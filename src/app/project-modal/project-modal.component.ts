import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { LanguageService } from '../services/language.service';
import { Project } from '../interfaces/models';
import { TechChipComponent } from '../shared/tech-chip.component';

/** Project detail as a native modal <dialog>: focus trap, Escape and focus return come from the platform. */
@Component({
  selector: 'app-project-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TechChipComponent],
  template: `
    <dialog
      #dialog
      class="pm"
      aria-labelledby="pm-title"
      (close)="close.emit()"
      (cancel)="onCancel($event)"
      (click)="onBackdrop($event)"
    >
      <div class="pm-inner">
        <header class="pm-head" [class]="'ctx-' + project().context">
          <div>
            <h2 id="pm-title" class="pm-title">{{ L.pick(project().title) }}</h2>
            <p class="pm-meta mono">{{ L.pick(project().role) }} · {{ L.t('context.' + project().context) }}</p>
          </div>
          <button type="button" class="pm-close" (click)="dismiss()" [attr.aria-label]="L.t('projects.close')">
            <i class="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </header>

        <div class="pm-scroll">
        <div class="pm-body">
          @if (project().image) {
            <img class="pm-cover" [src]="project().image" alt="" width="1391" height="748" />
          } @else {
            <p class="pm-note"><i class="bi bi-shield-lock" aria-hidden="true"></i>{{ L.t('projects.confidential') }}</p>
          }

          <p class="pm-summary">{{ L.pick(project().summary) }}</p>

          <div class="pm-cols">
            <div>
              <h3 class="pm-sub label">{{ L.t('projects.highlights') }}</h3>
              <ul class="pixel-list pm-list">
                @for (h of L.pick(project().highlights); track h) {
                  <li>{{ h }}</li>
                }
              </ul>
            </div>
            <div>
              <h3 class="pm-sub label">{{ L.t('projects.technologies') }}</h3>
              <ul class="chip-list">
                @for (tech of project().technologies; track tech.name) {
                  <li><app-tech-chip [tech]="tech" /></li>
                }
              </ul>
            </div>
          </div>
        </div>

        @if (project().links?.length) {
          <footer class="pm-foot">
            @for (link of project().links ?? []; track link.url) {
              <a class="btn btn--sm btn--paper" [href]="link.url" target="_blank" rel="noopener">
                @if (link.icon) {
                  <i class="bi {{ link.icon }}" aria-hidden="true"></i>
                }
                {{ L.pick(link.label) }}
                <span class="sr-only">({{ L.lang() === 'es' ? 'abre en una pestaña nueva' : 'opens in a new tab' }})</span>
              </a>
            }
          </footer>
        }
        </div>
      </div>
    </dialog>
  `,
  styles: [
    `
      .pm {
        width: min(820px, calc(100vw - 2rem));
        max-height: calc(100dvh - 2rem);
        padding: 0;
        border: 2px solid var(--ink);
        background: var(--paper);
        color: var(--ink);
        overflow: hidden;
        box-shadow: 0 10px 0 var(--ink);
      }
      /* Header stays put; only the content below it scrolls */
      .pm-inner {
        display: flex;
        flex-direction: column;
        max-height: calc(100dvh - 2rem - 4px);
      }
      .pm-scroll {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
      }
      .pm[open] {
        animation: pm-in 260ms steps(4, end);
      }
      .pm::backdrop {
        background: rgba(21, 42, 50, 0.72);
      }
      .pm[open]::backdrop {
        animation: bd-in 260ms linear;
      }
      /* Closing mirrors the opening, faster: rolls back up in 3 steps while the backdrop fades */
      .pm.closing {
        animation: pm-out 160ms steps(3, end) forwards;
      }
      .pm.closing::backdrop {
        animation: bd-out 160ms linear forwards;
      }
      @keyframes pm-in {
        from {
          clip-path: inset(0 0 100% 0);
        }
        to {
          clip-path: inset(0 0 0 0);
        }
      }
      @keyframes pm-out {
        from {
          clip-path: inset(0 0 0 0);
        }
        to {
          clip-path: inset(0 0 100% 0);
        }
      }
      @keyframes bd-in {
        from {
          opacity: 0;
        }
      }
      @keyframes bd-out {
        to {
          opacity: 0;
        }
      }
      .pm-head {
        flex: none;
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 1rem;
        padding: 1.25rem 1.5rem;
        border-bottom: 2px solid var(--ink);
        background: var(--green);
      }
      .pm-head.ctx-freelance {
        background: var(--lilac);
      }
      .pm-head.ctx-academic {
        background: var(--cream);
      }
      .pm-meta {
        margin-top: 0.6rem;
        font-size: 0.8125rem;
      }
      .pm-title {
        font-family: var(--f-pixel);
        font-weight: 500;
        font-size: clamp(1.6rem, 3.4vw, 2.3rem);
        line-height: 1;
        text-transform: uppercase;
      }
      .pm-close {
        flex: 0 0 44px;
        height: 44px;
        border: 2px solid var(--ink);
        background: var(--paper);
        font-size: 1.1rem;
        cursor: pointer;
      }
      .pm-close:hover {
        background: var(--ink);
        color: var(--paper);
      }
      .pm-body {
        padding: 1.5rem;
        display: grid;
        gap: 1.25rem;
      }
      .pm-cover {
        width: 100%;
        height: auto;
        border: 1.5px solid var(--ink);
      }
      .pm-note {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        padding: 0.75rem 1rem;
        border: 1.5px solid var(--ink);
        background: var(--cream);
        font-size: var(--t-small);
      }
      .pm-note .bi {
        font-size: 1.1rem;
      }
      .pm-summary {
        font-size: 1.125rem;
        line-height: 1.55;
        max-width: 64ch;
      }
      .pm-cols {
        display: grid;
        grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
        gap: 1.5rem 2rem;
        padding-top: 1.25rem;
        border-top: 1px solid var(--rule);
      }
      .pm-sub {
        margin-bottom: 0.85rem;
        color: var(--ink-soft);
      }
      .pm-list {
        font-size: var(--t-small);
      }
      .pm-foot {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        padding: 1.1rem 1.5rem 1.4rem;
        border-top: 2px solid var(--ink);
        background: var(--cream);
      }
      @media (max-width: 640px) {
        .pm-cols {
          grid-template-columns: 1fr;
        }
        .pm-body,
        .pm-head {
          padding-inline: 1.1rem;
        }
      }
    `,
  ],
})
export class ProjectModalComponent implements AfterViewInit, OnDestroy {
  protected readonly L = inject(LanguageService);
  readonly project = input.required<Project>();
  readonly close = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  ngAfterViewInit(): void {
    const el = this.dialog().nativeElement;
    if (typeof el.showModal === 'function') {
      el.showModal();
    } else {
      el.setAttribute('open', '');
    }
    document.body.style.overflow = 'hidden';
  }

  ngOnDestroy(): void {
    document.body.style.overflow = '';
  }

  /** Plays the closing animation, then closes; a timeout covers browsers where no animationend fires. */
  protected dismiss(): void {
    const el = this.dialog().nativeElement;
    if (!el.open || el.classList.contains('closing')) {
      return;
    }
    el.classList.add('closing');
    const finish = () => {
      clearTimeout(fallback);
      el.removeEventListener('animationend', onEnd);
      el.classList.remove('closing');
      el.close();
    };
    const onEnd = (event: AnimationEvent) => {
      if (event.target === el && event.animationName.includes('pm-out')) {
        finish();
      }
    };
    const fallback = setTimeout(finish, 320);
    el.addEventListener('animationend', onEnd);
  }

  /** Escape: run the same closing animation instead of the instant native close. */
  protected onCancel(event: Event): void {
    event.preventDefault();
    this.dismiss();
  }

  /** A click whose target is the dialog element itself landed on the backdrop. */
  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.dismiss();
    }
  }
}
