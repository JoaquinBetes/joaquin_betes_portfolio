import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { LanguageService } from '../services/language.service';
import { AssistantErrorCode, AssistantMode, Citation, FitReport, StepEvent } from './assistant-api';
import { Block } from './rich-text';

export type Step = Omit<StepEvent, 'type'>;

export interface Message {
  id: number;
  role: 'user' | 'assistant';
  mode: AssistantMode;
  text: string;
  blocks: Block[];
  /** Pasos del agente, en el orden en que empezaron. */
  steps: Step[];
  citations: Citation[];
  fit?: FitReport;
  cached?: boolean;
  /** Duración total del pedido, en ms. */
  elapsed?: number;
  status: 'streaming' | 'done' | 'error';
  error?: AssistantErrorCode;
}

/**
 * Un mensaje de la conversación. Las respuestas muestran la traza del agente
 * (en vivo y después plegada), el texto con citas [n], el análisis de puesto
 * cuando lo hay y la lista de fuentes.
 */
@Component({
  selector: 'app-assistant-message',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  template: `
    @let m = message();
    <article class="msg" [class.msg--user]="m.role === 'user'" [class.msg--fit]="!!m.fit">
      <p class="label msg-who">
        @if (m.role === 'user') {
          {{ m.mode === 'fit' ? L.t('assistant.posting') : L.t('assistant.you') }}
        } @else {
          {{ L.t('assistant.bot') }}
        }
      </p>
      <div class="msg-body">
        @if (m.role === 'user') {
          <p [class.posting]="m.mode === 'fit'">{{ m.text }}</p>
        } @else {
          @if (m.steps.length) {
            <details class="trace" [open]="m.status === 'streaming'">
              <summary class="trace-summary mono">
                @if (m.status === 'streaming') {
                  <span class="trace-live" aria-hidden="true"></span>{{ L.t('assistant.trace.live') }}
                } @else {
                  {{ traceSummary(m) }}
                }
              </summary>
              <ol class="trace-list mono">
                @for (s of m.steps; track s.id) {
                  <li class="trace-step" [class.is-running]="s.status === 'start'">
                    <span class="trace-mark" aria-hidden="true"></span>
                    <span class="trace-name">{{ stepLabel(s) }}{{ s.status === 'start' ? '…' : '' }}</span>
                    @if (s.ms !== undefined) {
                      <span class="trace-ms">{{ seconds(s.ms) }}</span>
                    }
                  </li>
                }
                @if (composing(m)) {
                  <li class="trace-step is-running">
                    <span class="trace-mark" aria-hidden="true"></span>
                    <span class="trace-name">{{ L.t('assistant.step.compose') }}</span>
                  </li>
                }
              </ol>
            </details>
          } @else if (!m.text && m.status === 'streaming') {
            <p class="typing mono">{{ L.t('assistant.thinking') }}</p>
          }
          @for (b of m.blocks; track $index) {
            @if (b.kind === 'p') {
              <p><ng-container *ngTemplateOutlet="inlineTpl; context: { $implicit: b.inlines, m: m }" /></p>
            } @else {
              <ul class="pixel-list">
                @for (item of b.items; track $index) {
                  <li><ng-container *ngTemplateOutlet="inlineTpl; context: { $implicit: item, m: m }" /></li>
                }
              </ul>
            }
          }
          @if (m.fit; as fit) {
            <section class="fit" [attr.aria-label]="L.t('assistant.fit.title')">
              <div class="fit-head">
                <p class="label fit-role">{{ L.t('assistant.fit.role') }} · {{ fit.role }}</p>
                <p class="fit-tally mono">
                  <span class="fit-bar" aria-hidden="true">
                    @for (r of fit.rows; track $index) {
                      <i [attr.data-v]="r.verdict"></i>
                    }
                  </span>
                  {{ tally(fit) }}
                </p>
              </div>
              <ul class="fit-rows">
                @for (r of fit.rows; track $index) {
                  <li class="fit-row">
                    <div class="fit-req">
                      <span class="verdict label" [attr.data-v]="r.verdict">{{ L.t('assistant.fit.' + r.verdict) }}</span>
                      <span class="fit-req-text">{{ r.requirement }}</span>
                      <span class="fit-prio label">{{ L.t('assistant.fit.' + r.priority) }}</span>
                    </div>
                    <p class="fit-evidence">
                      {{ r.evidence }}@for (n of r.citations.slice(0, 3); track n) {<sup class="cite" [attr.title]="citeTitle(m, n)">{{ n }}</sup>}
                    </p>
                  </li>
                }
              </ul>
              @if (fit.strengths.length || fit.gaps.length) {
                <div class="fit-lists">
                  @if (fit.strengths.length) {
                    <div>
                      <p class="label">{{ L.t('assistant.fit.strengths') }}</p>
                      <ul class="pixel-list">
                        @for (s of fit.strengths; track $index) {
                          <li>{{ s }}</li>
                        }
                      </ul>
                    </div>
                  }
                  @if (fit.gaps.length) {
                    <div>
                      <p class="label">{{ L.t('assistant.fit.gaps') }}</p>
                      <ul class="pixel-list fit-gaps">
                        @for (g of fit.gaps; track $index) {
                          <li>{{ g }}</li>
                        }
                      </ul>
                    </div>
                  }
                </div>
              }
            </section>
          }
          @if (m.status === 'error') {
            <p class="msg-error">
              <i class="bi bi-exclamation-square" aria-hidden="true"></i>
              {{ L.t('assistant.error.' + m.error) }}
            </p>
            @if (last() && (m.error === 'network' || m.error === 'unavailable')) {
              <button type="button" class="btn btn--sm btn--paper retry" (click)="retry.emit()">
                {{ L.t('assistant.retry') }}
              </button>
            }
          }
          @if (m.status === 'done' && m.citations.length) {
            <div class="cites">
              <p class="label">{{ L.t('assistant.sources') }}</p>
              <ol class="cites-list mono">
                @for (c of m.citations; track c.n) {
                  <li>
                    <span class="cite-n">{{ c.n }}</span>
                    @if (c.kind === 'github') {
                      <a class="link-draw" [href]="c.source" target="_blank" rel="noopener">{{ c.title }}</a>
                    } @else {
                      <span>{{ c.title }}</span>
                    }
                  </li>
                }
              </ol>
            </div>
          }
        }
      </div>
    </article>

    <!-- En una sola línea a propósito: los saltos entre bloques agregarían espacios antes de la puntuación. -->
    <ng-template #inlineTpl let-inlines let-m="m">@for (i of inlines; track $index) {@switch (i.kind) {@case ('bold') {<strong>{{ i.value }}</strong>}@case ('link') {<a class="link-draw" [href]="i.href" target="_blank" rel="noopener">{{ i.value }}</a>}@case ('cite') {<sup class="cite" [attr.title]="citeTitle(m, i.n)">{{ i.n }}</sup>}@default {<ng-container>{{ i.value }}</ng-container>}}}</ng-template>
  `,
  styles: [
    `
      :host {
        display: contents;
      }

      .msg {
        max-width: min(100%, 62ch);
        border: 1.5px solid var(--ink);
        background: var(--paper);
        animation: msg-in 240ms var(--ease-out) backwards;
      }
      @keyframes msg-in {
        from {
          opacity: 0;
          transform: translateY(6px);
        }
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
      .msg--fit {
        max-width: min(100%, 80ch);
      }
      /* A pasted job description stays readable without taking over the log */
      .posting {
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 5;
        overflow: hidden;
        white-space: pre-line;
        color: var(--ink-soft);
      }

      /* Agent trace: the live step reads as the bubble's status line; once answered it folds into a summary */
      .trace {
        font-size: 0.6875rem;
        line-height: 1.5;
        color: var(--ink-soft);
      }
      .trace-summary {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        width: fit-content;
        min-height: 24px;
        cursor: pointer;
        list-style: none;
        letter-spacing: 0.02em;
      }
      .trace-summary::-webkit-details-marker {
        display: none;
      }
      .trace-summary::after {
        content: '+';
        color: var(--ink);
      }
      .trace[open] > .trace-summary::after {
        content: '−';
      }
      .trace-live {
        flex: none;
        width: 6px;
        height: 6px;
        background: var(--green);
        animation: step-blink 900ms steps(2, jump-none) infinite;
      }
      .trace-list {
        list-style: none;
        display: grid;
        gap: 0.2rem;
        margin-top: 0.4rem;
        padding: 0.5rem 0.65rem;
        border-left: 2px solid var(--ink);
        background: var(--cream);
      }
      .trace-step {
        display: grid;
        grid-template-columns: 6px minmax(0, 1fr) auto;
        align-items: center;
        gap: 0.55rem;
        color: var(--ink);
      }
      .trace-mark {
        width: 6px;
        height: 6px;
        background: var(--green);
        outline: 1px solid var(--ink);
      }
      .trace-step.is-running .trace-mark {
        background: var(--paper);
        animation: step-blink 900ms steps(2, jump-none) infinite;
      }
      .trace-name {
        overflow-wrap: anywhere;
      }
      .trace-ms {
        color: var(--ink-soft);
        font-variant-numeric: tabular-nums;
      }
      @keyframes step-blink {
        50% {
          background: var(--lime);
        }
      }

      /* Citations: a small numbered square after the claim, the list under the answer */
      /* Plain inline box (not inline-block), so a citation never wraps away from its word */
      .cite {
        display: inline;
        margin-left: 0.15rem;
        padding: 0.05rem 0.3rem;
        vertical-align: 0.35em;
        font-family: var(--f-mono);
        font-size: 0.625rem;
        line-height: 1;
        color: var(--ink);
        background: var(--cream);
        border: 1px solid var(--ink);
        cursor: help;
      }
      .cite + .cite {
        margin-left: 0.1rem;
      }
      .cites {
        display: grid;
        gap: 0.35rem;
        margin-top: 0.15rem;
        padding-top: 0.6rem;
        border-top: 1px solid var(--rule);
      }
      .cites-list {
        list-style: none;
        display: grid;
        gap: 0.25rem;
        font-size: 0.6875rem;
        line-height: 1.45;
        color: var(--ink-soft);
      }
      .cites-list li {
        display: flex;
        gap: 0.5rem;
        align-items: baseline;
      }
      .cite-n {
        flex: none;
        display: inline-grid;
        place-items: center;
        min-width: 1.15rem;
        height: 1.05rem;
        font-size: 0.625rem;
        color: var(--ink);
        border: 1px solid var(--ink);
      }

      /* Job fit: a pixel tally, then one row per requirement */
      .fit {
        display: grid;
        gap: 0.75rem;
      }
      .fit-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem 1rem;
        padding-bottom: 0.6rem;
        border-bottom: 1px solid var(--ink);
      }
      .fit-role {
        color: var(--ink);
      }
      .fit-tally {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        font-size: 0.6875rem;
        color: var(--ink-soft);
      }
      .fit-bar {
        display: flex;
        gap: 2px;
      }
      .fit-bar i {
        width: 8px;
        height: 8px;
        outline: 1px solid var(--ink);
      }
      [data-v='meets'] {
        --v: var(--green);
      }
      [data-v='partial'] {
        --v: var(--cream);
      }
      [data-v='gap'] {
        --v: var(--paper);
      }
      .fit-bar i {
        background: var(--v);
      }
      .fit-rows {
        list-style: none;
        display: grid;
        border: 1.5px solid var(--ink);
      }
      .fit-row {
        display: grid;
        gap: 0.3rem;
        padding: 0.6rem 0.75rem;
      }
      .fit-row + .fit-row {
        border-top: 1px solid var(--ink);
      }
      .fit-req {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 0.35rem 0.6rem;
      }
      .fit-req-text {
        flex: 1 1 14rem;
        font-weight: 600;
      }
      .verdict {
        flex: none;
        min-width: 5.5rem;
        padding: 0.1rem 0.4rem;
        text-align: center;
        color: var(--ink);
        background: var(--v);
        border: 1px solid var(--ink);
      }
      .verdict[data-v='gap'] {
        background-image: repeating-linear-gradient(135deg, transparent 0 4px, var(--rule) 4px 5px);
      }
      .fit-prio {
        flex: none;
        color: var(--ink-soft);
      }
      .fit-evidence {
        color: var(--ink-soft);
      }
      .fit-lists {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
        gap: 0.75rem 1.25rem;
      }
      .fit-lists .label {
        margin-bottom: 0.4rem;
      }
      .fit-gaps li::before {
        background: var(--paper);
        outline: 1px solid var(--ink);
      }
      /* While it searches, the bubble only says so; the composer's signal is the one moving part */
      .typing {
        font-size: 0.75rem;
        color: var(--ink-soft);
      }
      @media (prefers-reduced-motion: reduce) {
        .msg,
        .trace-live,
        .trace-mark {
          animation: none !important;
        }
      }
    `,
  ],
})
export class AssistantMessageComponent {
  protected readonly L = inject(LanguageService);
  readonly message = input.required<Message>();
  /** El último mensaje ofrece reintentar si falló. */
  readonly last = input(false);
  readonly retry = output<void>();

