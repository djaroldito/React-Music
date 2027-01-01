import { useState } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';

function SearchBar({ onSearchResults }) {
  const [input, setInput] = useState('');

  const handleSearch = async (event) => {
    event.preventDefault();
    if (!input.trim()) return;

    try {
      const { data } = await axios.get('/api/music', { params: { type: 'song', q: input } });
      onSearchResults(data);
      if (data.length === 0) Swal.fire({ icon: 'info', title: 'No Results Found' });
      setInput('');
    } catch (error) {
      console.error(error);
      Swal.fire({ icon: 'error', title: 'Search failed' });
    }
  };

  return (
    <form className='input-container' onSubmit={handleSearch}>
      <input
        className='input'
        type="text"
        placeholder="Search songs..."
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />
      <button className='button' type="submit">Search</button>
    </form>
  );
}

export default SearchBar;
