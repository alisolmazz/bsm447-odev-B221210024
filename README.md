# Ateş Pokédex

BSM447 Mobil Uygulama Geliştirme dönem ödevi. Ateş türü Pokémon’ları canlı PokeAPI verisiyle listeleyen Expo ve React Native uygulaması.

| Ödev bilgisi | Değer |
| --- | --- |
| Öğrenci numarası | B221210024 |
| Konu ve varyant | K19-a · Pokédex · Ateş |
| Ek kural | 7 · Kalıcı aydınlık/karanlık tema |
| Kalıcı veri yöntemi | AsyncStorage |
| Dil | TypeScript |

## APK ve tanıtım videosu

[Android APK’yı indir](https://github.com/alisolmazz/bsm447-odev-B221210024/releases/download/v1.0.0/Ates-Pokedex.apk)

[Üç ekranı gösteren 43 saniyelik ekran kaydını izle](https://github.com/alisolmazz/bsm447-odev-B221210024/releases/download/v1.0.0/Ates-Pokedex-Demo.mp4)

APK’yı Android cihazınıza indirip açın ve kurulumu tamamlayın. Veri yüklemek için internet bağlantısı gerekir. Uygulama Expo Go veya geliştirme sunucusu olmadan açılır.

## Ekran görüntüleri

Liste, Detay ve Kaydedilenler ekranları Android emülatöründeki kurulu APK’dan alınmıştır.

| Liste | Detay | Kaydedilenler |
| --- | --- | --- |
| ![Ateş türü Pokémon listesi ve arama](docs/screenshots/liste.png) | ![Charmander görseli ve temel istatistikleri](docs/screenshots/charmander-detay.png) | ![Cihaza kaydedilen Pokémon](docs/screenshots/kaydedilenler.png) |

## Özellikler

- **Liste** açılışta ateş türü Pokémon’ları API’den alır. `FlatList` satırlarının anahtarı Pokémon adıdır. Arama büyük/küçük harfe duyarsızdır ve adın başlangıcına göre eşleşir.
- **Detay** seçilen Pokémon’un adını `route.params` ile alır ve ikinci bir API isteği yapar. Görsel, metre cinsinden boy, kilogram cinsinden ağırlık ve altı temel istatistik gösterilir.
- **İstatistik çubukları** 0–150 ölçeğini kullanır. İnce çizgi 100 değerini gösterir, gerçek sayısal değer ayrıca yazılır.
- **Kaydedilenler** Detay ekranından eklenen Pokémon’ları gösterir. Kaydet düğmesi aynı Pokémon’u tekrar eklemek yerine kayıttan çıkarır. Kaydedilen bir satırdan Detay ekranı açılabilir.
- **Tema** ekran başlığındaki anahtarla değişir. Ekranlar, yazılar, navigasyon ve durum çubuğu seçilen temaya uyar.
- Pokémon kayıtları ve tema tercihi AsyncStorage’da ayrı anahtarlarla saklanır. Açılışta saklanan veriler yüklenir. Kayıt ve tema yazmaları kendi sıralarında yapılır.
- API isteklerinde yükleme göstergesi, hata mesajı ve tekrar deneme bulunur. JSON verisi projeye gömülmemiştir.

## Kaynak kodunu çalıştırma

Node.js 24 kullanın.

```sh
npm ci
npx expo start
```

Telefon ve bilgisayarı aynı Wi-Fi ağına bağlayıp QR kodunu Expo Go ile açın. iPhone’da bilgisayardaki Expo CLI ve Expo Go aynı Expo hesabında olmalıdır. Ağ bağlantısında sorun varsa:

```sh
npx expo start --tunnel
```

Tarayıcı önizlemesi için:

```sh
npm run web
```

Kontroller:

```sh
npx tsc --noEmit
npx expo-doctor
```

## Android APK üretme

```sh
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

`eas.json` içindeki `preview` profili Android APK üretir.

## Veri kaynağı

- Ateş türü listesi [PokeAPI type/fire](https://pokeapi.co/api/v2/type/fire) adresinden alınır.
- Detay verisi `https://pokeapi.co/api/v2/pokemon/{name}` adresinden alınır.
- Görseller API’nin `sprites.front_default` alanından yüklenir.

Pokémon adları ve görselleri ilgili hak sahiplerine aittir. Veri hizmeti [PokéAPI](https://pokeapi.co/) tarafından sunulur.
