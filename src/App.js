import './App.css';
import axios from 'axios';
import { useState, useEffect, useCallback, useRef } from 'react';
import SearchBar from './components/SearchBar';
import MusicGrid from './components/MusicGrid';
import AlbumView from './components/AlbumView';
import FindSong from './components/FindSong';

function App() {
  const [home, setHome] = useState([]);
  const [results, setResults] = useState(null); // { title, type, items }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [current, setCurrent] = useState(null);
  const [album, setAlbum] = useState(null); // { info, tracks }
  const [found, setFound] = useState(null); // { q, matches }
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

  // El botón "atrás" del celular cierra el disco en vez de salir de la app
  useEffect(() => {
    const close = () => {
      audioRef.current?.pause();
      setCurrent(null);
      setAlbum(null);
    };
    window.addEventListener('popstate', close);
    return () => window.removeEventListener('popstate', close);
  }, []);

  const openAlbum = async (info) => {
    stop();
    const tracks = await request({ type: 'tracks', id: info.id });
    if (!tracks) return;
    setAlbum({ info, tracks });
    window.history.pushState({ album: info.id }, '');
    window.scrollTo(0, 0);
  };

  const findSong = async (q) => {
    stop();
    const ids = results.items.map((a) => a.id).join(',');
    const matches = await request({ type: 'find', ids, q });
    if (matches) setFound({ q, matches });
  };

  const search = async (type, q) => {
    stop();
    setAlbum(null);
    setFound(null);
    const data = await request({ type, q });
    if (data) {
      setResults({ type, items: data.items, title: `Results for “${data.corrected || q}”`, typed: data.corrected && q });
    }
  };

  const goHome = () => {
    stop();
    setAlbum(null);
    setFound(null);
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
  let items = results ? results.items : home;
  // Los discos que tienen el tema buscado van primero
  if (isAlbum && found?.matches.length) {
    const has = (a) => (found.matches.some((m) => m.albumId === a.id) ? 0 : 1);
    items = [...items].sort((a, b) => has(a) - has(b));
  }

  return (
    <div className="app">
      <header className="header">
        <button className="logo" onClick={goHome}>♫ Ariel Monti <span>Music Again</span></button>
        <SearchBar onSearch={search} />
      </header>

      <main>
        <div className="section-head">
          <h1>{album ? 'Album' : results ? results.title : '90s & 2000s Hits'}</h1>
          {album ? (
            <button className="pill" onClick={() => window.history.back()}>← Back</button>
          ) : results ? (
            <button className="pill" onClick={goHome}>← Back</button>
          ) : (
            <button className="pill" onClick={() => { stop(); loadHome(); }}>↻ Shuffle</button>
          )}
        </div>

        {error && <p className="message">{error}</p>}
        {!album && results?.typed && <p className="note">No exact match for “{results.typed}”.</p>}

        {isAlbum && !album && results.items.length > 0 && (
          <FindSong key={results.title} found={found} onFind={findSong} onClear={() => setFound(null)} />
        )}

        {loading ? (
          <div className="grid">
            {Array.from({ length: 10 }, (_, i) => <div className="skeleton" key={i} />)}
          </div>
        ) : album ? (
          <AlbumView album={album.info} tracks={album.tracks} currentId={current?.id} onToggle={toggle} matches={found?.matches} />
        ) : items.length === 0 ? (
          !error && <p className="message">No results found.</p>
        ) : (
          <MusicGrid items={items} isAlbum={isAlbum} currentId={current?.id} onToggle={toggle} onOpen={openAlbum} matches={found?.matches} />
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
