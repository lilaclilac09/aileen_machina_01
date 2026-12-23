/** DJ set + full deck library for /sound#dj-set carousel. */

const PLACEHOLDER_THUMB =
  "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='300'%20height='300'%3E%3Crect%20width='300'%20height='300'%20fill='%230b0d10'/%3E%3Ccircle%20cx='150'%20cy='150'%20r='118'%20fill='none'%20stroke='%2300ffea'%20stroke-opacity='0.22'/%3E%3Ccircle%20cx='150'%20cy='150'%20r='78'%20fill='none'%20stroke='%2300ffea'%20stroke-opacity='0.15'/%3E%3Ctext%20x='150'%20y='172'%20font-family='monospace'%20font-size='44'%20fill='%2300ffea'%20fill-opacity='0.4'%20text-anchor='middle'%3E%E2%99%AA%3C/text%3E%3C/svg%3E";

export const DJ_SET_GENRE =
  'Techno (personal): harder driving techno — DVS1, Blawan, Rødhåd';

export type DjSetTrack = {
  id: string;
  title: string;
  artist: string;
  album?: string;
  bpm?: number | null;
  key?: string | null;
  durationSec?: number | null;
  cover: string;
  note?: string;
  /** Spotify track id — deck playback when set */
  spotifyId?: string;
};

/** Deck / TrackLibraryBrowser shape */
export type DeckTrack = {
  id: string;
  spotifyId?: string;
  title: string;
  artist?: string;
  album?: string;
  bpm: number;
  key: string;
  dur: number;
  thumb: string;
  /** Spoken clip / external source — deck shows still + open, no Spotify. */
  href?: string;
};

/**
 * Curated handoff set — chronological add order (oldest first).
 * Append new tracks; do not prepend. Mirrored in public/dj-set/setlist.json.
 */
export const DJ_SET_TRACKS: DjSetTrack[] = [
  {
    id: 'DAYDRM',
    title: 'Daydreaming',
    artist: 'Harry Styles',
    bpm: 120,
    key: '7B',
    cover: '/dj-set/assets/covers/daydrm.jpg',
    note: 'Atmosphere entry',
    spotifyId: '69w5X6uTrOaWM32IetSzvO',
  },
  {
    id: 'RAINFR',
    title: 'Rainforest',
    artist: 'John Beltran · Open House',
    album: 'Now & Then',
    cover: '/dj-set/assets/covers/rainfr.jpg',
  },
  {
    id: 'HIGHTD',
    title: 'High Tide',
    artist: 'John Beltran · Open House',
    album: 'Now & Then',
    cover: '/dj-set/assets/covers/hightd.jpg',
  },
  {
    id: 'INTOUCH',
    title: 'In Touch',
    artist: 'Beatrice M.',
    album: 'Sinking Plate 3',
    bpm: 140,
    key: '9A',
    cover: '/dj-set/assets/covers/intouch.jpg',
  },
  {
    id: 'RNDVZ',
    title: 'Rendezvous',
    artist: 'lovegold',
    cover: '/dj-set/assets/covers/rndvz.jpg',
  },
  {
    id: 'BDAY',
    title: 'BIRTHDAY',
    artist: 'JEON SOMI',
    album: 'BIRTHDAY',
    bpm: 120,
    key: '4A',
    durationSec: 185,
    cover: '/dj-set/assets/covers/birthday.jpg',
    spotifyId: '3jsWXhE5NuPWQ4IHplv2zt',
  },
  {
    id: 'ANYMORE',
    title: 'Anymore',
    artist: 'JEON SOMI',
    album: 'XOXO',
    bpm: 120,
    key: '4A',
    durationSec: 197,
    cover: '/dj-set/assets/covers/xoxo.jpg',
    spotifyId: '5ysBBGHvIGTqgQb5xdL3Lf',
  },
  {
    id: 'RKTMRS',
    title: 'rocket to mars',
    artist: 'Matt Jinn',
    album: 'rocket to mars',
    bpm: 120,
    key: '4A',
    durationSec: 182,
    cover: '/dj-set/assets/covers/rktmrs.jpg',
    spotifyId: '2f5QydsbD1566wZ5rjFjaX',
  },
  {
    id: 'ACQSCN',
    title: 'Acquiescence',
    artist: 'Eden Aurelius',
    album: 'Entre Nous',
    bpm: 107,
    key: '4A',
    durationSec: 394,
    cover: '/dj-set/assets/covers/entre-nous.jpg',
    spotifyId: '0sGBTHxkr9H8VZRR9WRP1X',
  },
  {
    id: 'ENTRNS',
    title: 'Entre Nous',
    artist: 'Eden Aurelius',
    album: 'Entre Nous',
    bpm: 120,
    key: '4A',
    durationSec: 430,
    cover: '/dj-set/assets/covers/entre-nous.jpg',
    spotifyId: '7jQ8COuhSFSJwcOEjhrOZ9',
  },
  {
    id: 'PASSNG',
    title: 'Passing',
    artist: 'Eden Aurelius',
    album: 'Entre Nous',
    bpm: 120,
    key: '4A',
    durationSec: 387,
    cover: '/dj-set/assets/covers/entre-nous.jpg',
    spotifyId: '0rDsu0LtnKvg3eenrmOKI6',
  },
  {
    id: 'IONPST',
    title: 'Ion',
    artist: 'Eden Aurelius · Pontiac Streator',
    album: 'Entre Nous',
    bpm: 113,
    key: '2A',
    durationSec: 219,
    cover: '/dj-set/assets/covers/entre-nous.jpg',
    spotifyId: '6ktWd9pOARwUR44p3qTUM5',
  },
  {
    id: 'DRKRM',
    title: 'Darkroom',
    artist: 'Eden Aurelius',
    album: 'Entre Nous',
    bpm: 120,
    key: '4A',
    durationSec: 371,
    cover: '/dj-set/assets/covers/entre-nous.jpg',
    spotifyId: '21pbUuTvsSvcPkOlHIXkmc',
  },
  {
    id: 'ECLIPS',
    title: 'Eclipse',
    artist: 'Eden Aurelius',
    album: 'Entre Nous',
    bpm: 120,
    key: '4A',
    durationSec: 392,
    cover: '/dj-set/assets/covers/entre-nous.jpg',
    spotifyId: '4y6Xfz6GnCTD1UAn9rco32',
  },
];

