import React from 'react';
import { MediaCategoryList } from '../../src/components/MediaCategoryList';

export default function ImagesArchiveScreen() {
  return (
    <MediaCategoryList
      categories={['image']}
      layout="grid"
      emptyIcon="🖼️"
      emptyTitle="No photos saved yet"
      emptySubtitle="Photos received on WhatsApp / Telegram are copied here as soon as they download, so they stay even if the sender deletes them."
    />
  );
}
