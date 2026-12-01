import { useEffect, useRef } from 'react';
import { districts } from '../../shared/domain.ts';
import type { Call } from '../conversation/machine.ts';
import { Icon } from './Icon.tsx';

type Choice = { label: string; reply: string };

function choices(call: Call): Choice[] {
  switch (call.phase) {
    case 'language': return [{ label: 'Choose English', reply: 'English' }];
    case 'incident':
      if (call.focus === 'commodity') return [{ label: 'Rice', reply: 'rice' }];
      if (call.focus === 'receivedKg') return [{ label: 'Received 3 kg', reply: 'three kilos' }];
      if (call.focus === 'claimedKg') {
        const received = call.reported?.receivedKg ?? 0;
        if (received >= 100) return [{ label: 'Correct the received quantity to 3 kg', reply: 'I received three kilos' }];
        const quantity = Math.min(100, Math.max(5, received + 1));
        return [{ label: 'Expected ' + quantity + ' kg', reply: quantity + ' kg' }];
      }
      return [{ label: 'I got 3 kg of rice and expected 5 kg', reply: 'I got three kilos of rice, but I expected five.' }];
    case 'confirmIncident': return [{ label: 'Confirm what happened', reply: 'yes' }];
    case 'editIncident':
    case 'editReview': return [{ label: 'Correct the received quantity to 2 kg', reply: 'Actually, I received two kilos.' }];
    case 'state': return [{ label: 'Karnataka', reply: 'Karnataka' }];
    case 'district':
      return (call.state ? districts[call.state] : []).map(district => ({ label: district, reply: district }));
    case 'card': return [{ label: 'PHH card', reply: 'PHH' }];
    case 'prepare': return [{ label: 'Prepare the demo complaint', reply: 'prepare complaint' }];
    case 'review': {
      const options = [{ label: 'Confirm and save demo complaint', reply: 'save complaint' }];
      if (call.incident && call.incident.receivedKg !== 2 && call.incident.claimedKg > 2) {
        options.unshift({ label: 'Correct the received quantity to 2 kg', reply: 'Actually, I received two kilos.' });
      }
      return options;
    }
    case 'revise': {
      const field = call.revision?.field;
      if (field === 'district') {
        const state = call.revision?.nextState ?? call.state;
        return (state ? districts[state] : []).map(district => ({ label: district, reply: district }));
      }
      if (field === 'state') return [{ label: 'Karnataka', reply: 'Karnataka' }];
      if (field === 'card') return [{ label: 'PHH card', reply: 'PHH' }];
      if (field === 'commodity') return [{ label: 'Rice', reply: 'rice' }];
      if (field === 'receivedKg') return [{ label: '2 kg', reply: 'two kilos' }];
      if (field === 'claimedKg') return [{ label: '5 kg', reply: 'five kilos' }];
      return [];
    }
    case 'lookupError':
    case 'saveError': return [{ label: 'Retry', reply: 'retry' }];
    case 'saved': return [{ label: 'Repeat reference', reply: 'repeat' }, { label: 'End call', reply: 'end call' }];
    case 'noShortage': return [{ label: 'Correct the received quantity to 2 kg', reply: 'Actually, I received two kilos.' }];
    default: return [];
  }
}

export function GuidedDemo({ call, select }: { call: Call; select: (reply: string) => void }) {
  const next = choices(call);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstOption = useRef<HTMLButtonElement>(null);
  const advanceFocus = useRef(false);
  useEffect(() => heading.current?.focus(), []);
  useEffect(() => {
    if (advanceFocus.current && next.length) {
      firstOption.current?.focus();
      advanceFocus.current = false;
    }
  }, [call.turn, next.length]);

  return (
    <section className="guided-panel reply-block" aria-labelledby="guide-title">
      <div className="panel-heading">
        <h3 ref={heading} tabIndex={-1} id="guide-title">Guided demo</h3>
        <span className="panel-tag">Microphone off</span>
      </div>
      <p>Choose sample replies to try the call. The subtitles label each sample reply.</p>
      {next.length > 0 && <div className="guided-choices">
        {next.map((choice, index) => <button type="button" key={choice.reply} ref={index === 0 ? firstOption : undefined}
          onClick={() => { advanceFocus.current = true; select(choice.reply); }}>
          {choice.label}<Icon name="arrow_forward" />
        </button>)}
      </div>}
    </section>
  );
}