/**
 * Full Machina deck library that lived in DJStation before the handoff-only cut.
 * Spotify id is the track `id` (22-char). Keep these in the carousel with the handoff set.
 * Newest first — most recently added tracks sit at the front of the array.
 * Append-at-end was the old convention; the carousel shows the front first.
 */
export const DECK_LIBRARY_TRACKS: DeckTrack[] = [
  { id: '66NpSmJUKMXfrCgCUhR71F', title: 'Fire Tree', artist: 'RYUL', album: 'Fire Tree - Single', bpm: 133, key: '4A', dur: 146, thumb: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e021a67df33519b51a500965476' },
  { id: '1CiEIhtCP7roJORy64LWlK', title: 'Separation', artist: 'Westwood, onlywoke', album: 'Glamour', bpm: 120, key: '4A', dur: 171, thumb: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02f8ce34b9a90d923d64fa9a3d' },
  { id: '0QXLSl3g5QcvToxtHhFNZd', title: 'Ur All Mine', artist: 'Westwood', album: 'Glamour: Deluxe', bpm: 120, key: '4A', dur: 146, thumb: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02e9357f5e04fe326c1ce0d725' },
  { id: '189lkmwebOMpyLoyx1zkCS', title: 'Intro', bpm: 112, key: '4A', dur: 102, thumb: 'https://i.scdn.co/image/ab67616d0000b273fca7f5aebfb6010c6da60e00' },
  { id: '7Gi8h4mk92A5akMQBGnDXj', title: 'Berlin', bpm: 125, key: '6A', dur: 200, thumb: '/berlin.jpg' },
  { id: "4DBeUcBD2zVZzhf2oX1PLc", title: "I Can't Quit", bpm: 124, key: '2A', dur: 195, thumb: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e028508f29ab91bfcce74f86ef5' },
  { id: '56NkIxSZZiMpFP5ZNSxtnT', title: 'Someday', bpm: 120, key: '4A', dur: 212, thumb: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e0213f2466b83507515291acce4' },
  { id: '3CYFxT3dBwOd9Ap0zKXHk7', title: 'GALA', bpm: 128, key: '6B', dur: 178, thumb: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02c1456e351abb6d5b1a8ffbef' },
  { id: '2pIUpMhHL6L9Z5lnKxJJr9', title: 'Attention', bpm: 122, key: '8A', dur: 200, thumb: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e029d28fd01859073a3ae6ea209' },
  { id: '1qbEfJ6F5Ryn1RYfJheZem', title: 'Late Night Job', bpm: 118, key: '3A', dur: 225, thumb: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e023108f7d165756b51d81ea3ba' },
  { id: '7b1uaIR2va05jHG5fnVbMu', title: 'Lab Rat 3', bpm: 130, key: '5B', dur: 185, thumb: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02fad7ae8dfc681c2f9f8333ef' },
  { id: '2lFp0xJL7yGD7CtiQPqpwb', title: '700358bc5', bpm: 126, key: '7A', dur: 210, thumb: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e0214e8b7396634f604692c67ff' },
  { id: '3rw4HfYW3XJMSm11Z5Qn4c', title: 'Roses + Thorns', bpm: 116, key: '9B', dur: 198, thumb: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e0225de4144381ec14d111c5380' },
  { id: '7i1qsbXNf6C8Zdo3COMzJY', title: 'WISE', bpm: 129, key: '5A', dur: 204, thumb: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/b3/73/e9/b373e9b8-9ead-e9a7-0825-f8d8a30dabd6/3617221727448_cover.png/600x600bb.jpg' },
  { id: '62PSNt68BxMaxl9U50PIdW', title: 'Crush On You', bpm: 120, key: '4B', dur: 180, thumb: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02f3d67ea5769af25963f86120' },
  { id: '3WwFjc24162Ab0WEN57y8t', title: 'Recall', bpm: 122, key: '6A', dur: 195, thumb: '/recall.jpg' },
  { id: '0DO0NtFn6hB4Brt44Z8Tkz', title: '扉をあけて', bpm: 118, key: '3B', dur: 240, thumb: '/tobira.jpg' },
  { id: '6Yj8kVuVR3UPxx9r5eFEoV', title: 'Miniskirt', bpm: 128, key: '7B', dur: 210, thumb: '/miniskirt.jpg' },
  { id: '4UBt00S6TNsKwgfxMcfNal', title: 'Let Me Be With You', bpm: 120, key: '4A', dur: 200, thumb: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e026ccb362e8e30b8a214b65be7' },
  { id: '4XRaGryj589Fee9HqIDwup', title: 'Count What You Have Now', bpm: 120, key: '4A', dur: 200, thumb: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e0259075304010757bf60fb7f61' },
  { id: '4rrlf0gsr4dFJe6534PhZG', title: 'Mujin no Shima', bpm: 120, key: '4A', dur: 200, thumb: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e0225177555cad370de26a2e96b' },
  { id: '69xZrRwScYMhlCMcxrF958', title: 'Luxurious', bpm: 120, key: '4A', dur: 200, thumb: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e027c7136a182372ccdffb3d3c4' },
  { id: '1mBzeQjQPxdT693fIlmA4k', title: 'Small City', bpm: 120, key: '4A', dur: 200, thumb: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02722d5a45a1f8246fd620cb22' },
  { id: '5RUJ1B8Yrh7w4PT0W8KVPk', title: 'Ba-Da-Ba', bpm: 120, key: '4A', dur: 200, thumb: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e0252f54296b90eee374de846e3' },
  { id: '5ANaCqoIl0gQyphoYTaQAj', title: 'Ha Jam', bpm: 120, key: '4A', dur: 200, thumb: PLACEHOLDER_THUMB },
  { id: '03Y3K0S8WLjyvV7Z2qSdlh', title: 'Surface', bpm: 120, key: '4A', dur: 200, thumb: PLACEHOLDER_THUMB },
  { id: '5i18ZFR4g3xC4uHlNFHkGH', title: 'Ottagone 013', bpm: 120, key: '4A', dur: 200, thumb: PLACEHOLDER_THUMB },
  { id: '3X9betUxSQLTAltImJZ3So', title: 'Double Scoop', bpm: 120, key: '4A', dur: 200, thumb: PLACEHOLDER_THUMB },
  { id: '4zDmVNxz1t4zwHqasJt8LT', title: 'Jazz Is the Teacher', bpm: 120, key: '4A', dur: 200, thumb: PLACEHOLDER_THUMB },
  { id: '1qEmFfgcLObUfQm0j1W2CK', title: 'Late Night Talking', bpm: 120, key: '4A', dur: 200, thumb: PLACEHOLDER_THUMB },
  { id: '2IOFZdYYkFxEHVz1w34PoL', title: 'Cherry', bpm: 120, key: '4A', dur: 200, thumb: PLACEHOLDER_THUMB },
  { id: '6HAbPNraOVHwShFFtRVTik', title: 'DUMB DUMB', bpm: 120, key: '4A', dur: 147, thumb: '/dj-set/assets/covers/xoxo.jpg' },
  { id: '2ZMkjvuOQOD9HLplTDjbTA', title: 'XOXO', bpm: 120, key: '4A', dur: 207, thumb: '/dj-set/assets/covers/xoxo.jpg' },
  { id: '0Teq2QVtNUn2lPsG1ZqmFT', title: "Don't Let Me Go", bpm: 120, key: '4A', dur: 179, thumb: '/dj-set/assets/covers/xoxo.jpg' },
  { id: '21obhV6hdu9pJEqC0jvNnO', title: 'Watermelon', bpm: 120, key: '4A', dur: 182, thumb: '/dj-set/assets/covers/xoxo.jpg' },
  { id: '26YSv4NFDACPUKGX5Aj079', title: 'What You Waiting For', bpm: 120, key: '4A', dur: 175, thumb: '/dj-set/assets/covers/xoxo.jpg' },
  { id: '47K7si9sKri95IHuOz9HAA', title: 'Outta My Head', bpm: 120, key: '4A', dur: 188, thumb: '/dj-set/assets/covers/xoxo.jpg' },
  { id: '5Lbsc65org0b85kNsPkluY', title: 'Only Angel', artist: 'Harry Styles', album: 'Harry Styles', bpm: 114, key: '7B', dur: 291, thumb: '/dj-set/assets/covers/harry-styles.jpg' },
  { id: '33SNO8AaciGbNaQFkxvPrW', title: 'Kiwi', artist: 'Harry Styles', album: 'Harry Styles', bpm: 144, key: '10B', dur: 176, thumb: '/dj-set/assets/covers/harry-styles.jpg' },
  { id: '0YQ2IRqkQjdeBppIJeNiwx', title: 'My Love Turns to Liquid', artist: 'Dream 2 Science', album: 'Dream 2 Science', bpm: 120, key: '12A', dur: 322, thumb: '/dj-set/assets/covers/dream-2-science.jpg' },
  { id: 'DELSIN', title: 'Sinners', artist: 'Delian Sound', album: 'Secrets EP', bpm: 130, key: '4A', dur: 200, thumb: '/dj-set/assets/covers/secrets-ep.jpg' },
  { id: 'DELSEC', title: 'Secrets', artist: 'Delian Sound', album: 'Secrets EP', bpm: 130, key: '4A', dur: 200, thumb: '/dj-set/assets/covers/secrets-ep.jpg' },
  { id: 'FINAMS', title: 'Amsterdam', artist: 'Finlay Shakespeare', album: 'Domestic Economy', bpm: 120, key: '4A', dur: 364, thumb: '/dj-set/assets/covers/domestic-economy.jpg' },
  { id: '23OBmlZUnRpatDl4q2RoIQ', title: 'Absolutely', artist: 'Klein Zage', album: 'Womanhood EP', bpm: 130, key: '11A', dur: 241, thumb: '/dj-set/assets/covers/womanhood-ep.jpg' },
  { id: '1KrJHAYW5IomyHw7ly8Bdd', title: 'Vertigo', artist: 'U2', album: 'How To Dismantle An Atomic Bomb', bpm: 140, key: '10A', dur: 194, thumb: '/dj-set/assets/covers/vertigo.jpg' },
  { id: '1JNsKjaCFgTxjP3EkKfYZo', title: 'LOOP (feat. Lil Cherry)', artist: 'Yves', bpm: 127, key: '4A', dur: 163, thumb: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02dff9c2cc0dfcc7271897679f' },
  { id: '2JpAVv75QD6hRrpNm0Zr5h', title: 'Do Better', artist: 'sunkis', bpm: 89, key: '4A', dur: 180, thumb: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02565ad93bbed9099ff19df22d' },
  { id: '2lqtPgqjXOGgXDIc3Tv553', title: 'Temporary Love', artist: 'sunkis', album: 'Parachute', bpm: 118, key: '7B', dur: 196, thumb: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e024135d4fa5765d9e722bcca0f' },
  { id: '3ZbhLLnCh6IiUaiGQxt7dD', title: 'Ross Ross Ross', artist: 'SebastiAn', bpm: 120, key: '4A', dur: 202, thumb: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e020638bc4cba811f5a8fceb78d' },
  { id: '4XZ77HZq0P7S1NLKqRJ9ml', title: "SAINT LAURENT WOMEN'S WINTER 22", artist: 'SebastiAn', album: 'SAINT LAURENT SHOWS', bpm: 120, key: '4A', dur: 200, thumb: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02ea7ad4dd0dbe9ac9e0a7752f' },
  { id: '3VylpYJ8Fpd4ze68TduAKp', title: '難得有情人', artist: 'Shirley Kwan', album: '關淑怡音樂大全 101', bpm: 84, key: '4A', dur: 225, thumb: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e0227ef8776873edf848845549b' },
  { id: 'FL04', title: 'Four Lovers 04', artist: 'Four Lovers', album: 'Four Lovers 04', bpm: 120, key: '4A', dur: 200, thumb: 'https://media.hardwax.com/images/44444abig.jpg', href: 'https://hardwax.com/44444/four-lovers/4/' },
  { id: '2Wi5ubKr8zSk8L3CLemyS4', title: 'Tank!', artist: 'SEATBELTS', album: 'COWBOY BEBOP (Original Motion Picture Soundtrack)', bpm: 120, key: '4A', dur: 210, thumb: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02e90a54d6e31d9ff3f1d566fa' },
  { id: '5Cmf3LmbLd9g79rS55X7qK', title: 'The Real Folk Blues', artist: 'Mai Yamane', album: 'COWBOY BEBOP Vitaminless', bpm: 120, key: '4A', dur: 377, thumb: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02280bad19713881390e507c5d' },
  { id: '6X1yT94KVkmAgIGJoCRLFw', title: 'Pearls', artist: 'SEATBELTS', album: 'COWBOY BEBOP Tank! the! Best!', bpm: 120, key: '4A', dur: 285, thumb: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02a9e63ab423972dd5607cec2e' },
  { id: '3FnDv33WrrMtuEr7hNR3ev', title: 'Boy in Luv', artist: 'BTS', bpm: 128, key: '4A', dur: 230, thumb: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02ab9433cc4b9cda9431be879a' },
];

/** Top /sound decks stay on Kiwi / Only Angel when the carousel library grows. */
export const PINNED_DECK_A_ID = '33SNO8AaciGbNaQFkxvPrW';
export const PINNED_DECK_B_ID = '5Lbsc65org0b85kNsPkluY';

export function djSetToDeckTracks(): DeckTrack[] {
  return DJ_SET_TRACKS.map((t) => ({
    id: t.id,
    spotifyId: t.spotifyId,
    title: t.title,
    artist: t.artist,
    album: t.album,
    bpm: t.bpm ?? 120,
    key: t.key ?? '—',
    dur: t.durationSec ?? 200,
    thumb: t.cover,
  }));
}

/**
 * Everything shown in the /sound deck carousel, most recently added upfront
 * (newest first), with duplicate track IDs automatically dropped.
 * Source arrays remain append-only so /addmusic appends at the end;
 * DECK_LIBRARY_TRACKS is prepended (newest first) so the carousel leads with
 * what was just added.
 */
export function allDeckTracks(): DeckTrack[] {
  // Newest-first: DECK_LIBRARY_TRACKS is prepended (newest at index 0),
  // and the handoff set follows. The old reverse() was for append-only arrays.
  const combined = [...DECK_LIBRARY_TRACKS, ...djSetToDeckTracks()];
  const seen = new Set<string>();
  const deduped: DeckTrack[] = [];
  for (const track of combined) {
    if (seen.has(track.id)) continue;
    seen.add(track.id);
    deduped.push(track);
  }
  return deduped;
}
