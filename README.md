# स्वरवाणी (SwarVaani) — ₹0 भारतीय भाषा AI वॉइसओवर स्टूडियो

**स्वरवाणी** (ऑरेंज थीम `#EA580C` / `#F97316`) एक बिना स्क्रिप्ट लिमिट के चलने वाला भारतीय भाषा Text-to-Speech, मल्टी-किरदार ऑडियो ड्रामा और क्रॉस-लिंगुअल वॉइस क्लोनिंग स्टूडियो है।

## मुख्य फ़ीचर
1. **`चूज़ द वॉइस` फ़ोल्डर — 34 नाम वाले वॉइस आर्टिस्ट (17 पुरुष + 17 महिला)**
   - **अलग-अलग वोकल शैलियाँ व वन-टैप फ़िल्टर:** `नरेशन`, `ब्रॉडकास्ट`, `फ्रेंडली`, `समाचार`, `पॉडकास्ट`, `कहानी`, `डॉक्यूमेंट्री`, `रेडियो आरजे`, `ड्रामेटिक`, `विज्ञापन`, `शांत`, `मोटिवेशनल`।
   - इनलाइन SVG पोर्ट्रेट अवतार और प्राकृतिक बोलने की लय (`STYLE_CADENCE` / `humanizeProsody`)।
   - किसी भी आर्टिस्ट कार्ड को टच करते ही उसकी अलग `(rate, pitch)` में **स्वरवाणी प्रोमो लाइन** तुरंत बोलती है।
2. **ऑटो-इमोशन व पॉज़ इंजन (बिना भीड़ वाले इमोशन बटनों के)**
   - स्क्रीन पर मैन्युअल इमोशन टैग बटन नहीं दिखते। स्क्रिप्ट के शब्द, विराम चिह्न और ChatGPT से पेस्ट किए गए निर्देशन संकेत इंजन के अंदर अपने आप गति, पिच और ठहराव तय करते हैं।
3. **आसान 3-स्टेप क्रॉस-लिंगुअल वॉइस क्लोनिंग स्टूडियो**
   - **~30 सेकंड** की फ़ोनेटिकली संतुलित गाइड स्क्रिप्ट (**16 भाषाओं** में अपनी असली स्क्रिप्ट — `hi-IN`, `en-IN`, `mr-IN`, `ur-IN` में 3-3 विकल्प + बाकी 8 के लिए नज़दीकी लिपि फ़ॉलबैक)।
   - `Source → Target` क्रॉस-लिंगुअल क्लोनिंग (जैसे `English → हिन्दी`, `हिन्दी → English`, `मराठी → தமிழ்`)।
   - ब्राउज़र के अंदर `OfflineAudioContext` आधारित 11-स्टेप स्टूडियो क्लीनर (`85 Hz` हाई-पास, `280 Hz` मड-कट, `3.1 kHz` प्रेज़ेंस, `6.8 kHz` डी-एसर, `11.5 kHz` लो-पास, कंप्रेसर, DC-offset हटाना, सॉफ्ट पॉज़ नॉइज़ गेट, माइक्रो फ़ेड, `-1 dBFS` नॉर्मलाइज़ — **24 kHz mono 16-bit PCM WAV**)।
   - Colab (`XTTS-v2` / `ai4bharat/IndicF5`) व ElevenLabs API के लिए तैयार।
4. **∞ अनलिमिटेड स्क्रिप्ट व मल्टी-किरदार कास्टिंग बोर्ड**
   - `नाम: डायलॉग` फ़ॉर्मेट से जितने भी किरदार हों, सबकी अलग आवाज़, गति व पिच।
   - `IndexedDB` में बिना अक्षर लिमिट ड्राफ़्ट सेव + वाक्य-चंकिंग।
   - डाउनलोड/रिकॉर्डिंग के बाद सभी अस्थायी Blob URLs अपने आप `URL.revokeObjectURL` से साफ़ किए जाते हैं ताकि मेमोरी लीक न हो।
5. **5-सेक्शन सेटिंग्स पैनल और स्पष्ट ऑरेंज `⚙ सेटिंग्स` बटन**
   - आवाज़ व भाषा, डिलीवरी स्टाइल प्रीसेट, एक्सप्रेशन व कंट्रोल स्लाइडर, स्मार्ट प्लेबैक टॉगल (`localStorage` सेव) और आउटपुट फ़ॉर्मेट/रीसेट।
   - हेडर में ऑरेंज **`सेटिंग्स`** बटन हर स्क्रीन चौड़ाई पर पूरा टेक्स्ट दिखाता है।
