function MusicGrid({ items, isAlbum, currentId, onToggle, onOpen }) {
  return (
    <div className="grid">
      {items.map((item) => {
        const playing = currentId === item.id;
        const cover = isAlbum ? item.images[0].url : item.album.images[0].url;
        const subtitle = isAlbum
          ? item.release_date.slice(0, 4)
          : item.artists.map((a) => a.name).join(', ');

        return (
          <article
            className={playing ? 'card playing' : isAlbum ? 'card album' : 'card'}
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
          </article>
        );
      })}
    </div>
  );
}

export default MusicGrid;
