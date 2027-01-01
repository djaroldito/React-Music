import { useState } from 'react';

function FindSong({ found, onFind, onClear }) {
  const [input, setInput] = useState(found?.q || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = input.trim();
    if (q) onFind(q);
  };

  const count = found ? new Set(found.matches.map((m) => m.albumId)).size : 0;

  return (
    <div className="find">
      <form className="search-form" onSubmit={handleSubmit}>
        <input
          type="search"
          value={input}
          placeholder="Which album has this song?"
          onChange={(e) => setInput(e.target.value)}
        />
        {input && (
          <button type="button" className="clear" aria-label="Clear" onClick={() => { setInput(''); onClear(); }}>
            ✕
          </button>
        )}
        <button type="submit" className="submit">Find</button>
      </form>
      {found && (
        <p>
          {count === 0
            ? `“${found.q}” is not in these albums.`
            : `“${found.q}” is in ${count} ${count === 1 ? 'album' : 'albums'}.`}
        </p>
      )}
    </div>
  );
}

export default FindSong;
