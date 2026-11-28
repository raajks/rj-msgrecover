const memoryStore: { messages: any[]; sync_queue: any[] } = {
  messages: [],
  sync_queue: [],
};

export const openDatabaseAsync = jest.fn().mockResolvedValue({
  execAsync: jest.fn().mockResolvedValue(undefined),
  runAsync: jest.fn().mockImplementation(async (sql: string, ...args: any[]) => {
    if (sql.includes('INSERT') && sql.includes('INTO messages')) {
      const existingIdx = memoryStore.messages.findIndex((m) => m.id === args[0]);
      const obj = {
        id: args[0],
        source_package: args[1],
        source_app_name: args[2],
        sender_name: args[3],
        conversation_title: args[4],
        message_text_encrypted: args[5],
        message_type: args[6],
        received_at: args[7],
        captured_at: args[8],
        deletion_status: args[9],
        is_group_conversation: args[10],
        capture_completeness: args[11],
        is_favorite: args[12],
        backup_status: args[13],
        attachment_uri: args[14],
        attachment_mime_type: args[15],
        created_at: args[16],
        updated_at: args[17],
      };
      if (existingIdx >= 0) {
        memoryStore.messages[existingIdx] = obj;
      } else {
        memoryStore.messages.push(obj);
      }
    } else if (sql.includes('INSERT') && sql.includes('INTO sync_queue')) {
      memoryStore.sync_queue.push({
        id: args[0],
        record_id: args[1],
        record_type: args[2],
        payload: args[3],
        status: args[4],
        retry_count: args[5],
        created_at: args[6],
      });
    } else if (sql.includes('DELETE FROM messages WHERE id =')) {
      const id = args[0];
      memoryStore.messages = memoryStore.messages.filter((m) => m.id !== id);
    } else if (sql.includes('UPDATE messages SET is_favorite')) {
      const fav = args[0];
      const id = args[1];
      const item = memoryStore.messages.find((m) => m.id === id);
      if (item) item.is_favorite = fav;
    } else if (sql.includes('UPDATE messages SET backup_status')) {
      const status = args[0];
      const updatedAt = args[1];
      const id = args[2];
      const item = memoryStore.messages.find((m) => m.id === id);
      if (item) {
        item.backup_status = status;
        item.updated_at = updatedAt;
      }
    } else if (sql.includes('DELETE FROM sync_queue WHERE id =')) {
      const id = args[0];
      memoryStore.sync_queue = memoryStore.sync_queue.filter((q) => q.id !== id);
    } else if (sql.includes('UPDATE sync_queue SET status =')) {
      const err = args[0];
      const id = args[1];
      const item = memoryStore.sync_queue.find((q) => q.id === id);
      if (item) {
        item.status = 'failed';
        item.retry_count = (item.retry_count || 0) + 1;
        item.last_error = err;
      }
    }
    return { changes: 1, lastInsertRowId: 1 };
  }),
  getAllAsync: jest.fn().mockImplementation(async (sql: string, ...args: any[]) => {
    if (sql.includes('FROM messages')) {
      return [...memoryStore.messages];
    }
    if (sql.includes('FROM sync_queue')) {
      return [...memoryStore.sync_queue];
    }
    return [];
  }),
  getFirstAsync: jest.fn().mockImplementation(async (sql: string, ...args: any[]) => {
    if (sql.includes('FROM messages WHERE id =')) {
      const id = args[0];
      const found = memoryStore.messages.find((m) => m.id === id);
      return found || null;
    }
    return null;
  }),
});