6. **24 भारतीय भाषाएँ (एक-भाषा UI नियम)**
   - **पूर्ण एक-भाषा पैक (4):** `hi-IN`, `en-IN`, `mr-IN`, `ur-IN` (RTL सहित)।
   - **आंशिक पैक (12):** `bn-IN`, `ta-IN`, `te-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `pa-IN`, `or-IN`, `as-IN`, `ne-IN`, `sa-IN`, `sd-IN` (हेडर/टैब/बटन अनुवादित; लंबे टेक्स्ट के लिए फ़ॉलबैक)।
   - **बाकी 8 भाषाएँ:** फ़ॉलबैक UI के साथ उपलब्ध।
7. **PWA सपोर्ट (इंस्टॉल करने योग्य वेब ऐप)**
   - `manifest.json`, `icon.svg`, और सेम-ओरिजिन कैशिंग `sw.js` (केवल HTTPS या `localhost` पर सक्रिय होता है)।

---

## ₹0 में लाइव कैसे करें? (Frontend)
पूरे `swarvaani` फ़ोल्डर को **GitHub Pages**, **Netlify Drop** (`app.netlify.com/drop`), या **Firebase Hosting** पर अपलोड करें। HTTPS मिलते ही मोबाइल पर **Add to Home Screen (PWA)** काम करेगा।

---

## सुरक्षित Neural TTS व MP3 बैकएंड (`server.py`)
ब्राउज़र की OS आवाज़ों के बजाय असली Neural आवाज़ें और `MP3 / WAV / OGG / M4A / WebM` फ़ाइलें पाने के लिए:

```bash
pip install -r requirements.txt
python server.py
```

(WAV, OGG, M4A और WebM में बदलने व बड़े ऑडियो टुकड़ों को बिना जोड़ की आवाज़ के मर्ज करने के लिए सिस्टम पर **`ffmpeg`** इंस्टॉल रखें।)

### पब्लिक होस्टिंग (Render / Railway / Hugging Face Spaces) के लिए एनवायरनमेंट वेरिएबल
| वेरिएबल | डिफ़ॉल्ट | काम |
| :--- | :--- | :--- |
| `PORT` | `8000` | सर्वर पोर्ट |
| `SWARVAANI_HOST` | `0.0.0.0` | बाइंड होस्ट |
| `SWARVAANI_API_KEY` | *(खाली)* | सेट करने पर `POST /tts` के लिए `X-API-Key` या `Authorization: Bearer` ज़रूरी होगा |
| `SWARVAANI_CORS_ORIGINS` | `*` | कॉमा-सेपरेटेड अनुमति प्राप्त वेबसाइट डोमेन (जैसे `https://your-site.github.io`) |
| `SWARVAANI_RATE_LIMIT` | `30` | प्रति IP प्रति मिनट अधिकतम रिक्वेस्ट (`0` से बंद) |
| `SWARVAANI_MAX_TEXT_CHARS` | `120000` | एक रिक्वेस्ट की अधिकतम टेक्स्ट सीमा |
| `SWARVAANI_CHUNK_CHARS` | `1800` | लंबी स्क्रिप्ट को वाक्य सीमाओं पर बाँटने का चंक आकार |

`GET /health` से सर्वर स्थिति, `ffmpeg`, समर्थित फ़ॉर्मेट और `supported_langs` देखे जा सकते हैं।

---

## ईमानदार सीमाएँ
- **₹0 ब्राउज़र मोड** डिवाइस के OS वॉइस पैक का उपयोग करता है; असली 34 अलग इंसानी आवाज़ें, रोना/हँसना या क्रॉस-लिंगुअल क्लोनिंग के लिए `server.py` (`edge-tts`), **Google Colab (`XTTS-v2` / `IndicF5`)**, या **ElevenLabs / Azure API** आवश्यक है।
- कुछ क्षेत्रीय भाषाएँ (`bho-IN`, `or-IN`, `as-IN`, `sa-IN`, `sd-IN`, आदि) अभी `edge-tts` `VOICE_MAP` में नहीं हैं; उनके लिए `IndicF5` / Azure या OS पैक की ज़रूरत होगी।

---

## AI Emotion-Based Character Voiceover Studio (`ai_engine.py` + `ai_studio.js`)

Integrated directly into स्वरवाणी without rebuilding existing features or exposing secret API keys in the browser.

