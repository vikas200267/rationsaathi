import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { languages } from '../../shared/domain.ts';
import { copy } from '../conversation/copy.ts';
import { promptText, summary } from '../conversation/machine.ts';
import type { Call } from '../conversation/machine.ts';
import { localizeLocation } from '../conversation/parse.ts';
import { Icon } from './Icon.tsx';

const initialSteps = ['language', 'incident', 'confirmIncident', 'editIncident'];
const locationSteps = ['state', 'district', 'card', 'lookup', 'lookupError'];
const steps = ['Describe', 'Locate', 'Review'];

export function Transcript({ call, captions, children }: { call: Call; captions: boolean; children: ReactNode }) {
  const lang = languages[call.language].locale;
  return (
    <section className="panel subtitle-panel" aria-labelledby="subtitles-title">
      <div className="panel-heading">
        <span className="panel-icon"><Icon name="subtitles" /></span>
        <h2 id="subtitles-title">Live subtitles</h2>
        <span className="panel-tag" data-enabled={captions}>{captions ? 'On' : 'Off'}</span>
      </div>
      {captions ? <div className="caption-content" lang={lang}>
        {call.heard && <div className="heard">
          <span lang="en">{call.inputSource === 'sample' ? 'Sample reply' : call.inputSource === 'voice' ? 'You said' : 'Your reply'}</span>
          <p>{call.heard}</p>
        </div>}
        <p className="assistant-caption" aria-live="polite">
          {call.phase === 'idle' ? 'Start a call or follow the guided demo.' : promptText(call)}
        </p>
      </div> : <p className="captions-off">Turn on subtitles to see this conversation.</p>}
      {children}
    </section>
  );
}

export function CasePanel({ call }: { call: Call }) {
  const draft = summary(call);
  const details = draft ?? call.reported;
  const local = copy[call.language];
  const lang = languages[call.language].locale;
  const confirming = ['confirmIncident', 'prepare', 'review'].includes(call.phase);
  const activeStep = ['saved', 'ended'].includes(call.phase) && call.complaint ? 3
    : !draft || initialSteps.includes(call.phase) || call.revision?.from === 'confirmIncident' ? 0
    : locationSteps.includes(call.phase) ? 1 : 2;
  const location = localizeLocation([draft?.district, draft?.state].filter(Boolean).join(', '), call.language);
  const measures = details && [
    { label: 'Received', value: details.receivedKg },
    { label: 'Expected by you', value: details.claimedKg },
    ...(draft?.demoKg !== undefined ? [{ label: 'Demo shortage', value: draft.gap, emphasis: true }] : []),
  ];
  return (
    <section className="panel summary-panel" aria-labelledby="summary-title">
        <div className="panel-heading">
          <span className="panel-icon"><Icon name="receipt_long" /></span>
          <h2 id="summary-title">Complaint summary</h2>
          {confirming && <span className="panel-tag" lang={lang}>{local.confirmLabel}</span>}
        </div>
        <ol className="steps" aria-label="Complaint progress">
          {steps.map((step, index) => <li key={step} data-step={index < activeStep ? 'complete' : index === activeStep ? 'current' : 'pending'}
            aria-current={index === activeStep ? 'step' : undefined}>
            <span className="step-marker" aria-hidden="true">{index < activeStep && <Icon name="check" />}</span>{step}
          </li>)}
        </ol>
        {measures ? <>
          <dl className="draft-metrics">
            {measures.map(metric => <div key={metric.label} className="metric" data-emphasis={'emphasis' in metric}>
              <dt>{metric.label}</dt>
              <dd>{metric.value === undefined ? <span className="pending-value">Pending</span> :
                <>{metric.value}{' '}<span className="unit">kg</span></>}</dd>
            </div>)}
          </dl>
          <dl className="draft-table">
            {draft && <div><dt>Complaint type</dt><dd>Shortage</dd></div>}
            {details?.commodity && <div><dt>Grain</dt><dd lang={lang}>{local[details.commodity]}</dd></div>}
            {location && <div><dt>Shop location</dt><dd lang={lang}>{location}</dd></div>}
            {draft?.card && <div><dt>Card category</dt><dd>{draft.card}</dd></div>}
            {draft?.demoKg !== undefined && <div><dt>Fictional demo record</dt><dd>{draft.demoKg} kg</dd></div>}
          </dl>
        </> : <p className="empty-summary">Your grain, quantities, and shop details will appear here as you answer.</p>}
        {call.complaint && <div className="reference-box">
          <Icon name="check_circle" /><div><p>Demo complaint saved</p><strong>{call.complaint.reference}</strong>
          <small>No official government submission has taken place.</small></div>
        </div>}
    </section>
  );
}

export function TypedReply({ submit, disabled }: { submit: (text: string) => void; disabled: boolean }) {
  const [reply, setReply] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reply.trim()) return;
    submit(reply);
    setReply('');
  }
  return <form className="typed-form reply-block" onSubmit={send} aria-label="Typed reply">
    <label htmlFor="typed-reply">Type or dictate a reply</label>
    <div>
      <input ref={input} id="typed-reply" aria-describedby="typed-reply-help" autoComplete="off" maxLength={240}
        placeholder="Enter what you would say…" value={reply}
        disabled={disabled} onChange={event => setReply(event.target.value)} />
      <button type="submit" disabled={disabled || !reply.trim()} aria-label="Send typed reply">
        <Icon name="arrow_forward" />
      </button>
    </div>
    <p id="typed-reply-help" className="microphone-note">You can use your device’s dictation here, including Wispr Flow if installed. Check the text before sending it.</p>
  </form>;
}
