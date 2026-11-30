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
  mic: () => void;
  mute: () => void;
  repeat: () => void;
  end: () => void;
  toggleCaptions: () => void;
  pickLanguage: (language: Language) => void;
};

const waveform = [17, 31, 48, 67, 38, 83, 57, 71, 41, 58, 31, 19];

export function CallConsole(props: Props) {
  const { call, status, audio, muted, captions } = props;
  const newCall = call.phase === 'idle' || call.phase === 'ended';
  const processing = Boolean(call.effect);
  const actions = [
    { icon: 'replay', text: 'Repeat', label: 'Repeat prompt', action: props.repeat, disabled: newCall || processing },
    { icon: muted ? 'mic_off' : 'mic', text: muted ? 'Unmute' : 'Mute', label: muted ? 'Unmute microphone' : 'Mute microphone', action: props.mute, disabled: newCall, checked: muted },
    { icon: 'subtitles', text: 'Subtitles', label: 'Show subtitles', action: props.toggleCaptions, checked: captions },
    { icon: 'phone_disabled', text: 'End call', label: 'End call', action: props.end, disabled: newCall || call.phase === 'saving' },
  ];
  const micLabel = newCall ? 'Start voice call'
    : audio === 'opening' ? 'Cancel microphone'
    : audio === 'listening' ? 'Finish speaking'
    : call.paused || call.failures >= 3 ? 'Resume voice call'
    : audio === 'speaking' ? 'Skip prompt and speak' : 'Speak now';
  const help = processing ? status
    : audio === 'speaking' ? copy[call.language].speakingLabel
    : audio === 'listening' ? copy[call.language].listeningLabel
    : audio === 'opening' ? speechCopy[call.language].starting
    : muted ? copy[call.language].micMuted
    : call.paused || call.failures >= 3 ? speechCopy[call.language].wait
    : newCall ? (call.phase === 'ended' ? 'Start another call' : 'Tap the microphone to begin')
    : copy[call.language].yourTurnLabel;

  return (
    <section className="call-card" aria-label="Call controls" data-audio={audio}>
      <div className="call-top">
        <span className="call-type"><Icon name="headset_mic" />Voice assistant</span>
        <span className="status-pill" lang={languages[call.language].locale} role="status">
          <span className="status-dot" />{status}
        </span>
      </div>
      <div className="audio-display">
        <div className="orbit orbit-wide" aria-hidden="true" />
        <div className="orbit orbit-near" aria-hidden="true" />
        <div className="voice-orb" aria-hidden="true">
          <div className="waveform">
            {waveform.map((size, i) => <i key={i} style={{ height: size + '%', animationDelay: (i * 53) + 'ms' }} />)}
          </div>
        </div>
      </div>
      <h2 className="call-name">RationSaathi</h2>
      <p className="call-help">{help}</p>
      <button type="button" className="mic-primary" onClick={props.mic} disabled={processing} aria-label={micLabel} title={micLabel}>
        <Icon name={audio === 'listening' ? 'graphic_eq' : 'mic'} />
      </button>
      <div className="call-actions">
        {actions.map(action => (
          <button key={action.label} type="button" onClick={action.action} aria-label={action.label}
            aria-pressed={action.checked} disabled={action.disabled}>
            <span className={'action-icon' + (action.text === 'End call' ? ' end-action' : '')}><Icon name={action.icon} /></span>
            <span>{action.text}</span>
          </button>
        ))}
      </div>
      <div className="call-bottom">
        <span className="call-languages-label"><Icon name="language" />Language</span>
        <div className="call-languages" role="group" aria-label="Conversation language">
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