### New Backend Environment Variables (set strictly on server!)
| Variable | Purpose |
| :--- | :--- |
| `ELEVENLABS_API_KEY` | Real voice cloning (`POST /api/clone`) & expressive cloned TTS (`eleven_multilingual_v2` / `eleven_v3`) |
| `ELEVENLABS_MODEL` | Optional; default `eleven_multilingual_v2` (`eleven_v3` enables inline audio tags like `[crying]`, `[laughs]`, `[whispers]`) |
| `OPENAI_API_KEY` | Expressive TTS (`gpt-4o-mini-tts` with acting `instructions`) & optional LLM script analysis |
| `OPENAI_TTS_MODEL` | Optional; default `gpt-4o-mini-tts` |
| `GEMINI_API_KEY` | Optional LLM script analysis (`gemini-2.0-flash`) for deep story-level context & emotions |
| `SWARVAANI_DATA_DIR` | Optional persistent directory for `profiles.json` |
| `SWARVAANI_CACHE_DIR` | Optional directory for cached single-line audio clips |

### New API Endpoints
- `GET /api/capabilities` — Honest live status of configured providers, `ffmpeg`, `edge-tts`, and all **22 emotions**
- `GET / POST /api/profiles`, `DELETE /api/profiles/<id>` — Server-side cloned voice profile management
- `POST /api/clone` — Backend-proxied ElevenLabs `/v1/voices/add` voice cloning (returns honest HTTP `501` if `ELEVENLABS_API_KEY` is unset)
- `POST /api/analyze` — Context-aware multi-character & 22-emotion script analysis (Gemini → OpenAI → built-in Hindi/Hinglish/Marathi/English rule-context analyzer)
- `POST /api/synthesize-line` — Cached per-line synthesis (single-line regeneration without rebuilding the whole story)
- `POST /api/export-mix` — Full-story or scene-wise audio mixer with exact volume, pause ms, breath ms, and background silence (`ffmpeg` MP3/WAV or pure-Python PCM WAV fallback)
- `GET /api/audio/<clip_id>` — Safe cached clip serving (strict regex validation)

### Provider Capability Honesty
| Provider | Voice Cloning | Expressive Emotions / Acting | Hindi / Marathi / English | Notes |
| :--- | :---: | :---: | :---: | :--- |
| **ElevenLabs** | Yes (`/v1/voices/add`) | Yes (`stability`, `style`, `eleven_v3` tags) | Yes | Best choice for cloned voice acting |
| **OpenAI (`gpt-4o-mini-tts`)** | No | Yes (`instructions` + `speed`) | Yes | Great natural delivery, no custom cloning |
| **`edge-tts`** | No | Rate / pitch / volume only | Yes (major Indian langs) | Free ₹0 option; no real crying/laughter/cloning |
| **Rule-Context Analyzer** | N/A | All 22 emotions detected | Hindi / Hinglish / Marathi / English | Built-in zero-key analyzer; add `GEMINI_API_KEY` or `OPENAI_API_KEY` for LLM depth |

---

## Email Login व Customer Account Storage (`auth_db.py` + `auth.js`)

New customers can register and log in with their **Email ID + Password** (min 8 chars).

- **Where customer login data goes (local/self-hosted server):** Stored in SQLite **`users.db`** (inside `SWARVAANI_DATA_DIR`, override with `SWARVAANI_USERS_DB`, gitignored).
- **Security:** Passwords are hashed with salted `hashlib.scrypt` (never stored in plain text). Session tokens are stored only as SHA-256 hashes with expiry (`SWARVAANI_SESSION_TTL_DAYS`, default `30`).
- **Per-user isolation:** Cloned voice profiles created while logged in are tagged with `owner_user_id`, so other customers cannot view or delete them.
- **Public cloud hosting options:** Attach a persistent disk on **Render / Railway** for `users.db`, OR migrate auth to **Supabase Auth** / **Firebase Authentication + Cloud Firestore** for managed cloud accounts and email verification.
- **Optional lock-down env var:** Set `SWARVAANI_REQUIRE_AUTH=1` to require email sign-in before accessing `/api/*` endpoints.
- **Auth routes:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`, `GET /api/auth/info`.

### Gnani.ai-Inspired UX Upgrades Added
- One-click expressive **Quick Audio Tags** bar in AI Character Studio (`[laughs]`, `[sighs]`, `[whispers]`, `[gasps]`, `[cries]`, `[shouts]`, `[excited]`, `[slowly]`, `[pause 0.5s]`, `[pause 1s]`).
- **Hinglish (`hi-en`)** auto-detection in `ai_engine.py`.
- Live character counter & **estimated API cost badge** (`₹18 / 10K chars` reference benchmark).
