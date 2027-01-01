function MusicGrid({ items, isAlbum, currentId, onToggle, onOpen, matches }) {
  return (
    <div className="grid">
      {items.map((item) => {
        const playing = currentId === item.id;
        const cover = isAlbum ? item.images[0].url : item.album.images[0].url;
        const subtitle = isAlbum
          ? item.release_date.slice(0, 4)
          : item.artists.map((a) => a.name).join(', ');
        const hits = isAlbum && matches ? matches.filter((m) => m.albumId === item.id) : [];
        const mark = matches?.length && isAlbum ? (hits.length ? ' match' : ' dim') : '';

        return (
          <article
            className={(playing ? 'card playing' : isAlbum ? 'card album' : 'card') + mark}
            key={item.id}
            {...(isAlbum && {
              role: 'button',
              tabIndex: 0,
              onClick: () => onOpen(item),
              onKeyDown: (e) => e.key === 'Enter' && onOpen(item),
            })}
          >
            <div className="cover">
              <img src={cover} alt={item.name} loading="lazy" />
              {!isAlbum && item.preview && (
                <button
                  className="play"
                  onClick={() => onToggle(item)}
                  aria-label={playing ? 'Pause' : `Play ${item.name}`}
                >
                  {playing ? '❚❚' : '▶'}
                </button>
              )}
            </div>
            <h3>{item.name}</h3>
            <p>{subtitle}</p>
            {hits.length > 0 && <p className="hit">✓ {hits[0].name}</p>}
          </article>
        );
      })}
    </div>
  );
}

export default MusicGrid;
