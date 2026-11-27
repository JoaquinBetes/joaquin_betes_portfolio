import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnDestroy,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { LanguageService } from '../services/language.service';
import { AssistantError, AssistantErrorCode, ChatTurn, SourceRef, streamAnswer } from './assistant-api';
import { Block, toBlocks } from './rich-text';
import { BugMascotComponent, MascotState } from './mascot/bug-mascot.component';

interface Message {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  blocks: Block[];
  sources: SourceRef[];
  status: 'streaming' | 'done' | 'error';
  error?: AssistantErrorCode;
}

/** Turnos que se mandan como historial (la función también recorta). */
const HISTORY = 10;
const MAX_CHARS = 800;
/** Sin actividad en la página durante este tiempo, la mascota de la esquina se duerme. */
const SLEEP_AFTER_MS = 90_000;

@Component({
  selector: 'app-assistant',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, BugMascotComponent],
  template: `
    <button
      #launcher
      type="button"
      class="launcher"
      [class.is-hidden]="open()"
      [style.--mascot.px]="mascotSize()"
      aria-haspopup="dialog"
      (click)="show()"
      (mouseenter)="hoverLauncher(true)"
      (mouseleave)="hoverLauncher(false)"
      (focus)="hoverLauncher(true)"
      (blur)="hoverLauncher(false)"
    >
      <app-bug-mascot
        class="launcher-mascot"
        [class.at-right]="side() === 'right'"
        [state]="cornerState()"
        [size]="mascotSize()"
        [paused]="open()"
      />
      <span class="launcher-text">{{ L.t('assistant.title') }}</span>
    </button>

    <dialog
      #dialog
      class="assistant"
      aria-labelledby="assistant-title"
      (close)="onClosed()"
      (cancel)="onCancel($event)"
      (click)="onBackdrop($event)"
    >
      <div class="assistant-inner" [class.show-how]="howOpen()">
        <header class="chat-bar">
          <h2 id="assistant-title" class="bar-name">
            <span class="live" aria-hidden="true"></span>{{ L.t('assistant.title') }}
            <span class="bar-tag label">RAG</span>
          </h2>
          <div class="bar-actions">
            <button
              type="button"
              class="bar-btn label how-toggle"
              [attr.aria-pressed]="howOpen()"
              [attr.aria-label]="L.t('assistant.how.title')"
              (click)="howOpen.set(!howOpen())"
            >
              <i class="bi" [class.bi-info-square]="!howOpen()" [class.bi-chat-square-text]="howOpen()" aria-hidden="true"></i>
              <span class="bar-btn-text">{{ howOpen() ? L.t('assistant.backToChat') : L.t('assistant.how.title') }}</span>
            </button>
            <button
              type="button"
              class="bar-btn label"
              (click)="reset()"
              [disabled]="!messages().length"
              [attr.aria-label]="L.t('assistant.reset')"
            >
              <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
              <span class="bar-btn-text">{{ L.t('assistant.reset') }}</span>
            </button>
            <button type="button" class="bar-close" (click)="dismiss()" [attr.aria-label]="L.t('assistant.close')">
              <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
          </div>
        </header>

        <div class="console">
          <div class="chat">
            <div
              #log
              class="log"
              role="log"
              tabindex="0"
              [attr.aria-label]="L.t('assistant.log')"
              [attr.aria-busy]="busy()"
            >
              @if (!messages().length) {
                <div class="empty">
                  <p class="empty-hello">{{ L.t('assistant.hello') }}</p>
                  <p class="label empty-try">{{ L.t('assistant.try') }}</p>
                  <ul class="suggestions">
                    @for (s of suggestions(); track s) {
                      <li>
                        <button type="button" class="suggestion" (click)="ask(s)">
                          <span class="suggestion-mark" aria-hidden="true"></span>{{ s }}
                        </button>
                      </li>
                    }
                  </ul>
                </div>
              }

              @for (m of messages(); track m.id) {
                <article class="msg" [class.msg--user]="m.role === 'user'">
                  <p class="label msg-who">{{ m.role === 'user' ? L.t('assistant.you') : L.t('assistant.bot') }}</p>
                  <div class="msg-body">
                    @if (m.role === 'user') {
                      <p>{{ m.text }}</p>
                    } @else {
                      @if (!m.text && m.status === 'streaming') {
                        <p class="typing">
                          <span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
                          <span class="mono typing-text">{{ L.t('assistant.thinking') }}</span>
                        </p>
                      }
                      @for (b of m.blocks; track $index) {
                        @if (b.kind === 'p') {
                          <p><ng-container *ngTemplateOutlet="inlineTpl; context: { $implicit: b.inlines }" /></p>
                        } @else {
                          <ul class="pixel-list">
                            @for (item of b.items; track $index) {
                              <li><ng-container *ngTemplateOutlet="inlineTpl; context: { $implicit: item }" /></li>
                            }
                          </ul>
                        }
                      }
                      @if (m.status === 'error') {
                        <p class="msg-error">
                          <i class="bi bi-exclamation-square" aria-hidden="true"></i>
                          {{ L.t('assistant.error.' + m.error) }}
                        </p>
                        @if ($last && (m.error === 'network' || m.error === 'unavailable')) {
                          <button type="button" class="btn btn--sm btn--paper retry" (click)="retry()">
                            {{ L.t('assistant.retry') }}
                          </button>
                        }
                      }
                      @if (m.status === 'done' && m.sources.length) {
                        <p class="msg-sources mono">
                          <span class="label">{{ L.t('assistant.sources') }}</span>
                          {{ sourceTitles(m.sources) }}
                        </p>
                      }
                    }
                  </div>
                </article>
              }
            </div>

            <form class="composer" (submit)="submit($event)">
              <app-bug-mascot class="composer-mascot" [state]="chatState()" [size]="chatMascotSize()" calm [paused]="!open()" />
              <label class="sr-only" for="assistant-input">{{ L.t('assistant.input') }}</label>
              <textarea
                #input
                id="assistant-input"
                rows="1"
                [attr.maxlength]="maxChars"
                [placeholder]="L.t('assistant.placeholder')"
                [value]="draft()"
                (input)="onDraft($any($event.target).value)"
                (keydown.enter)="onEnter($any($event))"
              ></textarea>
              @if (busy()) {
                <button type="button" class="btn btn--sm btn--paper send" (click)="stop()">
                  <i class="bi bi-stop-fill" aria-hidden="true"></i>{{ L.t('assistant.stop') }}
                </button>
              } @else {
                <button type="submit" class="btn btn--sm send" [disabled]="!draft().trim()">
                  {{ L.t('assistant.send') }}<i class="bi bi-arrow-return-left" aria-hidden="true"></i>
                </button>
              }
            </form>
            <p class="disclaimer">{{ L.t('assistant.disclaimer') }}</p>
          </div>

          <aside class="how" aria-labelledby="assistant-how">
            <h3 id="assistant-how" class="label how-title">{{ L.t('assistant.how.title') }}</h3>
            <ol class="steps">
              @for (n of [1, 2, 3, 4]; track n) {
                <li class="step">
                  <span class="figure step-n">0{{ n }}</span>
                  <div>
                    <p class="step-name">{{ L.t('assistant.how.' + n + '.name') }}</p>
                    <p class="step-text">{{ L.t('assistant.how.' + n + '.text') }}</p>
                  </div>
                </li>
              }
            </ol>
            <ul class="chip-list how-stack">
              <li class="chip chip--sm"><i class="bi bi-database" aria-hidden="true"></i>Supabase · pgvector</li>
              <li class="chip chip--sm"><i class="bi bi-lightning-charge" aria-hidden="true"></i>Edge Functions</li>
              <li class="chip chip--sm"><i class="bi bi-stars" aria-hidden="true"></i>Gemini</li>
              <li class="chip chip--sm"><img src="assets/icons/angular.svg" alt="" width="16" height="16" />Angular</li>
            </ul>
          </aside>
        </div>
      </div>
    </dialog>

    <!-- En una sola línea a propósito: los saltos entre bloques agregarían espacios antes de la puntuación. -->
    <ng-template #inlineTpl let-inlines>@for (i of inlines; track $index) {@switch (i.kind) {@case ('bold') {<strong>{{ i.value }}</strong>}@case ('link') {<a class="link-draw" [href]="i.href" target="_blank" rel="noopener">{{ i.value }}</a>}@default {<ng-container>{{ i.value }}</ng-container>}}}</ng-template>
  `,
  styles: [
    `
      :host {
        display: contents;
      }

      /* Launcher: bloque fijo en el costado (lugar reservado para la mascota) */
      .launcher {
        position: fixed;
        right: max(1.25rem, env(safe-area-inset-right));
        bottom: max(1.25rem, env(safe-area-inset-bottom));
        z-index: 900;
        display: flex;
        align-items: stretch;
        min-height: 52px;
        padding: 0;
        color: var(--ink);
        background: var(--lime);
        border: 2px solid var(--ink);
        box-shadow: 0 6px 0 var(--ink);
        font-family: var(--f-mono);
        font-size: 0.8125rem;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        cursor: pointer;
        transition:
          transform var(--t-fast) steps(2, end),
          box-shadow var(--t-fast) steps(2, end);
      }
      .launcher:active {
        transform: translateY(6px);
        box-shadow: 0 0 0 var(--ink);
      }
      .launcher.is-hidden {
        visibility: hidden;
      }
      .launcher-text {
        display: flex;
        align-items: center;
        padding: 0 1.1rem;
      }
      /* La mascota se para arriba del botón sin cambiarle el tamaño; sus pies (fila 19 de 20) apoyan en el borde. */
      .launcher-mascot {
        position: absolute;
        left: 4px;
        bottom: calc(100% + 2px - var(--mascot, 60px) * 0.05);
        pointer-events: auto;
        /* Cada tanto cruza el botón de punta a punta, a pasitos (ver walk()) */
        transition: left 2400ms steps(24, end);
        /* Contorno claro de 1px, apenas visible: alcanza para que no se pierda sobre las secciones en tinta */
        filter: drop-shadow(1px 0 0 rgb(255 252 238 / 0.55)) drop-shadow(-1px 0 0 rgb(255 252 238 / 0.55))
          drop-shadow(0 -1px 0 rgb(255 252 238 / 0.55));
      }
      .launcher-mascot.at-right {
        left: calc(100% - var(--mascot, 60px) - 4px);
      }

      /* Diálogo ---------------------------------------------------------- */
      .assistant {
        width: min(1080px, calc(100vw - 2rem));
        height: min(760px, calc(100dvh - 2rem));
        max-width: none;
        max-height: none;
        padding: 0;
        border: 2px solid var(--ink);
        background: var(--paper);
        color: var(--ink);
        overflow: hidden;
        box-shadow: 0 10px 0 var(--ink);
      }
      .assistant[open] {
        animation: as-in 260ms steps(4, end);
      }
      .assistant::backdrop {
        background: rgba(21, 42, 50, 0.72);
      }
      .assistant[open]::backdrop {
        animation: bd-in 260ms linear;
      }
      .assistant.closing {
        animation: as-out 160ms steps(3, end) forwards;
      }
      .assistant.closing::backdrop {
        animation: bd-out 160ms linear forwards;
      }
      @keyframes as-in {
        from {
          clip-path: inset(0 0 100% 0);
        }
        to {
          clip-path: inset(0 0 0 0);
        }
      }
      @keyframes as-out {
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
      .assistant-inner {
        display: flex;
        flex-direction: column;
        height: 100%;
      }
      .console {
        flex: 1 1 auto;
        min-height: 0;
        display: grid;
        grid-template-columns: minmax(0, 1fr) 340px;
      }

      /* Chat ------------------------------------------------------------ */
      .chat {
        display: flex;
        flex-direction: column;
        min-width: 0;
        min-height: 0;
        border-right: 1.5px solid var(--ink);
      }
      .chat-bar {
        flex: none;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        min-height: 60px;
        padding: 0 0.5rem 0 1.25rem;
        background: var(--ink);
        color: var(--paper);
      }
      .bar-name {
        display: flex;
        align-items: center;
        gap: 0.7rem;
        min-width: 0;
        font-family: var(--f-pixel);
        font-weight: 500;
        font-size: 1.35rem;
        line-height: 1;
        text-transform: uppercase;
        white-space: nowrap;
      }
      .bar-tag {
        padding: 0.2rem 0.4rem;
        border: 1px solid var(--green);
        color: var(--green);
        font-size: 0.625rem;
      }
      .bar-actions {
        display: flex;
        align-items: center;
        gap: 0.25rem;
      }
      .bar-btn.how-toggle {
        display: none;
      }
      .bar-close {
        flex: 0 0 44px;
        height: 44px;
        margin-left: 0.25rem;
        border: 0;
        background: var(--paper);
        color: var(--ink);
        font-size: 1.1rem;
        cursor: pointer;
      }
      .bar-close:hover {
        background: var(--lime);
      }
      .live {
        width: 10px;
        height: 10px;
        background: var(--lime);
        animation: live 1.6s steps(1, end) infinite;
      }
      @keyframes live {
        50% {
          opacity: 0.25;
        }
      }
      .bar-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        min-height: 44px;
        padding: 0 0.85rem;
        background: transparent;
        color: var(--paper);
        border: 0;
        cursor: pointer;
      }
      .bar-btn:hover:not(:disabled) {
        color: var(--lime);
      }
      .bar-btn:disabled {
        opacity: 0.45;
        cursor: default;
      }
      .chat-bar :focus-visible {
        outline-color: var(--paper);
      }

      .log {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        flex: 1 1 0;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 1.25rem;
        background-image:
          linear-gradient(var(--rule) 1px, transparent 1px),
          linear-gradient(90deg, var(--rule) 1px, transparent 1px);
        background-size: 24px 24px;
        background-position: -1px -1px;
      }
      .log:focus-visible {
        outline-offset: -6px;
        box-shadow: none;
      }

      .empty {
        margin-block: auto;
        max-width: 52ch;
      }
      .empty-hello {
        font-size: clamp(1.0625rem, 1.4vw, 1.2rem);
        line-height: 1.5;
      }
      .empty-try {
        margin-top: 1.5rem;
        color: var(--ink-soft);
      }
      .suggestions {
        list-style: none;
        margin-top: 0.6rem;
        border: 1.5px solid var(--ink);
        background: var(--paper);
      }
      .suggestions li + li {
        border-top: 1px solid var(--ink);
      }
      .suggestion {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        width: 100%;
        min-height: 48px;
        padding: 0.6rem 1rem;
        text-align: left;
        background: transparent;
        border: 0;
        cursor: pointer;
        font-size: var(--t-small);
      }
      .suggestion:hover {
        background: var(--cream);
      }
      .suggestion-mark {
        flex: none;
        width: 8px;
        height: 8px;
        background: var(--green);
        outline: 1px solid var(--ink);
      }
      .suggestion:focus-visible {
        outline-offset: -4px;
      }

      .msg {
        max-width: min(100%, 62ch);
        border: 1.5px solid var(--ink);
        background: var(--paper);
      }
      .msg--user {
        align-self: flex-end;
        background: var(--cream);
      }
      .msg-who {
        padding: 0.35rem 0.85rem;
        border-bottom: 1px solid var(--ink);
        color: var(--ink-soft);
      }
      .msg-body {
        display: grid;
        gap: 0.6rem;
        padding: 0.75rem 0.95rem 0.85rem;
        font-size: var(--t-small);
        line-height: 1.55;
        overflow-wrap: anywhere;
      }
      .msg-body strong {
        font-weight: 650;
      }
      .msg-body .pixel-list {
        gap: 0.4rem;
      }
      .msg-error {
        display: flex;
        gap: 0.5rem;
        color: var(--ink);
      }
      .retry {
        justify-self: start;
      }
      .msg-sources {
        margin-top: 0.15rem;
        padding-top: 0.6rem;
        border-top: 1px solid var(--rule);
        font-size: 0.6875rem;
        line-height: 1.5;
        color: var(--ink-soft);
      }
      .msg-sources .label {
        margin-right: 0.4rem;
        color: var(--ink);
      }

      .typing {
        display: flex;
        align-items: center;
        gap: 0.75rem;
      }
      .dots {
        display: inline-flex;
        gap: 4px;
      }
      .dots i {
        width: 8px;
        height: 8px;
        background: var(--ink);
        animation: dot 0.9s steps(1, end) infinite;
      }
      .dots i:nth-child(2) {
        animation-delay: 0.3s;
      }
      .dots i:nth-child(3) {
        animation-delay: 0.6s;
      }
      @keyframes dot {
        0%,
        66% {
          opacity: 0.2;
        }
        33% {
          opacity: 1;
        }
      }
      .typing-text {
        font-size: 0.75rem;
        color: var(--ink-soft);
      }

      .composer {
        display: flex;
        align-items: flex-end;
        gap: 0.75rem;
        padding: 0.85rem 1rem 0.6rem;
        border-top: 1.5px solid var(--ink);
      }
      .composer-mascot {
        flex: none;
        margin-bottom: -0.35rem;
      }
      textarea {
        flex: 1;
        min-width: 0;
        min-height: 44px;
        max-height: 9rem;
        field-sizing: content;
        resize: none;
        padding: 0.6rem 0.8rem;
        font: inherit;
        font-size: 1rem;
        line-height: 1.45;
        color: var(--ink);
        background: var(--paper);
        border: 1.5px solid var(--ink);
        border-radius: 0;
      }
      textarea::placeholder {
        color: var(--ink-soft);
        opacity: 1;
      }
      .send {
        flex: none;
      }
      .send:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        transform: none;
      }
      .disclaimer {
        padding: 0 1rem 0.9rem;
        font-size: 0.75rem;
        line-height: 1.5;
        color: var(--ink-soft);
      }

      /* Cómo funciona -------------------------------------------------- */
      .how {
        display: flex;
        flex-direction: column;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        background: var(--cream);
      }
      .how-title {
        display: flex;
        align-items: center;
        min-height: 52px;
        padding: 0 1.25rem;
        border-bottom: 1.5px solid var(--ink);
      }
      .steps {
        list-style: none;
      }
      .step {
        display: grid;
        grid-template-columns: 3rem minmax(0, 1fr);
        border-bottom: 1px solid var(--ink);
      }
      .step-n {
        display: flex;
        align-items: flex-start;
        justify-content: center;
        padding-top: 1rem;
        border-right: 1px solid var(--ink);
        font-size: 0.875rem;
      }
      .step > div {
        padding: 0.9rem 1rem 1rem;
      }
      .step-name {
        font-weight: 650;
      }
      .step-text {
        margin-top: 0.2rem;
        font-size: var(--t-small);
        line-height: 1.5;
      }
      .how-stack {
        padding: 1.1rem 1.25rem 1.25rem;
        margin-top: auto;
      }

      /* Angosto: el panel "Cómo funciona" reemplaza al chat cuando se pide */
      @media (max-width: 860px) {
        .console {
          grid-template-columns: 1fr;
        }
        .chat {
          border-right: 0;
        }
        .how,
        .show-how .chat {
          display: none;
        }
        .show-how .how {
          display: flex;
        }
        .bar-btn.how-toggle {
          display: inline-flex;
        }
        .bar-tag {
          display: none;
        }
      }
      /* Teléfono: el diálogo ocupa toda la pantalla y el launcher se achica */
      @media (max-width: 560px) {
        .assistant {
          width: 100%;
          height: 100%;
          margin: 0;
          border: 0;
          box-shadow: none;
        }
        .chat-bar {
          padding-left: 0.9rem;
          gap: 0.5rem;
        }
        .bar-name {
          font-size: 1.1rem;
        }
        .bar-tag,
        .bar-btn-text {
          display: none;
        }
        .bar-btn {
          padding-inline: 0.7rem;
        }
        .log {
          padding: 0.85rem;
        }
        .composer {
          padding-inline: 0.75rem;
        }
        .send {
          padding-inline: 0.85rem;
        }
        .launcher {
          min-height: 48px;
        }
        .composer {
          gap: 0.5rem;
        }
        .launcher-text {
          padding: 0 0.9rem;
          font-size: 0.75rem;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .live,
        .dots i {
          animation: none;
        }
        .dots i {
          opacity: 0.6;
        }
      }
    `,
  ],
})
export class AssistantComponent implements OnDestroy {
  protected readonly L = inject(LanguageService);
  protected readonly maxChars = MAX_CHARS;

