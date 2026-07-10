import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';
import { useSessionStore } from '@/store/session.store';
import * as ImagePicker from 'expo-image-picker';

type OnboardingStep = 'welcome' | 'profile' | 'identity' | 'verification' | 'ready';

export function OnboardingScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('onboarding');
  const completeOnboarding = useSessionStore((s) => s.completeOnboarding);
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('welcome');
  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    profileImage: null as string | null,
  });
  const [idData, setIdData] = useState({
    idFront: null as string | null,
    idBack: null as string | null,
    idType: 'license',
  });

  const handleProfileImagePick = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('alerts.permissionNeeded.title'), t('alerts.permissionNeeded.message'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setProfileData({ ...profileData, profileImage: result.assets[0].uri });
    }
  };

  const handleIDImagePick = async (side: 'front' | 'back') => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('alerts.permissionNeeded.title'), t('alerts.permissionNeeded.message'));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (!result.canceled) {
      setIdData({
        ...idData,
        [side === 'front' ? 'idFront' : 'idBack']: result.assets[0].uri,
      });
    }
  };

  const handleNext = async () => {
    if (currentStep === 'welcome') {
      setCurrentStep('profile');
    } else if (currentStep === 'profile') {
      if (!profileData.firstName || !profileData.lastName || !profileData.phone) {
        Alert.alert(t('alerts.completeProfile.title'), t('alerts.completeProfile.message'));
        return;
      }
      setCurrentStep('identity');
    } else if (currentStep === 'identity') {
      if (!idData.idFront || !idData.idBack) {
        Alert.alert(t('alerts.verifyIdentity.title'), t('alerts.verifyIdentity.message'));
        return;
      }
      setCurrentStep('verification');
    } else if (currentStep === 'verification') {
      setCurrentStep('ready');
    } else if (currentStep === 'ready') {
      try {
        await completeOnboarding();
      } catch (error) {
        Alert.alert(t('alerts.error.title'), t('alerts.error.message'));
        return;
      }
    }
  };

  const handleSkip = () => {
    Alert.alert(t('alerts.skipOnboarding.title'), t('alerts.skipOnboarding.message'), [
      { text: t('alerts.skipOnboarding.cancel'), style: 'cancel' },
      {
        text: t('alerts.skipOnboarding.skip'),
        onPress: async () => {
          try {
            await completeOnboarding();
          } catch (error) {
            Alert.alert(t('alerts.error.title'), t('alerts.error.message'));
          }
        },
      },
    ]);
  };

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
      >
        {/* Progress Indicator */}
        <View style={styles.progressContainer}>
          {(['welcome', 'profile', 'identity', 'verification', 'ready'] as const).map(
            (step, index) => (
              <View
                key={step}
                style={[
                  styles.progressDot,
                  {
                    backgroundColor:
                      ['welcome', 'profile', 'identity', 'verification', 'ready'].indexOf(
                        currentStep
                      ) >= index
                        ? theme.colors.lime
                        : theme.colors.border,
                  },
                ]}
              />
            )
          )}
        </View>

        {/* Welcome Screen */}
        {currentStep === 'welcome' && (
          <View style={styles.content}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../../../assets/images/logo.png')}
                style={styles.logoImageWelcome}
                resizeMode="contain"
              />
            </View>
            <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
              {t('welcome.subtitle')}
            </Text>

            <View style={styles.featuresContainer}>
              {[
                { icon: '🔒', title: t('welcome.features.verifiedDrivers.title'), desc: t('welcome.features.verifiedDrivers.desc') },
                { icon: '💰', title: t('welcome.features.bestPrices.title'), desc: t('welcome.features.bestPrices.desc') },
                { icon: '⭐', title: t('welcome.features.safeReliable.title'), desc: t('welcome.features.safeReliable.desc') },
                { icon: '🌱', title: t('welcome.features.ecoFriendly.title'), desc: t('welcome.features.ecoFriendly.desc') },
              ].map((feature, index) => (
                <View
                  key={index}
                  style={[
                    styles.featureCard,
                    { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                  ]}
                >
                  <Text style={styles.featureIcon}>{feature.icon}</Text>
                  <Text style={[styles.featureTitle, { color: theme.colors.textPrimary }]}>
                    {feature.title}
                  </Text>
                  <Text style={[styles.featureDesc, { color: theme.colors.textSecondary }]}>
                    {feature.desc}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Profile Setup Screen */}
        {currentStep === 'profile' && (
          <View style={styles.content}>
            <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
              {t('profile.title')}
            </Text>
            <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
              {t('profile.subtitle')}
            </Text>

            {/* Profile Image */}
            <TouchableOpacity
              style={[
                styles.profileImageButton,
                { backgroundColor: theme.colors.lime },
              ]}
              onPress={handleProfileImagePick}
            >
              {profileData.profileImage ? (
                <Image source={{ uri: profileData.profileImage }} style={styles.profileImage} />
              ) : (
                <View style={styles.profileImagePlaceholder}>
                  <Text style={styles.profileImageIcon}>📷</Text>
                  <Text style={[styles.profileImageText, { color: '#1F1F1F' }]}>
                    {t('profile.addPhoto')}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Form Fields */}
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.colors.textPrimary }]}>
                {t('profile.firstName')}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.colors.surface,
                    color: theme.colors.textPrimary,
                    borderColor: theme.colors.border,
                  },
                ]}
                placeholder={t('profile.firstNamePlaceholder')}
                placeholderTextColor={theme.colors.textHint}
                value={profileData.firstName}
                onChangeText={(text) =>
                  setProfileData({ ...profileData, firstName: text })
                }
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.colors.textPrimary }]}>
                {t('profile.lastName')}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.colors.surface,
                    color: theme.colors.textPrimary,
                    borderColor: theme.colors.border,
                  },
                ]}
                placeholder={t('profile.lastNamePlaceholder')}
                placeholderTextColor={theme.colors.textHint}
                value={profileData.lastName}
                onChangeText={(text) =>
                  setProfileData({ ...profileData, lastName: text })
                }
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: theme.colors.textPrimary }]}>
                {t('profile.phone')}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.colors.surface,
                    color: theme.colors.textPrimary,
                    borderColor: theme.colors.border,
                  },
                ]}
                placeholder={t('profile.phonePlaceholder')}
                placeholderTextColor={theme.colors.textHint}
                keyboardType="phone-pad"
                value={profileData.phone}
                onChangeText={(text) =>
                  setProfileData({ ...profileData, phone: text })
                }
              />
            </View>
          </View>
        )}

        {/* Identity Verification Screen */}
        {currentStep === 'identity' && (
          <View style={styles.content}>
            <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
              {t('identity.title')}
            </Text>
            <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
              {t('identity.subtitle')}
            </Text>

            {/* ID Front */}
            <View style={styles.idSection}>
              <Text style={[styles.idLabel, { color: theme.colors.textPrimary }]}>
                {t('identity.idFront')}
              </Text>
              <TouchableOpacity
                style={[
                  styles.idUploadBox,
                  {
                    backgroundColor: idData.idFront ? theme.colors.surface : 'transparent',
                    borderColor: theme.colors.border,
                  },
                ]}
                onPress={() => handleIDImagePick('front')}
              >
                {idData.idFront ? (
                  <Image source={{ uri: idData.idFront }} style={styles.idImage} />
                ) : (
                  <View style={styles.idPlaceholder}>
                    <Text style={styles.idPlaceholderIcon}>📸</Text>
                    <Text style={[styles.idPlaceholderText, { color: theme.colors.textSecondary }]}>
                      {t('identity.tapToUpload')}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* ID Back */}
            <View style={styles.idSection}>
              <Text style={[styles.idLabel, { color: theme.colors.textPrimary }]}>
                {t('identity.idBack')}
              </Text>
              <TouchableOpacity
                style={[
                  styles.idUploadBox,
                  {
                    backgroundColor: idData.idBack ? theme.colors.surface : 'transparent',
                    borderColor: theme.colors.border,
                  },
                ]}
                onPress={() => handleIDImagePick('back')}
              >
                {idData.idBack ? (
                  <Image source={{ uri: idData.idBack }} style={styles.idImage} />
                ) : (
                  <View style={styles.idPlaceholder}>
                    <Text style={styles.idPlaceholderIcon}>📸</Text>
                    <Text style={[styles.idPlaceholderText, { color: theme.colors.textSecondary }]}>
                      {t('identity.tapToUpload')}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* Info Box */}
            <View
              style={[
                styles.infoBox,
                {
                  backgroundColor: theme.colors.lime + '15',
                  borderColor: theme.colors.lime + '40',
                },
              ]}
            >
              <Text style={styles.infoIcon}>🔒</Text>
              <Text style={[styles.infoText, { color: theme.colors.textPrimary }]}>
                {t('identity.infoText')}
              </Text>
            </View>
          </View>
        )}

        {/* Verification Screen */}
        {currentStep === 'verification' && (
          <View style={styles.content}>
            <View style={styles.verificationContainer}>
              <Text style={styles.verificationIcon}>⏳</Text>
              <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
                {t('verification.title')}
              </Text>
              <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
                {t('verification.subtitle')}
              </Text>
            </View>

            <View style={styles.checklistContainer}>
              {[
                { icon: '✓', text: t('verification.checklist.photoUploaded'), completed: true },
                { icon: '✓', text: t('verification.checklist.idVerified'), completed: true },
                { icon: '⏳', text: t('verification.checklist.backgroundCheck'), completed: false },
              ].map((item, index) => (
                <View key={index} style={styles.checklistItem}>
                  <Text
                    style={[
                      styles.checklistIcon,
                      { color: item.completed ? theme.colors.lime : theme.colors.textSecondary },
                    ]}
                  >
                    {item.icon}
                  </Text>
                  <Text
                    style={[
                      styles.checklistText,
                      {
                        color: item.completed ? theme.colors.textPrimary : theme.colors.textSecondary,
                      },
                    ]}
                  >
                    {item.text}
                  </Text>
                </View>
              ))}
            </View>

            <View
              style={[
                styles.infoBox,
                {
                  backgroundColor: theme.colors.success + '15',
                  borderColor: theme.colors.success + '40',
                },
              ]}
            >
              <Text style={styles.infoIcon}>✓</Text>
              <Text style={[styles.infoText, { color: theme.colors.textPrimary }]}>
                {t('verification.infoText')}
              </Text>
            </View>
          </View>
        )}

        {/* Ready to Go Screen */}
        {currentStep === 'ready' && (
          <View style={styles.content}>
            <View style={styles.readyContainer}>
              <Text style={styles.readyIcon}>🎉</Text>
              <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
                {t('ready.title')}
              </Text>
              <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
                {t('ready.subtitle')}
              </Text>
            </View>

            <View style={styles.readyFeatures}>
              {[
                t('ready.features.bookRides'),
                t('ready.features.bestDeals'),
                t('ready.features.rateDrivers'),
                t('ready.features.messageDrivers'),
              ].map((feature, index) => (
                <View
                  key={index}
                  style={[
                    styles.readyFeatureItem,
                    { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                  ]}
                >
                  <Text style={styles.readyFeatureText}>{feature}</Text>
                </View>
              ))}
            </View>

            <View
              style={[
                styles.promoBox,
                { backgroundColor: theme.colors.lime + '20', borderColor: theme.colors.lime },
              ]}
            >
              <Text style={styles.promoIcon}>🎁</Text>
              <View>
                <Text style={[styles.promoTitle, { color: theme.colors.lime }]}>
                  {t('ready.promoTitle')}
                </Text>
                <Text style={[styles.promoText, { color: theme.colors.textPrimary }]}>
                  {t('ready.promoText')}
                </Text>
              </View>
            </View>
          </View>
        )}

        <View style={styles.spacer} />
      </ScrollView>

      {/* Action Buttons */}
      <View style={[styles.actionContainer, { backgroundColor: theme.colors.background }]}>
        <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
          <Text style={[styles.skipButtonText, { color: theme.colors.textSecondary }]}>
            {t('skipForNow')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.nextButton, { backgroundColor: theme.colors.lime }]}
          onPress={handleNext}
        >
          <Text style={[styles.nextButtonText, { color: '#1F1F1F' }]}>
            {currentStep === 'ready' ? t('ready.startRiding') : t('next')}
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
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 24,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  content: {
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoImageWelcome: {
    height: 120,
    width: '100%',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 24,
    lineHeight: 20,
  },
  featuresContainer: {
    gap: 12,
  },
  featureCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
  },
  featureIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  featureDesc: {
    fontSize: 12,
    textAlign: 'center',
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
  },
  profileImageButton: {
    height: 120,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    overflow: 'hidden',
  },
  profileImage: {
    width: '100%',
    height: '100%',
  },
  profileImagePlaceholder: {
    alignItems: 'center',
    gap: 8,
  },
  profileImageIcon: {
    fontSize: 32,
  },
  profileImageText: {
    fontSize: 14,
    fontWeight: '600',
  },
  idSection: {
    marginBottom: 20,
  },
  idLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  idUploadBox: {
    height: 140,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  idImage: {
    width: '100%',
    height: '100%',
  },
  idPlaceholder: {
    alignItems: 'center',
    gap: 8,
  },
  idPlaceholderIcon: {
    fontSize: 32,
  },
  idPlaceholderText: {
    fontSize: 12,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    marginTop: 24,
  },
  infoIcon: {
    fontSize: 20,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  verificationContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  verificationIcon: {
    fontSize: 56,
    marginBottom: 16,
  },
  checklistContainer: {
    gap: 16,
    marginVertical: 32,
  },
  checklistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checklistIcon: {
    fontSize: 20,
    fontWeight: '700',
  },
  checklistText: {
    fontSize: 14,
    fontWeight: '600',
  },
  readyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  readyIcon: {
    fontSize: 56,
    marginBottom: 16,
  },
  readyFeatures: {
    gap: 12,
    marginVertical: 24,
  },
  readyFeatureItem: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  readyFeatureText: {
    fontSize: 14,
    fontWeight: '600',
  },
  promoBox: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    marginTop: 24,
  },
  promoIcon: {
    fontSize: 24,
  },
  promoTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  promoText: {
    fontSize: 12,
  },
  spacer: {
    height: 20,
  },
  actionContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  skipButton: {
    flex: 0.3,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  skipButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  nextButton: {
    flex: 0.7,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  nextButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
