import { useState } from 'react';
import type { FormEvent } from 'react';
import { languages } from '../../shared/domain.ts';
import { copy } from '../conversation/copy.ts';
import { promptText, summary } from '../conversation/machine.ts';
import type { Call } from '../conversation/machine.ts';
import { Icon } from './Icon.tsx';

const initialSteps = ['language', 'incident', 'confirmIncident', 'editIncident'];
const locationSteps = ['state', 'district', 'card', 'lookup', 'lookupError'];
const steps = ['Describe', 'Locate', 'Review'];

export function CasePanel({ call, captions }: { call: Call; captions: boolean }) {
  const draft = summary(call);
  const local = copy[call.language];
  const lang = languages[call.language].locale;
  const confirming = ['confirmIncident', 'prepare', 'review'].includes(call.phase);
  const activeStep = ['saved', 'ended'].includes(call.phase) && call.complaint ? 3
    : call.phase === 'idle' || initialSteps.includes(call.phase) ? 0
    : locationSteps.includes(call.phase) ? 1 : 2;
  const location = [draft?.district, draft?.state].filter(Boolean).join(', ');
  const amount = (value?: number) => value === undefined ? '—' : value + ' kg';
  return (
    <>
      <section className="panel subtitle-panel" aria-labelledby="subtitles-title">
        <div className="panel-heading">
          <span className="panel-icon"><Icon name="subtitles" /></span>
          <h2 id="subtitles-title">Live subtitles</h2>
          <span className="panel-tag">{captions ? 'On' : 'Off'}</span>
        </div>
        {captions ? <div className="caption-content" lang={lang}>
          {call.heard && <p className="heard">
            <strong>{call.inputSource === 'sample' ? 'Sample reply' : call.inputSource === 'voice' ? 'You said' : 'You typed'}</strong> {call.heard}
          </p>}
          <p className="assistant-caption" aria-live="polite">
            {call.phase === 'idle' ? 'Start the call to choose your language.' : promptText(call)}
          </p>
        </div> : <p className="captions-off">Turn on subtitles to see the conversation.</p>}
      </section>

      <section className="panel summary-panel" aria-labelledby="summary-title">
        <div className="panel-heading">
          <span className="panel-icon"><Icon name="receipt_long" /></span>
          <h2 id="summary-title">Complaint summary</h2>
          {confirming && <span className="panel-tag" lang={lang}>{local.confirmLabel}</span>}
        </div>
        <ol className="steps" aria-label="Complaint progress">
          {steps.map((step, index) => <li key={step} data-step={index < activeStep ? 'complete' : index === activeStep ? 'current' : 'pending'}
            aria-current={index === activeStep ? 'step' : undefined}>
            {index < activeStep && <Icon name="check" />}{step}
          </li>)}
        </ol>
        {!draft ? <p className="empty-summary">Your ration details will appear here as you speak.</p> :
          <dl className="draft-table">
            <div><dt>Complaint type</dt><dd>Shortage</dd></div>
            <div><dt>Grain</dt><dd lang={lang}>{local[draft.commodity]}</dd></div>
            <div><dt>Received</dt><dd>{amount(draft.receivedKg)}</dd></div>
            <div><dt>Expected by caller</dt><dd>{amount(draft.claimedKg)}</dd></div>
            <div><dt>Shop location</dt><dd>{location || '—'}</dd></div>
            <div><dt>Card category</dt><dd>{draft.card ?? '—'}</dd></div>
            {draft.demoKg !== undefined && <>
              <div><dt>Fictional demo record</dt><dd>{amount(draft.demoKg)}</dd></div>
              <div className="gap-row"><dt>Demo shortage</dt><dd>{amount(draft.gap)}</dd></div>
            </>}
          </dl>}
        {call.complaint && <div className="reference-box">
          <Icon name="check_circle" /><div><p>Demo complaint saved</p><strong>{call.complaint.reference}</strong>
          <small>No official government submission has taken place.</small></div>
        </div>}
      </section>
    </>
  );
}

export function TypedReply({ submit, disabled }: { submit: (text: string) => void; disabled: boolean }) {
  const [reply, setReply] = useState('');
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reply.trim()) return;
    submit(reply);
    setReply('');
  }
  return <form className="typed-form" onSubmit={send} aria-label="Typed reply">
    <label htmlFor="typed-reply">Type or dictate a reply</label>
    <div>
      <input id="typed-reply" aria-describedby="typed-reply-help" autoComplete="off" maxLength={240}
        placeholder="Enter what you would say…" value={reply}
        disabled={disabled} onChange={event => setReply(event.target.value)} />
      <button type="submit" disabled={disabled || !reply.trim()} aria-label="Send typed reply">
        <Icon name="arrow_forward" />
      </button>
    </div>
    <p id="typed-reply-help" className="microphone-note">You can use your device’s dictation here, including Wispr Flow if installed. Check the text before sending it.</p>
  </form>;
}
