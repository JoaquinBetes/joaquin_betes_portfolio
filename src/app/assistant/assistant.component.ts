import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  OnDestroy,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { LanguageService } from '../services/language.service';
import {
  AssistantError,
  AssistantErrorCode,
  AssistantMode,
  ChatTurn,
  Citation,
  FitReport,
  MAX_POSTING_CHARS,
  MAX_QUESTION_CHARS,
  MIN_POSTING_CHARS,
  StepEvent,
  streamAnswer,
} from './assistant-api';
import { AssistantMessageComponent, Message } from './assistant-message.component';
import { toBlocks } from './rich-text';
import { attachSheetDrag, resetSheet } from '../shared/sheet-drag';

/** Phones get the sheet presentation; tablets and up keep the centred console. */
const SHEET_QUERY = '(max-width: 640px)';

/** What the composer's status signal shows. */
type ChatState = 'idle' | 'listening' | 'thinking' | 'talking' | 'done' | 'error';

/**
 * The 3x3 status signal, row by row. s: order around the edge for the search scan
 * (the centre has none), c / r: column and row, which drive the reply wave.
 */
const SIGNAL = [
  { s: 0, c: 0, r: 0 },
  { s: 1, c: 1, r: 0 },
  { s: 2, c: 2, r: 0 },
  { s: 7, c: 0, r: 1 },
  { s: -1, c: 1, r: 1 },
  { s: 3, c: 2, r: 1 },
  { s: 6, c: 0, r: 2 },
  { s: 5, c: 1, r: 2 },
  { s: 4, c: 2, r: 2 },
];


/** Turnos que se mandan como historial (la función también recorta). */
const HISTORY = 10;

