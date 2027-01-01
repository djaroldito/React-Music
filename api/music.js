// Consulta la API pública de Apple (sin claves) y devuelve un formato simple para las tarjetas
const STORE = 'ar';

const bigger = (url = '') => url.replace(/\/\d+x\d+bb/, '/600x600bb');

const fromSearchSong = (r) => ({
  id: r.trackId,
  name: r.trackName,
  artists: [{ name: r.artistName }],
  album: { name: r.collectionName, images: [{ url: bigger(r.artworkUrl100) }] },
  preview: r.previewUrl,
});

const fromAlbum = (r) => ({
  id: r.collectionId,
  name: r.collectionName,
  images: [{ url: bigger(r.artworkUrl100) }],
  release_date: (r.releaseDate || '').slice(0, 10),
});

const fromChart = (e) => ({
  id: e.id.attributes['im:id'],
  name: e['im:name'].label,
  artists: [{ name: e['im:artist'].label }],
  album: {
    name: e['im:collection']?.['im:name']?.label || '',
    images: [{ url: bigger(e['im:image'][e['im:image'].length - 1].label) }],
  },
  preview: [].concat(e.link).find((l) => l.attributes?.['im:assetType'] === 'preview')?.attributes.href,
});

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Apple respondió ${response.status}`);
  return response.json();
}

export default async function handler(req, res) {
  const { type = 'top', q = '', id = '' } = req.query;

  try {
    let items;
    if (type === 'top') {
      // Ranking pop (género 14): se eligen 10 al azar entre los primeros 50
      const data = await getJson(`https://itunes.apple.com/${STORE}/rss/topsongs/limit=50/genre=14/json`);
      items = [].concat(data.feed.entry || [])
        .sort(() => Math.random() - 0.5)
        .slice(0, 10)
        .map(fromChart);
    } else if (type === 'tracks') {
      const params = new URLSearchParams({ id, country: STORE, entity: 'song', limit: '200' });
      const data = await getJson(`https://itunes.apple.com/lookup?${params}`);
      items = data.results
        .filter((r) => r.wrapperType === 'track' && r.kind === 'song')
        .sort((a, b) => a.discNumber - b.discNumber || a.trackNumber - b.trackNumber)
        .map(fromSearchSong);
    } else {
      const params = new URLSearchParams({
        term: q,
        country: STORE,
        media: 'music',
        entity: type === 'album' ? 'album' : 'song',
        attribute: type === 'album' ? 'artistTerm' : 'songTerm',
        limit: '20',
      });
      const data = await getJson(`https://itunes.apple.com/search?${params}`);
      items = data.results.map(type === 'album' ? fromAlbum : fromSearchSong);
      // Los discos van del más viejo al más nuevo
      if (type === 'album') items.sort((a, b) => a.release_date.localeCompare(b.release_date));
    }
    res.status(200).json(items);
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: error.message });
  }
}
