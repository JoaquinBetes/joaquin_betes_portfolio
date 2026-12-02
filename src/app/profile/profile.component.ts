import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LanguageService } from '../services/language.service';
import { PortfolioService } from '../services/portfolio.service';
import { TrajectoryTrack } from '../interfaces/models';

const FIRST_YEAR = 2013;
const LAST_YEAR = 2026;

@Component({
  selector: 'app-profile',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header id="hero" class="hero field-ink ruled">
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <!-- Each word rides in its own mask: the name rises first, the role 80ms behind it -->
          <h1 class="hero-title">
            <span class="hero-name"><span class="w">Joaquín</span>{{ ' ' }}<span class="w">Betes</span></span>
            <span class="sr-only"> — </span>
            <span class="hero-role">
              @for (word of roleWords(); track $index) {
                <span class="w">{{ word }}</span>{{ ' ' }}
              }
            </span>
          </h1>
          <p class="hero-tagline">{{ L.t('hero.tagline') }}</p>
          <div class="hero-actions">
            <a class="btn" href="mailto:betesjoaquin@gmail.com">
              <i class="bi bi-envelope-fill" aria-hidden="true"></i>{{ L.t('hero.cta.contact') }}
            </a>
            <a class="btn btn--ghost" href="#projects">
              {{ L.t('hero.cta.projects') }}<i class="bi bi-arrow-down" aria-hidden="true"></i>
            </a>
          </div>
        </div>

        <figure class="hero-portrait">
          <div class="portrait-frame" [class.duotone]="portraitDuotone">
            <img
              src="assets/images/profile.jpg"
              [alt]="L.t('hero.photoAlt')"
              width="640"
              height="640"
              fetchpriority="high"
            />
            <span class="scan" aria-hidden="true"></span>
          </div>
          <div class="portrait-meta">
            <p class="portrait-tag label">
              <i class="bi bi-geo-alt-fill pin" aria-hidden="true"></i>{{ L.t('hero.location') }}
            </p>
            <p class="portrait-tag portrait-langs label">
              <i class="bi bi-translate" aria-hidden="true"></i><span lang="es">Español</span> · <span lang="en">English</span>
            </p>
          </div>
        </figure>

        <div class="matrix field-ink" [style.--years]="years.length">
          <div class="matrix-head">
            <p class="matrix-title label">{{ L.t('hero.matrix.title') }}</p>
            <ul class="legend label" [attr.aria-label]="L.lang() === 'es' ? 'Referencias' : 'Legend'">
              <li><span class="swatch kind-study"></span>{{ L.t('hero.matrix.study') }}</li>
              <li><span class="swatch kind-work"></span>{{ L.t('hero.matrix.work') }}</li>
              <li><span class="swatch kind-award"></span>{{ L.t('hero.matrix.award') }}</li>
            </ul>
          </div>

          <div class="matrix-body">
            <div class="year-row" aria-hidden="true">
              <span class="year-spacer"></span>
              @for (year of years; track year) {
                <span class="year" [class.is-now]="year === lastYear">
                  <span class="y-full">{{ year === lastYear ? L.t('hero.matrix.now') : year }}</span>
                  <span class="y-short">{{ year === lastYear ? L.t('hero.matrix.now') : "'" + (year % 100) }}</span>
                </span>
              }
            </div>

            <ol class="tracks">
              @for (track of tracks; track track.id) {
                <li class="track">
                  <p class="track-label">
                    <span class="track-name">{{ L.pick(track.label) }}</span>
                    <span class="track-meta mono">
                      {{ track.place }} · {{ period(track) }}
                    </span>
                    @if (track.note) {
                      <span class="sr-only">. {{ L.pick(track.note) }}</span>
                    }
                  </p>
                  <span class="cells" aria-hidden="true">
                    @for (year of years; track year; let i = $index) {
                      <span
                        class="cell"
                        [class.is-on]="year >= track.start && year <= track.end"
                        [class]="'kind-' + track.kind"
                        [style.--i]="i"
                        [style.grid-column]="i + 2"
                      ></span>
                    }
                  </span>
                  @if (track.note) {
                    <span class="note mono" aria-hidden="true" [style.--from]="track.end - firstYear + 2">
                      <span class="leader"></span><span class="note-text">{{ L.pick(track.note) }}</span>
                    </span>
                  }
                </li>
              }
            </ol>
            <span class="now-col" aria-hidden="true"></span>
          </div>
        </div>
      </div>
    </header>
  `,
  styles: [
    `
      /* The opening is an instrument panel: petrol ink, a lattice you only notice up close */
      .hero {
        position: relative;
        padding-block: clamp(3rem, 6vw, 4.75rem) clamp(2.25rem, 4vw, 3rem);
        --rule: rgba(0, 212, 127, 0.06);
      }
      .hero-grid {
        display: grid;
        grid-template-columns: repeat(12, minmax(0, 1fr));
        column-gap: clamp(1rem, 2vw, 1.5rem);
        row-gap: clamp(2.75rem, 5vw, 4rem);
        align-items: end;
      }

      /* Copy ------------------------------------------------------------- */
      .hero-copy {
        grid-column: 1 / 9;
        display: grid;
        justify-items: start;
      }
      .hero-title {
        display: grid;
        gap: clamp(0.85rem, 1.4vw, 1.15rem);
      }
      .hero-name {
        font-family: var(--f-pixel);
        font-weight: 500;
        font-size: clamp(2.6rem, 5.6vw, 5.25rem);
        line-height: 0.92;
        letter-spacing: 0.005em;
        text-transform: uppercase;
        color: var(--paper);
      }
      /* One pixel voice per screen: the name. The role is set in the text face, as a plain fact. */
      .hero-role {
        font-family: var(--f-sans);
        font-weight: 500;
        font-size: clamp(1.35rem, 2.3vw, 1.95rem);
        line-height: 1.1;
        letter-spacing: -0.02em;
        color: var(--green);
      }
      .hero-tagline {
        max-width: 52ch;
        margin-top: clamp(1.25rem, 2vw, 1.6rem);
        font-size: clamp(1.0625rem, 1.35vw, 1.2rem);
        line-height: 1.6;
        color: rgba(255, 252, 238, 0.78);
      }
      .hero-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        margin-top: clamp(1.75rem, 3vw, 2.25rem);
      }

      /* Entrance, once per visit. Each word rises out of a mask fixed at its own line:
         the clip's bottom edge travels with the lift, so the word is cut exactly where it
         will rest. Name at 0, role 80ms behind; the tagline and each button then fade up
         12px, 60ms apart, from when the role is half way up. Under 1.1s, then it stands.
         The fill is backwards only, so nothing stays clipped once a word has landed. */
      .w {
        display: inline-block;
        animation: word-rise 700ms var(--m-ease-enter) backwards;
      }
      .hero-role .w {
        animation-delay: 80ms;
      }
      .hero-tagline,
      .hero-actions .btn {
        animation: fade-up 520ms var(--m-ease-enter) backwards;
      }
      .hero-tagline {
        animation-delay: 380ms;
      }
      .hero-actions .btn:nth-child(1) {
        animation-delay: 440ms;
      }
      .hero-actions .btn:nth-child(2) {
        animation-delay: 500ms;
      }
      @keyframes word-rise {
        from {
          transform: translateY(105%);
          clip-path: inset(-40% -8% 105% -8%);
        }
        to {
          transform: translateY(0);
          clip-path: inset(-40% -8% 0 -8%);
        }
      }
      @keyframes fade-up {
        from {
          opacity: 0;
          transform: translateY(12px);
        }
      }

      /* Portrait --------------------------------------------------------- */
      .hero-portrait {
        grid-column: 10 / 13;
        margin: 0;
        border: 1px solid rgba(255, 252, 238, 0.18);
        background: var(--ink);
      }
      .portrait-frame {
        position: relative;
        aspect-ratio: 1;
        overflow: hidden;
        container-type: size;
        --duo-light: var(--green);
      }
      .portrait-frame img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: 50% 30%;
      }
      /* Entrance, once per visit: a green line scans the photo in, in 12 pixel steps, then the tag unrolls */
      .portrait-frame img {
        animation: scan-reveal 720ms 320ms steps(12, end) both;
      }
      .scan {
        position: absolute;
        inset: 0 0 auto;
        height: 2px;
        background: var(--green);
        box-shadow: 0 0 0 1px rgba(21, 42, 50, 0.35);
        pointer-events: none;
        animation:
          scan-line 720ms 320ms steps(12, end) both,
          scan-out 200ms 1040ms ease forwards;
      }
      .portrait-meta {
        animation: meta-in 320ms 1000ms var(--ease-out) both;
      }
      @keyframes scan-reveal {
        from {
          clip-path: inset(0 0 100% 0);
        }
        to {
          clip-path: inset(0 0 0 0);
        }
      }
      @keyframes scan-line {
        from {
          opacity: 1;
          transform: translateY(0);
        }
        to {
          opacity: 1;
          transform: translateY(calc(100cqh - 2px));
        }
      }
      @keyframes scan-out {
        to {
          opacity: 0;
        }
      }
      @keyframes meta-in {
        from {
          clip-path: inset(0 100% 0 0);
        }
        to {
          clip-path: inset(0 0 0 0);
        }
      }
      /* Green duotone, kept as an option: set portraitDuotone = true in the class */
      .portrait-frame.duotone img {
        filter: grayscale(1) contrast(1.35) brightness(1.12);
      }
      .portrait-langs {
        display: none !important;
      }
      .portrait-meta {
        border-top: 1px solid rgba(255, 252, 238, 0.14);
      }
      .portrait-tag {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        min-height: 40px;
        padding: 0 0.85rem;
        color: rgba(255, 252, 238, 0.86);
      }
      .portrait-tag .bi {
        color: var(--green);
      }

      /* Matrix ----------------------------------------------------------- */
      /* The record sits on the same ink as the copy, set off by one hairline, not boxed */
      .matrix {
        --label: 17.5rem;
        grid-column: 1 / -1;
        padding-top: clamp(1rem, 1.8vw, 1.25rem);
        border-top: 1px solid rgba(255, 252, 238, 0.16);
        background: transparent;
      }
      .matrix-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem 1.5rem;
        padding-bottom: 0.9rem;
        margin-bottom: 0.4rem;
      }
      .matrix-title {
        color: var(--green);
      }
      .legend {
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem 1.25rem;
        list-style: none;
        color: var(--paper);
      }
      .legend li {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
      }
      .swatch {
        width: 12px;
        height: 12px;
      }

      .matrix-body {
        position: relative;
      }
      .year-row,
      .track {
        display: grid;
        grid-template-columns: var(--label) repeat(var(--years), minmax(0, 1fr));
        align-items: center;
      }
      .year {
        font-family: var(--f-mono);
        font-size: 0.6875rem;
        text-align: center;
        color: rgba(255, 252, 238, 0.78);
        padding-bottom: 0.35rem;
        font-variant-numeric: tabular-nums;
      }
      .year.is-now {
        color: var(--lime);
        font-weight: 600;
        text-transform: uppercase;
      }
      .y-short {
        display: none;
      }
      .tracks {
        list-style: none;
      }
      .track {
        position: relative;
        min-height: 28px;
        transition: background-color var(--t-fast) ease;
      }
      @media (hover: hover) and (pointer: fine) {
        .track:hover {
          background: rgba(255, 252, 238, 0.06);
        }
        .track:hover .cell.is-on::before {
          inset: 1px 0;
        }
      }
      .track-label {
        display: flex;
        align-items: baseline;
        gap: 0.6rem;
        padding-right: 0.75rem;
        white-space: nowrap;
        overflow: hidden;
      }
      .track-name {
        font-size: 0.875rem;
        font-weight: 600;
        color: var(--paper);
      }
      .track-meta {
        font-size: 0.6875rem;
        color: rgba(255, 252, 238, 0.72);
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .cells {
        display: contents;
      }
      .track-label {
        grid-row: 1;
        grid-column: 1;
      }
      .cell {
        position: relative;
        grid-row: 1;
        height: 28px;
      }
      .cell::before {
        content: '';
        position: absolute;
        inset: 3px 2px;
        background: rgba(255, 252, 238, 0.055);
      }
      /* The record writes itself left to right, year by year: each cell fills like ink, no pop */
      .cell.is-on::before {
        background: var(--kind);
        animation: cell-in 260ms var(--ease-out) both;
        animation-delay: calc(var(--i) * 45ms + 400ms);
      }
      .kind-study {
        --kind: var(--lilac);
      }
      .kind-work {
        --kind: var(--green);
      }
      .kind-award {
        --kind: var(--lime);
      }
      .swatch {
        background: var(--kind);
      }

      .note {
        position: relative;
        grid-row: 1;
        grid-column: calc(var(--from) + 1) / -2;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding-left: 4px;
        min-width: 0;
        font-size: 0.6875rem;
        line-height: 1.15;
        color: var(--lime);
        z-index: 1;
        pointer-events: none;
        animation: note-in 360ms var(--ease-out) both;
        animation-delay: 1.15s;
      }
      /* Wraps to two lines instead of clipping when the remaining columns are narrow */
      .note-text {
        min-width: 0;
        text-wrap: balance;
      }
      .note::before {
        content: '';
        position: absolute;
        inset: 0;
        z-index: -1;
        background: var(--ink);
      }
      .leader {
        flex: 0 0 12px;
        height: 1px;
        background: var(--lime);
      }

      .now-col {
        position: absolute;
        top: 0;
        bottom: 0;
        right: 0;
        width: calc((100% - var(--label)) / var(--years));
        outline: 2px solid var(--lime);
        outline-offset: -1px;
        pointer-events: none;
        animation: now-in 320ms var(--ease-out) both;
        animation-delay: calc(var(--years) * 45ms + 420ms);
      }

      @keyframes cell-in {
        from {
          clip-path: inset(0 100% 0 0);
        }
        to {
          clip-path: inset(0 0 0 0);
        }
      }
      @keyframes note-in {
        from {
          opacity: 0;
          transform: translateX(-4px);
        }
      }
      @keyframes now-in {
        from {
          opacity: 0;
        }
      }

      /* Responsive ------------------------------------------------------- */
      @media (max-width: 1080px) {
        .hero-copy {
          grid-column: 1 / 9;
        }
        .hero-name {
          font-size: clamp(2.4rem, 5.4vw, 3.6rem);
        }
        .hero-portrait {
          grid-column: 9 / 13;
        }
        .matrix {
          --label: 12rem;
        }
        .track-meta {
          display: none;
        }
      }
      @media (max-width: 760px) {
        .hero-copy,
        .hero-portrait {
          grid-column: 1 / -1;
        }
        .hero-portrait {
          order: 1;
          display: grid;
          grid-template-columns: 112px minmax(0, 1fr);
          align-items: stretch;
          max-width: 100%;
        }
        /* Small thumbnail below the fold on phones: no scan */
        .portrait-frame img,
        .portrait-meta {
          animation: none;
        }
        .scan {
          display: none;
        }
        .portrait-meta {
          display: flex;
          flex-direction: column;
          justify-content: center;
          border-top: 0;
          border-left: 1px solid rgba(255, 252, 238, 0.14);
        }
        .portrait-langs {
          display: flex !important;
          border-top: 1px solid rgba(255, 252, 238, 0.14);
        }
        .portrait-tag {
          padding-block: 0.4rem;
        }
        .portrait-frame {
          aspect-ratio: 1;
        }
        /* Actions span the column like the portrait row: side by side when they fit, stacked when not */
        .hero-actions {
          justify-self: stretch;
        }
        .hero-actions .btn {
          flex: 1 1 12rem;
        }
        .matrix {
          --label: 0px;
          order: 2;
        }
        .track {
          grid-template-rows: auto 26px;
          padding-top: 0.4rem;
        }
        .track-label {
          grid-column: 1 / -1;
          padding: 0 0 0.15rem;
        }
        .track-meta {
          display: inline;
        }
        .cell {
          grid-row: 2;
          height: 26px;
        }
        .cell::before {
          inset: 2px 1px;
        }
        .note {
          display: none;
        }
        .y-full {
          display: none;
        }
        .y-short {
          display: inline;
        }
        .year {
          font-size: 0.625rem;
        }
        .year.is-now {
          font-size: 0.625rem;
        }
      }
      /* Narrow phones: every other year, counted back from HOY so the column before it
         always stays empty and the axis reads as labels, not one string */
      @media (max-width: 480px) {
        .year:nth-last-child(even) .y-short {
          visibility: hidden;
        }
      }
    `,
  ],
})
export class ProfileComponent {
  protected readonly L = inject(LanguageService);
  /** Green duotone on the hero portrait. Off: the photo shows in its own colours. */
  protected readonly portraitDuotone = false;
  /** The role split into words, so each can rise in its own mask. */
  protected readonly roleWords = computed(() => this.L.t('hero.role').split(' '));
  protected readonly tracks = inject(PortfolioService).getTrajectory();
  protected readonly firstYear = FIRST_YEAR;
  protected readonly lastYear = LAST_YEAR;
  protected readonly years = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);

  protected period(track: TrajectoryTrack): string {
    if (track.start === track.end) {
      return track.current ? `${track.start} →` : `${track.start}`;
    }
    const end = track.current ? (this.L.lang() === 'es' ? 'hoy' : 'now') : `${track.end}`;
    return `${track.start}–${end}`;
  }
}
