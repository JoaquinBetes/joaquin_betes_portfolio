import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { LanguageService } from '../services/language.service';
import { PixelArtComponent } from '../shared/pixel-art.component';

interface NavLink {
  fragment: string;
  key: string;
}

const TICKER = ['LLMs', 'RAG', 'n8n', 'Python', 'SQL', '.NET', 'Vector Search', 'Pipelines de datos', 'Pandas', 'scikit-learn'];

@Component({
  selector: 'app-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PixelArtComponent],
  host: {
    '(document:keydown.escape)': 'closeMenu()',
  },
  template: `
    <a class="skip-link" href="#main">{{ L.t('nav.skip') }}</a>

    <div class="ticker" [class.is-paused]="paused()">
      <div class="ticker-viewport" aria-hidden="true">
        <div class="ticker-track">
          @for (copy of [0, 1]; track copy) {
            <ul class="ticker-row">
              @for (word of ticker; track word) {
                <li>{{ word }}<span class="ticker-sep"></span></li>
              }
            </ul>
          }
        </div>
      </div>
      <button
        type="button"
        class="ticker-toggle"
        (click)="paused.set(!paused())"
        [attr.aria-label]="paused() ? L.t('ticker.play') : L.t('ticker.pause')"
        [attr.aria-pressed]="paused()"
      >
        <i class="bi" [class.bi-pause-fill]="!paused()" [class.bi-play-fill]="paused()" aria-hidden="true"></i>
      </button>
    </div>

    <nav class="nav" [attr.aria-label]="L.t('nav.label')">
      <div class="wrap nav-inner">
        <a class="brand" href="#hero" (click)="closeMenu()" [attr.aria-label]="L.t('nav.home')">
          <app-pixel-art name="monogram" class="brand-mark" />
          <span class="brand-name" aria-hidden="true">Joaquín Betes</span>
        </a>

        <ul class="nav-links">
          @for (link of links; track link.fragment) {
            <li>
              <a
                [href]="'#' + link.fragment"
                [class.is-active]="active() === link.fragment"
                [attr.aria-current]="active() === link.fragment ? 'location' : null"
              >{{ L.t(link.key) }}</a>
            </li>
          }
        </ul>

        <div class="nav-tools">
          <div class="lang" role="group" [attr.aria-label]="L.t('nav.lang')">
            <button type="button" [attr.aria-pressed]="L.lang() === 'es'" (click)="L.setLang('es')" lang="es">
              <span aria-hidden="true">ES</span><span class="sr-only">Español</span>
            </button>
            <button type="button" [attr.aria-pressed]="L.lang() === 'en'" (click)="L.setLang('en')" lang="en">
              <span aria-hidden="true">EN</span><span class="sr-only">English</span>
            </button>
          </div>
          <a class="btn btn--sm nav-cta" href="#contact">{{ L.t('nav.cta') }}</a>
          <button
            #menuButton
            type="button"
            class="menu-toggle"
            aria-controls="mobile-menu"
            [attr.aria-expanded]="menuOpen()"
            [attr.aria-label]="menuOpen() ? L.t('nav.menuClose') : L.t('nav.menuOpen')"
            (click)="toggleMenu()"
          >
            <i class="bi" [class.bi-list]="!menuOpen()" [class.bi-x-lg]="menuOpen()" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      <div id="mobile-menu" class="mobile-menu ruled field-ink" [hidden]="!menuOpen()">
        <ul class="wrap">
          @for (link of links; track link.fragment) {
            <li>
              <a [href]="'#' + link.fragment" (click)="closeMenu()">{{ L.t(link.key) }}<i class="bi bi-arrow-right" aria-hidden="true"></i></a>
            </li>
          }
        </ul>
      </div>
    </nav>
  `,
  styles: [
    `
      :host {
        display: contents;
      }

      /* Ticker ---------------------------------------------------------- */
      .ticker {
        position: relative;
        display: flex;
        align-items: stretch;
        height: 44px;
        background: var(--lilac);
        color: var(--ink);
        border-bottom: 1.5px solid var(--ink);
        overflow: hidden;
      }
      .ticker-viewport {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        display: flex;
        align-items: center;
      }
      .ticker-track {
        display: flex;
        width: max-content;
        animation: ticker 38s linear infinite;
      }
      .ticker.is-paused .ticker-track {
        animation-play-state: paused;
      }
      .ticker-row {
        display: flex;
        flex-shrink: 0;
        list-style: none;
      }
      .ticker-row li {
        display: inline-flex;
        align-items: center;
        gap: 0.9rem;
        padding: 0 1.4rem;
        font-family: var(--f-pixel);
        font-size: 1.35rem;
        line-height: 1;
        text-transform: uppercase;
        white-space: nowrap;
      }
      .ticker-sep {
        width: 8px;
        height: 8px;
        background: var(--ink);
      }
      @keyframes ticker {
        to {
          transform: translateX(-50%);
        }
      }
      .ticker-toggle {
        position: relative;
        z-index: 1;
        flex: 0 0 44px;
        width: 44px;
        border: 0;
        border-left: 1.5px solid var(--ink);
        background: var(--lilac);
        cursor: pointer;
        font-size: 1.1rem;
      }
      .ticker-toggle:hover {
        background: var(--paper);
      }
      @media (prefers-reduced-motion: reduce) {
        .ticker-track {
          animation: none;
        }
        .ticker-toggle {
          display: none;
        }
      }

      /* Nav ------------------------------------------------------------- */
      .nav {
        position: sticky;
        top: 0;
        z-index: 1000;
        background: var(--ink);
        color: var(--paper);
        border-bottom: 1.5px solid var(--ink);
      }
      .nav-inner {
        display: flex;
        align-items: center;
        gap: 1.5rem;
        height: var(--nav-h);
      }
      .brand {
        display: inline-flex;
        align-items: center;
        gap: 0.75rem;
        min-height: 44px;
        color: var(--paper);
        text-decoration: none;
        margin-right: auto;
      }
      .brand-mark {
        width: 39px;
        height: 21px;
        color: var(--green);
      }
      .brand-name {
        font-family: var(--f-pixel);
        font-size: 1.25rem;
        line-height: 1;
        white-space: nowrap;
      }
      .nav-links {
        display: flex;
        align-items: center;
        list-style: none;
        height: 100%;
      }
      .nav-links a {
        position: relative;
        display: flex;
        align-items: center;
        height: var(--nav-h);
        padding: 0 0.7rem;
        font-family: var(--f-mono);
        font-size: 0.75rem;
        font-weight: 500;
        letter-spacing: 0.02em;
        text-transform: uppercase;
        color: var(--paper);
        text-decoration: none;
        transition: color var(--t-fast) linear;
      }
      .nav-links a::after {
        content: '';
        position: absolute;
        left: 0.85rem;
        right: 0.85rem;
        bottom: 14px;
        height: 4px;
        background: var(--green);
        transform: scaleX(0);
        transform-origin: left;
        transition: transform var(--t-med) steps(4, end);
      }
      .nav-links a:hover::after,
      .nav-links a.is-active::after {
        transform: scaleX(1);
      }
      .nav-links a.is-active {
        color: var(--green);
      }
      .nav-tools {
        display: flex;
        align-items: center;
        gap: 0.75rem;
      }
      .lang {
        display: flex;
        border: 1.5px solid var(--paper);
      }
      .lang button {
        min-width: 44px;
        min-height: 40px;
        padding: 0 0.5rem;
        background: transparent;
        border: 0;
        color: var(--paper);
        font-family: var(--f-mono);
        font-size: 0.8125rem;
        font-weight: 600;
        cursor: pointer;
      }
      .lang button + button {
        border-left: 1.5px solid var(--paper);
      }
      .lang button[aria-pressed='true'] {
        background: var(--paper);
        color: var(--ink);
      }
      .lang button[aria-pressed='false']:hover {
        background: rgba(255, 252, 238, 0.14);
      }
      .nav-cta {
        margin-bottom: 4px;
        margin-top: 0;
      }
      .nav :focus-visible {
        outline-color: var(--paper);
      }
      .menu-toggle {
        display: none;
        width: 44px;
        height: 44px;
        border: 1.5px solid var(--paper);
        background: transparent;
        color: var(--paper);
        font-size: 1.4rem;
        cursor: pointer;
      }

      /* Mobile menu ----------------------------------------------------- */
      .mobile-menu {
        position: fixed;
        inset: var(--nav-h) 0 0 0;
        overflow-y: auto;
        padding-block: 1.5rem;
        border-top: 1.5px solid var(--green);
      }
      .mobile-menu ul {
        list-style: none;
      }
      .mobile-menu li {
        border-bottom: 1.5px solid var(--rule-on-ink);
      }
      .mobile-menu a {
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-height: 72px;
        font-family: var(--f-pixel);
        font-size: 2rem;
        text-transform: uppercase;
        color: var(--paper);
        text-decoration: none;
      }
      .mobile-menu a:hover {
        color: var(--green);
      }
      .mobile-menu .bi {
        font-size: 1.4rem;
        color: var(--green);
      }

      @media (max-width: 1080px) {
        .nav-links,
        .nav-cta {
          display: none;
        }
        .menu-toggle {
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
      }
      @media (min-width: 1081px) {
        .mobile-menu {
          display: none;
        }
      }
      @media (max-width: 420px) {
        .brand-name {
          display: none;
        }
      }
    `,
  ],
})
export class HeaderComponent implements AfterViewInit, OnDestroy {
  protected readonly L = inject(LanguageService);
  protected readonly ticker = TICKER;

