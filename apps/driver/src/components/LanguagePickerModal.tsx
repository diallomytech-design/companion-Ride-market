import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeProvider';
import { changeAppLanguage, SUPPORTED_LANGUAGES, type SupportedLanguage } from '../i18n';

interface LanguagePickerModalProps {
  visible: boolean;
  onClose: () => void;
}

export function LanguagePickerModal({ visible, onClose }: LanguagePickerModalProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();

  const handleSelect = async (language: SupportedLanguage) => {
    if (language !== i18n.language) {
      await changeAppLanguage(language);
    }
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
        <View style={[styles.sheet, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>{t('language.title')}</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>{t('language.subtitle')}</Text>

          {SUPPORTED_LANGUAGES.map((language) => {
            const isSelected = i18n.language === language;
            return (
              <TouchableOpacity
                key={language}
                style={[
                  styles.optionRow,
                  { borderColor: isSelected ? theme.colors.lime : theme.colors.border },
                ]}
                onPress={() => handleSelect(language)}
              >
                <View
                  style={[
                    styles.radio,
                    { borderColor: isSelected ? theme.colors.lime : theme.colors.textTertiary },
                  ]}
                >
                  {isSelected && <View style={[styles.radioDot, { backgroundColor: theme.colors.lime }]} />}
                </View>
                <Text style={[styles.optionText, { color: theme.colors.textPrimary }]}>
                  {t(`language.${language}`)}
                </Text>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={[styles.closeBtnText, { color: theme.colors.textSecondary }]}>{t('cancel')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 32,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    marginBottom: 16,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 10,
    marginBottom: 8,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  optionText: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
  closeBtn: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  closeBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
