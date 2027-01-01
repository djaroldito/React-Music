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

// Cuántas letras hay que cambiar para que lo buscado aparezca dentro del título
function distance(query, title, whole = false) {
  // whole: compara los dos textos completos; si no, busca lo escrito dentro del título
  let prev = Array.from({ length: title.length + 1 }, (_, j) => (whole ? j : 0));
  for (let i = 1; i <= query.length; i++) {
    const row = [i];
    for (let j = 1; j <= title.length; j++) {
      const cost = query[i - 1] === title[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = row;
  }
  return whole ? prev[title.length] : Math.min(...prev);
}

// Errores que se perdonan según el largo de lo buscado
const tolerance = (text) => (text.length <= 3 ? 0 : text.length <= 6 ? 1 : text.length <= 12 ? 2 : 3);

// Busca un tema dentro de varios discos, consultando de a 10 para no pedir respuestas enormes
async function findInAlbums(albumIds, title) {
  const groups = [];
  for (let i = 0; i < albumIds.length; i += 10) groups.push(albumIds.slice(i, i + 10));

  const answers = await Promise.all(groups.map((group) =>
    getJson(`https://itunes.apple.com/lookup?id=${group.join(',')}&country=${STORE}&entity=song&limit=200`)
  ));

  const query = plain(title).trim();
  const tracks = answers
    .flatMap((data) => data.results)
    .filter((r) => r.wrapperType === 'track')
    .map((r) => ({ r, errors: distance(query, plain(r.trackName)) }));

  // Solo las coincidencias más parecidas: si hay exactas, no se muestran las aproximadas
  const best = Math.min(...tracks.map((t) => t.errors));
  if (best > tolerance(query)) return [];

  return tracks
    .filter((t) => t.errors === best)
    .map(({ r }) => ({ albumId: r.collectionId, trackId: r.trackId, name: r.trackName }));
}

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Apple respondió ${response.status}`);
  return response.json();
}

async function searchApple(type, term) {
  const isAlbum = type === 'album';
  const params = new URLSearchParams({
    term,
    country: STORE,
    media: 'music',
    entity: isAlbum ? 'album' : 'song',
    attribute: isAlbum ? 'artistTerm' : 'songTerm',
    limit: isAlbum ? '50' : '20',
  });
  const data = await getJson(`https://itunes.apple.com/search?${params}`);
  const found = data.results.map((r) => ({
    text: isAlbum ? r.artistName : r.trackName,
    item: isAlbum ? fromAlbum(r) : fromSearchSong(r),
  }));
  // Los discos van del más viejo al más nuevo
  if (isAlbum) found.sort((a, b) => a.item.release_date.localeCompare(b.item.release_date));
  return found;
}

// Adivina qué se quiso escribir, comparando con artistas o temas conocidos de Deezer
async function suggest(type, q) {
  const isAlbum = type === 'album';
  const query = plain(q);
  // En artistas también se busca por las 3 primeras letras ("emimen" no trae a Eminem, "emi" sí)
  const terms = isAlbum && q.length > 3 ? [q, q.slice(0, 3)] : [q];

  const answers = await Promise.all(terms.map((term) =>
    getJson(`https://api.deezer.com/search/${isAlbum ? 'artist' : 'track'}?limit=100&q=${encodeURIComponent(term)}`)
  ));

  let best = null;
  for (const c of answers.flatMap((a) => a.data || [])) {
    const name = isAlbum ? c.name : c.title_short;
    const errors = distance(query, plain(name), true);
    // Al comparar nombres completos, 5 o 6 letras admiten 2 errores ("emimen")
    if (errors > tolerance(query) + (query.length === 5 || query.length === 6 ? 1 : 0)) continue;
    // A igual parecido gana el más popular
    const popularity = isAlbum ? Math.log10((c.nb_fan || 0) + 1) / 3 : (c.rank || 0) / 1e6;
    const score = errors - popularity;
    if (!best || score < best.score) best = { name, score };
  }
  return best?.name;
}

async function search(type, q) {
  const query = plain(q.trim());
  let found = await searchApple(type, q);
  let corrected = null;

  // Solo se corrige si Apple no devolvió nada que contenga lo escrito
  if (!found.some((f) => plain(f.text).includes(query))) {
    try {
      const name = await suggest(type, q.trim());
      if (name && plain(name) !== query) {
        const retry = await searchApple(type, name);
        if (retry.length) {
          found = retry;
          corrected = name;
        }
      }
    } catch (error) {
      console.error(error); // sin corrección, quedan los resultados originales
    }
  }

  return { items: found.map((f) => f.item), corrected };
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
      res.status(200).json(await search(type, q));
      return;
    }
    res.status(200).json(items);
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: error.message });
  }
}
