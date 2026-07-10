import React from 'react';
import { View, Text, Modal, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';
import { OfferCard, type OfferCardData } from '../offers/OfferCard';

interface IncomingOfferPopupProps {
  offer: OfferCardData | null;
  queueLength: number;
  isProcessing: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export function IncomingOfferPopup({
  offer,
  queueLength,
  isProcessing,
  onAccept,
  onDecline,
}: IncomingOfferPopupProps) {
  const theme = useTheme();
  const { t } = useTranslation('home');

  return (
    <Modal visible={!!offer} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
              {t('offerPopup.title')}
            </Text>
            {queueLength > 1 ? (
              <Text style={[styles.queueText, { color: theme.colors.textSecondary }]}>
                {t('offerPopup.moreWaiting', { count: queueLength - 1 })}
              </Text>
            ) : null}
          </View>

          {offer ? (
            <OfferCard
              offer={offer}
              isProcessing={isProcessing}
              onAccept={onAccept}
              onDecline={onDecline}
            />
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    backgroundColor: '#1A1A1A',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignSelf: 'center',
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  queueText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