@Component({
  selector: 'app-assistant',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AssistantMessageComponent],
  template: `
    <button
      #launcher
      type="button"
      class="launcher"
      [class.is-hidden]="open()"
      [class.is-tucked]="tucked()"
      [class.is-away]="away()"
      aria-haspopup="dialog"
      (click)="show()"
    >
      <span class="launcher-dot" aria-hidden="true"></span>
      <span class="launcher-text">{{ L.t('assistant.title') }}</span>
      <i class="bi bi-arrow-right launcher-go" aria-hidden="true"></i>
    </button>

    <dialog
      #dialog
      class="assistant"
      tabindex="-1"
      aria-labelledby="assistant-title"
      (close)="onClosed()"
      (cancel)="onCancel($event)"
      (click)="onBackdrop($event)"
    >
      <div class="assistant-inner" [class.show-how]="howOpen()">
        <header #bar class="chat-bar sheet-grip">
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
                          <span class="suggestion-mark" aria-hidden="true"></span><span class="suggestion-text">{{ s }}</span><i class="bi bi-arrow-right suggestion-go" aria-hidden="true"></i>
                        </button>
                      </li>
                    }
                  </ul>
                  <button type="button" class="fit-cta" (click)="setMode('fit')">
                    <span class="suggestion-text">
                      <span class="label fit-cta-label">{{ L.t('assistant.fit.ctaLabel') }}</span>
                      {{ L.t('assistant.fit.cta') }}
                    </span>
                    <i class="bi bi-arrow-right suggestion-go" aria-hidden="true"></i>
                  </button>
                </div>
              }

              @for (m of messages(); track m.id) {
                <app-assistant-message [message]="m" [last]="$last" (retry)="retry()" />
              }
            </div>

            <div class="modes" role="group" [attr.aria-label]="L.t('assistant.modes')">
              <button type="button" class="mode label" [attr.aria-pressed]="mode() === 'chat'" (click)="setMode('chat')">
                <i class="bi bi-chat-square-text" aria-hidden="true"></i>{{ L.t('assistant.mode.chat') }}
              </button>
              <button type="button" class="mode label" [attr.aria-pressed]="mode() === 'fit'" (click)="setMode('fit')">
                <i class="bi bi-clipboard-check" aria-hidden="true"></i>{{ L.t('assistant.mode.fit') }}
              </button>
            </div>
            <form class="composer" [class.composer--fit]="mode() === 'fit'" (submit)="submit($event)">
              <span class="signal" [attr.data-state]="chatState()" aria-hidden="true">
                @for (p of pixels; track $index) {
                  <i [style.--s]="p.s" [style.--c]="p.c" [style.--r]="p.r"></i>
                }
              </span>
              <label class="sr-only" for="assistant-input">{{ L.t(mode() === 'fit' ? 'assistant.posting' : 'assistant.input') }}</label>
              <textarea
                #input
                id="assistant-input"
                rows="1"
                [attr.maxlength]="maxChars()"
                [attr.aria-describedby]="mode() === 'fit' ? 'assistant-fit-hint' : null"
                [placeholder]="L.t(mode() === 'fit' ? 'assistant.placeholder.fit' : 'assistant.placeholder')"
                [value]="draft()"
                (input)="onDraft($any($event.target).value)"
                (keydown.enter)="onEnter($any($event))"
              ></textarea>
              @if (busy()) {
                <button type="button" class="btn btn--sm btn--paper send" (click)="stop()">
                  <i class="bi bi-stop-fill" aria-hidden="true"></i>{{ L.t('assistant.stop') }}
                </button>
              } @else {
                <button type="submit" class="btn btn--sm send" [disabled]="!canSend()">
                  {{ L.t(mode() === 'fit' ? 'assistant.send.fit' : 'assistant.send') }}<i class="bi bi-arrow-return-left" aria-hidden="true"></i>
                </button>
              }
            </form>
            @if (mode() === 'fit') {
              <p id="assistant-fit-hint" class="disclaimer fit-hint mono">
                {{ draft().trim().length < minPosting ? L.t('assistant.fit.min') : '' }}
                <span class="fit-count">{{ draft().length }} / {{ maxChars() }}</span>
              </p>
            } @else {
              <p class="disclaimer">{{ L.t('assistant.disclaimer') }}</p>
            }
          </div>

          <aside class="how" aria-labelledby="assistant-how">
            <h3 id="assistant-how" class="label how-title">{{ L.t('assistant.how.title') }}</h3>
            <ol class="steps">
              @for (n of [1, 2, 3, 4, 5]; track n) {
                <li class="step">
                  <span class="figure step-n">0{{ n }}</span>
                  <div>
                    <p class="step-name">{{ L.t('assistant.how.' + n + '.name') }}</p>
                    <p class="step-text">{{ L.t('assistant.how.' + n + '.text') }}</p>
                  </div>
                </li>
              }
            </ol>
            <dl class="how-source">
              <div>
                <dt class="label">{{ L.t('assistant.how.source') }}</dt>
                <dd>{{ L.t('assistant.how.sourceText') }}</dd>
              </div>
              <div>
                <dt class="label">{{ L.t('assistant.how.quality') }}</dt>
                <dd>{{ L.t('assistant.how.qualityText') }}</dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </dialog>

  `,
  styles: [
    `
      :host {
        display: contents;
      }

      /* Launcher: a small control on a translucent ink layer, legible over any section */
      .launcher {
        position: fixed;
        right: max(1.25rem, env(safe-area-inset-right));
        bottom: max(1.25rem, env(safe-area-inset-bottom));
        z-index: 900;
        display: inline-flex;
        align-items: center;
        gap: 0.7rem;
        min-height: 46px;
        padding: 0 0.95rem 0 0.9rem;
        color: var(--paper);
        background: rgba(21, 42, 50, 0.9);
        -webkit-backdrop-filter: blur(12px) saturate(140%);
        backdrop-filter: blur(12px) saturate(140%);
        border: 1px solid rgba(255, 252, 238, 0.22);
        font-family: var(--f-mono);
        font-size: 0.72rem;
        font-weight: 500;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        cursor: pointer;
        transition:
          opacity 360ms var(--ease-out),
          translate 360ms var(--ease-out),
          border-color var(--t-fast) ease,
          background-color var(--t-fast) ease,
          transform var(--t-press) var(--ease-out);
      }
      /* Stays out of the hero, so it never sits on the trajectory's "now" column;
         it rises in once the hero has scrolled clear of the corner, and leaves the same way.
         Keyboard focus always brings it back. */
      .launcher.is-tucked:not(:focus) {
        opacity: 0;
        translate: 0 6px;
        pointer-events: none;
      }
      /* On a phone it steps aside while the page scrolls down, so it never sits on the text
         being read, and comes back on the way up or once scrolling stops. Its square keeps
         its state: stepping aside is not an arrival. */
      .launcher.is-away:not(:focus) {
        opacity: 0;
        translate: 0 8px;
        pointer-events: none;
      }
      /* Live element: each time the launcher arrives, its square blinks and sends out a ring
         twice (4.8s, inside the 5s a loop may run unasked), then stays lit. Under the pointer
         or keyboard focus the ring keeps going, the cue that it answers. */
      .launcher-dot {
        position: relative;
        flex: none;
        width: 8px;
        height: 8px;
        background: var(--lime);
        animation: breathe 2.4s ease-in-out 2;
      }
      .launcher-dot::after {
        content: '';
        position: absolute;
        inset: 0;
        outline: 1px solid var(--lime);
        opacity: 0;
        animation: ping 2.4s var(--ease-out) 2;
      }
      .launcher.is-tucked:not(:focus) .launcher-dot,
      .launcher.is-tucked:not(:focus) .launcher-dot::after {
        animation: none;
      }
      .launcher:focus-visible .launcher-dot::after {
        animation-iteration-count: infinite;
      }
      @media (hover: hover) and (pointer: fine) {
        .launcher:hover .launcher-dot {
          animation: none;
        }
        .launcher:hover .launcher-dot::after {
          animation-iteration-count: infinite;
        }
      }
      @keyframes breathe {
        50% {
          opacity: 0.4;
        }
      }
      @keyframes ping {
        0% {
          opacity: 0.9;
          transform: scale(1);
        }
        70%,
        100% {
          opacity: 0;
          transform: scale(2.75);
        }
      }
      .launcher-go {
        font-size: 0.8rem;
        color: var(--green);
        transition: transform 220ms var(--ease-out);
      }
      @media (hover: hover) and (pointer: fine) {
        .launcher:hover {
          border-color: var(--green);
          background: rgba(21, 42, 50, 0.97);
        }
        .launcher:hover .launcher-go {
          transform: translateX(2px);
        }
      }
      .launcher:active {
        transform: scale(0.97);
      }
      .launcher:focus-visible {
        outline-color: var(--paper);
      }
      .launcher.is-hidden {
        visibility: hidden;
      }
      @media (prefers-reduced-transparency: reduce) {
        .launcher {
          background: var(--ink);
          -webkit-backdrop-filter: none;
          backdrop-filter: none;
        }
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
        box-shadow: 0 6px 0 var(--ink);
      }
      .assistant[open] {
        animation: as-in 300ms var(--ease-out);
      }
      .assistant:focus,
      .assistant:focus-visible {
        outline: none;
        box-shadow: 0 6px 0 var(--ink);
      }
      .assistant::backdrop {
        background: rgba(21, 42, 50, 0.72);
      }
      .assistant[open]::backdrop {
        animation: bd-in 300ms ease;
      }
      .assistant.closing {
        animation: as-out 180ms var(--ease-out) forwards;
      }
      .assistant.closing::backdrop,
      .assistant.sheet-away::backdrop {
        animation: bd-out 200ms ease forwards;
      }
      /* The clip ends below the 6px base, so nothing pops in when the animation releases */
      @keyframes as-in {
        from {
          clip-path: inset(0 0 100% 0);
        }
        to {
          clip-path: inset(0 0 -8px 0);
        }
      }
      @keyframes as-out {
        from {
          clip-path: inset(0 0 -8px 0);
        }
        to {
          clip-path: inset(0 0 100% 0);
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
      .bar-close {
        transition:
          background-color var(--t-fast) ease,
          transform 90ms var(--ease-out);
      }
      @media (hover: hover) and (pointer: fine) {
        .bar-close:hover {
          background: var(--lime);
        }
      }
      .bar-close:active {
        transform: scale(0.94);
      }
      .live {
        flex: none;
        width: 10px;
        height: 10px;
        background: var(--lime);
      }
      .bar-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        min-height: 44px;
        padding: 0 0.85rem;
        white-space: nowrap;
        background: transparent;
        color: var(--paper);
        border: 0;
        cursor: pointer;
        transition:
          color var(--t-fast) ease,
          opacity var(--t-fast) ease,
          transform 90ms var(--ease-out);
      }
      @media (hover: hover) and (pointer: fine) {
        .bar-btn:hover:not(:disabled) {
          color: var(--lime);
        }
      }
      .bar-btn:active:not(:disabled) {
        transform: translateY(1px);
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
        transition: background-color var(--t-fast) ease;
      }
      .suggestion-text {
        flex: 1;
        min-width: 0;
      }
      .suggestion-go {
        flex: none;
        font-size: 0.85rem;
        opacity: 0;
        transform: translateX(-6px);
        transition:
          opacity 120ms ease,
          transform 120ms var(--ease-out);
      }
      @media (hover: hover) and (pointer: fine) {
        .suggestion:hover {
          background: var(--cream);
        }
        .suggestion:hover .suggestion-go {
          opacity: 1;
          transform: none;
          transition-duration: 150ms, 200ms;
        }
      }
      .suggestion:focus-visible .suggestion-go {
        opacity: 1;
        transform: none;
      }
      .suggestion:active {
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


      /* Recruiter entry point in the empty state: the ink twin of a suggestion row */
      .fit-cta {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        width: 100%;
        margin-top: 1rem;
        padding: 0.75rem 1rem;
        text-align: left;
        color: var(--paper);
        background: var(--ink);
        border: 0;
        cursor: pointer;
        font-size: var(--t-small);
      }
      .fit-cta-label {
        display: block;
        color: var(--green);
      }
      .fit-cta .suggestion-go {
        opacity: 1;
        transform: none;
        color: var(--lime);
      }

      /* Mode switch: two flat tabs on the composer's top edge */
      .modes {
        display: flex;
        padding: 0 1rem;
        border-top: 1.5px solid var(--ink);
      }
      .mode {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        min-height: 40px;
        padding: 0 0.85rem;
        color: var(--ink-soft);
        background: none;
        border: 0;
        border-bottom: 3px solid transparent;
        cursor: pointer;
      }
      .mode[aria-pressed='true'] {
        color: var(--ink);
        border-bottom-color: var(--green);
      }
      .mode:focus-visible {
        outline-offset: -4px;
      }
      .composer--fit textarea {
        max-height: 14rem;
      }
      .fit-hint {
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        font-size: 0.6875rem;
      }
      .fit-count {
        margin-left: auto;
        font-variant-numeric: tabular-nums;
      }


      /* The mode tabs above carry the top rule */
      .composer {
        display: flex;
        align-items: flex-end;
        gap: 0.75rem;
        padding: 0.75rem 1rem 0.6rem;
        border-top: 1px solid var(--rule);
      }
      /* Status signal: a 3x3 pixel readout on ink. Rest holds the centre lit, typing lights the input row,
         search scans the edge, the reply runs as a wave, done shows a check, an error an X. */
      .signal {
        --off: rgba(255, 252, 238, 0.13);
        flex: none;
        display: grid;
        grid-template-columns: repeat(3, 6px);
        grid-auto-rows: 6px;
        gap: 3px;
        place-content: center;
        width: 44px;
        height: 44px;
        background: var(--ink);
      }
      .signal i {
        background: var(--off);
        transition: background-color 200ms ease;
      }
      .signal[data-state='idle'] i:nth-child(5) {
        background: var(--lime);
      }
      .signal[data-state='listening'] :is(i:nth-child(4), i:nth-child(6)) {
        background: var(--green);
      }
      .signal[data-state='listening'] i:nth-child(5),
      .signal[data-state='thinking'] i:nth-child(5) {
        background: var(--lime);
      }
      .signal[data-state='thinking'] i:not(:nth-child(5)) {
        animation: scan 960ms linear infinite;
        animation-delay: calc(var(--s) * 120ms - 960ms);
      }
      .signal[data-state='talking'] i:nth-child(n + 7) {
        background: var(--green);
      }
      .signal[data-state='talking'] i:nth-child(-n + 6) {
        animation: wave 900ms ease-in-out infinite;
        animation-delay: calc(var(--c) * -300ms + var(--r) * -150ms);
      }
      .signal[data-state='done'] :is(i:nth-child(3), i:nth-child(4), i:nth-child(6), i:nth-child(8)) {
        background: var(--green);
      }
      .signal[data-state='error'] i:nth-child(odd) {
        background: var(--pin);
      }
      @keyframes scan {
        0% {
          background: var(--green);
        }
        45%,
        100% {
          background: var(--off);
        }
      }
      @keyframes wave {
        0%,
        100% {
          background: var(--off);
        }
        50% {
          background: var(--green);
        }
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
      /* In the composer, focus thickens the field's own edge to 3px instead of the page ring */
      textarea {
        transition: box-shadow var(--t-fast) ease;
      }
      textarea:focus-visible {
        outline: none;
        box-shadow: inset 0 0 0 1.5px var(--ink);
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
      /* The rail sits on the same ink as the bar, so bar and rail frame the chat like the hero frames the page */
      .how {
        --hair: rgba(255, 252, 238, 0.14);
        display: flex;
        flex-direction: column;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        background: var(--ink);
        color: var(--paper);
        border-top: 1px solid var(--hair);
        scrollbar-color: rgba(255, 252, 238, 0.3) var(--ink);
      }
      .how-title {
        display: flex;
        align-items: center;
        min-height: 52px;
        padding: 0 1.25rem;
        border-bottom: 1px solid var(--hair);
        color: var(--green);
      }
      .steps {
        list-style: none;
      }
      .step {
        display: grid;
        grid-template-columns: 3rem minmax(0, 1fr);
        border-bottom: 1px solid var(--hair);
      }
      .step-n {
        display: flex;
        align-items: flex-start;
        justify-content: center;
        padding-top: 1rem;
        border-right: 1px solid var(--hair);
        font-size: 0.875rem;
        color: var(--green);
      }
      .step > div {
        padding: 0.9rem 1rem 1rem;
      }
      .step-name {
        font-weight: 600;
      }
      .step-text {
        margin-top: 0.25rem;
        font-size: var(--t-small);
        line-height: 1.5;
        color: rgba(255, 252, 238, 0.72);
      }
      .how-source {
        display: grid;
        gap: 1rem;
        margin-top: auto;
        padding: 1.1rem 1.25rem 1.25rem;
        border-top: 1px solid var(--hair);
      }
      .how-source > div {
        display: grid;
        gap: 0.4rem;
      }
      .how-source dt {
        color: var(--green);
      }
      .how-source dd {
        margin: 0;
        font-size: var(--t-small);
        line-height: 1.5;
        color: rgba(255, 252, 238, 0.86);
      }
      .how :focus-visible {
        outline-color: var(--paper);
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
      /* Phones: a sheet. It rises from the bottom edge, leaves the same way, and its dark bar
         is the handle. A sliver of the page stays visible above it, so it reads as a layer. */
      @media (max-width: 640px) {
        .assistant {
          width: 100%;
          max-width: 100%;
          height: calc(100dvh - 0.75rem - env(safe-area-inset-top));
          margin: auto 0 0;
          border: 0;
        }
        .assistant,
        .assistant:focus,
        .assistant:focus-visible {
          box-shadow: 0 160px 0 var(--paper);
        }
        .assistant[open] {
          animation: sheet-in 420ms cubic-bezier(0.32, 0.72, 0, 1);
        }
        .assistant.closing {
          animation: sheet-out 240ms cubic-bezier(0.32, 0.72, 0, 1) forwards;
        }
        .assistant-inner {
          padding-bottom: env(safe-area-inset-bottom);
        }
        .chat-bar {
          min-height: 64px;
          padding-top: 0.7rem;
        }
      }
      @media (max-width: 560px) {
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
          min-height: 44px;
        }
        .composer {
          gap: 0.5rem;
        }
        .launcher-text {
          font-size: 0.6875rem;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .launcher-dot,
        .launcher-dot::after,
        .signal i,
        .signal i {
          animation: none !important;
        }
        /* The global sheet keyframes become fades under reduced motion: the panel uses them too */
        .assistant[open] {
          animation: sheet-in 200ms ease !important;
        }
        .assistant.closing {
          animation: sheet-out 200ms ease forwards !important;
        }
      }
    `,
  ],
})
export class AssistantComponent implements OnDestroy {
  protected readonly L = inject(LanguageService);
  protected readonly minPosting = MIN_POSTING_CHARS;

