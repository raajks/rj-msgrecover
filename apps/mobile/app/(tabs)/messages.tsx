import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { DarkThemeColors } from '../../src/theme/colors';

export default function MessagesScreen() {
  const emptyState = (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyTitle}>No Archived Messages Yet</Text>
      <Text style={styles.emptyText}>
        Messages captured legitimately from notifications will appear here chronologically.
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={[]}
        renderItem={null}
        ListEmptyComponent={emptyState}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DarkThemeColors.background,
  },
  listContent: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: DarkThemeColors.primaryText,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: DarkThemeColors.secondaryText,
    textAlign: 'center',
    lineHeight: 20,
  },
});
