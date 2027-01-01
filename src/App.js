import './App.css';
import axios from 'axios';
import { useState, useEffect, useCallback } from 'react';
import SearchBar from './components/SearchBar';
import Cards from './components/Cards';
import SearchBar2 from './components/SearchBar2';
import HomeTracks from './components/HomeTracks';
import loading from './loading.gif';

function App() {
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

  const getTracks = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/music', { params: { type: 'top' } });
      setTracks(data);
      setError('');
    } catch (err) {
      console.error(err.response?.data || err.message);
      setError('No se pudieron cargar las canciones');
    }
  }, []);

  useEffect(() => {
    getTracks();
  }, [getTracks]);

  if (!error && tracks.length === 0) {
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
        />
        <SearchBar2
          onSearchResults2={handleResult2}
        />
      </div>

      {error && <p>{error}</p>}

      {hasResults ? (
        <Cards
          searchResult={searchResult}
          setSearchResult={setSearchResult}
          searchResult2={searchResult2}
          setSearchResult2={setSearchResult2}
          getTracks={getTracks}
        />
      ) : (
        <HomeTracks tracks={tracks} />
      )}
    </div>
  );
}

export default App;
