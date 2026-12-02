import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { LanguageService } from '../services/language.service';
import { Project } from '../interfaces/models';
import { TechChipComponent } from '../shared/tech-chip.component';
import { attachSheetDrag, resetSheet } from '../shared/sheet-drag';

/** Phones get the sheet presentation: anchored to the bottom, dragged down to dismiss. */
const SHEET_QUERY = '(max-width: 640px)';

/**
 * Project detail as a native modal <dialog>: focus trap, Escape and focus return come from
 * the platform. A pager at the foot walks the filtered list without closing; the new
 * project slides in from the side it was asked for.
 */
@Component({
  selector: 'app-project-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TechChipComponent],
  template: `
    <dialog
      #dialog
      class="pm"
      tabindex="-1"
      aria-labelledby="pm-title"
      (close)="close.emit()"
      (cancel)="onCancel($event)"
      (click)="onBackdrop($event)"
      (keydown)="onKey($event)"
    >
      <div class="pm-inner">
        <header #head class="pm-head sheet-grip" [class]="'ctx-' + project().context">
          @for (p of [project()]; track p.id) {
            <div class="pm-heading swap" [attr.data-dir]="direction()">
              <h2 id="pm-title" class="pm-title">{{ L.pick(p.title) }}</h2>
              <p class="pm-meta mono">{{ L.pick(p.role) }} · {{ L.t('context.' + p.context) }}</p>
            </div>
          }
          <button type="button" class="pm-close" (click)="dismiss()" [attr.aria-label]="L.t('projects.close')">
            <i class="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </header>

        <div #scroller class="pm-scroll">
          @for (p of [project()]; track p.id) {
            <div class="swap" [attr.data-dir]="direction()">
              <div class="pm-body">
                @if (p.image) {
                  <img class="pm-cover" [src]="p.image" alt="" width="1391" height="748" />
                } @else {
                  <p class="pm-note"><i class="bi bi-shield-lock" aria-hidden="true"></i>{{ L.t('projects.confidential') }}</p>
                }

                <p class="pm-summary">{{ L.pick(p.summary) }}</p>

                <div class="pm-cols">
                  <div>
                    <h3 class="pm-sub label">{{ L.t('projects.highlights') }}</h3>
                    <ul class="pixel-list pm-list">
                      @for (h of L.pick(p.highlights); track h) {
                        <li>{{ h }}</li>
                      }
                    </ul>
                  </div>
                  <div>
                    <h3 class="pm-sub label">{{ L.t('projects.technologies') }}</h3>
                    <ul class="chip-list">
                      @for (tech of p.technologies; track tech.name) {
                        <li><app-tech-chip [tech]="tech" /></li>
                      }
                    </ul>
                  </div>
                </div>
              </div>

              @if (p.links?.length) {
                <footer class="pm-foot">
                  @for (link of p.links ?? []; track link.url) {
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
          }
        </div>

        @if (prev() || next()) {
          <nav class="pm-pager" [attr.aria-label]="L.t('projects.pager')">
            <button type="button" class="pager-btn pager-prev" [disabled]="!prev()" (click)="step.emit(-1)">
              <i class="bi bi-arrow-left" aria-hidden="true"></i>
              <span class="pager-text">
                <span class="label">{{ L.t('projects.prev') }}</span>
                @if (prev(); as p) {
                  <span class="pager-title">{{ L.pick(p.title) }}</span>
                }
              </span>
            </button>
            <p class="pager-pos figure" aria-hidden="true">{{ position() }}</p>
            <button type="button" class="pager-btn pager-next" [disabled]="!next()" (click)="step.emit(1)">
              <span class="pager-text">
                <span class="label">{{ L.t('projects.next') }}</span>
                @if (next(); as p) {
                  <span class="pager-title">{{ L.pick(p.title) }}</span>
                }
              </span>
              <i class="bi bi-arrow-right" aria-hidden="true"></i>
            </button>
          </nav>
        }
        <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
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
        box-shadow: 0 6px 0 var(--ink);
      }
      /* Focus starts on the dialog itself; it draws no ring of its own */
      .pm:focus,
      .pm:focus-visible {
        outline: none;
        box-shadow: 0 6px 0 var(--ink);
      }
      /* Header and pager stay put; only the content between them scrolls */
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
        animation: pm-in 300ms var(--ease-out);
      }
      .pm::backdrop {
        background: rgba(21, 42, 50, 0.72);
      }
      .pm[open]::backdrop {
        animation: bd-in 300ms ease;
      }
      /* Closing mirrors the opening, faster: rolls back up while the backdrop fades */
      .pm.closing {
        animation: pm-out 180ms var(--ease-out) forwards;
      }
      .pm.closing::backdrop,
      .pm.sheet-away::backdrop {
        animation: bd-out 200ms ease forwards;
      }
      /* The clip ends below the 6px base, so nothing pops in when the animation releases */
      @keyframes pm-in {
        from {
          clip-path: inset(0 0 100% 0);
        }
        to {
          clip-path: inset(0 0 -8px 0);
        }
      }
      @keyframes pm-out {
        from {
          clip-path: inset(0 0 -8px 0);
        }
        to {
          clip-path: inset(0 0 100% 0);
        }
      }

      .pm-head {
        position: relative;
        flex: none;
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 1rem;
        padding: 1.25rem 1.5rem;
        border-bottom: 2px solid var(--ink);
        background: var(--green);
        transition: background-color 240ms ease;
      }
      .pm-head.ctx-freelance {
        background: var(--lilac);
      }
      .pm-head.ctx-academic {
        background: var(--cream);
      }
      .pm-heading {
        min-width: 0;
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
        display: grid;
        place-items: center;
        flex: 0 0 44px;
        height: 44px;
        border: 2px solid var(--ink);
        background: var(--paper);
        font-size: 1.1rem;
        cursor: pointer;
        transition:
          background-color var(--t-fast) ease,
          color var(--t-fast) ease,
          transform 90ms var(--ease-out);
      }
      @media (hover: hover) and (pointer: fine) {
        .pm-close:hover {
          background: var(--ink);
          color: var(--paper);
        }
      }
      .pm-close:active {
        transform: scale(0.94);
      }

      /* Paging: the new project arrives from the side it was asked for */
      .swap[data-dir='next'] {
        animation: swap-next 280ms var(--ease-out) backwards;
      }
      .swap[data-dir='prev'] {
        animation: swap-prev 280ms var(--ease-out) backwards;
      }
      @keyframes swap-next {
        from {
          opacity: 0;
          transform: translateX(18px);
        }
      }
      @keyframes swap-prev {
        from {
          opacity: 0;
          transform: translateX(-18px);
        }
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
        border-top: 1px solid var(--rule);
      }

      /* Pager ----------------------------------------------------------- */
      .pm-pager {
        flex: none;
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
        border-top: 2px solid var(--ink);
        background: var(--cream);
      }
      .pager-btn {
        display: flex;
        align-items: center;
        gap: 0.85rem;
        min-width: 0;
        min-height: 64px;
        padding: 0.6rem 1.5rem;
        text-align: left;
        cursor: pointer;
        transition: background-color var(--t-fast) ease;
      }
      .pager-next {
        justify-content: flex-end;
        text-align: right;
      }
      .pager-btn .bi {
        flex: none;
        font-size: 1rem;
        transition: transform 200ms var(--ease-out);
      }
      .pager-text {
        display: grid;
        gap: 0.1rem;
        min-width: 0;
      }
      .pager-text .label {
        color: var(--ink-soft);
      }
      .pager-title {
        overflow: hidden;
        font-size: 0.9375rem;
        font-weight: 600;
        letter-spacing: -0.01em;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .pager-btn:disabled {
        cursor: default;
      }
      .pager-btn:disabled > * {
        opacity: 0.32;
      }
      @media (hover: hover) and (pointer: fine) {
        .pager-btn:not(:disabled):hover {
          background: var(--paper);
        }
        .pager-prev:not(:disabled):hover .bi {
          transform: translateX(-3px);
        }
        .pager-next:not(:disabled):hover .bi {
          transform: translateX(3px);
        }
      }
      .pager-btn:not(:disabled):active {
        background: var(--paper);
      }
      .pager-btn:focus-visible {
        outline-offset: -5px;
        box-shadow: none;
      }
      .pager-pos {
        display: flex;
        align-items: center;
        padding: 0 1.25rem;
        border-inline: 1px solid var(--rule);
        font-size: 0.8125rem;
        color: var(--ink-soft);
        white-space: nowrap;
      }

      @media (max-width: 640px) {
        .pm-cols {
          grid-template-columns: 1fr;
        }
        .pm-body,
        .pm-head,
        .pm-foot {
          padding-inline: 1.1rem;
        }
        .pager-btn {
          min-height: 52px;
          padding-inline: 1.1rem;
        }
        .pager-title {
          display: none;
        }
      }

      /* Phones: a bottom sheet. It rises from the bottom edge, leaves the same way, and the
         header is its handle: drag it down to dismiss, flick it to throw it away. */
      @media (max-width: 640px) {
        .pm {
          width: 100%;
          max-width: 100%;
          margin: auto 0 0;
          max-height: calc(100dvh - 1rem - env(safe-area-inset-top));
          border-width: 2px 0 0;
        }
        /* The surface carries on below the screen edge, so a pull upward never shows a gap */
        .pm,
        .pm:focus,
        .pm:focus-visible {
          box-shadow: 0 160px 0 var(--cream);
        }
        .pm-inner {
          max-height: calc(100dvh - 1rem - env(safe-area-inset-top) - 2px);
        }
        .pm[open] {
          animation: sheet-in 420ms cubic-bezier(0.32, 0.72, 0, 1);
        }
        .pm.closing {
          animation: sheet-out 240ms cubic-bezier(0.32, 0.72, 0, 1) forwards;
        }
        .pm-head {
          padding-top: 1.6rem;
        }
        .pm-title {
          font-size: 1.4rem;
        }
        .pm-meta {
          font-size: 0.75rem;
        }
        .pm-pager {
          padding-bottom: env(safe-area-inset-bottom);
        }
      }

      /* Reduced motion: every arrival and exit becomes a short cross-fade */
      @media (prefers-reduced-motion: reduce) {
        .pm[open] {
          animation: sheet-in 200ms ease !important;
        }
        .pm.closing {
          animation: sheet-out 200ms ease forwards !important;
        }
        .swap[data-dir] {
          animation: fade-in 200ms ease backwards !important;
        }
      }
    `,
  ],
})
export class ProjectModalComponent implements AfterViewInit, OnDestroy {
  protected readonly L = inject(LanguageService);
  readonly project = input.required<Project>();
  readonly prev = input<Project | null>(null);
  readonly next = input<Project | null>(null);
  /** "03 / 14": where this project sits in the list being paged. */
  readonly position = input('');
  /** Which way the last page turn went; null on open, so the first project arrives with the dialog. */
  readonly direction = input<'prev' | 'next' | null>(null);
  readonly close = output<void>();
  readonly step = output<-1 | 1>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly head = viewChild.required<ElementRef<HTMLElement>>('head');
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private detachDrag?: () => void;
  private awayTimer?: ReturnType<typeof setTimeout>;

