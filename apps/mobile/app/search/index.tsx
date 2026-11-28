import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { useTheme } from '../../src/theme/ThemeContext';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import { Badge } from '../../src/components/Badge';

const APPS_LIST = ['All Apps', 'WhatsApp', 'Telegram', 'Messenger', 'Instagram', 'Messages'];
const MEDIA_CATEGORIES = ['All', 'Text Only', 'Images', 'Videos', 'Documents', 'Audio'];
const SORT_OPTIONS = ['Newest First', 'Oldest First'];

export default function SearchScreen() {
  const { colors } = useTheme();

  const [query, setQuery] = useState('');
  const [selectedApp, setSelectedApp] = useState('All Apps');
  const [selectedMedia, setSelectedMedia] = useState('All');
  const [selectedSort, setSelectedSort] = useState('Newest First');
  const [backupOnly, setBackupOnly] = useState(false);

  const handleReset = () => {
    setQuery('');
    setSelectedApp('All Apps');
    setSelectedMedia('All');
    setSelectedSort('Newest First');
    setBackupOnly(false);
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      {/* Search Input Bar */}
      <View style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.primaryAccent }]}>
        <Text style={{ fontSize: 18, marginRight: 8 }}>🔍</Text>
        <TextInput
          placeholder="Search by sender, keyword, or text..."
          placeholderTextColor={colors.secondaryText}
          value={query}
          onChangeText={setQuery}
          style={[styles.input, { color: colors.primaryText }]}
        />
        {query ? (
          <TouchableOpacity onPress={() => setQuery('')}>
            <Text style={{ color: colors.secondaryText, fontSize: 16 }}>✕</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filter 1: Applications */}
      <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>Source Application</Text>
      <View style={styles.pillContainer}>
        {APPS_LIST.map((app) => {
          const isSelected = app === selectedApp;
          return (
            <TouchableOpacity
              key={app}
              onPress={() => setSelectedApp(app)}
              style={[
                styles.pill,
                {
                  backgroundColor: isSelected ? colors.primaryAccent : colors.surface,
                  borderColor: isSelected ? colors.primaryAccent : colors.cardBorder,
                },
              ]}
            >
              <Text style={[styles.pillText, { color: isSelected ? '#FFFFFF' : colors.primaryText }]}>
                {app}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Filter 2: Media Category */}
      <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>Attachment Type</Text>
      <View style={styles.pillContainer}>
        {MEDIA_CATEGORIES.map((cat) => {
          const isSelected = cat === selectedMedia;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => setSelectedMedia(cat)}
              style={[
                styles.pill,
                {
                  backgroundColor: isSelected ? colors.primaryAccent : colors.surface,
                  borderColor: isSelected ? colors.primaryAccent : colors.cardBorder,
                },
              ]}
            >
              <Text style={[styles.pillText, { color: isSelected ? '#FFFFFF' : colors.primaryText }]}>
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Filter 3: Sort Order */}
      <Text style={[styles.sectionTitle, { color: colors.primaryText }]}>Sort By</Text>
      <View style={styles.pillContainer}>
        {SORT_OPTIONS.map((sort) => {
          const isSelected = sort === selectedSort;
          return (
            <TouchableOpacity
              key={sort}
              onPress={() => setSelectedSort(sort)}
              style={[
                styles.pill,
                {
                  backgroundColor: isSelected ? colors.primaryAccent : colors.surface,
                  borderColor: isSelected ? colors.primaryAccent : colors.cardBorder,
                },
              ]}
            >
              <Text style={[styles.pillText, { color: isSelected ? '#FFFFFF' : colors.primaryText }]}>
                {sort}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Filter 4: Backup Status Check */}
      <Card
        variant="outlined"
        onPress={() => setBackupOnly(!backupOnly)}
        style={[styles.toggleCard, { borderColor: backupOnly ? colors.primaryAccent : colors.cardBorder }]}
      >
        <View style={styles.toggleRow}>
          <View>
            <Text style={[styles.toggleTitle, { color: colors.primaryText }]}>Cloud Backed Records Only</Text>
            <Text style={[styles.toggleSub, { color: colors.secondaryText }]}>Filter out records waiting in offline queue</Text>
          </View>
          <Badge label={backupOnly ? 'ENABLED' : 'OFF'} variant={backupOnly ? 'success' : 'neutral'} size="sm" />
        </View>
      </Card>

      {/* Action Buttons */}
      <View style={styles.buttonRow}>
        <Button
          title="Reset Filters"
          onPress={handleReset}
          variant="outline"
          style={{ flex: 1 }}
        />
        <Button
          title="Apply Search"
          onPress={() => {}}
          variant="primary"
          style={{ flex: 1.5 }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 20,
  },
  input: {
    flex: 1,
    fontSize: 15,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
    marginTop: 6,
  },
  pillContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  pill: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  toggleCard: {
    padding: 14,
    marginBottom: 24,
    marginTop: 6,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  toggleSub: {
    fontSize: 12,
    marginTop: 2,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
});
