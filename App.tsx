import { BottomTabScreenProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps, DarkTheme, DefaultTheme, NavigationContainer, Theme, useTheme } from '@react-navigation/native';
import { NativeStackScreenProps, createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

type StackRoutes = { Tabs: undefined; Detail: { name: string } };
type TabRoutes = { List: undefined; Saved: undefined };

const Stack = createNativeStackNavigator<StackRoutes>();
const Tabs = createBottomTabNavigator<TabRoutes>();

const lightTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: '#fff8f1', card: '#fffdf9', text: '#291910', primary: '#a33a18', border: '#e2cfc2' },
};
const darkTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: '#201611', card: '#2e211a', text: '#fff1e7', primary: '#ffae83', border: '#544034' },
};
const ThemeContext = createContext({ dark: false, setDark: (_value: boolean) => {} });

function ThemeSwitch() {
  const { dark, setDark } = useContext(ThemeContext);
  const styles = useAppStyles();
  return (
    <View style={styles.themeControl}>
      <Text style={styles.themeLabel}>Karanlık</Text>
      <Switch accessibilityLabel="Karanlık tema" value={dark} onValueChange={setDark} />
    </View>
  );
}

type Pokemon = { name: string; url: string };
const SavedContext = createContext({
  savedNames: [] as string[],
  toggleSaved: (_name: string) => {},
});

function toggleSavedName(current: string[], name: string): string[] {
  return current.includes(name)
    ? current.filter((saved) => saved !== name)
    : [...current, name];
}

type TypeResponse = { pokemon: { pokemon: Pokemon }[] };

type ListProps = CompositeScreenProps<
  BottomTabScreenProps<TabRoutes, 'List'>,
  NativeStackScreenProps<StackRoutes>
>;

