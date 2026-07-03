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
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

export function RatingScreen({ navigation, route }: any) {
  const theme = useTheme();
  const { participantName, participantImage, tripId } = route?.params || {};
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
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

  const handleSubmitReview = () => {
    if (rating === 0) {
      Alert.alert('Rating Required', 'Please select a star rating');
      return;
    }

    Alert.alert(
      '✓ Review Submitted',
      `You rated ${participantName} ${rating} star${rating > 1 ? 's' : ''}`,
      [
        {
          text: 'OK',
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
          How was your trip?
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
              {participantName?.charAt(0) || 'P'}
            </Text>
          </View>
          <Text style={[styles.participantName, { color: theme.colors.textPrimary }]}>
            {participantName}
          </Text>
        </View>

        {/* Star Rating */}
        <View style={styles.ratingSection}>
          <Text style={[styles.ratingLabel, { color: theme.colors.textSecondary }]}>
            Rate this {participantName?.includes('Driver') ? 'driver' : 'passenger'}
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
              {['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'][rating]}
            </Text>
          )}
        </View>

        {/* Review Text */}
        <View style={styles.reviewSection}>
          <Text style={[styles.reviewLabel, { color: theme.colors.textSecondary }]}>
            Share feedback (optional)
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
            placeholder="Tell us about your experience..."
            placeholderTextColor={theme.colors.textHint}
            value={review}
            onChangeText={setReview}
            multiline
            maxLength={300}
          />
          <Text style={[styles.charCount, { color: theme.colors.textHint }]}>
            {review.length}/300
          </Text>
        </View>

        {/* Suggestions */}
        <View style={styles.suggestionsSection}>
          {[
            { emoji: '👍', text: 'Professional' },
            { emoji: '🚗', text: 'Clean Vehicle' },
            { emoji: '⏰', text: 'On Time' },
            { emoji: '😊', text: 'Friendly' },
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
        >
          <Text
            style={[
              styles.submitButtonText,
              { color: rating > 0 ? '#1F1F1F' : '#FFF' },
            ]}
          >
            Submit Review
          </Text>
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
