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

// Clásicos de rock y pop de los 90 y 2000 (Estados Unidos e Inglaterra), por ID de Apple
const HITS = [
  1440783625, 1814696058, 537715387, 1422693816, 945575413, 1160082180,
  362133505, 425465319, 1440896193, 1680799492, 1440813250, 1443258189,
  726416473, 1122782283, 1122773680, 1440891171, 590431785, 1440666111,
  1533513537, 111153391, 992221996, 315844084, 273143820, 283567164,
  1573849255, 303171368, 1308542773, 201274644, 725818406, 299699600,
  1422677781, 1444310131, 1692814830, 252606592, 80812397, 1476731889,
  388151901, 1440851719, 1440769310,
];

// Compara sin importar mayúsculas, acentos ni apóstrofes
const plain = (text) =>
  text.normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase();

// Busca un tema dentro de varios discos, consultando de a 10 para no pedir respuestas enormes
async function findInAlbums(albumIds, title) {
  const groups = [];
  for (let i = 0; i < albumIds.length; i += 10) groups.push(albumIds.slice(i, i + 10));

  const answers = await Promise.all(groups.map((group) =>
    getJson(`https://itunes.apple.com/lookup?id=${group.join(',')}&country=${STORE}&entity=song&limit=200`)
  ));

  return answers
    .flatMap((data) => data.results)
    .filter((r) => r.wrapperType === 'track' && plain(r.trackName).includes(plain(title)))
    .map((r) => ({ albumId: r.collectionId, trackId: r.trackId, name: r.trackName }));
}

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Apple respondió ${response.status}`);
  return response.json();
}

export default async function handler(req, res) {
  const { type = 'top', q = '', id = '', ids = '' } = req.query;

  try {
    let items;
    if (type === 'top') {
      // 10 hits al azar de la lista, pedidos en una sola consulta
      const ids = [...HITS].sort(() => Math.random() - 0.5).slice(0, 10);
      const data = await getJson(`https://itunes.apple.com/lookup?id=${ids.join(',')}&country=${STORE}`);
      items = data.results.filter((r) => r.wrapperType === 'track').map(fromSearchSong);
    } else if (type === 'find') {
      items = await findInAlbums(ids.split(',').filter(Boolean).slice(0, 50), q);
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
        limit: type === 'album' ? '50' : '20',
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