function ListScreen({ navigation }: ListProps) {
  const styles = useAppStyles();
  const { colors } = useTheme();
  const [items, setItems] = useState<Pokemon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const filteredItems = items.filter((item) => item.name.toLowerCase().startsWith(query));

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);

    async function loadPokemon() {
      try {
        const response = await fetch('https://pokeapi.co/api/v2/type/fire', {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Pokémon listesi alınamadı');
        const data: TypeResponse = await response.json();
        if (!controller.signal.aborted) {
          setItems(data.pokemon.map((entry) => entry.pokemon));
        }
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadPokemon();
    return () => controller.abort();
  }, [attempt]);

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Ateş türü Pokémon’lar</Text>
      <TextInput
        accessibilityLabel="Pokémon ara"
        placeholder="Pokémon ara"
        placeholderTextColor={colors.text}
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        style={styles.search}
      />
      {loading ? (
        <ActivityIndicator accessibilityLabel="Liste yükleniyor" color={colors.primary} style={styles.status} />
      ) : error ? (
        <View style={styles.status}>
          <Text style={styles.body}>Pokémon listesi yüklenemedi.</Text>
          <Pressable accessibilityRole="button" onPress={() => setAttempt((value) => value + 1)} style={styles.retry}>
            <Text style={styles.retryText}>Tekrar dene</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyboardShouldPersistTaps="handled"
          keyExtractor={(item) => item.name}
          ListEmptyComponent={<Text style={styles.body}>Sonuç bulunamadı.</Text>}
          renderItem={({ item }) => (
            <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Detail', { name: item.name })} style={styles.row}>
              <Text style={styles.body}>{item.name.charAt(0).toUpperCase() + item.name.slice(1)}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

function SavedScreen({ navigation }: CompositeScreenProps<
  BottomTabScreenProps<TabRoutes, 'Saved'>,
  NativeStackScreenProps<StackRoutes>
>) {
  const styles = useAppStyles();
  const { savedNames } = useContext(SavedContext);
  return (
    <View style={styles.screen}>
      <FlatList
        data={savedNames}
        keyExtractor={(name) => name}
        ListEmptyComponent={<Text style={styles.body}>Henüz kayıt yok.</Text>}
        renderItem={({ item: name }) => (
          <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Detail', { name })} style={styles.row}>
            <Text style={styles.body}>{name.charAt(0).toUpperCase() + name.slice(1)}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

type PokemonDetail = {
  name: string;
  height: number;
  weight: number;
  sprites: { front_default: string | null };
  stats: { base_stat: number; stat: { name: string } }[];
};

const statNames: Record<string, string> = {
  hp: 'Can', attack: 'Saldırı', defense: 'Savunma',
  'special-attack': 'Özel saldırı', 'special-defense': 'Özel savunma', speed: 'Hız',
};

function DetailScreen({ route }: NativeStackScreenProps<StackRoutes, 'Detail'>) {
  const styles = useAppStyles();
  const { colors } = useTheme();
  const { name } = route.params;
  const { savedNames, toggleSaved } = useContext(SavedContext);
  const saved = savedNames.includes(name);
  const [result, setResult] = useState<{ name: string; data?: PokemonDetail; error?: boolean }>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setResult(undefined);

    async function loadDetail() {
      try {
        const response = await fetch(
          `https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(name)}`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error('Pokémon detayı alınamadı');
        const data: PokemonDetail = await response.json();
        if (!controller.signal.aborted) setResult({ name, data });
      } catch {
        if (!controller.signal.aborted) setResult({ name, error: true });
      }
    }

    void loadDetail();
    return () => controller.abort();
  }, [name, attempt]);

  const current = result?.name === name ? result : undefined;
  const pokemon = current?.data;
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>{name.charAt(0).toUpperCase() + name.slice(1)}</Text>
      {current?.error ? (
        <View style={styles.status}>
          <Text style={styles.body}>Pokémon ayrıntıları yüklenemedi.</Text>
          <Pressable accessibilityRole="button" onPress={() => setAttempt((value) => value + 1)} style={styles.retry}>
            <Text style={styles.retryText}>Tekrar dene</Text>
          </Pressable>
        </View>
      ) : pokemon ? (
        <ScrollView contentContainerStyle={styles.detail}>
          <View style={styles.portrait}>
            {pokemon.sprites.front_default ? (
              <Image
                accessibilityLabel={name}
                source={{ uri: pokemon.sprites.front_default }}
                style={styles.sprite}
              />
            ) : <Text style={styles.body}>Görsel bulunamadı.</Text>}
          </View>
          <View style={styles.measurements}>
            <Text style={styles.body}>Boy {(pokemon.height / 10).toLocaleString('tr-TR')} m</Text>
            <Text style={styles.body}>Ağırlık {(pokemon.weight / 10).toLocaleString('tr-TR')} kg</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: saved }}
            onPress={() => toggleSaved(name)}
            style={styles.save}
          >
            <Text style={styles.saveLabel}>{saved ? 'Kaydedilenlerden çıkar' : 'Kaydet'}</Text>
          </Pressable>
          <View style={styles.stats}>
            <Text accessibilityRole="header" style={styles.subtitle}>Temel istatistikler</Text>
            {pokemon.stats.map(({ stat, base_stat }) => (
              <View key={stat.name} accessible accessibilityLabel={`${statNames[stat.name] ?? stat.name}, ${base_stat}`} style={styles.stat}>
                <View style={styles.statLabels}>
                  <Text style={styles.body}>{statNames[stat.name] ?? stat.name}</Text>
                  <Text style={styles.statValue}>{base_stat}</Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${Math.min(150, Math.max(0, base_stat)) / 1.5}%` }]} />
                  <View style={styles.reference} />
                </View>
              </View>
            ))}
            <Text style={styles.legend}>Çizgi 100 · ölçek 0–150</Text>
          </View>
        </ScrollView>
      ) : <ActivityIndicator accessibilityLabel="Ayrıntılar yükleniyor" color={colors.primary} style={styles.status} />}
    </View>
  );
}

function HomeTabs() {
  const { colors } = useTheme();
  return (
    <Tabs.Navigator screenOptions={{ tabBarActiveTintColor: colors.primary, tabBarIconStyle: { display: 'none' }, headerTitleStyle: { fontSize: 18 }, headerRight: () => <ThemeSwitch /> }}>
      <Tabs.Screen name="List" component={ListScreen} options={{ title: 'Liste', headerTitle: 'Ateş Pokédex' }} />
      <Tabs.Screen name="Saved" component={SavedScreen} options={{ title: 'Kaydedilenler' }} />
    </Tabs.Navigator>
  );
}

const savedStorageKey = 'fire-pokedex.saved-names';
const themeStorageKey = 'fire-pokedex.theme';

function parseTheme(stored: string | null): boolean {
  if (stored === null || stored === 'light') return false;
  if (stored === 'dark') return true;
  throw new Error('Tema tercihi geçersiz');
}

function parseSavedNames(stored: string | null): string[] {
  if (stored === null) return [];
  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed) || !parsed.every((name) => typeof name === 'string')) {
    throw new Error('Kayıt biçimi geçersiz');
  }
  return [...new Set(parsed as string[])];
}

export default function App() {
  const [dark, setDark] = useState(false);
  const theme = dark ? darkTheme : lightTheme;
  const { colors } = theme;
  const styles = createStyles(theme.colors);
  const [savedNames, setSavedNames] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [restoreError, setRestoreError] = useState(false);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const currentNames = useRef<string[]>([]);
  const writes = useRef(Promise.resolve());
  const themeWrites = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    setRestoreError(false);

    async function restore() {
      try {
        const [storedNames, storedTheme] = await Promise.all([
          AsyncStorage.getItem(savedStorageKey),
          AsyncStorage.getItem(themeStorageKey),
        ]);
        const names = parseSavedNames(storedNames);
        const restoredDark = parseTheme(storedTheme);
        if (!active) return;
        currentNames.current = names;
        setSavedNames(names);
        setDark(restoredDark);
        setReady(true);
      } catch {
        if (active) setRestoreError(true);
      }
    }

    void restore();
    return () => { active = false; };
  }, [restoreAttempt]);

  function toggleSaved(name: string) {
    const next = toggleSavedName(currentNames.current, name);
    currentNames.current = next;
    setSavedNames(next);
    writes.current = writes.current
      .then(() => AsyncStorage.setItem(savedStorageKey, JSON.stringify(next)))
      .catch(() => Alert.alert('Kayıt saklanamadı', 'Değişiklik cihazda saklanamadı. İşlemi tekrar deneyin.'));
  }

  function changeTheme(enabled: boolean) {
    setDark(enabled);
    themeWrites.current = themeWrites.current
      .then(() => AsyncStorage.setItem(themeStorageKey, enabled ? 'dark' : 'light'))
      .catch(() => Alert.alert('Tema saklanamadı', 'Tema tercihi cihazda saklanamadı. Tekrar deneyin.'));
  }

  if (!ready) {
    return (
      <View style={styles.screen}>
        {restoreError ? (
          <View style={styles.status}>
            <Text style={styles.body}>Kayıtlar ve tema tercihi okunamadı.</Text>
            <Pressable accessibilityRole="button" onPress={() => setRestoreAttempt((value) => value + 1)} style={styles.retry}>
              <Text style={styles.retryText}>Tekrar dene</Text>
            </Pressable>
          </View>
        ) : <ActivityIndicator accessibilityLabel="Kayıtlar ve tema yükleniyor" color={colors.primary} style={styles.status} />}
      </View>
    );
  }

  return (
    <ThemeContext.Provider value={{ dark, setDark: changeTheme }}>
    <SavedContext.Provider value={{ savedNames, toggleSaved }}>
      <NavigationContainer theme={theme}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <Stack.Navigator screenOptions={{ headerTitleStyle: { fontSize: 18 }, headerRight: () => <ThemeSwitch /> }}>
          <Stack.Screen name="Tabs" component={HomeTabs} options={{ headerShown: false }} />
          <Stack.Screen name="Detail" component={DetailScreen} options={{ title: 'Detay' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </SavedContext.Provider>
    </ThemeContext.Provider>
  );
}

function useAppStyles() {
  return createStyles(useTheme().colors);
}

function createStyles(colors: Theme['colors']) {
  return StyleSheet.create({
  screen: { flex: 1, padding: 20, backgroundColor: colors.background },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', marginBottom: 16 },
  search: { minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, marginBottom: 12, color: colors.text, fontSize: 16 },
  status: { marginTop: 24, alignItems: 'center' },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  retryText: { color: colors.primary, fontWeight: '700' },
  row: { minHeight: 48, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 12 },
  portrait: { minHeight: 176, borderWidth: 1, borderColor: colors.border, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  sprite: { width: 156, height: 156, resizeMode: 'contain' },
  measurements: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 18 },
  save: { minHeight: 48, backgroundColor: colors.primary, borderRadius: 12, marginTop: 18, alignItems: 'center', justifyContent: 'center', padding: 12 },
  saveLabel: { color: colors.background, fontSize: 15, fontWeight: '700' },
  detail: { paddingBottom: 24 },
  stats: { marginTop: 24, gap: 12 },
  subtitle: { color: colors.text, fontSize: 21, fontWeight: '700' },
  stat: { gap: 6 },
  statLabels: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  statValue: { color: colors.text, fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.primary },
  reference: { position: 'absolute', left: '66.6667%', width: 2, height: '100%', backgroundColor: colors.text },
  legend: { color: colors.text, fontSize: 12 },
  body: { color: colors.text, fontSize: 16 },
  themeLabel: { color: colors.text, fontSize: 14 },
  themeControl: { flexDirection: 'row', alignItems: 'center', gap: 6, marginRight: 8 },
  });
}
