import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Animated,
  Image,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { ScreenContainer } from '@/components/ScreenContainer';

const { width } = Dimensions.get('window');

interface OnboardPage {
  image: any;
  bgColor: string;
  accentColor: string;
  titleKey: string;
  subtitleKey: string;
  bulletKeys: string[];
}

const ONBOARD_PAGES: OnboardPage[] = [
  {
    image: require('../../../assets/images/image 1.jpeg'),
    bgColor: '#F0FFD4',
    accentColor: '#A4FF00',
    titleKey: 'welcome.page1Title',
    subtitleKey: 'welcome.page1Subtitle',
    bulletKeys: ['welcome.page1Bullet1', 'welcome.page1Bullet2', 'welcome.page1Bullet3'],
  },
  {
    image: require('../../../assets/images/image 3.jpeg'),
    bgColor: '#F3EDFF',
    accentColor: '#8B5CF6',
    titleKey: '',
    subtitleKey: '',
    bulletKeys: [],
  },
  {
    image: require('../../../assets/images/image2.jpeg'),
    bgColor: '#EDF4FF',
    accentColor: '#4285F4',
    titleKey: 'welcome.page3Title',
    subtitleKey: '',
    bulletKeys: ['welcome.page3Bullet1', 'welcome.page3Bullet2', 'welcome.page3Bullet3'],
  },
];

export function WelcomeScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('auth');
  const [currentPage, setCurrentPage] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const handleScroll = (event: any) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const currentPageIndex = Math.round(contentOffsetX / width);
    setCurrentPage(currentPageIndex);
  };

  const handleGetStarted = () => {
    navigation.navigate('SignUp');
  };

  const handleContinue = () => {
    const nextPage = currentPage + 1;
    scrollViewRef.current?.scrollTo({
      x: nextPage * width,
      animated: true,
    });
  };

  const page = ONBOARD_PAGES[currentPage];

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <View style={styles.container}>
      {/* Carousel */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        scrollEventThrottle={16}
        onScroll={handleScroll}
        showsHorizontalScrollIndicator={false}
        scrollEnabled={true}
      >
        {ONBOARD_PAGES.map((p, idx) => (
          <View
            key={idx}
            style={[
              styles.pageContainer,
              {
                width,
              },
            ]}
          >
            <Image
              source={p.image}
              style={styles.image}
              resizeMode="cover"
            />
            <View
              style={[
                styles.overlay,
                { backgroundColor: 'rgba(0, 0, 0, 0.4)' },
              ]}
            />
            <View style={styles.pageContent}>
              <Text
                style={[
                  styles.title,
                  { color: '#FFFFFF' },
                ]}
              >
                {p.titleKey ? t(p.titleKey) : ''}
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  { color: '#FFFFFF' },
                ]}
              >
                {p.subtitleKey ? t(p.subtitleKey) : ''}
              </Text>

              <View style={styles.bulletContainer}>
                {p.bulletKeys.map((bulletKey) => (
                  <View key={bulletKey} style={styles.bulletItem}>
                    <View
                      style={[
                        styles.bulletDot,
                        { backgroundColor: p.accentColor },
                      ]}
                    />
                    <Text
                      style={[
                        styles.bulletText,
                        { color: '#FFFFFF' },
                      ]}
                    >
                      {t(bulletKey)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Bottom Bar */}
      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: theme.colors.background,
            borderTopColor: theme.colors.border,
          },
        ]}
      >
        {/* Page Indicator Dots */}
        <View style={styles.dotsContainer}>
          {ONBOARD_PAGES.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.dot,
                {
                  backgroundColor:
                    idx === currentPage
                      ? theme.colors.lime
                      : theme.colors.border,
                  width: idx === currentPage ? 24 : 8,
                },
              ]}
            />
          ))}
        </View>

        {/* Buttons */}
        <View style={styles.buttonContainer}>
          {currentPage < ONBOARD_PAGES.length - 1 ? (
            <>
              <TouchableOpacity
                style={[
                  styles.continueBtn,
                  { backgroundColor: theme.colors.lime },
                ]}
                onPress={handleContinue}
              >
                <Text
                  style={[
                    styles.continueBtnText,
                    { color: '#1F1F1F' },
                  ]}
                >
                  {t('welcome.continue')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleGetStarted}>
                <Text
                  style={[
                    styles.skipText,
                    { color: theme.colors.textTertiary },
                  ]}
                >
                  {t('welcome.skip')}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={[
                  styles.continueBtn,
                  { backgroundColor: theme.colors.lime },
                ]}
                onPress={handleGetStarted}
              >
                <Text
                  style={[
                    styles.continueBtnText,
                    { color: '#1F1F1F' },
                  ]}
                >
                  {t('welcome.getStarted')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleGetStarted}>
                <Text style={[styles.signInText, { color: theme.colors.textSecondary }]}>
                  {t('welcome.haveAccount')}
                  <Text style={{ color: theme.colors.textPrimary, fontWeight: '600' }}>
                    {t('welcome.signIn')}
                  </Text>
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 16,
    paddingBottom: 8,
    alignItems: 'center',
  },
  logo: {
    fontSize: 32,
    fontWeight: '700',
  },
  pageContainer: {
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 0,
    position: 'relative',
  },
  pageContent: {
    alignItems: 'center',
    marginBottom: 120,
    zIndex: 1,
    paddingHorizontal: 24,
    backgroundColor: 'transparent',
  },
  image: {
    width: width,
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 32,
    textAlign: 'center',
    maxWidth: 300,
  },
  bulletContainer: {
    width: '100%',
    gap: 16,
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  bulletDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 8,
    flexShrink: 0,
  },
  bulletText: {
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
  bottomBar: {
    borderTopWidth: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 24,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  buttonContainer: {
    gap: 12,
  },
  continueBtn: {
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  continueBtnText: {
    fontSize: 16,
    fontWeight: '600',
  },
  skipText: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  signInText: {
    fontSize: 13,
    textAlign: 'center',
  },
});
