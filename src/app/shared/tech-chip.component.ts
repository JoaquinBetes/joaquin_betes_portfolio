import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Technology } from '../interfaces/models';

/** A technology as a ruled cell: real brand icon (or Bootstrap-icon fallback) + label. */
@Component({
  selector: 'app-tech-chip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'chip', '[class.chip--sm]': 'small()' },
  template: `
    @if (tech().icon) {
      <img [src]="tech().icon" alt="" width="16" height="16" loading="lazy" />
    } @else if (tech().bi) {
      <i class="bi {{ tech().bi }}" aria-hidden="true"></i>
    }
    <span>{{ tech().label }}</span>
  `,
})
export class TechChipComponent {
  readonly tech = input.required<Technology>();
  readonly small = input(false);
}
