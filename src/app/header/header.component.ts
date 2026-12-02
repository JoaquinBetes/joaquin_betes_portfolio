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

    <nav class="nav" [class.is-menu-open]="menuOpen()" [attr.aria-label]="L.t('nav.label')">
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
          <!-- The page's one main action, drawn as in the hero, one size smaller -->
          <a class="btn btn--sm nav-cta" href="mailto:betesjoaquin@gmail.com">
            <i class="bi bi-envelope-fill" aria-hidden="true"></i>{{ L.t('nav.cta') }}
          </a>
          <button
            #menuButton
            type="button"
            class="menu-toggle"
            aria-controls="mobile-menu"
            [attr.aria-expanded]="menuOpen()"
            [attr.aria-label]="menuOpen() ? L.t('nav.menuClose') : L.t('nav.menuOpen')"
            (click)="toggleMenu()"
          >
            <span class="burger" aria-hidden="true"><i></i><i></i><i></i></span>
          </button>
        </div>
      </div>

      <!-- Drops from the bar it belongs to; closed, it stays in the DOM but out of reach (inert) -->
      <div
        id="mobile-menu"
        class="mobile-menu ruled field-ink"
        [class.is-open]="menuOpen()"
        [attr.inert]="menuOpen() ? null : ''"
      >
        <ul class="wrap menu-list">
          @for (link of links; track link.fragment; let i = $index) {
            <li [style.--i]="i">
              <a
                [href]="'#' + link.fragment"
                [class.is-active]="active() === link.fragment"
                [attr.aria-current]="active() === link.fragment ? 'location' : null"
                (click)="closeMenu()"
              >{{ L.t(link.key) }}<i class="bi bi-arrow-right" aria-hidden="true"></i></a>
            </li>
          }
        </ul>
        <div class="wrap menu-foot" [style.--i]="links.length">
          <a class="btn btn--sm menu-cta" href="mailto:betesjoaquin@gmail.com">
            <i class="bi bi-envelope-fill" aria-hidden="true"></i>{{ L.t('nav.cta') }}
          </a>
          <a class="menu-social" href="https://www.linkedin.com/in/joaquin-betes/" target="_blank" rel="noopener"
            [attr.aria-label]="'LinkedIn (' + L.t('education.newTab') + ')'">
            <i class="bi bi-linkedin" aria-hidden="true"></i>
          </a>
          <a class="menu-social" href="https://github.com/JoaquinBetes" target="_blank" rel="noopener"
            [attr.aria-label]="'GitHub (' + L.t('education.newTab') + ')'">
            <i class="bi bi-github" aria-hidden="true"></i>
          </a>
        </div>
      </div>
    </nav>
  `,
  styles: [
    `
      :host {
        display: contents;
      }

      /* Nav ------------------------------------------------------------- */
      /* The bar is a material, not a slab: ink with a little of the page showing through,
         blurred, as sections pass under it. The blur sits on ::before so the bar itself stays
         free of backdrop-filter, which would trap the fixed mobile menu inside it. */
      .nav {
        position: sticky;
        top: 0;
        z-index: 1000;
        color: var(--paper);
        background: rgba(21, 42, 50, 0.92);
        border-bottom: 1px solid rgba(255, 252, 238, 0.1);
        transition: background-color 200ms ease;
      }
      .nav::before {
        content: '';
        position: absolute;
        inset: 0;
        z-index: -1;
        -webkit-backdrop-filter: blur(16px) saturate(140%);
        backdrop-filter: blur(16px) saturate(140%);
      }
      /* Over the open menu the bar turns solid, one surface with the panel below it */
      .nav.is-menu-open {
        background: var(--ink);
      }
      @media (prefers-reduced-transparency: reduce) {
        .nav {
          background: var(--ink);
        }
        .nav::before {
          display: none;
        }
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
        transition: color var(--t-fast) ease;
      }
      .nav-links a::after {
        content: '';
        position: absolute;
        left: 0.7rem;
        right: 0.7rem;
        bottom: 18px;
        height: 2px;
        background: var(--green);
        transform: scaleX(0);
        transform-origin: left;
        transition: transform 240ms var(--ease-out);
      }
      .nav-links a.is-active::after {
        transform: scaleX(1);
      }
      @media (hover: hover) and (pointer: fine) {
        .nav-links a:hover::after {
          transform: scaleX(1);
        }
      }
      .nav-links a.is-active {
        color: var(--green);
      }
      .nav-tools {
        display: flex;
        align-items: center;
        gap: 0.75rem;
      }
      /* Header controls share the hero's 1px hairline; the hero keeps the one lime action */
      .lang {
        display: flex;
        border: 1px solid rgba(255, 252, 238, 0.32);
      }
      .lang button {
        min-width: 44px;
        min-height: 42px;
        padding: 0 0.5rem;
        background: transparent;
        border: 0;
        color: rgba(255, 252, 238, 0.6);
        font-family: var(--f-mono);
        font-size: 0.75rem;
        font-weight: 600;
        cursor: pointer;
        transition:
          background-color var(--t-fast) ease,
          color var(--t-fast) ease;
      }
      .lang button + button {
        border-left: 1px solid rgba(255, 252, 238, 0.32);
      }
      .lang button[aria-pressed='true'] {
        background: rgba(255, 252, 238, 0.12);
        color: var(--paper);
      }
      @media (hover: hover) and (pointer: fine) {
        .lang button[aria-pressed='false']:hover {
          background: rgba(255, 252, 238, 0.06);
          color: var(--paper);
        }
      }
      /* Same lime block as the hero's action; on the ink bar its edge is its own colour.
         Matches the language toggle's 44px so the tools sit on one line. */
      .nav-cta {
        margin-top: 0;
        min-height: 44px;
        --btn-edge: var(--lime);
      }
      .nav :focus-visible {
        outline-color: var(--paper);
      }
      .menu-toggle {
        display: none;
        width: 44px;
        height: 44px;
        border: 1px solid rgba(255, 252, 238, 0.32);
        background: transparent;
        color: var(--paper);
        cursor: pointer;
        transition:
          background-color var(--t-fast) ease,
          transform 90ms var(--ease-out);
      }
      .menu-toggle:active {
        transform: scale(0.94);
      }
      .menu-toggle[aria-expanded='true'] {
        background: rgba(255, 252, 238, 0.1);
      }
      /* The outer bars meet in the middle and cross; the middle one goes. Open and close
         are the same path run both ways. */
      .burger {
        position: relative;
        width: 20px;
        height: 14px;
      }
      .burger i {
        position: absolute;
        left: 0;
        width: 100%;
        height: 2px;
        background: currentColor;
        transition:
          transform 260ms var(--ease-out),
          opacity 120ms ease;
      }
      .burger i:nth-child(2) {
        top: 6px;
      }
      .burger i:nth-child(3) {
        top: 12px;
      }
      [aria-expanded='true'] .burger i:nth-child(1) {
        transform: translateY(6px) rotate(45deg);
      }
      [aria-expanded='true'] .burger i:nth-child(2) {
        opacity: 0;
      }
      [aria-expanded='true'] .burger i:nth-child(3) {
        transform: translateY(-6px) rotate(-45deg);
      }

      /* Mobile menu ----------------------------------------------------- */
      /* Unrolls down from the bar (clip from the top edge) and rolls back up the same way,
         faster. Transitions, not keyframes: a second tap mid-way reverses from where it is. */
      .mobile-menu {
        position: fixed;
        inset: var(--nav-h) 0 0 0;
        display: flex;
        flex-direction: column;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding-block: 1.5rem calc(1.5rem + env(safe-area-inset-bottom));
        border-top: 1.5px solid var(--green);
        visibility: hidden;
        clip-path: inset(0 0 100% 0);
        transition:
          clip-path 240ms var(--ease-out),
          visibility 0s linear 240ms;
      }
      .mobile-menu.is-open {
        visibility: visible;
        clip-path: inset(0);
        transition:
          clip-path 420ms cubic-bezier(0.32, 0.72, 0, 1),
          visibility 0s;
      }
      .menu-list {
        list-style: none;
      }
      .menu-list li {
        border-bottom: 1.5px solid var(--rule-on-ink);
      }
      /* Rows settle in one after another behind the unrolling edge; on close they leave together */
      .menu-list li,
      .menu-foot {
        opacity: 0;
        transform: translateY(-8px);
        transition:
          opacity 140ms ease,
          transform 140ms var(--ease-out);
      }
      .is-open .menu-list li,
      .is-open .menu-foot {
        opacity: 1;
        transform: none;
        transition-duration: 300ms, 420ms;
        transition-delay: calc(80ms + var(--i, 0) * 35ms);
      }
      .menu-list a {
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
      .menu-list a.is-active {
        color: var(--green);
      }
      .menu-list .bi {
        font-size: 1.4rem;
        color: var(--green);
        transition: transform 200ms var(--ease-out);
      }
      .menu-list a:active .bi {
        transform: translateX(4px);
      }
      /* The main action and the two profiles, at thumb height at the foot of the menu */
      .menu-foot {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        margin-top: auto;
        padding-top: 2rem;
      }
      .menu-cta {
        margin: 0 auto 0 0;
        --btn-edge: var(--lime);
      }
      .menu-social {
        display: grid;
        place-items: center;
        width: 48px;
        height: 48px;
        border: 1px solid rgba(255, 252, 238, 0.32);
        color: var(--paper);
        font-size: 1.15rem;
        text-decoration: none;
        transition:
          border-color var(--t-fast) ease,
          color var(--t-fast) ease,
          transform 90ms var(--ease-out);
      }
      .menu-social:active {
        transform: scale(0.94);
      }
      @media (hover: hover) and (pointer: fine) {
        .menu-list a:hover,
        .menu-social:hover {
          color: var(--green);
          border-color: var(--green);
        }
      }
      /* Reduced motion: the panel fades in place, nothing travels */
      @media (prefers-reduced-motion: reduce) {
        .mobile-menu,
        .mobile-menu.is-open {
          clip-path: none;
          transition:
            opacity 200ms ease,
            visibility 0s linear 200ms !important;
        }
        .mobile-menu {
          opacity: 0;
        }
        .mobile-menu.is-open {
          opacity: 1;
          transition-delay: 0s !important;
        }
        .menu-list li,
        .menu-foot {
          transform: none !important;
        }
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