  protected readonly messages = signal<Message[]>([]);
  protected readonly draft = signal('');
  protected readonly open = signal(false);
  protected readonly howOpen = signal(false);

  /* Mascota: en el botón (40 px en teléfono, 50 normal, 60 en monitores muy anchos) y al lado del campo de texto. */
  /* Con 50 px cada píxel del dibujo mide 2,5: parejo en pantallas de densidad 2, casi imperceptible en las de 1. */
  private readonly viewport = signal<'phone' | 'normal' | 'wide'>('normal');
  protected readonly mascotSize = computed(() => ({ phone: 40, normal: 50, wide: 60 })[this.viewport()]);
  protected readonly chatMascotSize = computed(() => (this.viewport() === 'phone' ? 40 : 60));
  protected readonly cornerState = signal<MascotState>('appear');
  protected readonly chatState = signal<MascotState>('idle');
  /** De qué punta del botón está parada la mascota. */
  protected readonly side = signal<'left' | 'right'>('left');
  private hovering = false;
  private sleepTimer?: ReturnType<typeof setTimeout>;
  private walkTimer?: ReturnType<typeof setTimeout>;
  private reduceMotion = false;
  protected readonly busy = computed(() => this.messages().some((m) => m.status === 'streaming'));
  protected readonly suggestions = computed(() => {
    this.L.lang();
    return [1, 2, 3, 4].map((n) => this.L.t(`assistant.s${n}`));
  });

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly destroyRef = inject(DestroyRef);
  private readonly log = viewChild<ElementRef<HTMLElement>>('log');
  private readonly input = viewChild<ElementRef<HTMLTextAreaElement>>('input');
  private controller?: AbortController;
  private nextId = 1;
  private stickToBottom = true;

