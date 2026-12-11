import type { Playlist, PlaylistGroup } from '../types/music';

const SAMPLE_TRACK_IDS = new Set([
  'trk-nocturne-01', 'trk-horizon-02', 'trk-midnight-03',
  'trk-aurora-04', 'trk-timber-05', 'trk-nocturne-06',
]);
const SAMPLE_PLAYLIST_IDS = new Set(['pl-flac-ref', 'pl-bass-check', 'pl-late-night', 'pl-deep-work']);
const SAMPLE_GROUP_IDS = new Set(['grp-master', 'grp-mood']);

export function removeSamplePlaylists(playlists: Playlist[]): Playlist[] {
  return playlists
    .map((playlist) => ({
      ...playlist,
      trackIds: playlist.trackIds.filter((id) => !SAMPLE_TRACK_IDS.has(id)),
    }))
    .filter((playlist) => !SAMPLE_PLAYLIST_IDS.has(playlist.id) || playlist.trackIds.length > 0);
}

export function removeSampleGroups(groups: PlaylistGroup[], playlists: Playlist[]): PlaylistGroup[] {
  const usedGroupIds = new Set(playlists.map((playlist) => playlist.groupId));
  return groups.filter((group) => !SAMPLE_GROUP_IDS.has(group.id) || usedGroupIds.has(group.id));
}
