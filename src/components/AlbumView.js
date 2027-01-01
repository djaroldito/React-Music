function AlbumView({ album, tracks, currentId, onToggle, matches }) {
  return (
    <section>
      <div className="album-head">
        <img src={album.images[0].url} alt={album.name} />
        <div>
          <h2>{album.name}</h2>
          <p>{album.release_date.slice(0, 4)} · {tracks.length} songs</p>
        </div>
      </div>
      <ol className="tracks">
        {tracks.map((track, i) => {
          const playing = currentId === track.id;
          return (
            <li key={track.id}>
              <button
                className={'track' + (playing ? ' playing' : '') + (matches?.some((m) => m.trackId === track.id) ? ' match' : '')}
                onClick={() => onToggle(track)}
                disabled={!track.preview}
              >
                <span className="num">{i + 1}</span>
                <span className="track-name">{track.name}</span>
                <span className="icon">{!track.preview ? '—' : playing ? '❚❚' : '▶'}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default AlbumView;
