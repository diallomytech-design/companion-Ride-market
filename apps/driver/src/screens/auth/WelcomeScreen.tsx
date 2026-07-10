import React, { useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme/ThemeProvider';

interface Page {
  titleKey: string;
  subtitleKey: string;
  icon: string;
}

const pages: Page[] = [
  {
    titleKey: 'welcome.page1Title',
    subtitleKey: 'welcome.page1Subtitle',
    icon: '🚗',
  },
  {
    titleKey: 'welcome.page2Title',
    subtitleKey: 'welcome.page2Subtitle',
    icon: '🛡️',
  },
  {
    titleKey: 'welcome.page3Title',
    subtitleKey: 'welcome.page3Subtitle',
    icon: '✨',
  },
];

export function WelcomeScreen({ navigation }: any) {
  const theme = useTheme();
  const { t } = useTranslation('auth');
  const [currentPage, setCurrentPage] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const { width } = Dimensions.get('window');

  const handleScroll = (event: any) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const currentPageIndex = Math.round(contentOffsetX / width);
    setCurrentPage(currentPageIndex);
  };

  const handleNext = () => {
    if (currentPage < pages.length - 1) {
      scrollViewRef.current?.scrollTo({
        x: (currentPage + 1) * width,
        animated: true,
      });
    } else {
      navigation.replace('SignUp');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        scrollEventThrottle={16}
        onScroll={handleScroll}
        showsHorizontalScrollIndicator={false}
      >
        {pages.map((page, index) => (
          <View key={index} style={[styles.page, { width }]}>
            <View style={styles.pageContent}>
              <Text style={styles.icon}>{page.icon}</Text>
              <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
                {t(page.titleKey)}
              </Text>
              <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
                {t(page.subtitleKey)}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.bottom}>
        <View style={styles.dotsContainer}>
          {pages.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                {
                  backgroundColor:
                    index === currentPage ? theme.colors.lime : theme.colors.border,
                },
              ]}
            />
          ))}
        </View>

        <TouchableOpacity
          onPress={handleNext}
          style={[styles.button, { backgroundColor: theme.colors.lime }]}
        >
          <Text style={[styles.buttonText, { color: '#1F1F1F' }]}>
            {currentPage === pages.length - 1 ? t('welcome.getStarted') : t('welcome.next')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.replace('SignIn')}>
          <Text style={[styles.linkText, { color: theme.colors.textSecondary }]}>
            {t('welcome.haveAccount')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  page: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  pageContent: {
    alignItems: 'center',
    marginBottom: 120,
  },
  icon: {
    fontSize: 80,
    marginBottom: 30,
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
    textAlign: 'center',
  },
  bottom: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 20,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 30,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  button: {
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  linkText: {
    fontSize: 14,
    textAlign: 'center',
  },
});