  protected readonly messages = signal<Message[]>([]);
  protected readonly draft = signal('');
  /** Preguntar sobre el perfil o analizar una descripción de puesto. */
  protected readonly mode = signal<AssistantMode>('chat');
  protected readonly maxChars = computed(() => (this.mode() === 'fit' ? MAX_POSTING_CHARS : MAX_QUESTION_CHARS));
  protected readonly canSend = computed(() => {
    const length = this.draft().trim().length;
    return this.mode() === 'fit' ? length >= MIN_POSTING_CHARS : length > 0;
  });
  protected readonly open = signal(false);
  protected readonly howOpen = signal(false);
  /** True while the hero still reaches the bottom corner the launcher lives in. */
  protected readonly tucked = signal(true);
  /** True while a phone scrolls down the page: the launcher steps out of the reading line. */
  protected readonly away = signal(false);

  /* Status signal beside the text field. */
  protected readonly pixels = SIGNAL;
  protected readonly chatState = signal<ChatState>('idle');
  protected readonly busy = computed(() => this.messages().some((m) => m.status === 'streaming'));
  protected readonly suggestions = computed(() => {
    this.L.lang();
    return [1, 2, 3, 4].map((n) => this.L.t(`assistant.s${n}`));
  });

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly destroyRef = inject(DestroyRef);
  private readonly log = viewChild<ElementRef<HTMLElement>>('log');
  private readonly input = viewChild<ElementRef<HTMLTextAreaElement>>('input');
  private readonly bar = viewChild.required<ElementRef<HTMLElement>>('bar');
  private readonly zone = inject(NgZone);
  private awayTimer?: ReturnType<typeof setTimeout>;
  private controller?: AbortController;
  /** Escritura en curso de la respuesta; el resto de los eventos espera a que termine. */
  private revealing?: Promise<void>;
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
      this.watchHero();
      this.watchScroll();
      const detach = attachSheetDrag({
        sheet: this.dialog().nativeElement,
        handle: this.bar().nativeElement,
        enabled: () => window.matchMedia(SHEET_QUERY).matches,
        onDismiss: (ms) => this.awayFromDrag(ms),
      });
      this.destroyRef.onDestroy(detach);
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

