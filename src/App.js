import './App.css';
import axios from 'axios';
import { useState, useEffect, useCallback, useRef } from 'react';
import SearchBar from './components/SearchBar';
import MusicGrid from './components/MusicGrid';

function App() {
  const [home, setHome] = useState([]);
  const [results, setResults] = useState(null); // { title, type, items }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [current, setCurrent] = useState(null);
  const audioRef = useRef(null);

  const stop = () => {
    audioRef.current?.pause();
    setCurrent(null);
  };

  const request = useCallback(async (params) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await axios.get('/api/music', { params });
      return data;
    } catch (err) {
      console.error(err.response?.data || err.message);
      setError('Something went wrong. Please try again.');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadHome = useCallback(async () => {
    const data = await request({ type: 'top' });
    if (data) setHome(data);
  }, [request]);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const search = async (type, q) => {
    stop();
    const data = await request({ type, q });
    if (data) setResults({ type, items: data, title: `Results for “${q}”` });
  };

  const goHome = () => {
    stop();
    setError('');
    setResults(null);
  };

  const toggle = (track) => {
    const audio = audioRef.current;
    if (current?.id === track.id) return stop();
    audio.src = track.preview;
    audio.play().catch(() => setCurrent(null));
    setCurrent(track);
  };

  const isAlbum = results?.type === 'album';
  const items = results ? results.items : home;

  return (
    <div className="app">
      <header className="header">
        <button className="logo" onClick={goHome}>♫ Ariel Monti <span>Music Again</span></button>
        <SearchBar onSearch={search} />
      </header>

      <main>
        <div className="section-head">
          <h1>{results ? results.title : 'Arielito’s Pop Picks'}</h1>
          {results ? (
            <button className="pill" onClick={goHome}>← Back</button>
          ) : (
            <button className="pill" onClick={() => { stop(); loadHome(); }}>↻ Shuffle</button>
          )}
        </div>

        {error && <p className="message">{error}</p>}

        {loading ? (
          <div className="grid">
            {Array.from({ length: 10 }, (_, i) => <div className="skeleton" key={i} />)}
          </div>
        ) : items.length === 0 ? (
          !error && <p className="message">No results found.</p>
        ) : (
          <MusicGrid items={items} isAlbum={isAlbum} currentId={current?.id} onToggle={toggle} />
        )}
      </main>

      <audio ref={audioRef} onEnded={() => setCurrent(null)} />

      {current && (
        <div className="player">
          <img src={current.album.images[0].url} alt="" />
          <div className="player-text">
            <strong>{current.name}</strong>
            <span>{current.artists[0].name}</span>
          </div>
          <button className="player-stop" onClick={stop} aria-label="Stop">❚❚</button>
        </div>
      )}
    </div>
  );
}

export default App;
