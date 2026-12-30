export function serializeUser(user, { includeEmail = true } = {}) {
  return {
    id: user.id,
    name: user.name,
    ...(includeEmail ? { email: user.email } : {}),
    avatarUrl: user.avatar_data || null,
    profileSongAudioUrl: user.profile_song_audio_url || null,
    profileSongCoverUrl: user.profile_song_cover_url || null,
    profileSongTitle: user.profile_song_title || null,
    profileSongTrackId: user.profile_song_track_id ?? null,
    profileSongArtistName: user.profile_song_artist_name || null,
    profileSongStartTime: user.profile_song_start_time ?? 0,
    profileSongEndTime: user.profile_song_end_time ?? 30,
    profileColor: user.profile_color || null,
    createdAt: user.created_at,
  };
}

export function serializeDiary(diary, userId) {
  if (!diary) return null;

  const isCreator = diary.user1_id === userId;
  const isActive = Boolean(diary.user2_id);
  const members = [
    {
      id: diary.user1_id,
      name: diary.user1_name,
      avatarUrl: diary.user1_avatar || null,
    },
  ];

  if (diary.user2_id) {
    members.push({
      id: diary.user2_id,
      name: diary.user2_name,
      avatarUrl: diary.user2_avatar || null,
    });
  }

  const partner = isActive
    ? {
        id: isCreator ? diary.user2_id : diary.user1_id,
        name: isCreator ? diary.user2_name : diary.user1_name,
        avatarUrl: isCreator ? diary.user2_avatar || null : diary.user1_avatar || null,
      }
    : null;

  return {
    id: diary.id,
    status: isActive ? 'active' : 'pending',
    createdAt: diary.created_at,
    members,
    partner,
    // O código só é exposto para quem criou e enquanto o diário está incompleto.
    inviteCode: isCreator && !isActive ? diary.invite_code : null,
  };
}

export function serializeReview(review) {
  return {
    id: review.id,
    userId: review.user_id,
    rating: review.rating,
    comment: review.comment,
    watchedAt: review.watched_at || null,
    createdAt: review.created_at,
    updatedAt: review.updated_at,
  };
}
