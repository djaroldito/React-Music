import { useState } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';

const SearchBar2 = ({ onSearchResults2 }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    try {
      const { data } = await axios.get('/api/music', { params: { type: 'album', q: searchTerm } });
      onSearchResults2(data);
      if (data.length === 0) Swal.fire({ icon: 'info', title: 'No Results Found' });
      setSearchTerm('');
    } catch (error) {
      console.error(error);
      Swal.fire({ icon: 'error', title: 'Search failed' });
    }
  };

  return (
    <div>
      <form className="input-container" onSubmit={handleFormSubmit}>
        <input
          className="input"
          type="text"
          placeholder="Search for an artist"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <button className="button" type="submit">
          Search
        </button>
      </form>
    </div>
  );
};

export default SearchBar2;
