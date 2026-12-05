import React from 'react';
import { MediaCategoryList } from '../../src/components/MediaCategoryList';

export default function AudioArchiveScreen() {
  return (
    <MediaCategoryList
      categories={['audio', 'voice_note']}
      layout="list"
      emptyIcon="🎤"
      emptyTitle="No voice notes or audio yet"
      emptySubtitle="Voice messages and audio files received in chats are saved here. Tap to play."
    />
  );
}
