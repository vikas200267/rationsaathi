import { languages } from '../../shared/domain.ts';
import type { Language } from '../../shared/domain.ts';
import { copy } from '../conversation/copy.ts';
import type { Call } from '../conversation/machine.ts';
import { speechCopy } from '../conversation/speech-copy.ts';
import type { AudioStatus } from '../hooks/useCall.ts';
import { Icon } from './Icon.tsx';

type Props = {
  call: Call;
  status: string;
  audio: AudioStatus;
  muted: boolean;
  captions: boolean;
  replyMode: 'guided' | 'typed' | null;
  mic: () => void;
  mute: () => void;
  repeat: () => void;
  end: () => void;
  toggleCaptions: () => void;
  pickLanguage: (language: Language) => void;
};

const signal = <div className="signal" aria-hidden="true"><span /><span /><span /><span /><span /><span /></div>;

export function CallConsole(props: Props) {
  const { call, status, audio, muted, captions, replyMode } = props;
  const language = languages[call.language].locale;
  const newCall = call.phase === 'idle' || call.phase === 'ended';
  const processing = Boolean(call.effect);
  const actions = [
    { id: 'repeat', icon: 'replay', text: 'Repeat', label: 'Repeat prompt', action: props.repeat, disabled: newCall || processing },
    { id: 'mute', icon: muted ? 'mic_off' : 'mic', text: 'Mute', label: 'Mute microphone', action: props.mute, disabled: newCall || Boolean(replyMode), checked: muted },
    { id: 'subtitles', icon: 'subtitles', text: 'Subtitles', label: 'Show subtitles', action: props.toggleCaptions, checked: captions },
    { id: 'end', icon: 'phone_disabled', text: 'End call', label: 'End call', action: props.end, disabled: newCall || call.phase === 'saving' },
  ];
  const micLabel = processing ? status : newCall ? (call.phase === 'ended' ? 'Start another call' : 'Start voice call')
    : audio === 'opening' ? 'Cancel microphone'
    : audio === 'listening' ? 'Finish speaking'
    : call.paused || call.failures >= 3 ? 'Resume voice call'
    : replyMode ? 'Speak instead'
    : audio === 'speaking' ? 'Skip prompt and speak' : 'Speak now';
  const alwaysShowStatus = processing || ['speaking', 'listening', 'opening'].includes(audio);
  const helper = alwaysShowStatus ? null
    : replyMode === 'guided' ? null
    : replyMode === 'typed' ? { text: 'Microphone off', lang: 'en' }
    : muted ? { text: copy[call.language].micMuted, lang: language }
    : call.paused || call.failures >= 3 ? { text: speechCopy[call.language].wait, lang: language }
    : newCall ? { text: 'Use your browser’s microphone', lang: 'en' } : null;

  return (
    <section className="call-card" aria-labelledby="call-title" data-audio={audio} data-phase={call.phase}>
      <div className="call-top">
        <h2 className="call-type" id="call-title"><Icon name="headset_mic" />Voice call</h2>
        <span className="status-pill" lang={language} role="status">
          <span className="status-dot" aria-hidden="true" />{status}
        </span>
      </div>
      <div className="call-center">
        <div className="audio-display">
          {signal}
          <div className="mic-ring">
            <button type="button" className="mic-primary" onClick={props.mic} disabled={processing}
              aria-label={micLabel} aria-describedby={helper ? 'mic-hint' : undefined}>
              <Icon name={processing || audio === 'listening' ? 'graphic_eq' : 'mic'} />
            </button>
          </div>
          {signal}
        </div>
        <p className="mic-label" aria-hidden="true" lang={processing ? language : 'en'}>{micLabel}</p>
        {helper && <p className="call-help" id="mic-hint" lang={helper.lang}>{helper.text}</p>}
      </div>
      <div className="call-actions" role="group" aria-label="In-call actions">
        {actions.map(action => (
          <button key={action.id} type="button" onClick={action.action} aria-label={action.label}
            aria-pressed={action.checked} disabled={action.disabled}>
            <span className={'action-icon' + (action.id === 'end' ? ' end-action' : '')}><Icon name={action.icon} /></span>
            <span>{action.text}</span>
          </button>
        ))}
      </div>
      <div className="call-bottom">
        <span className="call-languages-label" id="call-language"><Icon name="language" />Choose a language</span>
        <div className="call-languages" role="group" aria-labelledby="call-language">
          {(Object.keys(languages) as Language[]).map(language =>
            <button key={language} type="button" lang={languages[language].locale}
              aria-pressed={call.language === language} disabled={processing} onClick={() => props.pickLanguage(language)}>
              {languages[language].name}
            </button>)}
        </div>
      </div>
    </section>
  );
}
