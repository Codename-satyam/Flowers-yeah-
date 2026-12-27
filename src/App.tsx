import { useEffect, useMemo, useRef, useState } from 'react';
import { Environment } from './engine/Environment';
import { LANGUAGES } from './data/languages';
import { FLOWERS, type FlowerName } from './flowers/FlowerGenerators';

const PALETTES = [
  { name: 'Lilac', value: '#9671B9' },
  { name: 'Lavender', value: '#C7A6EB' },
  { name: 'Violet', value: '#57406D' },
  { name: 'Blush', value: '#F0DDFB' },
  { name: 'White', value: '#F4F0F7' },
];

export default function App() {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<Environment>();
  const [failed, setFailed] = useState(false);
  const [gathered, setGathered] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [flowers, setFlowers] = useState<FlowerName[]>(['Rose']);
  const [selectedLanguages, setSelectedLanguages] = useState(LANGUAGES.map(language => language.code));
  const [languageSearch, setLanguageSearch] = useState('');
  const [palette, setPalette] = useState(PALETTES[1].value);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [webmResolution, setWebmResolution] = useState<'recording' | 'extended'>('recording');

  useEffect(() => {
    try {
      const env = new Environment(host.current!);
      engine.current = env;
      return () => { env.dispose(); engine.current = undefined; };
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
  }, []);

  const filteredLanguages = useMemo(() =>
    LANGUAGES.filter(language =>
      `${language.name} ${language.code}`.toLowerCase().includes(languageSearch.toLowerCase())
    ), [languageSearch]);

  const toggleFlower = (flower: FlowerName) => {
    setFlowers(current => {
      const next = current.includes(flower)
        ? current.filter(item => item !== flower)
        : [...current, flower];
      const finalSelection = next.length ? next : [flower];
      engine.current?.setFlowers(finalSelection);
      return finalSelection;
    });
  };

  const toggleLanguage = (code: string) => {
    setSelectedLanguages(current => {
      const next = current.includes(code)
        ? current.filter(item => item !== code)
        : [...current, code];
      engine.current?.setLanguages(LANGUAGES.filter(language => next.includes(language.code)));
      return next;
    });
  };

  const gather = () => {
    engine.current?.gather(!gathered);
    setGathered(!gathered);
  };

  const togglePause = () => {
    if (paused) engine.current?.resume();
    else engine.current?.pause();
    setPaused(!paused);
  };

  return (
    <main>
      <div ref={host} className="stage" aria-hidden="true" />
      <a className="skip-link" href="#artwork-controls">Skip to controls</a>
      {failed ? (
        <aside className="brand brand--error">
          <h1>Ever, in Bloom</h1>
          <p role="alert">This artwork needs WebGL. Turn on hardware acceleration or try another browser.</p>
        </aside>
      ) : (
        <>
          <header className="brand">
            <p className="eyebrow">An archive of affection</p>
            <h1>Ever, in Bloom</h1>
          </header>
          <div className={`message ${gathered ? 'message--visible' : ''}`}>
            Every language. Every petal. One feeling.
          </div>
          {!hidden && (
            <nav id="artwork-controls" className="art-controls" aria-label="Artwork controls">
              <button className="primary-action" onClick={gather}>
                {gathered ? 'Scatter the words' : 'Gather the words'}
              </button>
              <button className="icon-action" onClick={() => setControlsOpen(!controlsOpen)} aria-expanded={controlsOpen}>
                <span aria-hidden="true">≡</span>
                <span>{controlsOpen ? 'Close' : 'Compose'}</span>
              </button>
              {controlsOpen && (
                <section className="control-panel" aria-label="Composition settings">
                  <div className="control-group">
                    <div className="control-heading">
                      <span>Flowers</span>
                      <small>{flowers.length === 1 ? 'Single bloom' : 'Bouquet'}</small>
                    </div>
                    <div className="flower-grid">
                      {FLOWERS.map(flower => (
                        <button key={flower} className={flowers.includes(flower) ? 'selected' : ''} onClick={() => toggleFlower(flower)}>
                          {flower}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="control-group">
                    <div className="control-heading">
                      <span>Languages</span>
                      <button className="text-action" onClick={() => {
                        const all = selectedLanguages.length === LANGUAGES.length ? [] : LANGUAGES.map(language => language.code);
                        setSelectedLanguages(all);
                        engine.current?.setLanguages(all.length ? LANGUAGES.filter(language => all.includes(language.code)) : []);
                      }}>
                        {selectedLanguages.length === LANGUAGES.length ? 'Clear' : 'All'}
                      </button>
                    </div>
                    <input className="search" value={languageSearch} onChange={event => setLanguageSearch(event.target.value)} placeholder="Search languages" />
                    <div className="language-list">
                      {filteredLanguages.map(language => (
                        <button key={language.code} className={selectedLanguages.includes(language.code) ? 'selected' : ''} onClick={() => toggleLanguage(language.code)}>
                          <span>{language.name}</span><small>{language.phrase}</small>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="control-group">
                    <div className="control-heading"><span>Light</span></div>
                    <div className="palette-row">
                      {PALETTES.map(item => (
                        <button
                          key={item.value}
                          className={palette === item.value ? 'swatch selected' : 'swatch'}
                          style={{ '--swatch': item.value } as React.CSSProperties}
                          aria-label={item.name}
                          onClick={() => { setPalette(item.value); engine.current?.setPalette(item.value); }}
                        />
                      ))}
                    </div>
                    <label>Density <input type="range" min="350" max="2200" step="50" defaultValue="900" onChange={event => engine.current?.setDensity(Number(event.target.value))} /></label>
                    <label>Text size <input type="range" min="0.65" max="1.5" step="0.05" defaultValue="1" onChange={event => engine.current?.setTextSize(Number(event.target.value))} /></label>
                    <label>Glow <input type="range" min="0" max="1" step="0.05" defaultValue="0.35" onChange={event => engine.current?.setGlow(Number(event.target.value))} /></label>
                    <label>Motion <input type="range" min="0.5" max="2" step="0.25" defaultValue="1" onChange={event => engine.current?.setSpeed(Number(event.target.value))} /></label>
                  </div>

                  <div className="control-group export-group">
                    <div className="control-heading"><span>Export</span></div>
                    <div className="export-row">
                      <button onClick={() => engine.current?.exportPng(1920, 1080)}>PNG · 1920</button>
                      <button onClick={() => engine.current?.exportSvg()}>SVG · text</button>
                      <button onClick={() => engine.current?.exportWebm(webmResolution === 'extended' ? 18000 : 10000)}>WebM</button>
                    </div>
                    <label className="recording-length">Recording
                      <select value={webmResolution} onChange={event => setWebmResolution(event.target.value as 'recording' | 'extended')}>
                        <option value="recording">Complete bloom · 10 sec</option>
                        <option value="extended">Long replay · 18 sec</option>
                      </select>
                    </label>
                  </div>
                </section>
              )}
              <div className="transport">
                <button onClick={() => engine.current?.replay()} title="Replay animation">Replay</button>
                <button onClick={togglePause}>{paused ? 'Resume' : 'Pause'}</button>
                <button onClick={() => engine.current?.reverse()} title="Reverse formation">Reverse</button>
                <button onClick={() => document.documentElement.requestFullscreen?.()} title="Enter fullscreen">Fullscreen</button>
                <button onClick={() => setHidden(true)} title="Hide interface">Hide</button>
              </div>
            </nav>
          )}
          {hidden && (
            <button className="show-interface" onClick={() => setHidden(false)}>Show interface</button>
          )}
        </>
      )}
    </main>
  );
}