  /** Tucks the launcher while the hero overlaps the bottom band of the viewport. */
  private watchHero(): void {
    const hero = document.getElementById('hero');
    if (!hero || typeof IntersectionObserver === 'undefined') {
      this.tucked.set(false);
      return;
    }
    // Seeded synchronously, so the launcher never depends on the first callback to appear
    const rect = hero.getBoundingClientRect();
    this.tucked.set(rect.bottom > window.innerHeight * 0.85 && rect.top < window.innerHeight);
    const observer = new IntersectionObserver(([entry]) => this.tucked.set(entry.isIntersecting), {
      rootMargin: '-85% 0px 0px 0px',
    });
    observer.observe(hero);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  /**
   * Phones only: scrolling down sends the launcher aside, scrolling up or pausing for 900ms
   * brings it back. Runs outside Angular; only the flag flips go back in.
   */
  private watchScroll(): void {
    const narrow = window.matchMedia('(max-width: 760px)');
    let lastY = window.scrollY;
    let idle: ReturnType<typeof setTimeout> | undefined;
    const set = (value: boolean) => {
      if (this.away() !== value) this.zone.run(() => this.away.set(value));
    };
    const onScroll = () => {
      if (!narrow.matches) return set(false);
      const y = window.scrollY;
      if (Math.abs(y - lastY) < 8) return;
      set(y > lastY);
      lastY = y;
      clearTimeout(idle);
      idle = setTimeout(() => set(false), 900);
    };
    this.zone.runOutsideAngular(() => window.addEventListener('scroll', onScroll, { passive: true }));
    this.destroyRef.onDestroy(() => {
      window.removeEventListener('scroll', onScroll);
      clearTimeout(idle);
    });
  }

  protected onDraft(value: string): void {
    this.draft.set(value);
    if (!this.busy()) this.chatState.set(value.trim() ? 'listening' : 'idle');
  }

  ngOnDestroy(): void {
    this.controller?.abort();
    clearTimeout(this.awayTimer);
    document.body.style.overflow = '';
  }

  /** Abre el chat como modal; la conversación se conserva entre aperturas. */
  protected show(): void {
    const el = this.dialog().nativeElement;
    if (el.open) return;
    el.showModal();
    this.open.set(true);
    document.body.style.overflow = 'hidden';
    this.stickToBottom = true;
    const log = this.log()?.nativeElement;
    if (log) log.scrollTop = log.scrollHeight;
    // En pantallas táctiles no se enfoca el campo para no abrir el teclado de entrada.
    if (window.matchMedia('(pointer: fine)').matches) this.input()?.nativeElement.focus();
    else el.focus({ preventScroll: true });
  }

  /** Corre la animación de cierre y después cierra; el timeout cubre navegadores sin animationend. */
  protected dismiss(): void {
    const el = this.dialog().nativeElement;
    if (!el.open || el.classList.contains('closing') || el.classList.contains('sheet-away')) return;
    el.classList.add('closing');
    const finish = () => {
      clearTimeout(fallback);
      el.removeEventListener('animationend', onEnd);
      el.classList.remove('closing');
      el.close();
    };
    const onEnd = (event: AnimationEvent) => {
      if (event.target === el && /as-out|sheet-out/.test(event.animationName)) finish();
    };
    const fallback = setTimeout(finish, 320);
    el.addEventListener('animationend', onEnd);
  }

  /** The sheet was thrown down: the backdrop fades while it slides out, then the dialog closes. */
  private awayFromDrag(ms: number): void {
    const el = this.dialog().nativeElement;
    el.classList.add('sheet-away');
    this.awayTimer = setTimeout(() => el.close(), ms);
  }

  protected onClosed(): void {
    const el = this.dialog().nativeElement;
    el.classList.remove('sheet-away');
    resetSheet(el);
    this.open.set(false);
    this.howOpen.set(false);
    document.body.style.overflow = '';
    if (!this.busy()) this.chatState.set('idle');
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

  protected setMode(mode: AssistantMode): void {
    if (this.mode() === mode) return;
    this.mode.set(mode);
    const field = this.input()?.nativeElement;
    if (field) requestAnimationFrame(() => field.focus());
  }

  protected ask(question: string): void {
    const mode = this.mode();
    const text = question.trim().slice(0, this.maxChars());
    if (!text || this.busy()) return;
    if (mode === 'fit' && text.length < MIN_POSTING_CHARS) return;
    this.draft.set('');
    // El binding [value] puede no haberse actualizado si se envía antes de un ciclo de render.
    const field = this.input()?.nativeElement;
    if (field) field.value = '';
    this.stickToBottom = true;
    this.messages.update((list) => [
      ...list,
      this.makeMessage('user', text, 'done', mode),
      this.makeMessage('assistant', '', 'streaming', mode),
    ]);
    // Después de un análisis, lo natural es repreguntar: el modo vuelve a la charla.
    if (mode === 'fit') this.mode.set('chat');
    this.input()?.nativeElement.focus();
    void this.run(mode);
  }

  protected retry(): void {
    if (this.busy()) return;
    const mode = this.last()?.mode ?? 'chat';
    this.messages.update((list) => {
      const copy = [...list];
      copy[copy.length - 1] = this.makeMessage('assistant', '', 'streaming', mode);
      return copy;
    });
    void this.run(mode);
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


  private async run(mode: AssistantMode): Promise<void> {
    this.controller?.abort();
    const controller = new AbortController();
    this.controller = controller;
    this.chatState.set('thinking');
    const started = performance.now();
    this.revealing = undefined;

    // El análisis de puesto solo necesita la descripción; la charla lleva el historial.
    const done = this.messages().filter((m) => m.status === 'done' && m.text);
    const history: ChatTurn[] = (mode === 'fit' ? done.slice(-1) : done.slice(-HISTORY)).map((m) => ({
      role: m.role,
      content: m.text,
    }));

    try {
      for await (const event of streamAnswer(history, this.L.lang(), mode, controller.signal)) {
        const receivedAt = performance.now();
        if (this.revealing) await this.revealing;
        if (event.type === 'step') {
          const { type: _type, ...step } = event;
          const steps = [...this.last().steps];
          const index = steps.findIndex((s) => s.id === step.id);
          if (index >= 0) steps[index] = step;
          else steps.push(step);
          this.patchLast({ steps });
        } else if (event.type === 'meta') {
          if (event.mode !== this.last().mode) this.patchLast({ mode: event.mode });
        } else if (event.type === 'fit') {
          this.patchLast({ fit: event.report, mode: 'fit' });
        } else if (event.type === 'citations') {
          this.patchLast({ citations: event.items });
        } else if (event.type === 'delta') {
          if (this.chatState() !== 'talking') this.chatState.set('talking');
          // Sin bloquear el stream: el tiempo medido es el del servidor, no el de la animación.
          this.revealing = this.reveal(this.last().text + event.text, controller.signal);
        } else if (event.type === 'error') {
          this.patchLast({ status: 'error', error: event.code === 'quota_exceeded' ? 'quota_exceeded' : 'unavailable' });
          return;
        } else if (event.type === 'done') {
          this.patchLast({ cached: !!event.cached, elapsed: Math.round(receivedAt - started) });
          break;
        }
      }
      if (this.revealing) await this.revealing;
      const ok = !!this.last().text;
      this.patchLast({ status: ok ? 'done' : 'error', error: ok ? undefined : 'unavailable' });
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
      if (this.controller === controller) this.settleSignal(controller.signal.aborted);
    }
  }

  /** When a reply ends: a check, an X on error, or back to rest if it was stopped. */
  private settleSignal(aborted: boolean): void {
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

  /**
   * La respuesta llega completa (se verifica antes de mostrarla); acá se escribe en
   * unos pocos cuadros para que se lea como texto que aparece, no como un bloque que salta.
   */
  private async reveal(full: string, signal: AbortSignal): Promise<void> {
    const from = this.last().text.length;
    const tokens = full.slice(from).split(/(\s+)/);
    const instant = tokens.length < 30 || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!instant) {
      const frames = Math.min(28, Math.ceil(tokens.length / 4));
      const per = Math.ceil(tokens.length / frames);
      for (let i = per; i < tokens.length && !signal.aborted; i += per) {
        let text = full.slice(0, from) + tokens.slice(0, i).join('');
        // Cierra una negrita a medio escribir para que no se vean los asteriscos.
        if ((text.match(/\*\*/g)?.length ?? 0) % 2) text += '**';
        this.patchLast({ text, blocks: toBlocks(text) });
        // requestAnimationFrame se pausa en pestañas en segundo plano: el timeout lo cubre.
        await new Promise((resolve) => {
          requestAnimationFrame(resolve);
          setTimeout(resolve, 50);
        });
      }
    }
    this.patchLast({ text: full, blocks: toBlocks(full) });
  }

  private makeMessage(role: Message['role'], text: string, status: Message['status'], mode: AssistantMode = 'chat'): Message {
    return {
      id: this.nextId++,
      role,
      mode,
      text,
      blocks: role === 'assistant' ? toBlocks(text) : [],
      steps: [],
      citations: [],
      status,
    };
  }
}
