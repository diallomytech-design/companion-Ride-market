import React, { useState } from 'react';
import { Modal, View, Text, TouchableOpacity, TextInput, StyleSheet, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeProvider';
import { OTHER_CANCELLATION_REASON, type CancellationReason } from '@companion/shared';

interface CancellationReasonModalProps {
  visible: boolean;
  reasons: CancellationReason[];
  previewMessage?: string;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

// Required reason picker shown before any cancellation completes - the
// modal itself is the confirmation step (no separate "are you sure").
// Selecting "Other" requires typing a short explanation before "Confirm"
// enables, matching Uber/Lyft's mandatory cancellation-reason UX.
export function CancellationReasonModal({
  visible,
  reasons,
  previewMessage,
  isSubmitting = false,
  onClose,
  onConfirm,
}: CancellationReasonModalProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [selected, setSelected] = useState<string | null>(null);
  const [otherText, setOtherText] = useState('');

  const isOther = selected === OTHER_CANCELLATION_REASON;
  const canConfirm = !!selected && (!isOther || otherText.trim().length > 0);

  const handleClose = () => {
    setSelected(null);
    setOtherText('');
    onClose();
  };

  const handleConfirm = () => {
    if (!canConfirm) return;
    // `selected` (and this "Other: " prefix) is the `code` persisted to
    // Postgres, not display text - stays English regardless of UI language.
    // See packages/shared/src/domain/cancellationReasons.ts.
    const finalReason = isOther ? `Other: ${otherText.trim()}` : (selected as string);
    onConfirm(finalReason);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={[styles.overlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
        <View style={[styles.sheet, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>{t('cancellationModal.title')}</Text>

          {previewMessage ? (
            <View style={[styles.previewBox, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}>
              <Text style={[styles.previewText, { color: theme.colors.textSecondary }]}>{previewMessage}</Text>
            </View>
          ) : null}

          {reasons.map((reason) => {
            const isSelected = selected === reason.code;
            return (
              <TouchableOpacity
                key={reason.code}
                style={[
                  styles.reasonRow,
                  { borderColor: isSelected ? theme.colors.lime : theme.colors.border },
                ]}
                onPress={() => setSelected(reason.code)}
              >
                <View
                  style={[
                    styles.radio,
                    { borderColor: isSelected ? theme.colors.lime : theme.colors.textTertiary },
                  ]}
                >
                  {isSelected && <View style={[styles.radioDot, { backgroundColor: theme.colors.lime }]} />}
                </View>
                <Text style={[styles.reasonText, { color: theme.colors.textPrimary }]}>
                  {t(reason.i18nKey, { ns: 'shared' })}
                </Text>
              </TouchableOpacity>
            );
          })}

          {isOther && (
            <TextInput
              style={[
                styles.input,
                { backgroundColor: theme.colors.background, color: theme.colors.textPrimary, borderColor: theme.colors.border },
              ]}
              placeholder={t('cancellationModal.explainPlaceholder') ?? undefined}
              placeholderTextColor={theme.colors.textHint}
              value={otherText}
              onChangeText={setOtherText}
              multiline
              maxLength={300}
            />
          )}

          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={handleClose} disabled={isSubmitting}>
              <Text style={[styles.cancelBtnText, { color: theme.colors.textSecondary }]}>{t('cancellationModal.neverMind')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.confirmBtn,
                { backgroundColor: theme.colors.error, opacity: canConfirm && !isSubmitting ? 1 : 0.5 },
              ]}
              onPress={handleConfirm}
              disabled={!canConfirm || isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.confirmBtnText}>{t('cancellationModal.confirm')}</Text>
              )}
            </TouchableOpacity>
          </View>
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
    marginBottom: 12,
  },
  previewBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginBottom: 16,
  },
  previewText: {
    fontSize: 13,
    lineHeight: 18,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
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
  reasonText: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    minHeight: 70,
    textAlignVertical: 'top',
    marginTop: 4,
    marginBottom: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  confirmBtn: {
    flex: 1.5,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
