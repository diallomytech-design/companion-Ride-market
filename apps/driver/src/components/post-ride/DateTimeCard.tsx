import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Modal } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';
import { MonthlyCalendar } from '../MonthlyCalendar';

interface DateTimeCardProps {
  departure: Date;
  estimatedArrival: Date;
  onDepartureChange: (date: Date) => void;
}

type ActiveMode = 'date' | 'time' | null;

function formatDate(date: Date) {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatTime(date: Date) {
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function withDate(base: Date, datePart: Date) {
  const next = new Date(base);
  next.setFullYear(datePart.getFullYear(), datePart.getMonth(), datePart.getDate());
  return next;
}

function withTime(base: Date, timePart: Date) {
  const next = new Date(base);
  next.setHours(timePart.getHours(), timePart.getMinutes());
  return next;
}

export function DateTimeCard({ departure, estimatedArrival, onDepartureChange }: DateTimeCardProps) {
  const theme = useTheme();
  const { t } = useTranslation('postRide');
  const [activeMode, setActiveMode] = useState<ActiveMode>(null);

  const closePicker = () => setActiveMode(null);

  const handleCalendarSelect = (date: Date) => {
    onDepartureChange(withDate(departure, date));
    closePicker();
  };

  const handleTimeChange = (event: any, selected?: Date) => {
    if (Platform.OS === 'android') closePicker();
    if (!selected) return;
    onDepartureChange(withTime(departure, selected));
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.colors.surfaceElevated, borderColor: theme.colors.border },
      ]}
    >
      <View>
        <Text style={[styles.rowLabel, { color: theme.colors.textHint }]}>{t('dateTime.departure')}</Text>
        <View style={styles.chipRow}>
          <Chip label={formatDate(departure)} icon="📅" onPress={() => setActiveMode('date')} />
          <Chip label={formatTime(departure)} icon="🕐" onPress={() => setActiveMode('time')} />
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

      <View>
        <Text style={[styles.rowLabel, { color: theme.colors.textHint }]}>{t('dateTime.estimatedArrival')}</Text>
        <Text style={[styles.estimateText, { color: theme.colors.textSecondary }]}>
          {formatDate(estimatedArrival)} · {formatTime(estimatedArrival)}
        </Text>
      </View>

      {/* Monthly calendar modal for departure date */}
      <Modal visible={activeMode === 'date'} transparent animationType="fade" onRequestClose={closePicker}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={closePicker}>
          <TouchableOpacity activeOpacity={1} style={styles.modalContent}>
            <MonthlyCalendar
              selectedDate={departure}
              onDateSelect={handleCalendarSelect}
              minimumDate={new Date()}
            />
            <TouchableOpacity
              onPress={closePicker}
              style={[styles.closeButton, { backgroundColor: theme.colors.lime }]}
            >
              <Text style={styles.closeButtonText}>{t('dateTime.close')}</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Native time picker for departure time */}
      {activeMode === 'time' && (
        <DateTimePicker
          value={departure}
          mode="time"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleTimeChange}
        />
      )}
      {activeMode === 'time' && Platform.OS === 'ios' && (
        <TouchableOpacity
          onPress={closePicker}
          style={[styles.doneButton, { backgroundColor: theme.colors.lime }]}
        >
          <Text style={styles.doneButtonText}>{t('dateTime.done')}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function Chip({ label, icon, onPress }: { label: string; icon: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
      ]}
    >
      <Text style={styles.chipIcon}>{icon}</Text>
      <Text style={[styles.chipLabel, { color: theme.colors.textPrimary }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  rowLabel: {
    fontSize: 11,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  chipIcon: {
    fontSize: 13,
  },
  chipLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  estimateText: {
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
  doneButton: {
    marginTop: 10,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  doneButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F1F1F',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 360,
    gap: 12,
  },
  closeButton: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F1F1F',
  },
});