  constructor() {
    // Seguir el final de la conversación mientras llega el texto, salvo que
    // el usuario haya subido a leer algo anterior.
    effect(() => {
      this.messages();
      const el = this.log()?.nativeElement;
      if (!el) return;
      requestAnimationFrame(() => {
        if (this.stickToBottom) el.scrollTop = el.scrollHeight;
      });
    });
    afterNextRender(() => {
      const phone = window.matchMedia('(max-width: 560px)');
      const wide = window.matchMedia('(min-width: 1800px)');
      const sync = () => this.viewport.set(phone.matches ? 'phone' : wide.matches ? 'wide' : 'normal');
      sync();
      phone.addEventListener('change', sync);
      wide.addEventListener('change', sync);
      // Cualquier actividad en la página despierta a la mascota y reinicia la cuenta para dormirse.
      const wake = () => this.onActivity();
      const events = ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart'] as const;
      events.forEach((e) => window.addEventListener(e, wake, { passive: true }));
      this.armSleep();
      this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.armWalk();
      this.destroyRef.onDestroy(() => {
        phone.removeEventListener('change', sync);
        wide.removeEventListener('change', sync);
        events.forEach((e) => window.removeEventListener(e, wake));
        clearTimeout(this.sleepTimer);
        clearTimeout(this.walkTimer);
      });
    });
    effect((onCleanup) => {
      const el = this.log()?.nativeElement;
      if (!el) return;
      const onScroll = () => {
        this.stickToBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
      };
      el.addEventListener('scroll', onScroll, { passive: true });
      onCleanup(() => el.removeEventListener('scroll', onScroll));
    });
  }

