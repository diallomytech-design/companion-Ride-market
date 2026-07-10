import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  Animated,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';
import { rateDriverAsPassenger } from '@companion/shared';

export function RatingScreen({ navigation, route }: any) {
  const theme = useTheme();
  const { t } = useTranslation('rating');
  const { participantName, tripId } = route?.params || {};
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const scaleAnim = React.useRef(new Animated.Value(1)).current;

  const handleStarPress = (star: number) => {
    setRating(star);
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 1.2,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleSubmitReview = async () => {
    if (rating === 0) {
      Alert.alert(t('alerts.ratingRequiredTitle'), t('alerts.ratingRequiredMessage'));
      return;
    }
    if (!tripId) {
      Alert.alert(t('alerts.missingTripTitle'), t('alerts.missingTripMessage'));
      return;
    }

    setIsSubmitting(true);
    const { error } = await rateDriverAsPassenger(tripId, rating, review);
    setIsSubmitting(false);

    if (error) {
      Alert.alert(t('alerts.missingTripTitle'), (error as any)?.message || t('alerts.submitErrorFallback'));
      return;
    }

    Alert.alert(
      t('alerts.reviewSubmittedTitle'),
      t('alerts.reviewSubmittedMessage', { name: participantName, count: rating }),
      [
        {
          text: t('alerts.ok'),
          onPress: () => navigation.goBack(),
        },
      ]
    );
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
          {t('title')}
        </Text>

        {/* Participant Info */}
        <View style={styles.participantSection}>
          <View
            style={[
              styles.participantImage,
              { borderColor: theme.colors.lime },
            ]}
          >
            <Text style={styles.participantInitial}>
              {participantName?.charAt(0) || t('defaultInitial')}
            </Text>
          </View>
          <Text style={[styles.participantName, { color: theme.colors.textPrimary }]}>
            {participantName}
          </Text>
        </View>

        {/* Star Rating */}
        <View style={styles.ratingSection}>
          <Text style={[styles.ratingLabel, { color: theme.colors.textSecondary }]}>
            {t('rateThisDriver')}
          </Text>

          <View style={styles.starsContainer}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity
                key={star}
                onPress={() => handleStarPress(star)}
                style={styles.starButton}
              >
                <Animated.Text
                  style={[
                    styles.star,
                    star <= rating && { color: theme.colors.lime },
                    star === rating && { transform: [{ scale: scaleAnim }] },
                  ]}
                >
                  ⭐
                </Animated.Text>
              </TouchableOpacity>
            ))}
          </View>

          {rating > 0 && (
            <Text style={[styles.ratingText, { color: theme.colors.lime }]}>
              {t(`stars.${rating}`)}
            </Text>
          )}
        </View>

        {/* Review Text */}
        <View style={styles.reviewSection}>
          <Text style={[styles.reviewLabel, { color: theme.colors.textSecondary }]}>
            {t('shareFeedback')}
          </Text>
          <TextInput
            style={[
              styles.reviewInput,
              {
                backgroundColor: theme.colors.surface,
                color: theme.colors.textPrimary,
                borderColor: theme.colors.border,
              },
            ]}
            placeholder={t('reviewPlaceholder')}
            placeholderTextColor={theme.colors.textHint}
            value={review}
            onChangeText={setReview}
            multiline
            maxLength={300}
          />
          <Text style={[styles.charCount, { color: theme.colors.textHint }]}>
            {t('charCount', { count: review.length })}
          </Text>
        </View>

        {/* Suggestions */}
        <View style={styles.suggestionsSection}>
          {[
            { emoji: '👍', text: t('suggestions.professional') },
            { emoji: '🚗', text: t('suggestions.cleanVehicle') },
            { emoji: '⏰', text: t('suggestions.onTime') },
            { emoji: '😊', text: t('suggestions.friendly') },
          ].map((suggestion, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.suggestionChip,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
              ]}
              onPress={() =>
                setReview((prev) => `${prev}${prev ? ' ' : ''}${suggestion.text}`)
              }
            >
              <Text style={styles.suggestionEmoji}>{suggestion.emoji}</Text>
              <Text style={[styles.suggestionText, { color: theme.colors.textPrimary }]}>
                {suggestion.text}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Submit Button */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[
            styles.submitButton,
            { backgroundColor: rating > 0 ? theme.colors.lime : theme.colors.textHint },
          ]}
          onPress={handleSubmitReview}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color={rating > 0 ? '#1F1F1F' : '#FFF'} />
          ) : (
            <Text
              style={[
                styles.submitButtonText,
                { color: rating > 0 ? '#1F1F1F' : '#FFF' },
              ]}
            >
              {t('submitReview')}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 32,
  },
  participantSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  participantImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  participantInitial: {
    fontSize: 32,
    fontWeight: '700',
  },
  participantName: {
    fontSize: 18,
    fontWeight: '700',
  },
  ratingSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  ratingLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 20,
  },
  starsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 16,
  },
  starButton: {
    padding: 8,
  },
  star: {
    fontSize: 40,
    color: '#CCCCCC',
  },
  ratingText: {
    fontSize: 16,
    fontWeight: '700',
  },
  reviewSection: {
    marginBottom: 32,
  },
  reviewLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  reviewInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    minHeight: 120,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 12,
    marginTop: 8,
    textAlign: 'right',
  },
  suggestionsSection: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionChip: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  suggestionEmoji: {
    fontSize: 16,
  },
  suggestionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  buttonContainer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  submitButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