  /** Read out after a page turn, since focus stays on the pager button. */
  protected readonly announcement = computed(() =>
    this.direction() ? `${this.L.t('projects.position')} ${this.position()}: ${this.L.pick(this.project().title)}` : '',
  );

  constructor() {
    // A page turn starts the new project at its top
    effect(() => {
      this.project();
      untracked(() => this.scroller()?.nativeElement.scrollTo({ top: 0 }));
    });
  }

  ngAfterViewInit(): void {
    const el = this.dialog().nativeElement;
    if (typeof el.showModal === 'function') {
      el.showModal();
    } else {
      el.setAttribute('open', '');
    }
    // Focus starts on the dialog itself, at the top of the content: a pointer open draws no
    // ring on the close button, a screen reader starts at the title, and Tab reaches close next.
    el.focus({ preventScroll: true });
    document.body.style.overflow = 'hidden';
    this.detachDrag = attachSheetDrag({
      sheet: el,
      handle: this.head().nativeElement,
      enabled: () => window.matchMedia(SHEET_QUERY).matches,
      onDismiss: (ms) => this.awayFromDrag(ms),
    });
  }

  ngOnDestroy(): void {
    this.detachDrag?.();
    clearTimeout(this.awayTimer);
    document.body.style.overflow = '';
  }

  /** Plays the closing animation, then closes; a timeout covers browsers where no animationend fires. */
  protected dismiss(): void {
    const el = this.dialog().nativeElement;
    if (!el.open || el.classList.contains('closing') || el.classList.contains('sheet-away')) {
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
      if (event.target === el && /pm-out|sheet-out/.test(event.animationName)) {
        finish();
      }
    };
    const fallback = setTimeout(finish, 320);
    el.addEventListener('animationend', onEnd);
  }

  /** The sheet was thrown down: fade the backdrop while it slides out, then close. */
  private awayFromDrag(ms: number): void {
    const el = this.dialog().nativeElement;
    el.classList.add('sheet-away');
    this.awayTimer = setTimeout(() => {
      el.close();
      el.classList.remove('sheet-away');
      resetSheet(el);
    }, ms);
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

  /** Left and right arrows turn the page, as the pager buttons do. */
  protected onKey(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft' && this.prev()) {
      event.preventDefault();
      this.step.emit(-1);
    } else if (event.key === 'ArrowRight' && this.next()) {
      event.preventDefault();
      this.step.emit(1);
    }
  }
}
