import { useEffect, useState } from 'react';
import { PixelRatio, type ImageSourcePropType } from 'react-native';
import { NativeTabs } from 'expo-router/native-tabs';
import { useTheme } from 'react-native-paper';
import { unstable_getMaterialSymbolSourceAsync, type AndroidSymbol } from 'expo-symbols';
import { useApp } from '../../src/hooks/useApp';

type TabIcons = Record<'offers' | 'favorites' | 'search' | 'suggestions' | 'account', ImageSourcePropType | null>;

export default function TabsLayout() {
  const { t } = useApp();
  const theme = useTheme();
  const compactLabels = PixelRatio.getFontScale() >= 1.5;
  const [icons, setIcons] = useState<TabIcons | null>(null);

  useEffect(() => {
    let cancelled = false;
    const color = theme.colors.onSurfaceVariant;
    void (async () => {
      const [offers, favorites, search, suggestions, account] = await Promise.all([
        unstable_getMaterialSymbolSourceAsync('explore' as AndroidSymbol, 24, color),
        unstable_getMaterialSymbolSourceAsync('star' as AndroidSymbol, 24, color),
        unstable_getMaterialSymbolSourceAsync('search' as AndroidSymbol, 24, color),
        unstable_getMaterialSymbolSourceAsync('chat' as AndroidSymbol, 24, color),
        unstable_getMaterialSymbolSourceAsync('person' as AndroidSymbol, 24, color),
      ]);
      if (!cancelled) {
        setIcons({ offers, favorites, search, suggestions, account });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [theme.colors.onSurfaceVariant]);

  return (
    <NativeTabs
      backBehavior="history"
      backgroundColor={theme.colors.surface}
      iconColor={{ default: theme.colors.onSurfaceVariant, selected: theme.colors.primary }}
      indicatorColor={theme.colors.primaryContainer}
    >
      <NativeTabs.Trigger labelVisibilityMode="labeled" name="offers">
        <NativeTabs.Trigger.Label>{t('nav.offers')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={icons?.offers ?? undefined} sf={{ default: 'house', selected: 'house.fill' }} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger labelVisibilityMode="labeled" name="favorites">
        <NativeTabs.Trigger.Label>{t('nav.favorites.short')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={icons?.favorites ?? undefined} sf={{ default: 'star', selected: 'star.fill' }} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger labelVisibilityMode="labeled" name="search">
        <NativeTabs.Trigger.Label>{t('nav.search')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={icons?.search ?? undefined} sf={{ default: 'magnifyingglass', selected: 'magnifyingglass' }} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger labelVisibilityMode="labeled" name="suggestions">
        <NativeTabs.Trigger.Label>
          {compactLabels ? t('nav.suggestions.short') : t('nav.suggestions')}
        </NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={icons?.suggestions ?? undefined} sf={{ default: 'lightbulb', selected: 'lightbulb.fill' }} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger labelVisibilityMode="labeled" name="account">
        <NativeTabs.Trigger.Label>{t('nav.account.short')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={icons?.account ?? undefined} sf={{ default: 'person', selected: 'person.fill' }} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
