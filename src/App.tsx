import { useState } from 'react';
import { CallConsole } from './components/CallConsole.tsx';
import { CasePanel, Transcript, TypedReply } from './components/CasePanel.tsx';
import { GuidedDemo } from './components/GuidedDemo.tsx';
import { Icon } from './components/Icon.tsx';
import { copy } from './conversation/copy.ts';
import { speechCopy } from './conversation/speech-copy.ts';
import { useCall } from './hooks/useCall.ts';

type ReplyMode = 'guided' | 'typed';

export default function App() {
  const [replyMode, setReplyMode] = useState<ReplyMode | null>(null);
  const session = useCall();
  const { call, audio, notice } = session;
  const t = copy[call.language];
  const speech = speechCopy[call.language];
  const ready = call.phase === 'idle';
  const ended = call.phase === 'ended';
  const activeMode = ready || ended ? null : replyMode;
  const processing = Boolean(call.effect);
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
    : activeMode === 'typed' ? t.typedTurnLabel
    : activeMode === 'guided' ? t.sampleTurnLabel
    : t.yourTurnLabel;
  const noticeText = notice ? speech[notice] : call.failures >= 2 ? speech.slow : '';
  function toggleMode(mode: ReplyMode) {
    if (activeMode === mode) {
      setReplyMode(null);
      return;
    }
    if (ready || ended) session.start(false);
    session.useFallback(mode === 'typed');
    setReplyMode(mode);
  }

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to call controls</a>
      <header className="site-header">
        <div className="container header-container">
          <a className="brand" href="./" aria-label="RationSaathi home">
            <span className="brand-icon"><Icon name="graphic_eq" /></span>
            <span>Ration<span>Saathi</span></span>
          </a>
          <span className="prototype"><span />Fictional demo</span>
        </div>
      </header>
      <main className="container" id="main-content" tabIndex={-1}>
        <div className="intro">
          <h1>Ration complaint desk</h1>
          <p>Describe what you received at the ration shop, check the difference, and prepare a demo complaint in your language.</p>
        </div>
        <div className="workspace">
          <div className="voice-column">
            <CallConsole call={call} status={status} audio={audio} muted={session.muted} captions={session.captions}
              replyMode={activeMode}
              mic={() => { setReplyMode(null); session.mic(); }} mute={session.toggleMute} repeat={session.repeatLast}
              end={session.hangUp} toggleCaptions={() => session.setCaptions(!session.captions)} pickLanguage={session.selectLanguage} />
            {noticeText && <p className="voice-notice" role="status"><Icon name="info" />{noticeText}</p>}
            <div className="fallback-bar" role="group" aria-label="Other ways to reply">
              <button type="button" className="mode-choice" onClick={() => toggleMode('guided')}
                aria-expanded={activeMode === 'guided'} disabled={processing}>
                <Icon name="play_arrow" />{activeMode === 'guided' ? 'Hide guided demo' : 'Try guided demo'}
              </button>
              <button type="button" className="mode-choice" onClick={() => toggleMode('typed')}
                aria-expanded={activeMode === 'typed'} disabled={processing}>
                <Icon name="keyboard" />{activeMode === 'typed' ? 'Hide typed reply' : 'Type replies'}
              </button>
            </div>
            {!ready && !ended && <button type="button" className="fallback-restart" onClick={session.restart}
              disabled={call.phase === 'saving'}><Icon name="refresh" />Restart call</button>}
          </div>
          <div className="case-column">
            <Transcript call={call} captions={session.captions}>
              {activeMode === 'guided' && <GuidedDemo call={call} select={reply => {
                if (reply === 'repeat') session.repeatLast();
                else session.submit(reply, 'sample');
              }} />}
              {activeMode === 'typed' && <TypedReply key={call.requestId} submit={session.submit} disabled={processing} />}
            </Transcript>
            <CasePanel call={call} />
            {ready && <aside className="example" aria-labelledby="example-title">
              <Icon name="info" />
              <div><h2 id="example-title">Try a sample call</h2><p>“I got only three kilos of rice, but I expected five.”</p>
              <small>Karnataka · Bengaluru Urban · PHH</small></div>
            </aside>}
          </div>
        </div>
        <footer className="site-footer">
          <p><Icon name="info" />Entitlement figures are fictional. Demo complaints are never sent to the government.</p>
          <p><Icon name="shield" />Speech may use your browser’s service. Keep Aadhaar and ration-card numbers private.</p>
        </footer>
      </main>
    </>
  );
}
