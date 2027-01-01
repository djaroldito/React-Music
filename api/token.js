export default async function handler(req, res) {
  const SPOTIFY_ID = process.env.SPOTIFY_ID || process.env.CLIENT_ID;
  const { SPOTIFY_SECRET } = process.env;
  const basic = Buffer.from(`${SPOTIFY_ID}:${SPOTIFY_SECRET}`).toString('base64');

  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  res.status(response.status).json(await response.json());
}