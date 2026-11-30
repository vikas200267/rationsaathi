import { useState } from 'react';
import { CallConsole } from './components/CallConsole.tsx';
import { CasePanel, TypedReply } from './components/CasePanel.tsx';
import { GuidedDemo } from './components/GuidedDemo.tsx';
import { Icon } from './components/Icon.tsx';
import { copy } from './conversation/copy.ts';
import { speechCopy } from './conversation/speech-copy.ts';
import { useCall } from './hooks/useCall.ts';

export default function App() {
  const [keyboard, setKeyboard] = useState(false);
  const [guided, setGuided] = useState(false);
  const session = useCall();
  const { call, audio, notice } = session;
  const t = copy[call.language];
  const speech = speechCopy[call.language];
  const ready = call.phase === 'idle';
  const ended = call.phase === 'ended';
  const confirmation = ['confirmIncident', 'prepare', 'review'].includes(call.phase);
  const status = ready ? t.readyLabel
    : ended ? t.endedLabel
    : call.phase === 'saving' ? t.savingLabel
    : call.phase === 'lookup' ? t.workingLabel
    : audio === 'speaking' ? t.speakingLabel
    : audio === 'listening' ? t.listeningLabel
    : audio === 'opening' ? speech.starting
    : call.paused || call.failures >= 3 ? speech.pausedLabel
    : call.phase === 'saved' ? t.savedLabel
    : confirmation ? t.confirmLabel
    : t.yourTurnLabel;
  const noticeText = notice ? speech[notice] : call.failures >= 2 ? speech.slow : '';
  const useKeyboard = () => {
    if (ready || ended) {
      session.start(false);
      setKeyboard(true);
      return;
    }
    if (!keyboard) session.useFallback(true);
    setKeyboard(previous => !previous);
  };

  const useGuide = () => {
    if (guided && !ready && !ended) {
      setGuided(false);
      return;
    }
    if (ready || ended) session.start(false);
    session.useFallback();
    setGuided(true);
  };

  return (
    <>
      <header className="site-header">
        <div className="container header-container">
          <a className="brand" href="./" aria-label="RationSaathi home">
            <span className="brand-icon"><Icon name="graphic_eq" /></span>
            <span>Ration<span>Saathi</span></span>
          </a>
          <span className="prototype"><span />Fictional demo</span>
        </div>
      </header>
      <main className="container">
        <div className="intro">
          <h1>Ration complaint desk</h1>
          <p>Speak with RationSaathi to check a ration shortfall and prepare a demo complaint.</p>
        </div>
        <div className="workspace">
          <div className="voice-column">
            <CallConsole call={call} status={status} audio={audio} muted={session.muted} captions={session.captions}
              mic={() => { setGuided(false); session.mic(); }} mute={session.toggleMute} repeat={session.repeatLast} end={session.hangUp}
              toggleCaptions={() => session.setCaptions(!session.captions)} pickLanguage={session.selectLanguage} />
            {noticeText && <p className="voice-notice" role="status"><Icon name="info" />{noticeText}</p>}
            <div className="fallback-bar">
              <button type="button" className="text-action" onClick={useGuide} aria-expanded={guided && !ready && !ended}>
                <Icon name="play_arrow" />{guided && !ready && !ended ? 'Hide guided demo' : 'Try guided demo'}
              </button>
              <button type="button" className="text-action" onClick={useKeyboard} aria-expanded={keyboard && !ready && !ended}>
                <Icon name="keyboard" />{keyboard && !ready && !ended ? 'Hide typed reply' : 'Type replies'}
              </button>
              {!ready && <button type="button" className="text-action fallback-restart" onClick={session.restart}
                disabled={call.phase === 'saving'}><Icon name="refresh" />Restart call</button>}
            </div>
            {guided && !ready && !ended && <GuidedDemo call={call} select={reply => {
              if (reply === 'repeat') session.repeatLast();
              else session.submit(reply, 'sample');
            }} />}
            {keyboard && !ready && !ended && <TypedReply submit={session.submit} disabled={Boolean(call.effect)} />}
            <p className="microphone-note">Speech may use your browser’s service. Keep Aadhaar and ration-card numbers private.</p>
          </div>
          <div className="case-column">
            <CasePanel call={call} captions={session.captions} />
            <aside className="example">
              <Icon name="info" />
              <div><h2>Try a sample call</h2><p>“I got only three kilos of rice, but I expected five.”</p>
              <small>Karnataka · Bengaluru Urban · PHH</small></div>
            </aside>
          </div>
        </div>
        <footer><Icon name="shield" /><span>Fictional entitlement data. Demo complaints stay in this app and are never sent to the government.</span></footer>
      </main>
    </>
  );
}