  protected readonly links: NavLink[] = [
    { fragment: 'about', key: 'nav.about' },
    { fragment: 'experience', key: 'nav.experience' },
    { fragment: 'projects', key: 'nav.projects' },
    { fragment: 'skills', key: 'nav.skills' },
    { fragment: 'education', key: 'nav.education' },
    { fragment: 'contact', key: 'nav.contact' },
  ];

  protected readonly active = signal('');
  protected readonly menuOpen = signal(false);
  protected readonly paused = signal(false);
  private readonly menuButton = viewChild<ElementRef<HTMLButtonElement>>('menuButton');
  private observer?: IntersectionObserver;

  constructor() {
    effect(() => {
      document.body.style.overflow = this.menuOpen() ? 'hidden' : '';
    });
  }

  ngAfterViewInit(): void {
    setTimeout(() => this.setUpScrollSpy());
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    if (this.menuOpen()) {
      this.menuOpen.set(false);
      this.menuButton()?.nativeElement.focus();
    }
  }

  private setUpScrollSpy(): void {
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }
    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            this.active.set(entry.target.id);
          }
        }
      },
      { rootMargin: '-38% 0px -58% 0px' },
    );
    for (const id of ['hero', ...this.links.map((l) => l.fragment)]) {
      const el = document.getElementById(id);
      if (el) {
        this.observer.observe(el);
      }
    }
  }
}