  protected hoverLauncher(on: boolean): void {
    this.hovering = on;
    this.cornerState.set(on ? 'hover' : 'idle');
    this.armSleep();
  }

  private onActivity(): void {
    if (this.cornerState() === 'sleep') this.cornerState.set('idle');
    this.armSleep();
  }

  private armSleep(): void {
    clearTimeout(this.sleepTimer);
    this.sleepTimer = setTimeout(() => {
      if (!this.hovering && !this.open()) this.cornerState.set('sleep');
    }, SLEEP_AFTER_MS);
  }

  /** Cada 15–30 s, si está quieta y nadie la mira, cruza al otro extremo del botón. */
  private armWalk(): void {
    if (this.reduceMotion) return;
    clearTimeout(this.walkTimer);
    this.walkTimer = setTimeout(() => {
      if (this.cornerState() !== 'idle' || this.hovering || this.open()) {
        this.armWalk();
        return;
      }
      const to = this.side() === 'left' ? 'right' : 'left';
      const walking = to === 'right' ? 'walkRight' : 'walkLeft';
      this.side.set(to);
      this.cornerState.set(walking);
      // Mismo tiempo que la transición de .launcher-mascot
      this.walkTimer = setTimeout(() => {
        if (this.cornerState() === walking) this.cornerState.set('idle');
        this.armWalk();
      }, 2400);
    }, 15_000 + Math.random() * 15_000);
  }

