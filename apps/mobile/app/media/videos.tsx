import React from 'react';
import { MediaCategoryList } from '../../src/components/MediaCategoryList';

export default function VideosArchiveScreen() {
  return (
    <MediaCategoryList
      categories={['video']}
      layout="grid"
      emptyIcon="🎬"
      emptyTitle="No videos saved yet"
      emptySubtitle="Videos and GIFs received in chats are copied here once the chat app downloads them."
    />
  );
}
