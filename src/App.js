import './App.css';
import axios from 'axios';
import { useState, useEffect, useCallback } from 'react';
import SearchBar from './components/SearchBar';
import Cards from './components/Cards';
import SearchBar2 from './components/SearchBar2';
import HomeTracks from './components/HomeTracks';
import loading from './loading.gif';

function App() {
  const [token, setToken] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [searchResult, setSearchResult] = useState([]);
  const [searchResult2, setSearchResult2] = useState([]);
  const [error, setError] = useState('');

  const handleResult = (res) => {
    setSearchResult(res);
    setSearchResult2([]);
  };

  const handleResult2 = (res) => {
    setSearchResult2(res);
    setSearchResult([]);
  };

  // Pide el token y lo renueva antes de que venza
  useEffect(() => {
    let timer;
    let cancelled = false;

    const getToken = async () => {
      try {
        const { data } = await axios.get('/api/token');
        if (cancelled) return;
        setToken(data.access_token);
        timer = setTimeout(getToken, (data.expires_in - 60) * 1000);
      } catch (err) {
        console.error(err.response?.data || err.message);
        if (!cancelled) setError('No se pudo obtener el token de Spotify');
      }
    };

    getToken();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  const getTracks = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await axios.get('https://api.spotify.com/v1/search', {
        headers: { Authorization: `Bearer ${token}` },
        params: { q: 'genre:pop', type: 'track', limit: 10 },
      });
      setTracks(data.tracks.items);
      setError('');
    } catch (err) {
      console.error(err.response?.status, err.response?.data);
      setError(`Error de Spotify (${err.response?.status || 'sin conexión'})`);
    }
  }, [token]);

  useEffect(() => {
    getTracks();
  }, [getTracks]);

  if (error && !token) return <p>{error}</p>;

  if (!token) {
    return (
      <div className="list">
        <div className="image-cont">
          <img src={loading} alt="Cargando" />
        </div>
      </div>
    );
  }

  const hasResults = searchResult.length > 0 || searchResult2.length > 0;

  return (
    <div>
      <div className="container">
        <SearchBar
          onSearchResults={handleResult}
          tracks={tracks}
          setTracks={setTracks}
          token={token}
        />
        <SearchBar2
          onSearchResults2={handleResult2}
          tracks={tracks}
          setTracks={setTracks}
          token={token}
        />
      </div>

      {error && <p>{error}</p>}

      {hasResults ? (
        <Cards
          searchResult={searchResult}
          setSearchResult={setSearchResult}
          searchResult2={searchResult2}
          setSearchResult2={setSearchResult2}
          setTracks={setTracks}
          getTracks={getTracks}
          tracks={tracks}
        />
      ) : (
        <HomeTracks tracks={tracks} />
      )}
    </div>
  );
}

export default App;
