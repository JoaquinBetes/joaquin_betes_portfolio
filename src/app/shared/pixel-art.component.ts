import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Hand-authored bitmaps. `#` is a filled pixel, `.` is empty.
 * Drawn on the same cell logic as the rest of the page.
 */
export const PIXEL_ART = {
  monogram: [
    '..####..####.',
    '....#...#...#',
    '....#...#...#',
    '....#...####.',
    '#...#...#...#',
    '#...#...#...#',
    '.###....####.',
  ],
} as const satisfies Record<string, readonly string[]>;

export type PixelArtName = keyof typeof PIXEL_ART;

/** Renders a bitmap as crisp SVG squares in `currentColor`. Decorative by default. */
@Component({
  selector: 'app-pixel-art',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', class: 'pixel-art' },
  template: `
    <svg
      [attr.viewBox]="'0 0 ' + width() + ' ' + height()"
      shape-rendering="crispEdges"
      preserveAspectRatio="xMidYMid meet"
      focusable="false"
    >
      @for (p of pixels(); track $index) {
        <rect [attr.x]="p.x" [attr.y]="p.y" width="1" height="1" />
      }
    </svg>
  `,
  styles: [
    `
      :host {
        display: block;
        color: inherit;
      }
      svg {
        width: 100%;
        height: 100%;
        fill: currentColor;
      }
    `,
  ],
})
export class PixelArtComponent {
  readonly name = input.required<PixelArtName>();

  private readonly rows = computed(() => PIXEL_ART[this.name()] as readonly string[]);
  protected readonly width = computed(() => Math.max(...this.rows().map((r) => r.length)));
  protected readonly height = computed(() => this.rows().length);
  protected readonly pixels = computed(() => {
    const out: { x: number; y: number }[] = [];
    this.rows().forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '#') {
          out.push({ x, y });
        }
      }
    });
    return out;
  });
}
