import { AfterViewInit, ChangeDetectionStrategy, Component, OnDestroy, inject, signal } from '@angular/core';
import { LanguageService } from '../services/language.service';
import { ThemeService } from '../services/theme.service';

interface NavLink {
  fragment: string;
  key: string;
}

@Component({
  selector: 'app-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="app-nav navbar navbar-expand-lg" aria-label="Principal">
      <div class="container-narrow d-flex flex-wrap align-items-center">
        <a class="brand navbar-brand me-auto" href="#hero" (click)="closeMenu()">
          Joaquín Betes<span class="brand-dot">.</span>
        </a>

        <div class="d-flex align-items-center gap-2 order-lg-3">
          <button type="button" class="icon-btn" (click)="lang.toggle()" [attr.aria-label]="lang.t('nav.toggleLang')">
            {{ lang.lang() === 'es' ? 'EN' : 'ES' }}
          </button>
          <button type="button" class="icon-btn" (click)="theme.toggle()" [attr.aria-label]="lang.t('nav.toggleTheme')">
            <i class="bi" [class.bi-sun]="theme.theme() === 'dark'" [class.bi-moon-stars]="theme.theme() === 'light'"></i>
          </button>
          <button
            class="navbar-toggler border-0 d-lg-none p-1"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#mainNav"
            aria-controls="mainNav"
            aria-expanded="false"
            [attr.aria-label]="lang.t('nav.menu')"
          >
            <i class="bi bi-list fs-3"></i>
          </button>
        </div>

        <div class="collapse navbar-collapse order-lg-2 flex-grow-0" id="mainNav">
          <ul class="navbar-nav mt-3 mt-lg-0">
            @for (link of links; track link.fragment) {
              <li class="nav-item">
                <a
                  class="nav-link"
                  [class.active]="active() === link.fragment"
                  [href]="'#' + link.fragment"
                  (click)="closeMenu()"
                >{{ lang.t(link.key) }}</a>
              </li>
            }
          </ul>
        </div>
      </div>
    </nav>
  `,
})
export class HeaderComponent implements AfterViewInit, OnDestroy {
  protected readonly lang = inject(LanguageService);
  protected readonly theme = inject(ThemeService);

  protected readonly links: NavLink[] = [
    { fragment: 'about', key: 'nav.about' },
    { fragment: 'experience', key: 'nav.experience' },
    { fragment: 'skills', key: 'nav.skills' },
    { fragment: 'projects', key: 'nav.projects' },
    { fragment: 'education', key: 'nav.education' },
    { fragment: 'contact', key: 'nav.contact' },
  ];

  protected readonly active = signal('');
  private observer?: IntersectionObserver;

  ngAfterViewInit(): void {
    // Defer one tick so sibling sections are in the DOM.
    setTimeout(() => this.setUpScrollSpy());
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  protected closeMenu(): void {
    document.getElementById('mainNav')?.classList.remove('show');
  }

  private setUpScrollSpy(): void {
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }
    // A narrow horizontal band around the viewport's upper third decides
    // which section is "current".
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
    for (const link of this.links) {
      const el = document.getElementById(link.fragment);
      if (el) {
        this.observer.observe(el);
      }
    }
  }
}
