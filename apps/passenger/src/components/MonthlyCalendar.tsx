import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';

interface MonthlyCalendarProps {
  onDateSelect: (date: Date) => void;
  selectedDate: Date;
  minimumDate?: Date;
}

export function MonthlyCalendar({
  onDateSelect,
  selectedDate,
  minimumDate = new Date(),
}: MonthlyCalendarProps) {
  const theme = useTheme();
  const { i18n } = useTranslation();
  const [displayMonth, setDisplayMonth] = useState(new Date(selectedDate));

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const isDateSelectable = (date: Date) => {
    const dateWithoutTime = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const minimumWithoutTime = new Date(
      minimumDate.getFullYear(),
      minimumDate.getMonth(),
      minimumDate.getDate()
    );
    return dateWithoutTime >= minimumWithoutTime;
  };

  const isDateSelected = (date: Date) => {
    return (
      date.getDate() === selectedDate.getDate() &&
      date.getMonth() === selectedDate.getMonth() &&
      date.getFullYear() === selectedDate.getFullYear()
    );
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const generateCalendarDays = () => {
    const daysInMonth = getDaysInMonth(displayMonth);
    const firstDay = getFirstDayOfMonth(displayMonth);
    const days: (number | null)[] = [];

    // Add empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }

    // Add all days of month
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }

    return days;
  };

  const handleDateSelect = (dayNumber: number) => {
    const selectedDateObj = new Date(
      displayMonth.getFullYear(),
      displayMonth.getMonth(),
      dayNumber
    );

    if (isDateSelectable(selectedDateObj)) {
      onDateSelect(selectedDateObj);
    }
  };

  const handlePreviousMonth = () => {
    setDisplayMonth(new Date(displayMonth.getFullYear(), displayMonth.getMonth() - 1));
  };

  const handleNextMonth = () => {
    setDisplayMonth(new Date(displayMonth.getFullYear(), displayMonth.getMonth() + 1));
  };

  const calendarDays = generateCalendarDays();
  const monthNames = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(i18n.language, { month: 'long' });
    return Array.from({ length: 12 }, (_, month) => formatter.format(new Date(2000, month, 1)));
  }, [i18n.language]);
  const dayNames = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(i18n.language, { weekday: 'short' });
    // 2000-01-02 is a Sunday, so offsetting from it walks Sun..Sat regardless of locale
    return Array.from({ length: 7 }, (_, day) => formatter.format(new Date(2000, 0, 2 + day)));
  }, [i18n.language]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      {/* Header with Month/Year and Navigation */}
      <View
        style={[
          styles.header,
          { borderBottomColor: theme.colors.border },
        ]}
      >
        <TouchableOpacity onPress={handlePreviousMonth} style={styles.navButton}>
          <Text style={[styles.navButtonText, { color: theme.colors.lime }]}>‹</Text>
        </TouchableOpacity>

        <View style={styles.monthYearContainer}>
          <Text style={[styles.monthYearText, { color: theme.colors.textPrimary }]}>
            {monthNames[displayMonth.getMonth()]} {displayMonth.getFullYear()}
          </Text>
        </View>

        <TouchableOpacity onPress={handleNextMonth} style={styles.navButton}>
          <Text style={[styles.navButtonText, { color: theme.colors.lime }]}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Day names header */}
      <View style={styles.dayNamesRow}>
        {dayNames.map((day) => (
          <View key={day} style={styles.dayNameCell}>
            <Text style={[styles.dayNameText, { color: theme.colors.textSecondary }]}>
              {day}
            </Text>
          </View>
        ))}
      </View>

      {/* Calendar grid */}
      <View style={styles.calendarGrid}>
        {calendarDays.map((day, index) => {
          if (day === null) {
            return <View key={`empty-${index}`} style={styles.dayCell} />;
          }

          const dateObj = new Date(displayMonth.getFullYear(), displayMonth.getMonth(), day);
          const isSelectable = isDateSelectable(dateObj);
          const selected = isDateSelected(dateObj);
          const todayDate = isToday(dateObj);

          return (
            <TouchableOpacity
              key={day}
              style={[
                styles.dayCell,
                selected && [styles.selectedDay, { backgroundColor: theme.colors.lime }],
                todayDate && !selected && [
                  styles.todayDay,
                  { borderColor: theme.colors.lime },
                ],
              ]}
              onPress={() => handleDateSelect(day)}
              disabled={!isSelectable}
            >
              <Text
                style={[
                  styles.dayText,
                  selected
                    ? { color: '#1F1F1F', fontWeight: '700' }
                    : { color: isSelectable ? theme.colors.textPrimary : theme.colors.textHint },
                  todayDate && !selected && { color: theme.colors.lime, fontWeight: '600' },
                ]}
              >
                {day}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: 'hidden',
    maxHeight: 420,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  navButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  navButtonText: {
    fontSize: 24,
    fontWeight: '600',
  },
  monthYearContainer: {
    flex: 1,
    alignItems: 'center',
  },
  monthYearText: {
    fontSize: 16,
    fontWeight: '700',
  },
  dayNamesRow: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingVertical: 12,
    gap: 2,
  },
  dayNameCell: {
    flex: 1,
    alignItems: 'center',
  },
  dayNameText: {
    fontSize: 12,
    fontWeight: '600',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 8,
    paddingBottom: 12,
    gap: 2,
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
  },
  selectedDay: {
    borderRadius: 8,
  },
  todayDay: {
    borderWidth: 2,
  },
});
