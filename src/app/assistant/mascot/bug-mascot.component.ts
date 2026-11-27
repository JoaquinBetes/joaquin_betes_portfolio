import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { F, Frame, PALETTE, SEQ, STILL, Step, W } from './bug-art';

export type MascotState = keyof typeof STILL;

const FX = ['squash', 'land', 'jump', 'hop', 'jolt', 'shake', 'breathe', 'nod', 'flash', 'bob', 'fall1', 'fall2', 'fall3'];
/** Estados que se reproducen una vez y después vuelven al reposo. */
const ONE_SHOT: Partial<Record<MascotState, () => Step[]>> = {
  appear: SEQ.appear,
  enter: SEQ.enter,
  done: SEQ.done,
  error: SEQ.error,
};
/** Estados que se repiten mientras duren. */
const LOOPS: Partial<Record<MascotState, () => Step[]>> = {
  walkLeft: SEQ.walkLeft,
  walkRight: SEQ.walkRight,
  thinking: SEQ.thinking,
  talking: SEQ.talking,
  listening: SEQ.listening,
  sleep: SEQ.sleep,
};

/**
 * El bug glitch: pixel-art de 20×20 en un <canvas>, animado por cuadros.
 * Es decorativo (aria-hidden); el estado lo decide el componente que lo usa.
 */
@Component({
  selector: 'app-bug-mascot',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[style.--mascot-size.px]': 'size()' },
  template: `<canvas #canvas [attr.width]="w" [attr.height]="w"></canvas>`,
  styles: [
    `
      :host {
        display: block;
        width: var(--mascot-size);
        height: var(--mascot-size);
        pointer-events: none;
      }
      canvas {
        display: block;
        width: 100%;
        height: 100%;
        image-rendering: pixelated;
        transform-origin: 50% 100%;
      }
      /* Efectos, todos por pasos como el resto del sitio */
      .fx-squash {
        transform: scale(1.1, 0.84);
      }
      .fx-land {
        transform: scale(1.12, 0.82);
      }
      .fx-jump {
        animation: jump 420ms steps(6, end) forwards;
      }
      @keyframes jump {
        0% {
          transform: translateY(0) scale(0.92, 1.12);
        }
        45% {
          transform: translateY(-30%);
        }
        60% {
          transform: translateY(-32%);
        }
        100% {
          transform: translateY(0) scale(0.96, 1.06);
        }
      }
      .fx-hop {
        animation: hop 460ms steps(4, end) 1;
      }
      @keyframes hop {
        25% {
          transform: translateY(-8%);
        }
        50% {
          transform: translateY(-13%);
        }
        75% {
          transform: translateY(-8%);
        }
      }
      .fx-jolt {
        animation: jolt 160ms steps(2, end) 1;
      }
      @keyframes jolt {
        0% {
          transform: translateX(-6%);
        }
        50% {
          transform: translateX(7%) skewX(-6deg);
        }
        100% {
          transform: translateX(0);
        }
      }
      .fx-shake {
        animation: shake 360ms steps(6, end) 1;
      }
      @keyframes shake {
        17% {
          transform: translateX(-5%);
        }
        34% {
          transform: translateX(5%);
        }
        51% {
          transform: translateX(-4%);
        }
        68% {
          transform: translateX(3%);
        }
        85% {
          transform: translateX(-2%);
        }
      }
      .fx-breathe {
        animation: breathe 1.6s steps(2, end) infinite;
      }
      @keyframes breathe {
        50% {
          transform: scale(1.03, 0.96);
        }
      }
      .fx-nod {
        animation: nod 600ms steps(2, end) 1;
      }
      @keyframes nod {
        50% {
          transform: translateY(4%);
        }
      }
      .fx-bob {
        transform: translateY(-5%);
      }
      /* Caída al entrar al chat, en tres posiciones fijas */
      .fx-fall1 {
        transform: translateY(-150%);
      }
      .fx-fall2 {
        transform: translateY(-85%);
      }
      .fx-fall3 {
        transform: translateY(-35%) scale(0.94, 1.1);
      }
      .fx-flash {
        filter: drop-shadow(3px 0 0 var(--lilac)) drop-shadow(-3px 0 0 var(--green));
      }
    `,
  ],
})
export class BugMascotComponent {
  readonly state = input<MascotState>('idle');
  /** Tamaño en px; conviene un múltiplo de 20 para que los píxeles queden parejos. */
  readonly size = input(100);
  /** Reposo tranquilo: solo parpadea y mira, sin saltos ni glitches (para dentro del chat). */
  readonly calm = input(false, { transform: booleanAttribute });
  /** Detiene la animación (por ejemplo, mientras el botón está oculto). */
  readonly paused = input(false, { transform: booleanAttribute });

  protected readonly w = W;
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly ready = signal(false);
  private ctx?: CanvasRenderingContext2D | null;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private reduce = false;

  constructor() {
    afterNextRender(() => {
      this.ctx = this.canvas().nativeElement.getContext('2d');
      this.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.ready.set(true);
    });
    effect(() => {
      const state = this.state();
      const paused = this.paused();
      if (!this.ready()) return;
      this.stop();
      if (!paused) this.play(state);
    });
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  private play(state: MascotState): void {
    if (this.reduce) {
      this.draw(STILL[state]);
      return;
    }
    const once = ONE_SHOT[state];
    const loop = LOOPS[state];
    if (once) this.seq(once(), () => this.idle());
    else if (loop) this.loop(loop);
    else if (state === 'hover') this.seq(SEQ.hoverIn(), () => this.loop(SEQ.hoverLoop));
    else this.idle();
  }

  /**
   * Reposo: cada 2,5–5 s tira un dado. En la esquina, ~1 de cada 6 tiradas es un salto
   * (≈ uno cada 20–25 s, y puede no salir); también puede tener un glitch, mirar o parpadear.
   */
  private idle(): void {
    this.draw(F.base);
    this.later(() => {
      const r = Math.random();
      const ev = this.calm()
        ? r < 0.15 ? 'look' : r < 0.7 ? 'blink' : null
        : r < 0.16 ? 'jump' : r < 0.36 ? 'glitch' : r < 0.48 ? 'look' : r < 0.85 ? 'blink' : null;
      if (ev) this.seq(SEQ[ev](), () => this.idle());
      else this.idle();
    }, 2500 + Math.random() * 2500);
  }

  private loop(make: () => Step[]): void {
    this.seq(make(), () => this.loop(make));
  }

  private seq(steps: Step[], then?: () => void): void {
    let i = 0;
    const next = () => {
      if (i >= steps.length) {
        then?.();
        return;
      }
      const [frame, ms, fx] = steps[i++];
      this.draw(frame);
      this.fx(fx);
      this.later(next, ms);
    };
    next();
  }

  private later(fn: () => void, ms: number): void {
    this.timers.push(setTimeout(fn, ms));
  }

  private stop(): void {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this.fx();
  }

  private fx(list = ''): void {
    const el = this.canvas().nativeElement;
    FX.forEach((f) => el.classList.remove('fx-' + f));
    if (!list) return;
    void el.offsetWidth; // reinicia la animación aunque sea el mismo efecto
    list.split(' ').forEach((f) => el.classList.add('fx-' + f));
  }

  private draw(frame: Frame): void {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.clearRect(0, 0, W, W);
    frame.forEach((row, y) => {
      for (let x = 0; x < W; x++) {
        const ch = row[x];
        if (ch !== '.') {
          ctx.fillStyle = PALETTE[ch];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
  }
}
