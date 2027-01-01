import { useState, useRef } from 'react';

const modes = [
  { type: 'song', label: 'Songs', placeholder: 'Search songs…' },
  { type: 'album', label: 'Artists', placeholder: 'Search an artist’s albums…' },
];

function SearchBar({ onSearch }) {
  const [mode, setMode] = useState(modes[0]);
  const [input, setInput] = useState('');
  const inputRef = useRef(null);

  const clear = () => {
    setInput('');
    inputRef.current.focus();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = input.trim();
    if (q) onSearch(mode.type, q);
  };

  return (
    <div className="search">
      <div className="tabs">
        {modes.map((m) => (
          <button
            key={m.type}
            type="button"
            className={m.type === mode.type ? 'tab active' : 'tab'}
            onClick={() => setMode(m)}
          >
            {m.label}
          </button>
        ))}
      </div>
      <form className="search-form" onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          type="search"
          value={input}
          placeholder={mode.placeholder}
          onChange={(e) => setInput(e.target.value)}
        />
        {input && (
          <button type="button" className="clear" onClick={clear} aria-label="Clear search">
            ✕
          </button>
        )}
        <button type="submit" className="submit">Search</button>
      </form>
    </div>
  );
}

export default SearchBar;