  protected onDraft(value: string): void {
    this.draft.set(value);
    if (!this.busy()) this.chatState.set(value.trim() ? 'listening' : 'idle');
  }

  ngOnDestroy(): void {
    this.controller?.abort();
    document.body.style.overflow = '';
  }

  /** Abre el chat como modal; la conversación se conserva entre aperturas. */
  protected show(): void {
    const el = this.dialog().nativeElement;
    if (el.open) return;
    el.showModal();
    // La mascota del chat entra teletransportándose (salvo que esté pensando o respondiendo)
    if (!this.busy()) this.chatState.set('enter');
    this.open.set(true);
    document.body.style.overflow = 'hidden';
    this.stickToBottom = true;
    const log = this.log()?.nativeElement;
    if (log) log.scrollTop = log.scrollHeight;
    // En pantallas táctiles no se enfoca el campo para no abrir el teclado de entrada.
    if (window.matchMedia('(pointer: fine)').matches) this.input()?.nativeElement.focus();
  }

  /** Corre la animación de cierre y después cierra; el timeout cubre navegadores sin animationend. */
  protected dismiss(): void {
    const el = this.dialog().nativeElement;
    if (!el.open || el.classList.contains('closing')) return;
    el.classList.add('closing');
    const finish = () => {
      clearTimeout(fallback);
      el.removeEventListener('animationend', onEnd);
      el.classList.remove('closing');
      el.close();
    };
    const onEnd = (event: AnimationEvent) => {
      if (event.target === el && event.animationName.includes('as-out')) finish();
    };
    const fallback = setTimeout(finish, 320);
    el.addEventListener('animationend', onEnd);
  }