  /* Traza del agente ------------------------------------------------ */

  protected stepLabel(step: Step): string {
    const base = this.L.t(`assistant.step.${step.tool}`);
    if (!step.arg) return base;
    return step.tool === 'gather_evidence' ? `${base} (${step.arg})` : `${base} · ${step.arg}`;
  }

  /** Entre pasos, sin ninguno en curso y sin texto todavía: el modelo está decidiendo o redactando. */
  protected composing(m: Message): boolean {
    return m.status === 'streaming' && !m.text && !m.steps.some((s) => s.status === 'start');
  }

  protected traceSummary(m: Message): string {
    const parts = [`${m.steps.length} ${this.L.t(m.steps.length === 1 ? 'assistant.trace.step' : 'assistant.trace.steps')}`];
    if (m.elapsed !== undefined) parts.push(this.seconds(m.elapsed));
    if (m.cached) parts.push(this.L.t('assistant.trace.cached'));
    return parts.join(' · ');
  }

  protected seconds(ms: number): string {
    const value = ms < 1000 ? (ms / 1000).toFixed(2) : (ms / 1000).toFixed(1);
    return `${this.L.lang() === 'es' ? value.replace('.', ',') : value} s`;
  }

  protected citeTitle(m: Message, n: number): string {
    return m.citations.find((c) => c.n === n)?.title ?? '';
  }

  protected tally(fit: FitReport): string {
    const count = (v: string) => fit.rows.filter((r) => r.verdict === v).length;
    return (['meets', 'partial', 'gap'] as const)
      .map((v) => `${count(v)} ${this.L.t('assistant.fit.' + v).toLowerCase()}`)
      .join(' · ');
  }
}
