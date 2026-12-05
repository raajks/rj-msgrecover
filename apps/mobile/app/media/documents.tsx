import React from 'react';
import { MediaCategoryList } from '../../src/components/MediaCategoryList';

export default function DocumentsArchiveScreen() {
  return (
    <MediaCategoryList
      categories={['document', 'other']}
      layout="list"
      emptyIcon="📄"
      emptyTitle="No documents saved yet"
      emptySubtitle="PDF, Word, Excel and other files received in chats are saved here. Tap a file to open, save to phone or share."
    />
  );
}