  protected onClosed(): void {
    this.open.set(false);
    this.howOpen.set(false);
    document.body.style.overflow = '';
    this.hovering = false;
    this.cornerState.set('idle');
    if (!this.busy()) this.chatState.set('idle');
    this.armSleep();
    this.armWalk();
  }

  /** Escape: la misma animación de cierre en lugar del cierre nativo instantáneo. */
  protected onCancel(event: Event): void {
    event.preventDefault();
    this.dismiss();
  }

  /** Un clic cuyo target es el propio <dialog> cayó en el backdrop. */
  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.dismiss();
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.ask(this.draft());
  }

  protected onEnter(event: KeyboardEvent): void {
    if (event.shiftKey || event.isComposing) return;
    event.preventDefault();
    this.ask(this.draft());
  }

  protected ask(question: string): void {
    const text = question.trim().slice(0, MAX_CHARS);
    if (!text || this.busy()) return;
    this.draft.set('');
    // El binding [value] puede no haberse actualizado si se envía antes de un ciclo de render.
    const field = this.input()?.nativeElement;
    if (field) field.value = '';
    this.stickToBottom = true;
    this.messages.update((list) => [
      ...list,
      this.makeMessage('user', text, 'done'),
      this.makeMessage('assistant', '', 'streaming'),
    ]);
    this.input()?.nativeElement.focus();
    void this.run();
  }

  protected retry(): void {
    if (this.busy()) return;
    this.messages.update((list) => {
      const copy = [...list];
      copy[copy.length - 1] = this.makeMessage('assistant', '', 'streaming');
      return copy;
    });
    void this.run();
  }

  protected stop(): void {
    this.controller?.abort();
  }

  protected reset(): void {
    this.controller?.abort();
    this.messages.set([]);
    this.chatState.set('idle');
    this.input()?.nativeElement.focus();
  }

  protected sourceTitles(sources: SourceRef[]): string {
    const titles = sources.map((s) => s.title.replace(/^[^:]+:\s*/, ''));
    return [...new Set(titles)].slice(0, 3).join(' · ');
  }

  private async run(): Promise<void> {
    this.controller?.abort();
    const controller = new AbortController();
    this.controller = controller;
    this.chatState.set('thinking');

    const history: ChatTurn[] = this.messages()
      .filter((m) => m.status === 'done' && m.text)
      .slice(-HISTORY)
      .map((m) => ({ role: m.role, content: m.text }));

    try {
      for await (const event of streamAnswer(history, this.L.lang(), controller.signal)) {
        if (event.type === 'sources') {
          this.patchLast({ sources: event.items });
        } else if (event.type === 'delta') {
          const text = this.last().text + event.text;
          this.patchLast({ text, blocks: toBlocks(text) });
          if (this.chatState() !== 'talking') this.chatState.set('talking');
        } else if (event.type === 'error') {
          this.patchLast({ status: 'error', error: 'unavailable' });
          return;
        } else if (event.type === 'done') {
          break;
        }
      }
      this.patchLast({ status: this.last().text ? 'done' : 'error', error: this.last().text ? undefined : 'unavailable' });
    } catch (e) {
      if (controller.signal.aborted) {
        // Detenido por el usuario: se conserva lo que haya llegado.
        if (this.last()?.status === 'streaming') {
          this.patchLast(this.last().text ? { status: 'done' } : { status: 'error', error: 'unavailable' });
        }
        return;
      }
      this.patchLast({ status: 'error', error: e instanceof AssistantError ? e.code : 'unavailable' });
    } finally {
      if (this.controller === controller) this.settleMascot(controller.signal.aborted);
    }
  }

  /** Al terminar una respuesta: festeja, se rompe si hubo error o vuelve al reposo si se detuvo. */
  private settleMascot(aborted: boolean): void {
    const last = this.messages().at(-1);
    if (!last || last.role !== 'assistant' || aborted) this.chatState.set('idle');
    else this.chatState.set(last.status === 'error' ? 'error' : 'done');
  }

  private last(): Message {
    const list = this.messages();
    return list[list.length - 1];
  }

  private patchLast(patch: Partial<Message>): void {
    this.messages.update((list) => {
      if (!list.length || list[list.length - 1].role !== 'assistant') return list;
      const copy = [...list];
      copy[copy.length - 1] = { ...copy[copy.length - 1], ...patch };
      return copy;
    });
  }

  private makeMessage(role: Message['role'], text: string, status: Message['status']): Message {
    return { id: this.nextId++, role, text, blocks: role === 'assistant' ? toBlocks(text) : [], sources: [], status };
  }
}
