/* स्वरवाणी (SwarVaani) v3 — Unlimited Multi-Character Drama & Audiobook Studio
 * - ZERO script length limit (chunked streaming queue + IndexedDB archive + .txt upload)
 * - Dynamic speaker auto-detection (2, 4, 10, or 100+ characters!)
 * - Distinct voices, pitches, speeds, pauses & optional ElevenLabs Voice ID per speaker
 * - Toggle: "अलग-अलग लय" (distinct rhythm) vs "एक जैसी लय" (unified rhythm, distinct pitch/voice)
 * - Click any dialogue line to jump straight there during long scripts
 * - Inline emotion markup ([हँसी], [रोना], [गुस्सा], [इमोशनल], [आवाज़ ऊपर/नीचे], etc.)
 * - Speaker-colored Pitch & Energy Contour Graph (sliding window for ultra-long scripts)
 * - Voice Cloning Studio (real mic recorder + Web Audio analyzer + IndexedDB + ElevenLabs)
 * - 10 Honest Problems & Solutions + Live 6-Point Diagnostics
 */

(function () {
  'use strict';

  const { LANGUAGES, CHARACTERS, EMOTIONS, PROBLEMS, CLONE_SCRIPTS, CLONE_SCRIPT_SETS, CLONE_SCRIPT_FALLBACK } = window.SWARVAANI_DATA;

  const SPEAKER_COLORS = [
    '#EA580C', // vibrant orange
    '#0F766E', // deep teal
    '#B45309', // amber gold
    '#9F1239', // crimson rose
    '#1D4ED8', // royal blue
    '#047857', // emerald
    '#C2410C', // burnt orange
    '#4338CA', // indigo
    '#BE123C', // ruby
    '#3F6212'  // olive
  ];

  const PRESETS = {
    fourchar: {
      'hi-IN':
`अजय: एक शांत रात थी, पूरे शहर में अजीब-सी खामोशी फैली हुई थी…
अजय: अरे दोस्त! कितने साल बाद मिले, आज तो सच में कमाल हो गया! मुझे बहुत खुशी हो रही है!
अजय: लेकिन जब मैंने तुम्हारा चेहरा देखा… बहुत दुख और दर्द हुआ। मेरी आँखों में आँसू आ गए…
अजय: किसने किया यह तुम्हारे साथ?! आज मैं किसी को नहीं छोड़ूँगा! रुक जाओ अभी!
अजय: हा हा हा… मुझे रोकने की कोशिश मत करना, यह खेल अब मेरे हाथ में है… सब तबाह कर दूँगा।
अजय: बस चुपचाप सुनो… क्या तुम पीछे किसी की आवाज़ सुन रहे हो? असली सच अभी बाकी है।`,
      'mr-IN':
`अजय: एका शांत रात्री संपूर्ण गावात अजब शांतता पसरली होती…
अजय: अरे मित्रा! किती दिवसांनी भेटलो, आज खूप आनंद झाला आहे!
अजय: पण तुझा चेहरा पाहून… मला खूप दुःख झाले, डोळ्यांत अश्रू आले…
अजय: कोणी केले हे तुझ्यासोबत?! थांब आत्ता, मी कोणालाही सोडणार नाही!
अजय: हा हा हा… मला कोणीही थांबवू शकत नाही, सूड पूर्ण होईल…
अजय: गप्प ऐक… तुझ्या मागे कोणीतरी आहे का? खरे सत्य अजून बाकी आहे.`,
      'en-IN':
`Ajay: It was a quiet night, and a strange stillness hung over the empty street…
Ajay: Hey my friend! Welcome back — what an amazing, wonderful surprise! I am so happy!
Ajay: But the moment I saw your tears… it broke my heart with deep sorrow and pain…
Ajay: Who did this to you?! Stop right there, how dare they hurt you!
Ajay: Ha ha ha… nobody can stop me now, this game belongs to me… I will destroy everything.
Ajay: Whisper quietly… do you hear a shadow behind you? The real secret is still hidden.`,
      'ur-IN':
`اجے: ایک پرسکون رات تھی اور پورے شہر میں خاموشی چھائی ہوئی تھی…
اجے: ارے دوست! کتنے سال بعد ملے، آج بہت خوشی ہوئی!
اجے: مگر تمہارا چہرہ دیکھ کر… دل اداس ہوگیا، آنکھوں میں آنسو آگئے…
اجے: یہ تمہارے ساتھ کس نے کیا؟! ٹھہرو ابھی!
اجے: مجھے کوئی نہیں روک سکتا، سب تباہ کر دوں گا…
اجے: خاموشی سے سنو… کیا پیچھے کوئی سایہ ہے؟ اصل سچ ابھی باقی ہے۔`
    },
    drama: {
      'hi-IN':
`अजय: शाम ढल रही थी और कमरे में गहरा सन्नाटा था…
रोहित: अरे दोस्त! आज तो सच में कमाल हो गया! बधाई हो!
प्रिया: लेकिन रुको… यह दरवाज़ा किसने खोला? मुझे बहुत डर लग रहा है, कोई अंदर है…
विक्रम: बाहर निकलो अभी! मुझे कोई नहीं रोक सकता!
सविता: शांत हो जाओ बच्चों… सच्चाई और प्यार हमेशा जीतते हैं।`,
      'mr-IN':
`अजय: संध्याकाळ झाली होती आणि घरात शांतता होती…
रोहित: अरे मित्रा! आज खरंच कमाल झाली!
प्रिया: थांब… हा दरवाजा कोणी उघडला? मला खूप भीती वाटत आहे…
विक्रम: बाहेर ये ताबडतोब! मला कोणीही थांबवू शकत नाही!
सविता: शांत व्हा मुलांनो… सत्य आणि प्रेम नेहमीच जिंकते.`,
      'en-IN':
`Ajay: Evening fell softly across the empty courtyard…
Rohit: Hey everyone! Today was amazing, congratulations!
Priya: Wait… who opened that door? I am scared, someone is inside…
Vikram: Come out right now! Nobody can stop me!
Savita: Calm down children… truth and kindness always win.`
    },
    story: {
      'hi-IN':
`अजय: एक शांत सुबह नदी किनारे एक छोटा बच्चा बैठा था…
अजय: एक दिन मेरी आवाज़ पूरा भारत सुनेगा! क्या तुम मेरे साथ चलोगे?
अजय: बेटा, मेहनत और धैर्य रखो — तुम्हारा सपना ज़रूर पूरा होगा।`,
      'mr-IN':
`अजय: एका शांत सकाळी नदीकाठी एक छोटा मुलगा बसला होता…
अजय: एक दिवस माझा आवाज संपूर्ण भारत ऐकेल!
अजय: बाळा, धीर धर — तुझे स्वप्न नक्की पूर्ण होईल.`,
      'en-IN':
`Ajay: On a quiet morning by the river, a young dreamer looked at the rising sun…
Ajay: One day, every voice in India will be heard! Are you ready?
Ajay: Stay patient, dear… your heart carries real warmth and truth.`
    },
    youtube: {
      'hi-IN': 'अजय: रुकिए! क्या आप जानते हैं कि अब बिना कोई टैग लगाए आपकी कहानी में खुशी, दुख, गुस्सा, विलेन और नरेशन सब अपने आप आता है? चलिए शुरू करते हैं!',
      'mr-IN': 'अजय: थांबा! तुम्हाला माहिती आहे का, आता कोणताही टॅग न लावता आनंद, दुःख, राग आणि खलनायक भाव आपोआप येतात? चला सुरू करूया!',
      'en-IN': 'Ajay: Stop scrolling! Did you know you can now get natural joy, sadness, anger, villain tone, and narration automatically from your script? Let us dive in!'
    },
    horror: {
      'hi-IN':
`निशा: रात के ठीक दो बजे… पुराने कमरे से किसी के कदमों की आवाज़ आई…
निशा: मेरी धड़कन तेज़ हो गई! कौन है वहाँ?!
निशा: मैं यहीं हूँ… तुम्हारे पीछे… अंधेरा बढ़ता जा रहा है।`,
      'mr-IN':
`निशा: रात्री बरोबर दोन वाजता… जुन्या खोलीतून पावलांचा आवाज आला…
निशा: कोण आहे तिकडे?! मला भीती वाटते…
निशा: मी इथेच आहे… तुझ्या मागे…`,
      'en-IN':
`Nisha: At exactly 2 AM… footsteps echoed down the empty hallway…
Nisha: Who is there?! I am terrified!
Nisha: Right behind you in the shadow…`
    },
    news: {
      'hi-IN':
`संजय: नमस्कार, सुनिए आज की प्रमुख ख़बरें। देश में स्थानीय भाषाओं की डिजिटल आवाज़ तकनीक तेज़ी से बढ़ रही है।
नेहा: जी हाँ! अब 34 कलाकार आवाज़ों में भाव और विराम स्क्रिप्ट से अपने आप तय होते हैं।`,
      'mr-IN':
`संजय: नमस्कार, ऐका आजच्या ठळक बातम्या. स्थानिक भाषांमधील डिजिटल आवाज तंत्रज्ञान वेगाने वाढत आहे.
नेहा: होय! आता ३४ कलाकार आवाजांमध्ये भावना व विराम आपोआप चालतात.`,
      'en-IN':
`Sanjay: Good morning, here are the top headlines. Regional Indian language voice tools are growing rapidly.
Neha: Yes! All 34 voice artists now adjust tone and pauses automatically from natural scripts.`
    }
  };
  const STORAGE = {
    theme: 'swarvaani_theme_v3',
    api: 'swarvaani_api_v3',
    lang: 'swarvaani_lang_v3',
    char: 'swarvaani_char_v3',
    rhythm: 'swarvaani_rhythm_v3',
    cast: 'swarvaani_cast_v3',
    prefs: 'swarvaani_prefs_v3',
    draft: 'swarvaani_draft_v3'
  };

  function lsGet(k, fb = null) { try { const v = localStorage.getItem(k); return v !== null ? v : fb; } catch { return fb; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch {} }

  const state = {
    langCode: lsGet(STORAGE.lang, 'hi-IN'),
    charId: lsGet(STORAGE.char, 'ajay'),
    rhythmMode: lsGet(STORAGE.rhythm, 'distinct'), // 'distinct' | 'same'
    regionFilter: 'all',
    charCatFilter: 'all',
    voices: [],
    selectedVoiceURI: '',
    speakers: [], // [{ name, color, count }]
    castMap: loadJSON(STORAGE.cast, {}), // speakerName -> { charId, voiceURI, rate, pitch, volume, pause, apiVoiceId, color }
    segments: [],
    segIdx: 0,
    isSpeaking: false,
    isPaused: false,
    stopReq: false,
    pauseTimer: null,
    currentAudio: null,
    detectedLang: null,
    history: [], // loaded from IndexedDB (NO size truncation!)
    apiConfig: (() => {
      const cfg = window.SWARVAANI_CONFIG || {};
      const defProv = cfg.defaultProvider || 'browser';
      const defUrl = cfg.defaultBackendUrl || '';
      const saved = loadJSON(STORAGE.api, null);
      const isLiveDef = defProv !== 'browser' && /^https?:\/\//i.test(defUrl) && !/localhost|127\.0\.0\.1/i.test(defUrl);
      if (!saved) {
        return { provider: defProv, key: '', voiceId: '', serverUrl: defUrl };
      }
      if (isLiveDef && !saved.manualBrowser && !saved.manualProvider && !saved.key && (saved.provider === 'browser' || saved.provider === 'edgetts')) {
        return { provider: defProv, key: '', voiceId: saved.voiceId || '', serverUrl: saved.serverUrl || defUrl };
      }
      return saved;
    })(),
    wavePhase: 0,
    waveAmp: 0.14,
    mediaRecorder: null,
    micStream: null,
    micCtx: null,
    micAnalyser: null,
    micRaf: null,
    recChunks: [],
    recStartAt: 0,
    recTimerId: null,
    samples: [],
    cloneScriptIdx: 0,
    voiceFolderOpen: true,
    voiceFolderFilter: 'all'
  };

  const els = {};

  function loadJSON(key, fb) {
    try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : fb; }
    catch { return fb; }
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }
  function esc(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => els.toast.classList.remove('show'), 2800);
  }
  function getLang(code) { return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0]; }
  function getClonedVoices() {
    return (state.samples || []).map((s) => {
      const isF = (s.genderHint || 'male') === 'female';
      return {
        id: `clone:${s.id}`,
        isClone: true,
        sampleId: s.id,
        name: s.name || 'My Voice',
        nameEn: s.name || 'My Voice',
        category: isF ? 'महिला' : 'पुरुष',
        age: 'वयस्क',
        style: 'podcast',
        genderHint: isF ? 'female' : 'male',
        rate: 0.98,
        pitch: typeof s.pitchEst === 'number' ? s.pitchEst : 1.0,
        volume: 1.0,
        pause: 0.30,
        f0Hz: s.f0Hz || 0,
        clonedVoiceId: s.clonedVoiceId || '',
        sourceLang: s.sourceLang || state.langCode,
        targetLang: s.targetLang || state.langCode,
        mode: s.clonedVoiceId ? 'api-best' : 'browser-tuned',
        useFor: 'all',
        availability: ''
      };
    });
  }
  function getAllVoices() { return [...getClonedVoices(), ...CHARACTERS]; }
  function getChar(id) { return getAllVoices().find((c) => c.id === id) || CHARACTERS[0]; }

  function cacheElements() {
    [
      'themeToggle', 'themeIcon', 'openSettingsBtn', 'settingsPanel', 'openExportBtn', 'closeExportBtn', 'exportModal',
      'quickLangBar', 'emotionToolbar', 'detectBanner', 'detectBannerText', 'detectSwitchBtn',
      'scriptInput', 'scriptFileInput', 'btnAddCharacterLine',
      'charCount', 'wordCount', 'speakerCountBadge', 'segmentCount', 'estDuration', 'readerBox',
      'btnCopySsml', 'btnChatGptGuide', 'chatGptDrawer', 'btnCopyGptPrompt', 'gptPromptPreview', 'btnCopy', 'btnDownloadTxt', 'btnClear',
      'contourCanvas', 'waveform', 'activeEmotionLabel', 'progressFill',
      'btnPlay', 'playBtnLabel', 'btnPause', 'pauseBtnLabel', 'btnStop', 'btnTestAudio', 'btnSaveHistory', 'playerStatus',
      'castBoardCount', 'castGrid', 'btnRhythmDistinct', 'btnRhythmSame', 'btnAutoCast',
      'languageSelect', 'headerLangSelect', 'langCodeDisplay', 'characterSelect', 'charCountLabel', 'charNotice',
      'voiceSelect', 'voiceCountForLang', 'voiceNotice', 'btnRefreshVoices',
      'activeCharBadge', 'engineBadge', 'voiceSummaryDot', 'voiceSummaryText',
      'rateSlider', 'rateValue', 'pitchSlider', 'pitchValue', 'exprSlider', 'exprValue', 'volumeSlider', 'volumeValue', 'pauseSlider', 'pauseValue', 'deliveryStyleGrid', 'optAutoExpr', 'optCommaPause', 'optAutoScroll', 'optSmartNumbers', 'optAutoSave', 'quickFormatSelect',
      'btnResetSettings', 'btnOpenMp3Card',
      'historyList', 'btnClearHistory',
      'charTabLangName', 'charSearch', 'charCategoryPills', 'charGrid',
      'cloneNameInput', 'cloneScriptLang', 'cloneTargetLang', 'cloneCrossNote', 'cloneScriptText', 'btnNextCloneScript', 'cloneScriptMeta', 'recStatusBadge', 'recTimer', 'micCanvas',
      'consentCheck', 'cloneAutoCleanCheck', 'cloneIsolationMode', 'recTargetText', 'recTargetBar', 'btnStartRec', 'btnStopRec', 'cloneFileInput', 'cloneSamplesList', 'savedSampleCount', 'btnCopyColabCode', 'colabCodeBlock',
      'langSearch', 'regionPills', 'languageGrid',
      'btnRunDiagnostics', 'diagStatusTag', 'diagnosticsGrid', 'problemSearch', 'problemsList',
      'exportFormatSelect', 'converterFileInput', 'converterStatus', 'serverUrlWrap', 'serverUrlInput',
      'btnUseBrowserEngine', 'btnRecordTab', 'apiProvider', 'apiKeyInput', 'apiVoiceId', 'apiKeyWrap', 'apiVoiceWrap',
      'btnSaveApi', 'btnClearApi', 'toast'
    ].forEach((id) => { els[id] = document.getElementById(id); });
  }

  // Theme
  function applyTheme(theme) {
    const dark = theme === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    lsSet(STORAGE.theme, theme);
    els.themeIcon.innerHTML = dark
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l1.41 1.41"/>'
      : '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>';
    drawContour();
  }

  function loadCloneScript(langCode, advance = false) {
    const req = langCode || state.langCode || 'hi-IN';
    const resolved = (CLONE_SCRIPT_SETS && CLONE_SCRIPT_SETS[req])
      ? req
      : ((CLONE_SCRIPT_FALLBACK && CLONE_SCRIPT_FALLBACK[req]) || 'en-IN');
    const set = (CLONE_SCRIPT_SETS && CLONE_SCRIPT_SETS[resolved]) || [CLONE_SCRIPTS[resolved] || CLONE_SCRIPTS['hi-IN']];
    if (advance) state.cloneScriptIdx = (state.cloneScriptIdx + 1) % set.length;
    else state.cloneScriptIdx = state.cloneScriptIdx % set.length;
    const text = set[state.cloneScriptIdx];
    if (els.cloneScriptText) {
      els.cloneScriptText.textContent = text;
      els.cloneScriptText.dir = ['ur-IN', 'sd-IN', 'ks-IN'].includes(resolved) ? 'rtl' : 'ltr';
    }
    if (els.btnNextCloneScript) {
      els.btnNextCloneScript.style.display = set.length > 1 ? '' : 'none';
    }
    if (els.cloneScriptMeta) {
      const words = text.split(/\s+/).filter(Boolean).length;
      const secs = Math.max(15, Math.round(words / 2.4));
      els.cloneScriptMeta.textContent = `${t('cloneScriptReady', '')} · ${words} ${t('wordsUnit', '')} (~${secs}s)`;
    }
  }

  function switchTab(name) {
    document.querySelectorAll('.nav-tab').forEach((b) => {
      const a = b.dataset.tab === name;
      b.classList.toggle('active', a);
      b.setAttribute('aria-selected', String(a));
    });
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${name}`));
    if (name === 'characters') renderCharacterGrid();
    if (name === 'languages') renderLanguageDirectory();
    if (name === 'problems') { renderProblems(); runDiagnostics(); }
    if (name === 'cloning') { loadCloneScript(els.cloneScriptLang ? els.cloneScriptLang.value : state.langCode, false); updateCrossLingualUI(); renderCloneSamples(); }
  }

  function getPack() {
    return window.SWARVAANI_I18N ? window.SWARVAANI_I18N.getPack(state.langCode) : {};
  }
  function t(key, fallback = '') {
    const p = getPack();
    return p[key] !== undefined ? p[key] : fallback;
  }
  function emoLabel(em) {
    const p = getPack();
    return (p.emo && p.emo[em.tag]) || em.label;
  }

  function applyLanguageUI(code) {
    const p = window.SWARVAANI_I18N ? window.SWARVAANI_I18N.getPack(code) : null;
    if (!p) return;
    document.documentElement.lang = code;
    document.documentElement.dir = p.dir || 'ltr';
    if (p.pageTitle) document.title = p.pageTitle;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (p[k] !== undefined && typeof p[k] === 'string') el.textContent = p[k];
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const k = el.getAttribute('data-i18n-placeholder');
      if (p[k] !== undefined && typeof p[k] === 'string') el.placeholder = p[k];
    });

    if (els.cloneScriptLang) els.cloneScriptLang.value = code;
    if (els.cloneTargetLang) els.cloneTargetLang.value = code;
    state.cloneScriptIdx = 0;
    renderEmotionToolbar();
    updateEngineBadge();
    if (els.gptPromptPreview) els.gptPromptPreview.textContent = t('gptTemplate', '');
    if (typeof loadCloneScript === 'function') loadCloneScript(code, false);
    if (typeof updateCrossLingualUI === 'function') updateCrossLingualUI();
    if (els.recStatusBadge && !state.mediaRecorder) els.recStatusBadge.textContent = '● ' + t('recIdle');
    if (document.getElementById('tab-characters')?.classList.contains('active')) renderCharacterGrid();
    if (document.getElementById('tab-languages')?.classList.contains('active')) renderLanguageDirectory();
    if (document.getElementById('tab-problems')?.classList.contains('active')) { renderProblems(); runDiagnostics(); }
    if (document.getElementById('tab-cloning')?.classList.contains('active')) renderCloneSamples();
    if (window.SWARVAANI_AI_STUDIO && typeof window.SWARVAANI_AI_STUDIO.onLanguageChange === 'function') {
      window.SWARVAANI_AI_STUDIO.onLanguageChange(code);
    }
  }

  // Unique Illustrated Inline SVG Portrait Avatars for all 34 Voice Artists (100% offline, CSP-safe!)
  const AVATAR_PALETTES = [
    ['#EA580C','#FB923C'], ['#0F766E','#2DD4BF'], ['#1D4ED8','#60A5FA'], ['#9F1239','#FB7185'],
    ['#7C3AED','#A78BFA'], ['#B45309','#FBBF24'], ['#047857','#34D399'], ['#BE185D','#F472B6'],
    ['#3730A3','#818CF8'], ['#C2410C','#FDBA74'], ['#0369A1','#38BDF8'], ['#4D7C0F','#A3E635']
  ];
  function getArtistAvatarSvg(ch, size = 48) {
    if (ch && ch.isClone) {
      return `<svg width="${size}" height="${size}" viewBox="0 0 52 52" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="clAv" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#EA580C"/><stop offset="100%" stop-color="#F59E0B"/></linearGradient></defs><rect width="52" height="52" rx="26" fill="url(#clAv)"/><path d="M26 11a6 6 0 0 0-6 6v9a6 6 0 0 0 12 0v-9a6 6 0 0 0-6-6Z" fill="#FFFFFF"/><path d="M16 25v1a10 10 0 0 0 20 0v-1M26 36v6M20 42h12" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/><circle cx="39" cy="13" r="6" fill="#16A34A" stroke="#FFFFFF" stroke-width="1.5"/><text x="39" y="16" text-anchor="middle" fill="#FFFFFF" font-size="9" font-weight="bold">★</text></svg>`;
    }
    const idx = Math.max(0, CHARACTERS.findIndex((c) => c.id === ch.id));
    const [c1, c2] = AVATAR_PALETTES[idx % AVATAR_PALETTES.length];
    const isF = ch.genderHint === 'female';
    const isSenior = ch.age === 'वरिष्ठ';
    const skin = idx % 3 === 0 ? '#F2C6A0' : (idx % 3 === 1 ? '#E0AC84' : '#C68B59');
    const hair = isSenior ? '#D1D5DB' : (idx % 4 === 0 ? '#1F2937' : '#3B2314');
    const hairShape = isF
      ? `<path d="M12 24c0-10 6-15 14-15s14 5 14 15c0 6-1.5 11-3.5 13H15.5C13.5 35 12 30 12 24Z" fill="${hair}"/>`
      : `<path d="M14 21c0-8 5-12 12-12s12 4 12 12c-2-3-6-5-12-5s-10 2-12 5Z" fill="${hair}"/>`;
    const glasses = isSenior
      ? `<g fill="none" stroke="#1F2937" stroke-width="1.3"><circle cx="21.5" cy="23.5" r="3"/><circle cx="30.5" cy="23.5" r="3"/><line x1="24.5" y1="23.5" x2="27.5" y2="23.5"/></g>`
      : '';
    return `<svg width="${size}" height="${size}" viewBox="0 0 52 52" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs><linearGradient id="ag${idx}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>
      <rect width="52" height="52" rx="26" fill="url(#ag${idx})"/>
      <path d="M10 50c2-11 9-15 16-15s14 4 16 15" fill="rgba(255,255,255,0.92)"/>
      ${hairShape}
      <circle cx="26" cy="24" r="10" fill="${skin}"/>
      ${isF ? `<path d="M16 22c3-5 10-7 20-3-2-5-6-8-10-8-6 0-10 4-10 11Z" fill="${hair}"/>` : `<path d="M16 20c2-5 6-8 10-8s8 3 10 8c-3-2-7-3-10-3s-7 1-10 3Z" fill="${hair}"/>`}
      <circle cx="22" cy="23.5" r="1.4" fill="#1F2937"/>
      <circle cx="30" cy="23.5" r="1.4" fill="#1F2937"/>
      <path d="M22.5 29c2.2 1.8 4.8 1.8 7 0" fill="none" stroke="#7C2D12" stroke-width="1.5" stroke-linecap="round"/>
      ${glasses}
      <circle cx="15" cy="25" r="2.2" fill="rgba(255,255,255,0.9)" stroke="${c1}" stroke-width="1"/>
      <circle cx="37" cy="25" r="2.2" fill="rgba(255,255,255,0.9)" stroke="${c1}" stroke-width="1"/>
    </svg>`;
  }

  function pickVoiceForArtist(ch) {
    const langObj = getLang(state.langCode);
    const match = findVoicesForLang(langObj);
    const list = match.exact.length ? match.exact : match.fallback;
    if (!list.length) return null;
    const fRe = /(swara|aarohi|neerja|lekha|pallavi|shruti|dhwani|sapna|sobhana|tanishaa|female|woman|gul|zira|samantha|heera|kalpana|ananya|kavya|priya|aditi|hie)/i;
    const mRe = /(madhur|manohar|prabhat|rishi|valluvar|mohan|niranjan|gagan|midhun|bashkar|male|man|salman|david|ravi|hemant|hid|kunal|arjun)/i;
    const pool = ch.genderHint === 'female' ? list.filter((v) => fRe.test(`${v.name} ${v.voiceURI}`))
      : (ch.genderHint === 'male' ? list.filter((v) => mRe.test(`${v.name} ${v.voiceURI}`)) : list);
    const usable = pool.length ? pool : list;
    const idx = Math.max(0, CHARACTERS.findIndex((c) => c.id === ch.id));
    return usable[idx % usable.length];
  }

  const STYLE_CADENCE = {
    narration:    { rateJit: 0.015, pitchJit: 0.025, pauseMult: 1.25 },
    documentary:  { rateJit: 0.012, pitchJit: 0.022, pauseMult: 1.32 },
    broadcast:    { rateJit: 0.014, pitchJit: 0.028, pauseMult: 0.92 },
    news:         { rateJit: 0.010, pitchJit: 0.020, pauseMult: 0.85 },
    friendly:     { rateJit: 0.026, pitchJit: 0.045, pauseMult: 0.96 },
    podcast:      { rateJit: 0.028, pitchJit: 0.042, pauseMult: 1.05 },
    radio:        { rateJit: 0.030, pitchJit: 0.050, pauseMult: 0.82 },
    story:        { rateJit: 0.024, pitchJit: 0.048, pauseMult: 1.22 },
    motivational: { rateJit: 0.022, pitchJit: 0.044, pauseMult: 1.02 },
    commercial:   { rateJit: 0.025, pitchJit: 0.046, pauseMult: 0.84 },
    calm:         { rateJit: 0.012, pitchJit: 0.020, pauseMult: 1.38 },
    dramatic:     { rateJit: 0.026, pitchJit: 0.055, pauseMult: 1.28 }
  };

  function humanizeProsody(ch, text, idx = 0) {
    const cad = STYLE_CADENCE[ch?.style] || { rateJit: 0.018, pitchJit: 0.030, pauseMult: 1.0 };
    const wave = Math.sin((idx + 1) * 1.67 + ((ch?.id?.charCodeAt(0) || 1) * 0.3));
    const qBoost = /\?/.test(text || '') ? 0.06 : 0;
    const eBoost = /!/.test(text || '') ? 0.04 : 0;
    const rate = clamp((ch?.rate || 1) + wave * cad.rateJit + eBoost * 0.4, 0.62, 1.50);
    const pitch = clamp((ch?.pitch || 1) + wave * cad.pitchJit + qBoost + eBoost * 0.5, 0.50, 1.70);
    return { rate, pitch, pauseMult: cad.pauseMult };
  }

  // Tiny valid 1-sample silent PCM WAV used to unlock iOS Safari audio inside the user's tap gesture
  const SILENT_WAV_URI = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
  function getSharedAudio() {
    if (!state._sharedAudio) {
      const a = new Audio();
      a.preload = 'auto';
      a.playsInline = true;
      a.setAttribute('playsinline', '');
      state._sharedAudio = a;
    }
    return state._sharedAudio;
  }
  function unlockSharedAudio() {
    try {
      const a = getSharedAudio();
      if (!a._svUnlocked) {
        a.muted = true;
        a.src = SILENT_WAV_URI;
        const p = a.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (a.src === SILENT_WAV_URI) a.pause();
            a.muted = false;
            a._svUnlocked = true;
          }).catch(() => { a.muted = false; });
        } else {
          a.muted = false;
          a._svUnlocked = true;
        }
      }
    } catch {}
  }
  function showLiveAudioPlayer(src, label) {
    let bar = document.getElementById('svLiveAudioBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'svLiveAudioBar';
      bar.style.cssText = 'position:fixed; left:50%; bottom:16px; transform:translateX(-50%); z-index:9999; width:min(94vw,460px); background:var(--surface,#fff); color:var(--text,#111); border:2px solid var(--primary,#ea580c); border-radius:14px; padding:0.55rem 0.75rem; box-shadow:0 12px 30px rgba(0,0,0,0.22); display:flex; flex-direction:column; gap:0.35rem;';
      bar.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;font-size:0.78rem;font-weight:700;"><span data-sv-lbl style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"></span><button type="button" data-sv-close aria-label="Close" style="background:none;border:none;color:inherit;font-size:1rem;cursor:pointer;padding:0 0.25rem;">✕</button></div><audio data-sv-audio controls playsinline style="width:100%;height:36px;"></audio>`;
      bar.querySelector('[data-sv-close]').addEventListener('click', () => {
        const el = bar.querySelector('[data-sv-audio]');
        try { el.pause(); } catch {}
        bar.style.display = 'none';
      });
      document.body.appendChild(bar);
    }
    bar.style.display = 'flex';
    bar.querySelector('[data-sv-lbl]').textContent = label || 'SwarVaani AI Audio';
    const aud = bar.querySelector('[data-sv-audio]');
    aud.src = src;
    state.currentAudio = aud;
    return aud;
  }

  async function playArtistPromo(ch) {
    if (!ch) return;
    state.stopReq = false;
    if (state.currentAudio) {
      try { state.currentAudio.pause(); } catch {}
    }
    const langObj = getLang(state.langCode);
    const nm = window.SWARVAANI_I18N.getCharName(ch, state.langCode);
    const styleLbl = ch.isClone ? (`★ ${ch.f0Hz ? ch.f0Hz + ' Hz' : t('cloneClonedBadge', 'Clone')}`) : window.SWARVAANI_I18N.getStyleName(ch.style, state.langCode);
    const line = ch.isClone
      ? (window.SWARVAANI_I18N.getPack(state.langCode).castPreview ? window.SWARVAANI_I18N.getPack(state.langCode).castPreview(nm) : nm)
      : window.SWARVAANI_I18N.getArtistPromoLine(ch, state.langCode);
    const hum = humanizeProsody(ch, line, 0);

    // If a real backend server provider is active (edgetts / openai / elevenlabs),
    // unlock audio synchronously inside the tap gesture (crucial for iOS Safari!) and play the real Render MP3.
    if (state.apiConfig && state.apiConfig.provider && state.apiConfig.provider !== 'browser') {
      unlockSharedAudio();
      const base = (state.apiConfig.serverUrl || (window.SWARVAANI_CONFIG && window.SWARVAANI_CONFIG.defaultBackendUrl) || 'http://localhost:8000').replace(/\/+$/, '');
      const hdrs = { 'Content-Type': 'application/json' };
      if (state.apiConfig.key) hdrs['X-API-Key'] = state.apiConfig.key;
      const tok = window.SWARVAANI_AUTH && window.SWARVAANI_AUTH.getToken ? window.SWARVAANI_AUTH.getToken() : '';
      if (tok) hdrs['X-Session-Token'] = tok;
      if (els.playerStatus) els.playerStatus.textContent = `${nm} (Render AI)…`;
      if (els.activeEmotionLabel) els.activeEmotionLabel.textContent = `${nm} · ${styleLbl} · लोड हो रहा है…`;
      let meta = null;
      try {
        const res = await fetch(`${base}/api/synthesize-line`, {
          method: 'POST',
          headers: hdrs,
          body: JSON.stringify({
            text: line,
            artist_id: ch.isClone ? '' : ch.id,
            voice_id: ch.clonedVoiceId || '',
            provider: state.apiConfig.provider,
            lang: langObj.code,
            gender_hint: ch.genderHint || 'male',
            emotion: ch.style === 'narration' || ch.style === 'documentary' ? 'serious' : (ch.style === 'calm' ? 'emotional' : 'normal_conversation'),
            pitch: hum.pitch,
            speed: hum.rate,
            volume: ch.volume || 1.0,
            format: 'mp3'
          })
        });
        meta = await res.json().catch(() => ({}));
        if (!res.ok || !meta.audio_url) {
          toast(meta.error || 'Render AI उपलब्ध नहीं — ब्राउज़र प्रीव्यू चल रहा है');
          meta = null;
        }
      } catch {
        toast('Render AI से संपर्क नहीं — ब्राउज़र प्रीव्यू चल रहा है');
        meta = null;
      }
      if (meta && meta.audio_url) {
        const fullUrl = `${base}${meta.audio_url}`;
        const durSec = meta.duration_ms ? ` · ${(meta.duration_ms / 1000).toFixed(1)}s` : '';
        const badge = `${nm} · ${styleLbl} · Render AI (${meta.provider_used}${meta.timbre_shaped ? ' + FFmpeg' : ''})${durSec}`;
        if (els.activeEmotionLabel) els.activeEmotionLabel.textContent = badge;
        if (els.playerStatus) els.playerStatus.textContent = `${nm} 🔊 Render AI`;
        const shared = getSharedAudio();
        shared.muted = false;
        shared.src = fullUrl;
        shared.onended = () => { if (els.playerStatus) els.playerStatus.textContent = t('statusReady'); };
        state.currentAudio = shared;
        try {
          await shared.play();
          return;
        } catch {
          // NEVER fall back to speechSynthesis when Render returned real audio!
          // Show a visible 1-tap <audio controls> player bar (especially helpful on iOS Safari).
          const barAud = showLiveAudioPlayer(fullUrl, `▶ ${badge}`);
          barAud.play().catch(() => {});
          toast(`▶ ${nm} तैयार है — नीचे Play दबाएँ`);
          return;
        }
      }
    }

    // Honest ₹0 browser voice fallback
    if (!state.voices.length && 'speechSynthesis' in window) {
      state.voices = window.speechSynthesis.getVoices() || [];
    }
    const voice = pickVoiceForArtist(ch);
    if (voice && els.voiceSelect) {
      els.voiceSelect.value = voice.voiceURI;
      state.selectedVoiceURI = voice.voiceURI;
    }
    if (els.activeEmotionLabel) els.activeEmotionLabel.textContent = `${nm} · ${styleLbl} · ${hum.rate.toFixed(2)}× · ${hum.pitch.toFixed(2)}`;
    if (els.playerStatus) els.playerStatus.textContent = `${nm} 🔊`;
    safeSpeak(line, {
      lang: voice ? voice.lang : langObj.code,
      voice,
      rate: hum.rate,
      pitch: hum.pitch,
      volume: ch.volume
    }, {
      onstart: () => toast(typeof t('castPlayingToast') === 'function' ? t('castPlayingToast')(nm, hum.rate.toFixed(2), hum.pitch.toFixed(2)) : nm),
      onend: () => { if (els.playerStatus) els.playerStatus.textContent = t('statusReady'); }
    });
  }

  // "Choose the Voice" Folder with Portrait Images, Names & Vocal Styles (NO emotion buttons anywhere!)
  function renderEmotionToolbar() {
    if (!els.emotionToolbar) return;
    const activeCh = getChar(state.charId);
    const activeName = window.SWARVAANI_I18N.getCharName(activeCh, state.langCode);
    const activeStyle = window.SWARVAANI_I18N.getStyleName(activeCh.style, state.langCode);
    const vf = state.voiceFolderFilter || 'all';
    const allVoices = getAllVoices();
    const filtered = allVoices.filter((c) => vf === 'all' || c.category === vf || c.style === vf);
    const styleChips = ['narration', 'broadcast', 'friendly', 'news', 'podcast'];

    els.emotionToolbar.innerHTML = `
      <div class="voice-folder">
        <button type="button" class="voice-folder-header" id="voiceFolderToggle" aria-expanded="${state.voiceFolderOpen}">
          <span class="voice-folder-title-wrap">
            <span class="voice-folder-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
            </span>
            <span>
              <span class="voice-folder-title">${esc(t('emotionLabel', 'Choose the Voice'))} (${getAllVoices().length})</span>
              <span class="voice-folder-sub">${esc(activeName)} · ${esc(activeStyle)} · ${esc(t('artistAutoNote', ''))}</span>
            </span>
          </span>
          <span style="display:flex; align-items:center; gap:0.5rem;">
            <span style="width:28px; height:28px; border-radius:999px; overflow:hidden; display:inline-flex; border:1.5px solid var(--primary);">${getArtistAvatarSvg(activeCh, 28)}</span>
            <span class="badge-small badge-native">${esc(state.voiceFolderOpen ? t('folderToggleHide', 'Hide') : t('folderToggleShow', 'Open'))}</span>
          </span>
        </button>
        <div class="voice-folder-body${state.voiceFolderOpen ? '' : ' collapsed'}" id="voiceFolderBody">
          <div class="voice-folder-filters">
            <button type="button" class="lang-chip${vf === 'all' ? ' active' : ''}" data-vf="all">${esc(t('catAll', `All (${CHARACTERS.length})`))}</button>
            <button type="button" class="lang-chip${vf === 'पुरुष' ? ' active' : ''}" data-vf="पुरुष">${esc(t('catMale', 'Male'))}</button>
            <button type="button" class="lang-chip${vf === 'महिला' ? ' active' : ''}" data-vf="महिला">${esc(t('catFemale', 'Female'))}</button>
            ${styleChips.map((sk) => `<button type="button" class="lang-chip${vf === sk ? ' active' : ''}" data-vf="${sk}">${esc(window.SWARVAANI_I18N.getStyleName(sk, state.langCode))}</button>`).join('')}
          </div>
          <div class="voice-avatar-grid">
            ${filtered.map((ch) => {
              const nm = window.SWARVAANI_I18N.getCharName(ch, state.langCode);
              const styleLbl = window.SWARVAANI_I18N.getStyleName(ch.style, state.langCode);
              const isSel = ch.id === state.charId;
              return `<button type="button" class="voice-avatar-card${isSel ? ' active' : ''}" data-pick-voice="${ch.id}">
                ${isSel ? '<span class="voice-avatar-check">✓</span>' : ''}
                <span class="voice-avatar-img">${getArtistAvatarSvg(ch, 50)}</span>
                <span class="voice-avatar-name">${esc(nm)}</span>
                <span class="voice-avatar-meta">${esc(styleLbl)} 🔊</span>
              </button>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    const tog = els.emotionToolbar.querySelector('#voiceFolderToggle');
    if (tog) {
      tog.addEventListener('click', () => {
        state.voiceFolderOpen = !state.voiceFolderOpen;
        renderEmotionToolbar();
      });
    }
    els.emotionToolbar.querySelectorAll('[data-vf]').forEach((b) => {
      b.addEventListener('click', () => {
        state.voiceFolderFilter = b.dataset.vf;
        renderEmotionToolbar();
      });
    });
    els.emotionToolbar.querySelectorAll('[data-pick-voice]').forEach((b) => {
      b.addEventListener('click', () => {
        const ch = getChar(b.dataset.pickVoice);
        applyCharacter(ch.id, false);
        playArtistPromo(ch);
      });
    });
  }

  function insertAtCursor(insertion) {
    const ta = els.scriptInput;
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    const before = ta.value.slice(0, start);
    const after = ta.value.slice(end);
    const pad = before && !before.endsWith(' ') && !before.endsWith('\n') ? ' ' : '';
    ta.value = before + pad + insertion + after;
    const pos = before.length + pad.length + insertion.length;
    ta.focus();
    ta.setSelectionRange(pos, pos);
    updateScriptAnalysis();
  }

  // Smart speaker name → fitting character archetype mapping
  function guessCharacterId(name, fallbackIdx) {
    const n = name.toLowerCase();
    for (const ch of CHARACTERS) {
      if (n.includes(ch.name.toLowerCase()) || n.includes(ch.nameEn.toLowerCase()) || n.includes(ch.id)) return ch.id;
    }
    if (/दादी|नानी|आजी|grandma|grandmother|dadi|nani|दادی/.test(n)) return 'savita';
    if (/दादा|नाना|आजोबा|बुज़ुर्ग|grandpa|grandfather|dada|baba|دادا/.test(n)) return 'raghav';
    if (/रावण|विलेन|व्हिलन|villain|भूत|shadow|stranger|अज्ञात|ghost|وکرم/.test(n)) return 'vikram';
    if (/बच्चा|बालक|मुलगा|child|kid|son|beta|بچہ/.test(n)) return 'neeraj';
    if (/सीता|मीरा|राधा|प्रिया|माँ|रानी|दीदी|girl|woman|female|mother|سارہ/.test(n)) return 'priya';
    if (/एंकर|अँकर|न्यूज़|anchor|news|रिपोर्टर|reporter/.test(n)) return fallbackIdx % 2 === 0 ? 'sanjay' : 'neha';
    if (/कथावाचक|सूत्रधार|narrator|story|راوی/.test(n)) return 'ajay';
    return CHARACTERS[fallbackIdx % CHARACTERS.length].id;
  }

  // Distinct pitch/rate offsets when multiple speakers share the same OS voice
  const DISTINCT_OFFSETS = [
    { pitch: 0.96, rate: 1.00 },
    { pitch: 1.24, rate: 1.05 },
    { pitch: 0.68, rate: 0.88 },
    { pitch: 0.88, rate: 0.78 },
    { pitch: 1.38, rate: 1.12 },
    { pitch: 0.76, rate: 1.08 },
    { pitch: 1.12, rate: 0.92 },
    { pitch: 0.62, rate: 0.82 }
  ];

  function extractSpeakersFromScript(raw) {
    const lines = normalizeDirectionPrompt(raw).split(/\r?\n/);
    const seen = new Map();
    const speakerLineRe = /^\s*([^\n:：]{1,30}?)\s*[:：]\s*(.+)$/;
    for (const line of lines) {
      const m = line.match(speakerLineRe);
      if (!m) continue;
      const name = m[1].trim();
      // Ignore URLs, timestamps, or emotion tags
      if (/^(https?|ftp|\d+)$/i.test(name) || name.startsWith('[')) continue;
      if (/\d{1,2}$/.test(name) && /^\d+$/.test(m[2].slice(0, 2))) continue;
      if (!seen.has(name)) {
        seen.set(name, { name, count: 1 });
      } else {
        seen.get(name).count += 1;
      }
    }
    return [...seen.values()];
  }

  function ensureCastForSpeakers(speakerList, forceReassign = false) {
    const match = findVoicesForLang(getLang(state.langCode));
    const availVoices = match.exact.length ? match.exact : match.fallback;

    speakerList.forEach((sp, idx) => {
      if (!forceReassign && state.castMap[sp.name]) {
        state.castMap[sp.name].color = SPEAKER_COLORS[idx % SPEAKER_COLORS.length];
        return;
      }
      const charId = guessCharacterId(sp.name, idx);
      const ch = getChar(charId);
      const offset = DISTINCT_OFFSETS[idx % DISTINCT_OFFSETS.length];
      // Pick distinct device voice if multiple exist on this OS
      let voiceURI = '';
      if (availVoices.length) {
        const femaleHint = ch.genderHint === 'female';
        const maleHint = ch.genderHint === 'male';
        let preferred = null;
        if (femaleHint) preferred = availVoices.find((v) => /(swara|aarohi|neerja|lekha|pallavi|shruti|dhwani|sapna|sobhana|tanishaa|female|woman|gul)/i.test(v.name));
        else if (maleHint) preferred = availVoices.find((v) => /(madhur|manohar|prabhat|rishi|valluvar|mohan|niranjan|gagan|midhun|bashkar|male|man|salman)/i.test(v.name));
        voiceURI = preferred ? preferred.voiceURI : availVoices[idx % availVoices.length].voiceURI;
      }

      state.castMap[sp.name] = {
        charId,
        voiceURI,
        rate: forceReassign ? clamp(offset.rate, 0.55, 1.8) : ch.rate,
        pitch: forceReassign ? clamp(offset.pitch, 0.5, 1.6) : ch.pitch,
        volume: ch.volume,
        pause: ch.pause,
        apiVoiceId: '',
        color: SPEAKER_COLORS[idx % SPEAKER_COLORS.length]
      };
    });
    saveJSON(STORAGE.cast, state.castMap);
  }

  // ChatGPT Direction Prompt Normalizer
  // Converts natural Hindi/Marathi/English/Urdu ChatGPT cues like:
  //   (गुस्से में), (2 सेकंड रुकें), [angry tone], [pause 2s], (villain voice), (whispering),
  //   Tone: Sad | Pause: 1s | Pitch: Low
  // into standardized inline emotion/pause tags so EVERY artist performs the full script!
  function normalizeDirectionPrompt(raw) {
    let txt = raw || '';
    const mapCue = (c) => {
      const s = c.toLowerCase().trim();
      const pm = s.match(/(\d+(?:\.\d+)?)\s*(?:s|sec|second|seconds|सेकंड|सेकंद|سیکنڈ)/);
      if (pm && /(pause|विराम|रुक|थांब|ब्रेक|break|wait|stop|وقفہ)/.test(s)) {
        return `[PAUSE_MS:${Math.min(10000, Math.round(parseFloat(pm[1]) * 1000))}]`;
      }
      if (/^(?:pause|break|beat|silence|विराम|रुकें|रुकना|थोड़ा रुकें|थांबा|وقفہ)$/.test(s)) return '[PAUSE_MS:700]';
      if (/villain|evil|menacing|sinister|dark|विलेन|खलनायक|राक्षस|ख़तरनाक|खतरनाक|ولن/.test(s)) return '[विलेन]';
      if (/narration|narrator|storytell|voiceover|नरेशन|निवेदन|कथा|कहानी की तरह|بیانیہ/.test(s)) return '[नरेशन]';
      if (/cry|sob|weep|tear|रोना|रोते|रडणे|रडत|आँसू|رونا/.test(s)) return '[रोना]';
      if (/sad|sorrow|grief|heartbreak|दुख|दुखी|दुःख|उदास|غم|اداس/.test(s)) return '[दुख]';
      if (/laugh|chuckle|giggle|हँसी|हँसते|हसणे|हसत|ہنسی/.test(s)) return '[हँसी]';
      if (/happy|cheer|joy|smile|excit|खुश|आनंदी|उत्साह|خوش/.test(s)) return '[खुश]';
      if (/angry|anger|rage|furious|shout|yell|गुस्सा|गुस्से|राग|रागात|चिल्ला|غصہ/.test(s)) return '[गुस्सा]';
      if (/whisper|hush|secret|फुसफुस|कुजबुज|धीरे से|سرگوشی/.test(s)) return '[फुसफुसाना]';
      if (/loud|louder|pitch up|high pitch|raise|energetic|ऊपर|ऊँचे|वर|بلند/.test(s)) return '[आवाज़ ऊपर]';
      if (/soft|softer|pitch down|low pitch|calm|gentle|नीचे|धीमे स्वर|खाली|دھیمی/.test(s)) return '[आवाज़ नीचे]';
      if (/surpris|shock|wow|आश्चर्य|हैरान|चौंक|حیرت/.test(s)) return '[आश्चर्य]';
      if (/scared|fear|nervous|afraid|horror|डर|घबरा|भीती|خوف/.test(s)) return '[डर]';
      if (/emotional|heartfelt|touching|इमोशनल|भावुक|भावनिक|جذباتی/.test(s)) return '[इमोशनल]';
      if (/slow|slowly|धीमे|धीरे|हळू|آہستہ/.test(s)) return '[धीमे]';
      return null;
    };

    // Convert parenthetical directions e.g. "(गुस्से में)" or "(2 second pause)"
    txt = txt.replace(/\(([^)\n]{1,60})\)/g, (full, inner) => {
      const mapped = mapCue(inner);
      return mapped ? ` ${mapped} ` : full;
    });
    // Convert descriptive bracket cues e.g. "[angry tone]", "[pause 2s]", "[villain voice]"
    txt = txt.replace(/\[([^\]\n]{1,60})\]/g, (full, inner) => {
      if (inner.startsWith('PAUSE_MS:')) return full;
      const mapped = mapCue(inner);
      return mapped ? mapped : full;
    });
    // Handle ChatGPT "Tone: Angry | Pause: 1s" meta prefixes
    txt = txt.replace(/^\s*(?:tone|style|emotion|mood|भाव|टोन)\s*[:：]\s*([^\n]+)$/gim, (_, val) => {
      return val.split(/[|,;]/).map((part) => mapCue(part) || '').filter(Boolean).join(' ');
    });
    return txt;
  }

  // Internal Automatic Emotion Detector (lives INSIDE every voice artist!)
  // Reads natural words & punctuation in Hindi, Marathi, English & Urdu — NO manual tags needed!
  function detectEmotionFromText(text) {
    const s = (text || '').toLowerCase();
    const byTag = (tag) => EMOTIONS.find((e) => e.tag === tag) || null;
    if (/(बदला|तबाह|ख़त्म कर|मुझे कोई नहीं रोक|खेल अब मेरे हाथ|अंधेरा|राक्षस|शैतान|खलनायक|सूड|नाश|villain|destroy|revenge|nobody can stop|bow before|evil|ha ha ha|हा हा हा|ولن|تباہ|بدلہ)/.test(s)) return byTag('[विलेन]');
    if (/(रोना|रोने|रो पड़ी|आँसू|सिसक|रडणे|रडत|अश्रू|cry|tears|sob|weep|heartbreak|رونا|آنسو)/.test(s)) return byTag('[रोना]');
    if (/(गुस्सा|गुस्से|चिल्ला|ख़बरदार|रुक जाओ|रुको अभी|छोड़ूँगा नहीं|छोडणार नाही|बकवास|किसने किया|कोणी केले|राग|रागात|थांब आत्ता|angry|furious|how dare|shut up|hate you|stop right|غصہ|بکواس|ٹھہرو)/.test(s)) return byTag('[गुस्सा]');
    if (/(डर|भूत|ख़तरा|कदमों की आवाज़|सन्नाटा|पीछे|अकेला|भीती|भय|कोणीतरी|चुपचाप|फुसफुस|कुजबुज|scared|terrified|fear|afraid|ghost|shadow|behind you|whisper|quietly|خوف|سرگوشی|سایہ)/.test(s)) return byTag('[डर]');
    if (/(दुख|दुखी|दर्द|उदास|अफ़सोस|तन्हा|टूट|खो गया|मायूस|दुःख|वाईट|एकटा|sad|sorrow|sorry|lonely|hurt|miss you|lost|pain|غم|اداس|درد)/.test(s)) return byTag('[दुख]');
    if (/(खुश|खुशी|बधाई|मज़ा|कमाल|शानदार|हँस|मुस्करा|स्वागत|उत्सव|आनंदी|आनंद|छान|मस्त|happy|joy|great|amazing|wonderful|congrats|welcome|smile|laugh|خوش|ہنسی|مبارک)/.test(s)) return byTag('[खुश]');
    if (/(आश्चर्य|अरे|वाह|ओह|सच में|यकीन नहीं|बाप रे|अरे देवा|खरंच|wait|surpris|shock|wow|oh my|omg|really\?|unbelievable|حیرت|واقعی)/.test(s)) return byTag('[आश्चर्य]');
    if (/(दिल|माँ|प्यार|याद|भरोसा|सपना|धैर्य|सच्चाई|आशीर्वाद|प्रेम|आठवण|माया|सत्य|heart|love|remember|trust|dream|patience|truth|forever|kindness|دل|محبت|یاد|سچائی)/.test(s)) return byTag('[इमोशनल]');
    return byTag('[नरेशन]');
  }

  function calcNaturalPauseMs(text, basePauseMs, activeEmo, isParaEnd) {
    const t = (text || '').trim();
    let ms = activeEmo && state.rhythmMode !== 'same' ? activeEmo.pauseAfter : basePauseMs;
    if (/(…|\.\.\.)$/.test(t)) ms = Math.max(ms, 720);
    else if (/[।.]$/.test(t)) ms = Math.max(ms, 420);
    else if (/\?$/.test(t)) ms = Math.max(ms, 380);
    else if (/!$/.test(t)) ms = Math.max(ms, 260);
    if (isParaEnd) ms += 240;
    return ms;
  }

  // UNLIMITED Multi-Character + Emotion + ChatGPT Direction Script Parser
  function parseMultiCharScript(raw) {
    const tagMap = window.SWARVAANI_I18N ? window.SWARVAANI_I18N.buildTagMap(EMOTIONS) : new Map(EMOTIONS.map((e) => [e.tag, e]));
    const speakerLineRe = /^\s*([^\n:：]{1,30}?)\s*[:：]\s*(.+)$/;
    const baseRate = parseFloat(els.rateSlider.value) || 1;
    const basePitch = parseFloat(els.pitchSlider.value) || 1;
    const baseVol = parseFloat(els.volumeSlider.value) || 1;
    const basePause = Math.round((parseFloat(els.pauseSlider.value) || 0.25) * 1000);

    const lines = raw.split(/\r?\n/);
    const segments = [];
    let currentSpeaker = null;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      let content = line;
      const sm = line.match(speakerLineRe);
      if (sm) {
        const candidate = sm[1].trim();
        if (!/^(https?|ftp|\d+)$/i.test(candidate) && !candidate.startsWith('[')) {
          currentSpeaker = candidate;
          content = sm[2].trim();
        }
      }

      const cast = currentSpeaker ? state.castMap[currentSpeaker] : null;
      // Rhythm mode:
      // 'distinct' => each speaker uses their own rate & pause
      // 'same'     => all speakers share baseRate & basePause, keeping distinct pitch & voice!
      const spRate = cast ? (state.rhythmMode === 'same' ? baseRate : cast.rate) : baseRate;
      const spPitch = cast ? cast.pitch : basePitch;
      const spVol = cast ? cast.volume : baseVol;
      const spPause = cast ? (state.rhythmMode === 'same' ? basePause : Math.round(cast.pause * 1000)) : basePause;
      const spColor = cast ? cast.color : SPEAKER_COLORS[0];

      const parts = content.split(/(\[[^\]]+\])/g);
      let activeEmo = null;

      for (const part of parts) {
        const trimmed = (part || '').trim();
        if (!trimmed) continue;

        const dynPause = trimmed.match(/^\[PAUSE_MS:(\d+)\]$/);
        if (dynPause) {
          const ms = parseInt(dynPause[1], 10);
          if (segments.length) segments[segments.length - 1].pauseAfter += ms;
          else segments.push({ text: '', isPause: true, speaker: currentSpeaker, color: spColor, emotion: null, rate: spRate, pitch: spPitch, volume: 0, pauseAfter: ms });
          continue;
        }
        const em = tagMap.get(trimmed) || tagMap.get(trimmed.toLowerCase());
        if (em) {
          if (em.pauseOnly) {
            if (segments.length) segments[segments.length - 1].pauseAfter += em.pauseOnly;
            else segments.push({ text: '', isPause: true, speaker: currentSpeaker, color: spColor, emotion: em, rate: spRate, pitch: spPitch, volume: 0, pauseAfter: em.pauseOnly });
          } else {
            activeEmo = em;
          }
          continue;
        }

        // Chunk long lines safely (<170 chars) so Chrome never cuts off even a 10-hour book!
        const sents = trimmed.split(/(?<=[।.!?|۔])\s+/).flatMap((s) =>
          s.length <= 170 ? [s] : (s.match(/.{1,150}(\s|,|$)/g) || [s]).map((x) => x.trim()).filter(Boolean)
        );

        for (let si = 0; si < sents.length; si++) {
          const s = sents[si];
          if (!s.trim()) continue;
          const autoOn = !els.optAutoExpr || els.optAutoExpr.checked;
          const exprScale = els.exprSlider ? parseFloat(els.exprSlider.value) : 1;
          const effEmo = activeEmo || (autoOn ? detectEmotionFromText(s) : null);
          const qBoost = autoOn ? (/\?$/.test(s.trim()) ? 0.10 * exprScale : (/!$/.test(s.trim()) ? 0.06 * exprScale : 0)) : 0;
          const rDelta = effEmo ? (effEmo.rateMult - 1) * exprScale : 0;
          const pDelta = effEmo ? effEmo.pitchDelta * exprScale : 0;
          const rate = state.rhythmMode === 'same'
            ? clamp(spRate, 0.5, 2.0)
            : clamp(spRate * (1 + rDelta), 0.5, 2.0);
          const pitch = clamp(spPitch + pDelta + qBoost, 0.45, 1.8);
          const volume = clamp(spVol * (effEmo ? effEmo.volMult : 1), 0.2, 1.0);
          const commaExtra = (els.optCommaPause && els.optCommaPause.checked && /[,،;]/.test(s)) ? 140 : 0;
          const pauseAfter = calcNaturalPauseMs(s, spPause, autoOn ? effEmo : null, si === sents.length - 1) + commaExtra;
          const cleanedTxt = smartCleanForSpeech(s.trim());
          if (!cleanedTxt) continue;
          segments.push({
            text: cleanedTxt,
            isPause: false,
            speaker: currentSpeaker,
            color: spColor,
            cast,
            emotion: effEmo,
            rate,
            pitch,
            volume,
            pauseAfter
          });
        }
      }
    }

    return segments;
  }

  function renderCastingBoard() {
    els.castBoardCount.textContent = String(state.speakers.length);
    els.speakerCountBadge.textContent = `${state.speakers.length} ${t('speakersUnit', 'किरदार')}`;
    els.activeCharBadge.textContent = state.speakers.length > 1
      ? `${state.speakers.length} ${t('speakersUnit')}`
      : `${window.SWARVAANI_I18N.getCharName(getChar(state.charId), state.langCode)}`;

    if (!state.speakers.length) {
      els.castGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1; padding:1.25rem;">${esc(t('castEmpty'))}</div>`;
      return;
    }

    const match = findVoicesForLang(getLang(state.langCode));
    const availVoices = match.exact.length ? match.exact : match.fallback;

    els.castGrid.innerHTML = '';
    state.speakers.forEach((sp) => {
      const cfg = state.castMap[sp.name];
      if (!cfg) return;
      const card = document.createElement('div');
      card.className = 'cast-card';
      card.style.borderLeftColor = cfg.color;

      const charOptions = CHARACTERS.map((ch) =>
        `<option value="${ch.id}"${ch.id === cfg.charId ? ' selected' : ''}>${esc(window.SWARVAANI_I18N.getCharName(ch, state.langCode))} (${ch.rate}×/${ch.pitch})</option>`
      ).join('');

      const voiceOptions = availVoices.length
        ? availVoices.map((v) => `<option value="${esc(v.voiceURI)}"${v.voiceURI === cfg.voiceURI ? ' selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')
        : `<option value="">${esc(t('noDeviceVoiceOpt', '—'))}</option>`;

      card.innerHTML = `
        <div class="cast-card-head">
          <div class="cast-name-wrap">
            <span class="cast-swatch" style="background:${cfg.color};"></span>
            <span class="cast-name" title="${esc(sp.name)}">${esc(sp.name)}</span>
          </div>
          <span class="cast-lines-count">${sp.count} ${esc(t('castLineCount', 'लाइन'))}</span>
        </div>
        <select class="select-input" data-cast-char aria-label="${esc(sp.name)}">${charOptions}</select>
        <select class="select-input" data-cast-voice aria-label="${esc(sp.name)}">${voiceOptions}</select>
        <div class="cast-mini-sliders">
          <div>
            <label><span>${esc(t('castRate', 'लय/गति'))}</span><span data-rval>${cfg.rate.toFixed(2)}×</span></label>
            <input type="range" min="0.5" max="1.9" step="0.01" value="${cfg.rate}" data-cast-rate />
          </div>
          <div>
            <label><span>${esc(t('castPitch', 'स्वर/पिच'))}</span><span data-pval>${cfg.pitch.toFixed(2)}</span></label>
            <input type="range" min="0.5" max="1.6" step="0.01" value="${cfg.pitch}" data-cast-pitch />
          </div>
        </div>
        <div style="display:flex; gap:0.4rem; align-items:center;">
          <input type="text" class="text-input" placeholder="${esc(t('castVoiceIdPlaceholder', 'ID'))}" value="${esc(cfg.apiVoiceId || '')}" data-cast-api style="font-size:0.74rem; padding:0.35rem 0.5rem;" />
          <button type="button" class="btn-secondary" data-cast-test style="padding:0.35rem 0.65rem; font-size:0.75rem; white-space:nowrap;">${esc(t('castListen', 'सुनें'))}</button>
        </div>
      `;

      card.querySelector('[data-cast-char]').addEventListener('change', (e) => {
        const ch = getChar(e.target.value);
        cfg.charId = ch.id; cfg.rate = ch.rate; cfg.pitch = ch.pitch; cfg.volume = ch.volume; cfg.pause = ch.pause;
        saveJSON(STORAGE.cast, state.castMap);
        renderCastingBoard();
        updateScriptAnalysis(false);
      });
      card.querySelector('[data-cast-voice]').addEventListener('change', (e) => {
        cfg.voiceURI = e.target.value; saveJSON(STORAGE.cast, state.castMap);
      });
      card.querySelector('[data-cast-rate]').addEventListener('input', (e) => {
        cfg.rate = parseFloat(e.target.value);
        card.querySelector('[data-rval]').textContent = `${cfg.rate.toFixed(2)}×`;
        saveJSON(STORAGE.cast, state.castMap);
        drawContour();
      });
      card.querySelector('[data-cast-pitch]').addEventListener('input', (e) => {
        cfg.pitch = parseFloat(e.target.value);
        card.querySelector('[data-pval]').textContent = cfg.pitch.toFixed(2);
        saveJSON(STORAGE.cast, state.castMap);
        drawContour();
      });
      card.querySelector('[data-cast-api]').addEventListener('input', (e) => {
        cfg.apiVoiceId = e.target.value.trim(); saveJSON(STORAGE.cast, state.castMap);
      });
      card.querySelector('[data-cast-test]').addEventListener('click', () => {
        previewSpeaker(sp.name, cfg);
      });

      els.castGrid.appendChild(card);
    });
  }

  function playSpeakerTestChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) { toast(t('audioCtxUnsupported')); return; }
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') ctx.resume();
      const freqs = [440, 554.37, 659.25];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        const start = ctx.currentTime + i * 0.11;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.22, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.3);
      });
      setTimeout(() => ctx.close().catch(() => {}), 900);
      toast(t('speakerTestPlaying'));
    } catch (e) {
      toast(typeof t('audioTestBlocked') === 'function' ? t('audioTestBlocked')(e.message) : e.message);
    }
  }

  function safeSpeak(text, opts, handlers = {}) {
    if (!('speechSynthesis' in window)) {
      toast(t('toastBrowserNoTTS'));
      if (handlers.onFinalError) handlers.onFinalError('unsupported');
      return;
    }
    const synth = window.speechSynthesis;
    if (!state.voices.length) state.voices = synth.getVoices() || [];

    const run = (allowVoiceObj) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = opts.lang || 'hi-IN';
      if (allowVoiceObj && opts.voice) u.voice = opts.voice;
      u.rate = clamp(opts.rate || 1, 0.5, 2.0);
      u.pitch = clamp(opts.pitch || 1, 0.45, 1.8);
      u.volume = clamp(opts.volume ?? 1, 0.1, 1.0);

      let started = false;
      let retried = false;
      window.__swarvaaniActiveUtterance = u; // prevent Chrome GC killing audio

      const retryWithoutVoice = (reason) => {
        if (state.stopReq) return;
        if (allowVoiceObj && opts.voice && !retried) {
          retried = true;
          try { synth.cancel(); } catch {}
          setTimeout(() => run(false), 80);
          return;
        }
        toast(reason === 'not-allowed'
          ? t('audioBlockedPreview')
          : (typeof t('audioUnavailable') === 'function' ? t('audioUnavailable')(reason || '—') : String(reason || '')));
        if (handlers.onFinalError) handlers.onFinalError(reason);
      };

      const watchdog = setTimeout(() => {
        if (!started && !state.stopReq && !synth.speaking) {
          retryWithoutVoice('timeout');
        }
      }, 1800);

      u.onstart = () => {
        started = true;
        clearTimeout(watchdog);
        if (handlers.onstart) handlers.onstart();
      };
      u.onend = () => {
        clearTimeout(watchdog);
        if (window.__swarvaaniActiveUtterance === u) window.__swarvaaniActiveUtterance = null;
        if (handlers.onend) handlers.onend();
      };
      u.onerror = (ev) => {
        clearTimeout(watchdog);
        if (state.stopReq || ev.error === 'canceled' || ev.error === 'interrupted') return;
        retryWithoutVoice(ev.error || 'synthesis-failed');
      };

      try {
        if (synth.paused) synth.resume();
        synth.speak(u);
      } catch (err) {
        clearTimeout(watchdog);
        retryWithoutVoice(err.message);
      }
    };

    if (synth.speaking || synth.pending) {
      try { synth.cancel(); } catch {}
      setTimeout(() => { if (!state.stopReq) run(true); }, 90);
    } else {
      run(true);
    }
  }

  function previewSpeaker(name, cfg) {
    state.stopReq = false;
    if (!state.voices.length && 'speechSynthesis' in window) {
      state.voices = window.speechSynthesis.getVoices() || [];
    }
    const langObj = getLang(state.langCode);
    const voice = state.voices.find((v) => v.voiceURI === cfg.voiceURI) || null;
    const p = getPack();
    const sampleLine = typeof p.castPreview === 'function'
      ? p.castPreview(name)
      : `नमस्ते, मैं ${name} हूँ।`;
    const rate = state.rhythmMode === 'same' ? parseFloat(els.rateSlider.value) : cfg.rate;
    safeSpeak(sampleLine, {
      lang: voice ? voice.lang : langObj.code,
      voice,
      rate,
      pitch: cfg.pitch,
      volume: cfg.volume
    }, {
      onstart: () => toast(typeof t('castPlayingToast') === 'function' ? t('castPlayingToast')(name, rate.toFixed(2), cfg.pitch.toFixed(2)) : name)
    });
  }

  // Export Multi-Voice SSML / ElevenLabs
  function buildExportFormats() {
    const segs = parseMultiCharScript(els.scriptInput.value);
    const langObj = getLang(state.langCode);
    const elevenText = segs.map((s) => {
      if (s.isPause) return '...';
      const sp = s.speaker ? `[${s.speaker}] ` : '';
      const em = s.emotion && s.emotion.apiTag ? `${s.emotion.apiTag} ` : '';
      return `${sp}${em}${s.text}`;
    }).join('\n');

    const ssmlLines = segs.map((s) => {
      if (s.isPause) return `  <break time="${s.pauseAfter}ms"/>`;
      const voiceName = (s.cast && s.cast.apiVoiceId) || s.speaker || langObj.code;
      const ratePct = `${Math.round((s.rate - 1) * 100) >= 0 ? '+' : ''}${Math.round((s.rate - 1) * 100)}%`;
      const pitchPct = `${Math.round((s.pitch - 1) * 50) >= 0 ? '+' : ''}${Math.round((s.pitch - 1) * 50)}%`;
      return `  <voice name="${esc(voiceName)}"><prosody rate="${ratePct}" pitch="${pitchPct}">${esc(s.text)}</prosody><break time="${s.pauseAfter}ms"/></voice>`;
    }).join('\n');

    return { elevenText, ssml: `<speak version="1.0" xml:lang="${langObj.code}">\n${ssmlLines}\n</speak>` };
  }

  // Speaker-colored Pitch & Energy Contour Graph (sliding window for unlimited long scripts)
  function drawContour(activeSpokenIdx = -1) {
    const c = els.contourCanvas;
    if (!c) return;
    const ctx = c.getContext('2d');
    const rect = c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(220, Math.round((rect.width || 600) * dpr));
    const h = Math.max(60, Math.round((rect.height || 76) * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }

    const cs = getComputedStyle(document.documentElement);
    const lineCol = cs.getPropertyValue('--primary').trim();
    const gridCol = cs.getPropertyValue('--border').trim();
    const txtCol = cs.getPropertyValue('--text-soft').trim();

    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = gridCol;
    ctx.lineWidth = dpr;
    ctx.setLineDash([4 * dpr, 4 * dpr]);
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    ctx.setLineDash([]);

    const allSegs = parseMultiCharScript(els.scriptInput.value).filter((s) => !s.isPause);
    if (!allSegs.length) {
      ctx.fillStyle = txtCol; ctx.font = `${11 * dpr}px sans-serif`; ctx.textAlign = 'center';
      ctx.fillText(t('contourEmpty'), w / 2, h / 2 + 4 * dpr);
      return;
    }

    // Windowing keeps rendering instant even for 50,000+ line novels
    const winSize = 24;
    let start = 0;
    if (allSegs.length > winSize) {
      const center = activeSpokenIdx >= 0 ? activeSpokenIdx : 0;
      start = clamp(center - Math.floor(winSize / 2), 0, allSegs.length - winSize);
    }
    const segs = allSegs.slice(start, start + winSize);

    const padX = 24 * dpr;
    const padY = 16 * dpr;
    const stepX = segs.length > 1 ? Math.max(10, w - padX * 2) / (segs.length - 1) : 0;
    const pts = segs.map((s, i) => ({
      x: segs.length === 1 ? w / 2 : padX + i * stepX,
      y: h - padY - clamp((s.pitch - 0.5) / 1.2, 0, 1) * (h - padY * 2),
      s,
      globalIdx: start + i
    }));

    // Connecting curve
    ctx.strokeStyle = lineCol + '99';
    ctx.lineWidth = 2 * dpr;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Speaker-colored dots & crisp non-truncated labels
    ctx.font = `${10 * dpr}px sans-serif`;
    ctx.textAlign = 'center';
    pts.forEach((p) => {
      const isAct = p.globalIdx === activeSpokenIdx;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (isAct ? 6 : 4) * dpr, 0, Math.PI * 2);
      ctx.fillStyle = p.s.color || lineCol;
      ctx.fill();
      if (isAct) {
        ctx.strokeStyle = cs.getPropertyValue('--text').trim();
        ctx.lineWidth = 1.6 * dpr;
        ctx.stroke();
      }
      if (segs.length <= 12) {
        const lbl = p.s.speaker || window.SWARVAANI_I18N.getCharName(getChar(state.charId), state.langCode);
        if (lbl) {
          ctx.fillStyle = p.s.color || txtCol;
          const cx = Math.min(w - 30 * dpr, Math.max(30 * dpr, p.x));
          ctx.fillText(lbl, cx, Math.max(11 * dpr, p.y - 8 * dpr));
        }
      }
    });
  }

  // Voices
  function scoreVoice(v, preferredLang, genderHint) {
    let s = 0;
    const vl = (v.lang || '').toLowerCase().replace('_', '-');
    const name = (v.name || '').toLowerCase();
    if (vl === preferredLang) s += 20;
    if (name.includes('natural') || name.includes('neural') || name.includes('online')) s += 15;
    if (name.includes('google') || name.includes('microsoft')) s += 10;
    if (vl.endsWith('-in')) s += 8;
    if (genderHint === 'female' && /(swara|aarohi|neerja|lekha|pallavi|shruti|dhwani|sapna|sobhana|tanishaa|female|woman|gul)/.test(name)) s += 12;
    if (genderHint === 'male' && /(madhur|manohar|prabhat|rishi|valluvar|mohan|niranjan|gagan|midhun|bashkar|male|man|salman)/.test(name)) s += 12;
    return s;
  }

  function findVoicesForLang(langObj) {
    if (!state.voices.length) return { exact: [], fallback: [], matchType: 'none' };
    const charObj = getChar(state.charId);
    const target = langObj.code.toLowerCase();
    const base = target.split('-')[0];
    const fb = (langObj.fallback || 'hi-IN').toLowerCase();
    const fbBase = fb.split('-')[0];

    const exact = state.voices.filter((v) => {
      const vl = (v.lang || '').toLowerCase().replace('_', '-');
      return vl === target || vl.startsWith(base + '-');
    });
    if (exact.length) {
      exact.sort((a, b) => scoreVoice(b, target, charObj.genderHint) - scoreVoice(a, target, charObj.genderHint));
      return { exact, fallback: [], matchType: 'native' };
    }
    const fallback = state.voices.filter((v) => {
      const vl = (v.lang || '').toLowerCase().replace('_', '-');
      return vl === fb || vl.startsWith(fbBase + '-');
    });
    fallback.sort((a, b) => scoreVoice(b, fb, charObj.genderHint) - scoreVoice(a, fb, charObj.genderHint));
    if (fallback.length) return { exact: [], fallback, matchType: 'fallback' };
    return { exact: [], fallback: state.voices.slice(0, 6), matchType: 'generic' };
  }

  function loadVoices() {
    state.voices = 'speechSynthesis' in window ? (window.speechSynthesis.getVoices() || []) : [];
    updateVoiceUI();
    renderQuickLangBar();
    ensureCastForSpeakers(state.speakers, false);
    renderCastingBoard();
    if (document.getElementById('tab-languages').classList.contains('active')) renderLanguageDirectory();
  }

  function updateVoiceUI() {
    const langObj = getLang(state.langCode);
    els.langCodeDisplay.textContent = langObj.code;
    els.charTabLangName.textContent = langObj.native;

    const nativeCount = LANGUAGES.filter((l) => findVoicesForLang(l).matchType === 'native').length;
    if (!('speechSynthesis' in window) || !state.voices.length) {
      els.voiceSummaryDot.classList.add('warn');
      els.voiceSummaryText.textContent = t('noVoices', '0 डिवाइस आवाज़ें');
    } else {
      els.voiceSummaryDot.classList.remove('warn');
      els.voiceSummaryText.textContent = `${state.voices.length} ${t('allVoicesSuffix', 'डिवाइस आवाज़ें')} · ${nativeCount}/24 ${t('nativeSuffix', 'नेटिव')}`;
    }

    const match = findVoicesForLang(langObj);
    const list = match.exact.length ? match.exact : match.fallback;
    els.voiceCountForLang.textContent = String(list.length);
    els.voiceSelect.innerHTML = '';

    if (!list.length) {
      els.voiceSelect.innerHTML = `<option value="">${esc(t('noDeviceVoiceOpt', '—'))}</option>`;
      els.voiceNotice.className = 'voice-notice warn';
      els.voiceNotice.textContent = `${t('lblWhereAvail')} ${window.SWARVAANI_I18N.getLangAvail(langObj, state.langCode).avail}`;
    } else {
      list.forEach((v) => {
        const o = document.createElement('option');
        o.value = v.voiceURI;
        o.textContent = `${v.name} (${v.lang})`;
        els.voiceSelect.appendChild(o);
      });
      state.selectedVoiceURI = list[0].voiceURI;
      els.voiceNotice.className = `voice-notice ${match.matchType === 'native' ? 'good' : 'warn'}`;
      els.voiceNotice.textContent = match.matchType === 'native'
        ? `✓ ${langObj.native} — ${t('nativeAvail', 'available')}`
        : `${langObj.native} ${t('fallbackUsed', 'fallback')}`;
    }
    const ch = getChar(state.charId);
    els.charNotice.className = `voice-notice ${ch.mode === 'browser-tuned' ? 'good' : 'warn'}`;
    els.charNotice.textContent = ch.isClone ? (ch.clonedVoiceId && state.apiConfig.provider === 'elevenlabs' ? `★ ${ch.name} (${ch.clonedVoiceId})` : `★ ${ch.name}${ch.f0Hz ? ' · ' + ch.f0Hz + ' Hz' : ''} — ₹0 ${t('pitchWord')}/${t('speedWord')} match · AI API = 100% timbre`) : window.SWARVAANI_I18N.getCharNotice(ch, state.langCode);
  }

  function applyCharacter(id, announce = true) {
    const ch = getChar(id);
    state.charId = ch.id;
    lsSet(STORAGE.char, ch.id);
    els.characterSelect.value = ch.id;
    els.rateSlider.value = String(ch.rate);
    els.pitchSlider.value = String(ch.pitch);
    els.volumeSlider.value = String(ch.volume);
    els.pauseSlider.value = String(ch.pause);
    syncSliderLabels();
    renderEmotionToolbar();
    updateVoiceUI();
    updateScriptAnalysis(false);
    if (announce) toast(`${window.SWARVAANI_I18N.getCharName(ch, state.langCode)}`);
  }

  function populateSelects() {
    const langOpts = LANGUAGES.map((l) => `<option value="${l.code}">${esc(l.native)}</option>`).join('');
    els.languageSelect.innerHTML = langOpts;
    els.languageSelect.value = state.langCode;
    if (els.headerLangSelect) {
      els.headerLangSelect.innerHTML = langOpts;
      els.headerLangSelect.value = state.langCode;
    }
    if (els.cloneScriptLang) {
      const prevSrc = els.cloneScriptLang.value;
      els.cloneScriptLang.innerHTML = langOpts;
      els.cloneScriptLang.value = prevSrc || state.langCode;
    }
    if (els.cloneTargetLang) {
      const prev = els.cloneTargetLang.value;
      els.cloneTargetLang.innerHTML = langOpts;
      els.cloneTargetLang.value = prev || state.langCode;
    }
    els.characterSelect.innerHTML = getAllVoices().map((ch) => `<option value="${ch.id}">${ch.isClone ? '★ ' : ''}${esc(window.SWARVAANI_I18N.getCharName(ch, state.langCode))}${ch.isClone ? (ch.f0Hz ? ` (${ch.f0Hz} Hz)` : '') : ` — ${esc(window.SWARVAANI_I18N.getCatName(ch.category, state.langCode))} (${esc(window.SWARVAANI_I18N.getCatName(ch.age, state.langCode))})`}</option>`).join('');
    if (els.charCountLabel) els.charCountLabel.textContent = String(getAllVoices().length);
    els.characterSelect.value = state.charId;
  }

  function renderQuickLangBar() {
    els.quickLangBar.innerHTML = '';
    LANGUAGES.filter((l) => l.quick).forEach((l) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `lang-chip${l.code === state.langCode ? ' active' : ''}`;
      const isNative = findVoicesForLang(l).matchType === 'native';
      b.innerHTML = `${isNative ? '<span class="chip-dot"></span>' : ''}${esc(l.native)}`;
      b.addEventListener('click', () => selectLanguage(l.code, true));
      els.quickLangBar.appendChild(b);
    });
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'lang-chip';
    more.textContent = t('moreLangs', '+ All 24');
    more.addEventListener('click', () => switchTab('languages'));
    els.quickLangBar.appendChild(more);
  }

  function selectLanguage(code, loadDemo = false) {
    stopSpeech();
    state.langCode = code;
    lsSet(STORAGE.lang, code);
    els.languageSelect.value = code;
    if (els.headerLangSelect) els.headerLangSelect.value = code;
    applyLanguageUI(code);
    populateSelects();
    if (loadDemo) {
      const p = PRESETS.fourchar[code];
      els.scriptInput.value = p || getLang(code).sample;
    }
    els.detectBanner.classList.remove('show');
    renderQuickLangBar();
    updateVoiceUI();
    updateScriptAnalysis(true);
    renderHistory();
  }

  function renderCharacterGrid() {
    const q = (els.charSearch.value || '').toLowerCase().trim();
    const list = getAllVoices().filter((c) => {
      const catOk = state.charCatFilter === 'all' || c.category === state.charCatFilter || c.age === state.charCatFilter || c.style === state.charCatFilter;
      const nm = window.SWARVAANI_I18N.getCharName(c, state.langCode).toLowerCase();
      const st = window.SWARVAANI_I18N.getStyleName(c.style, state.langCode).toLowerCase();
      return catOk && (!q || nm.includes(q) || c.nameEn.toLowerCase().includes(q) || st.includes(q) || (c.style || '').includes(q));
    });
    els.charGrid.innerHTML = '';
    if (!state.apiConfig || state.apiConfig.provider === 'browser') {
      const banner = document.createElement('div');
      banner.className = 'voice-notice';
      banner.style.cssText = 'grid-column:1 / -1; display:flex; align-items:center; justify-content:space-between; gap:0.75rem; flex-wrap:wrap; border-color:var(--primary); background:var(--primary-soft); color:var(--text); padding:0.7rem 0.9rem; border-radius:var(--radius-sm);';
      banner.innerHTML = `<span style="font-size:0.82rem;"><strong>⚠ अभी सभी किरदार एक जैसे क्यों लग रहे हैं?</strong> आप <code>₹0 Browser Mode</code> में हैं — मोबाइल/ब्राउज़र में अक्सर सिर्फ़ 1–2 सिस्टम आवाज़ें होती हैं। <strong>गंभीर, भारी, रेडियो व अलग-अलग 34 असली आवाज़ें</strong> सुनने के लिए Render पर बैकएंड जोड़कर यहाँ कनेक्ट करें (OpenAI 11 आवाज़ें / Edge-TTS + FFmpeg Formant EQ / ElevenLabs)।</span><button type="button" class="btn-primary" style="font-size:0.76rem; padding:0.35rem 0.7rem;" data-open-backend>बैकएंड जोड़ें</button>`;
      banner.querySelector('[data-open-backend]').addEventListener('click', () => {
        if (els.openExportBtn) els.openExportBtn.click();
      });
      els.charGrid.appendChild(banner);
    }
    list.forEach((ch) => {
      const card = document.createElement('div');
      card.className = `item-card${ch.id === state.charId ? ' selected' : ''}`;
      const catLabel = window.SWARVAANI_I18N.getCatName(ch.category, state.langCode);
      const styleLabel = window.SWARVAANI_I18N.getStyleName(ch.style, state.langCode);
      card.innerHTML = `
        <div class="card-top" style="align-items:center;">
          <div style="display:flex; align-items:center; gap:0.65rem;">
            <span class="voice-avatar-img" style="width:44px; height:44px;">${getArtistAvatarSvg(ch, 44)}</span>
            <div><div class="card-title">${esc(window.SWARVAANI_I18N.getCharName(ch, state.langCode))}</div><div class="card-sub">${esc(styleLabel)} · ${esc(catLabel)}</div></div>
          </div>
          <span class="badge-small ${ch.mode === 'browser-tuned' ? 'badge-native' : 'badge-api'}">${esc(ch.mode === 'browser-tuned' ? t('charBadgeZero', '● ₹0') : t('charBadgeApi', '◆ AI'))}</span>
        </div>
        <div class="card-meta-line">${esc(window.SWARVAANI_I18N.getCharNotice(ch, state.langCode))}</div>
        <div class="card-footer"><span>${ch.rate}× / ${ch.pitch}</span><button type="button" class="btn-ghost" data-use>${esc(t('btnApply', 'Apply →'))}</button></div>
      `;
      card.style.cursor = 'pointer';
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-use]')) return;
        applyCharacter(ch.id, false);
        playArtistPromo(ch);
      });
      card.querySelector('[data-use]').addEventListener('click', () => { applyCharacter(ch.id, false); playArtistPromo(ch); switchTab('studio'); });
      els.charGrid.appendChild(card);
    });
  }

  function renderLanguageDirectory() {
    const q = (els.langSearch.value || '').toLowerCase().trim();
    const list = LANGUAGES.filter((l) =>
      (state.regionFilter === 'all' || l.region === state.regionFilter) &&
      (!q || l.native.toLowerCase().includes(q) || l.nameEn.toLowerCase().includes(q) || l.nameHi.toLowerCase().includes(q) || l.code.toLowerCase().includes(q))
    );
    els.languageGrid.innerHTML = '';
    list.forEach((l) => {
      const isNative = findVoicesForLang(l).matchType === 'native';
      const avail = window.SWARVAANI_I18N.getLangAvail(l, state.langCode);
      const card = document.createElement('div');
      card.className = 'item-card';
      card.innerHTML = `
        <div class="card-top">
          <div><div class="card-title">${esc(l.native)}</div><div class="card-sub">${esc(l.code)}</div></div>
          <span class="badge-small ${isNative ? 'badge-native' : 'badge-fallback'}">${isNative ? '✓ ' + esc(t('badgeNative', 'Available')) : esc(t('badgeFallback', 'Fallback'))}</span>
        </div>
        <div class="card-meta-line"><strong>${esc(t('lblWhereAvail'))}</strong> ${esc(avail.avail)}</div>
        <div class="card-meta-line"><strong>${esc(t('lblWhereMissing'))}</strong> ${esc(avail.miss)}</div>
        <div class="card-footer"><span>∞ + 22</span><button type="button" class="btn-ghost" data-try>${esc(t('btnOpenStudio', 'Open →'))}</button></div>
      `;
      card.querySelector('[data-try]').addEventListener('click', () => { els.scriptInput.value = PRESETS.fourchar[l.code] || l.sample; selectLanguage(l.code, false); switchTab('studio'); });
      els.languageGrid.appendChild(card);
    });
  }

  function detectScript(txt) {
    if (!txt || txt.length < 8) return null;
    const checks = [
      [/[\u0980-\u09FF]/g, 'bn-IN', 'বাংলা / অসমীয়া'],
      [/[\u0B80-\u0BFF]/g, 'ta-IN', 'தமிழ்'],
      [/[\u0C00-\u0C7F]/g, 'te-IN', 'తెలుగు'],
      [/[\u0A80-\u0AFF]/g, 'gu-IN', 'ગુજરાતી'],
      [/[\u0C80-\u0CFF]/g, 'kn-IN', 'ಕನ್ನಡ'],
      [/[\u0D00-\u0D7F]/g, 'ml-IN', 'മലയാളം'],
      [/[\u0A00-\u0A7F]/g, 'pa-IN', 'ਪੰਜਾਬੀ'],
      [/[\u0B00-\u0B7F]/g, 'or-IN', 'ଓଡ଼ିଆ'],
      [/[\u0600-\u06FF]/g, 'ur-IN', 'اردو'],
      [/[\u1C50-\u1C7F]/g, 'sat-IN', 'ᱥᱟᱱᱛᱟᱲᱤ'],
      [/[\u0900-\u097F]/g, 'hi-IN', 'देवनागरी']
    ];
    let best = null;
    for (const [re, code, label] of checks) {
      const m = txt.match(re);
      if (m && m.length >= 4 && (!best || m.length > best.n)) best = { code, label, n: m.length };
    }
    if (!best) {
      const en = txt.match(/[A-Za-z]/g);
      if (en && en.length >= 10) best = { code: 'en-IN', label: 'English (India)', n: en.length };
    }
    return best;
  }

  function updateScriptAnalysis(rebuildCast = true) {
    const raw = els.scriptInput.value;
    state.speakers = extractSpeakersFromScript(raw);
    ensureCastForSpeakers(state.speakers, false);
    if (rebuildCast) renderCastingBoard();

    const clean = raw.replace(/\[[^\]]+\]/g, ' ').trim();
    const words = clean ? clean.split(/\s+/).length : 0;
    const segs = parseMultiCharScript(raw);
    const spoken = segs.filter((s) => !s.isPause);
    const estSec = spoken.reduce((acc, s) => {
      const wCount = s.text.split(/\s+/).length;
      return acc + (wCount / (2.2 * s.rate)) + (s.pauseAfter / 1000);
    }, 0);
    const totalSec = words ? Math.max(1, Math.round(estSec)) : 0;
    const mm = Math.floor(totalSec / 60);
    const ss = String(totalSec % 60).padStart(2, '0');

    els.charCount.textContent = `${raw.length.toLocaleString(state.langCode)} ${t('charsUnit', 'अक्षर')}`;
    els.wordCount.textContent = `${words.toLocaleString(state.langCode)} ${t('wordsUnit', 'शब्द')}`;
    els.segmentCount.textContent = `${spoken.length} ${t('linesUnit', 'लाइनें')}`;
    els.estDuration.textContent = `${t('estPrefix', 'अनुमानित समय')}: ${mm}:${ss}`;

    const det = detectScript(clean.slice(0, 600));
    const cur = getLang(state.langCode);
    const sameDev = det && det.code === 'hi-IN' && cur.script.includes('Devanagari');
    const sameBen = det && det.code === 'bn-IN' && cur.script.includes('Bengali');
    if (det && det.code !== state.langCode && !sameDev && !sameBen) {
      state.detectedLang = det.code;
      const p = getPack();
      els.detectBannerText.textContent = typeof p.detectedScriptMsg === 'function'
        ? p.detectedScriptMsg(det.label)
        : det.label;
      els.detectBanner.classList.add('show');
    } else {
      els.detectBanner.classList.remove('show');
    }
    drawContour();
  }

  // Clickable Dialogue Reader (jump to ANY line in long script!)
  function renderReaderBox(activeIdx) {
    if (!state.segments.length) { els.readerBox.classList.remove('show'); return; }
    els.readerBox.classList.add('show');
    // For ultra-long scripts, show sliding window around active line for snappy DOM
    const winStart = state.segments.length > 80 ? Math.max(0, activeIdx - 15) : 0;
    const winEnd = state.segments.length > 80 ? Math.min(state.segments.length, winStart + 60) : state.segments.length;

    const html = [];
    for (let i = winStart; i < winEnd; i++) {
      const s = state.segments[i];
      if (s.isPause) {
        html.push(`<div class="reader-line" style="font-size:0.74rem; color:var(--text-soft);">— ${esc(t('pauseWord'))} ${(s.pauseAfter / 1000).toFixed(1)}s —</div>`);
        continue;
      }
      const cls = i === activeIdx ? 'speaking' : (i < activeIdx ? 'done' : '');
      const spPill = s.speaker ? `<span class="speaker-pill" style="background:${s.color};">${esc(s.speaker)}</span>` : '';
      html.push(`<div class="reader-line ${cls}" data-jump="${i}" style="border-left-color:${s.color};">${spPill}${esc(s.text)}</div>`);
    }
    els.readerBox.innerHTML = html.join('');
    els.readerBox.querySelectorAll('[data-jump]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = parseInt(el.dataset.jump, 10);
        if (!Number.isNaN(idx)) jumpToSegment(idx);
      });
    });
    const act = els.readerBox.querySelector('.speaking');
    if (act && (!els.optAutoScroll || els.optAutoScroll.checked)) act.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function jumpToSegment(idx) {
    if (!state.segments.length) return;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    clearTimeout(state.pauseTimer);
    state.stopReq = false;
    state.segIdx = clamp(idx, 0, state.segments.length - 1);
    playSegmentLoop();
  }

  // Playback Controls
  function setTransport(playing, paused, msg) {
    state.isSpeaking = playing;
    state.isPaused = paused;
    els.btnPause.disabled = !playing;
    els.btnStop.disabled = !playing;
    els.playBtnLabel.textContent = playing ? (paused ? t('btnResumePlay', 'Resume') : t('btnReplay', 'Replay')) : t('btnPlay', 'Play');
    els.pauseBtnLabel.textContent = paused ? t('btnResume', 'Resume') : t('btnPause', 'Pause');
    if (msg) els.playerStatus.textContent = msg;
  }

  function stopSpeech() {
    state.stopReq = true;
    clearTimeout(state.pauseTimer);
    if (state.currentAudio) { state.currentAudio.pause(); state.currentAudio = null; }
    if (state.currentAudioUrl) { URL.revokeObjectURL(state.currentAudioUrl); state.currentAudioUrl = null; }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    els.progressFill.style.width = '0%';
    els.activeEmotionLabel.textContent = t('normalLabel', 'Normal');
    els.readerBox.classList.remove('show');
    drawContour(-1);
    setTransport(false, false, t('statusReady', 'Ready · Ctrl+Enter'));
  }

  function playSegmentLoop() {
    const langObj = getLang(state.langCode);
    const spokenOnly = state.segments.filter((s) => !s.isPause);
    setTransport(true, false, t('playingLabel'));

    const step = () => {
      if (state.stopReq) return;
      if (state.segIdx >= state.segments.length) {
        els.progressFill.style.width = '100%';
        els.activeEmotionLabel.textContent = t('doneLabel');
        drawContour(-1);
        setTransport(false, false, t('doneMsg'));
        return;
      }

      const idx = state.segIdx;
      const seg = state.segments[idx];
      renderReaderBox(idx);
      els.progressFill.style.width = `${Math.round((idx / state.segments.length) * 100)}%`;

      if (seg.isPause) {
        els.activeEmotionLabel.textContent = `${t('pauseWord')} ${(seg.pauseAfter / 1000).toFixed(1)}s`;
        state.segIdx += 1;
        state.pauseTimer = setTimeout(step, seg.pauseAfter);
        return;
      }

      const sIdx = spokenOnly.indexOf(seg);
      drawContour(sIdx);
      const spTxt = seg.speaker ? `${seg.speaker} · ` : '';
      els.activeEmotionLabel.textContent = `${spTxt}${t('speedWord')} ${seg.rate.toFixed(2)}× · ${t('pitchWord')} ${seg.pitch.toFixed(2)}`;
      els.playerStatus.textContent = `${t('lineLabel')} ${sIdx + 1}/${spokenOnly.length} · ${langObj.native}`;

      const chosenURI = (seg.cast && seg.cast.voiceURI) || els.voiceSelect.value;
      const voice = state.voices.find((v) => v.voiceURI === chosenURI) || null;

      const segCh = (seg.cast && seg.cast.charId) ? getChar(seg.cast.charId) : getChar(state.charId);
      const cad = STYLE_CADENCE[segCh?.style] || { rateJit: 0.018, pitchJit: 0.030, pauseMult: 1.0 };
      const wave = Math.sin((sIdx + 1) * 1.67 + ((segCh?.id?.charCodeAt(0) || 1) * 0.3));
      const exprFactor = els.exprSlider ? (parseFloat(els.exprSlider.value) / 100) : 1;
      const liveRate = clamp(seg.rate + wave * cad.rateJit * exprFactor, 0.65, 1.55);
      const livePitch = clamp(seg.pitch + wave * cad.pitchJit * exprFactor, 0.55, 1.75);
      const livePause = Math.round((seg.pauseAfter || 0) * cad.pauseMult);

      safeSpeak(seg.text, {
        lang: voice ? voice.lang : langObj.code,
        voice,
        rate: liveRate,
        pitch: livePitch,
        volume: seg.volume
      }, {
        onend: () => {
          if (state.stopReq) return;
          state.segIdx += 1;
          if (state.segIdx < state.segments.length && livePause > 0) {
            state.pauseTimer = setTimeout(step, livePause);
          } else {
            step();
          }
        },
        onFinalError: (reason) => {
          setTransport(false, false, reason === 'not-allowed'
            ? t('audioBlockedPreview')
            : t('audioUnavailableShort'));
        }
      });
    };
    step();
  }

  async function playSpeech() {
    const raw = els.scriptInput.value.trim();
    if (!raw) { toast(t('writeFirstToast')); return; }

    if (state.isSpeaking && state.isPaused && state.apiConfig.provider === 'browser' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
      setTransport(true, false, `${t('playingLabel')} (${state.segIdx + 1}/${state.segments.length})`);
      return;
    }

    if (state.apiConfig.provider === 'auto' || state.apiConfig.provider === 'edgetts' || (state.apiConfig.provider !== 'browser' && state.apiConfig.key)) {
      return playCustomAPI();
    }

    if (!('speechSynthesis' in window)) {
      toast(t('toastBrowserNoTTS'));
      return;
    }

    if (state.currentAudio) { state.currentAudio.pause(); state.currentAudio = null; }
    clearTimeout(state.pauseTimer);
    state.stopReq = false;
    state.isPaused = false;
    state.segments = parseMultiCharScript(raw);
    state.segIdx = 0;
    if (!state.segments.length) return toast(t('writeFirstToast'));
    playSegmentLoop();
  }

  // Real pure-JS RIFF 16-bit PCM WAV Encoder (zero external libraries!)
  function audioBufferToWavBlob(buffer) {
    const numChannels = Math.min(2, buffer.numberOfChannels || 1);
    const sampleRate = buffer.sampleRate;
    const len = buffer.length;
    const bytesPerSample = 2;
    const blockAlign = numChannels * bytesPerSample;
    const dataSize = len * blockAlign;
    const ab = new ArrayBuffer(44 + dataSize);
    const view = new DataView(ab);
    const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    const channels = [];
    for (let c = 0; c < numChannels; c++) channels.push(buffer.getChannelData(c));
    let offset = 44;
    for (let i = 0; i < len; i++) {
      for (let c = 0; c < numChannels; c++) {
        const s = Math.max(-1, Math.min(1, channels[c][i]));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
        offset += 2;
      }
    }
    return new Blob([ab], { type: 'audio/wav' });
  }

  async function convertBlobToWav(blob) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) throw new Error('AudioContext unsupported');
    const ctx = new AudioCtx();
    try {
      const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
      return audioBufferToWavBlob(buf);
    } finally {
      ctx.close().catch(() => {});
    }
  }

  function triggerDownload(blob, filename, keepUrl = false) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    if (!keepUrl) setTimeout(() => URL.revokeObjectURL(url), 1500);
    return url;
  }

  async function playCustomAPI() {
    stopSpeech();
    unlockSharedAudio();
    const targetFmt = (els.exportFormatSelect && els.exportFormatSelect.value) || 'mp3';
    setTransport(true, false, `Render AI (${targetFmt.toUpperCase()})…`);
    els.btnPlay.disabled = true;
    try {
      let outBlob = null;
      let ext = targetFmt;

      // Secure backend proxy — third-party API keys (ELEVENLABS_API_KEY / OPENAI_API_KEY) live strictly on the server!
      // All backend providers (edgetts with ffmpeg formant/EQ, openai 11 voices, elevenlabs) receive artist_id & gender_hint.
      const base = (state.apiConfig.serverUrl || (window.SWARVAANI_CONFIG && window.SWARVAANI_CONFIG.defaultBackendUrl) || 'http://localhost:8000').replace(/\/+$/, '');
      const hdrs = { 'Content-Type': 'application/json' };
      if (state.apiConfig.key) hdrs['X-API-Key'] = state.apiConfig.key;
      const tok = window.SWARVAANI_AUTH && window.SWARVAANI_AUTH.getToken ? window.SWARVAANI_AUTH.getToken() : '';
      if (tok) hdrs['X-Session-Token'] = tok;
      const plain = els.scriptInput.value.replace(/\[[^\]]+\]/g, ' ').trim();
      const activeCh = typeof getChar === 'function' ? getChar(state.charId) : CHARACTERS.find((c) => c.id === state.charId);
      const emoHint = activeCh && (activeCh.style === 'narration' || activeCh.style === 'documentary') ? 'serious'
        : (activeCh && activeCh.style === 'calm' ? 'emotional' : 'normal_conversation');
      const res = await fetch(`${base}/api/synthesize-line`, {
        method: 'POST',
        headers: hdrs,
        body: JSON.stringify({
          text: plain,
          artist_id: (activeCh && !activeCh.isClone) ? activeCh.id : '',
          gender_hint: (activeCh && activeCh.genderHint) || 'male',
          provider: state.apiConfig.provider,
          voice_id: (activeCh && activeCh.clonedVoiceId) || state.apiConfig.voiceId || '',
          lang: state.langCode,
          emotion: emoHint,
          format: targetFmt === 'wav' ? 'wav' : 'mp3',
          speed: parseFloat(els.rateSlider.value) || 1,
          pitch: parseFloat(els.pitchSlider.value) || 1,
          volume: parseFloat(els.volumeSlider.value) || 1
        })
      });
      const meta = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(meta.error || `Backend HTTP ${res.status}`);
      const audioHdrs = {};
      if (state.apiConfig.key) audioHdrs['X-API-Key'] = state.apiConfig.key;
      if (tok) audioHdrs['X-Session-Token'] = tok;
      const audioRes = await fetch(`${base}${meta.audio_url}`, { headers: audioHdrs });
      if (!audioRes.ok) throw new Error(`Audio fetch HTTP ${audioRes.status}`);
      outBlob = await audioRes.blob();
      if (targetFmt === 'wav' && meta.format !== 'wav' && typeof convertBlobToWav === 'function') {
        outBlob = await convertBlobToWav(outBlob);
        ext = 'wav';
      } else {
        ext = meta.format || (targetFmt === 'wav' ? 'wav' : 'mp3');
      }

      const url = triggerDownload(outBlob, `swarvaani-${state.langCode}-${Date.now()}.${ext}`, true);
      if (state.currentAudioUrl) URL.revokeObjectURL(state.currentAudioUrl);
      state.currentAudioUrl = url;
      const nm = activeCh ? window.SWARVAANI_I18N.getCharName(activeCh, state.langCode) : 'SwarVaani';
      const label = `${nm} · Render AI (${meta.provider_used}${meta.timbre_shaped ? ' + FFmpeg' : ''})`;
      const shared = getSharedAudio();
      shared.muted = false;
      shared.src = url;
      state.currentAudio = shared;
      shared.onended = () => {
        if (state.currentAudioUrl === url) { URL.revokeObjectURL(url); state.currentAudioUrl = null; }
        setTransport(false, false, `${ext.toUpperCase()} ✓`);
      };
      try {
        await shared.play();
      } catch {
        const barAud = showLiveAudioPlayer(url, `▶ ${label}`);
        barAud.play().catch(() => {});
        setTransport(false, false, `▶ ${ext.toUpperCase()} तैयार`);
      }
      toast(typeof t('downloadedToast') === 'function' ? t('downloadedToast')(ext) : `${ext.toUpperCase()}`);
    } catch (e) {
      setTransport(false, false, `Error: ${e.message}`);
      toast(`Error: ${e.message}`);
    } finally {
      els.btnPlay.disabled = false;
    }
  }

  async function recordTabAudio() {
    if (!els.scriptInput.value.trim()) return toast(t('writeFirstToast'));
    if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined') {
      return toast(t('tabRecUnsupported'));
    }
    const targetFmt = (els.exportFormatSelect && els.exportFormatSelect.value) || 'wav';
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      const tracks = stream.getAudioTracks();
      if (!tracks.length) { stream.getTracks().forEach((tr) => tr.stop()); return toast(t('shareTabAudio')); }
      const rec = new MediaRecorder(new MediaStream(tracks));
      const chunks = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const webmBlob = new Blob(chunks, { type: 'audio/webm' });
        if (targetFmt === 'wav') {
          try {
            const wavBlob = await convertBlobToWav(webmBlob);
            triggerDownload(wavBlob, `swarvaani-${Date.now()}.wav`);
            toast(typeof t('downloadedToast') === 'function' ? t('downloadedToast')('wav') : 'WAV');
            return;
          } catch {}
        }
        triggerDownload(webmBlob, `swarvaani-${Date.now()}.webm`);
        toast(typeof t('downloadedToast') === 'function' ? t('downloadedToast')('webm') : 'WebM');
      };
      els.exportModal.classList.remove('open');
      rec.start();
      await playSpeech();
      const iv = setInterval(() => { if (!state.isSpeaking) { clearInterval(iv); if (rec.state !== 'inactive') rec.stop(); } }, 400);
    } catch { toast(t('toastRecCancel')); }
  }

  // Waveform
  function startWaveform() {
    const c = els.waveform;
    const ctx = c.getContext('2d');
    function frame() {
      const rect = c.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(200, Math.round((rect.width || 600) * dpr));
      const h = Math.max(40, Math.round((rect.height || 50) * dpr));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const cs = getComputedStyle(document.documentElement);
      const act = state.isSpeaking && !state.isPaused;
      state.waveAmp += ((act ? 0.85 : 0.14) - state.waveAmp) * 0.12;
      state.wavePhase += act ? 0.09 * parseFloat(els.rateSlider.value) : 0.015;
      ctx.clearRect(0, 0, w, h);
      const n = Math.min(72, Math.max(28, Math.floor((rect.width || 600) / 10)));
      const step = w / n;
      const bw = Math.max(2 * dpr, step * 0.5);
      const curSeg = act && state.segments[state.segIdx];
      ctx.fillStyle = curSeg && curSeg.color ? curSeg.color : cs.getPropertyValue(act ? '--primary' : '--border-strong').trim();
      for (let i = 0; i < n; i++) {
        const env = Math.sin((i / (n - 1)) * Math.PI);
        const v = Math.abs(Math.sin(state.wavePhase + i * 0.42)) * 0.65 + Math.abs(Math.cos(state.wavePhase * 1.2 - i * 0.23)) * 0.35;
        const bh = Math.max(3 * dpr, v * env * state.waveAmp * (h - 8 * dpr));
        ctx.fillRect(i * step + (step - bw) / 2, (h - bh) / 2, bw, bh);
      }
      requestAnimationFrame(frame);
    }
    frame();
  }

  // IndexedDB Storage (Both Clone Samples + UNLIMITED Length Scripts Archive!)
  const DB_NAME = 'swarvaani_studio_v3_db';
  function openDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB उपलब्ध नहीं'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('samples')) db.createObjectStore('samples', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('scripts')) db.createObjectStore('scripts', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function dbPut(store, item) {
    try {
      const db = await openDB();
      await new Promise((res, rej) => { const tx = db.transaction(store, 'readwrite'); tx.objectStore(store).put(item); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    } catch {}
  }
  async function dbGetAll(store) {
    try {
      const db = await openDB();
      return await new Promise((res) => { const tx = db.transaction(store, 'readonly'); const rq = tx.objectStore(store).getAll(); rq.onsuccess = () => res(rq.result || []); rq.onerror = () => res([]); });
    } catch { return []; }
  }
  async function dbDelete(store, id) {
    try {
      const db = await openDB();
      await new Promise((res) => { const tx = db.transaction(store, 'readwrite'); tx.objectStore(store).delete(id); tx.oncomplete = res; tx.onerror = res; });
    } catch {}
  }
  async function dbClear(store) {
    try {
      const db = await openDB();
      await new Promise((res) => { const tx = db.transaction(store, 'readwrite'); tx.objectStore(store).clear(); tx.oncomplete = res; tx.onerror = res; });
    } catch {}
  }

  // Unlimited History
  async function saveHistory() {
    const text = els.scriptInput.value.trim();
    if (!text) return toast(t('writeFirstToast'));
    const entry = {
      id: Date.now(),
      langCode: state.langCode,
      langNative: getLang(state.langCode).native,
      speakerCount: state.speakers.length,
      charCount: text.length,
      text, // NO TRUNCATION — full unlimited script saved in IndexedDB!
      createdAt: new Date().toLocaleString(state.langCode, { dateStyle: 'medium', timeStyle: 'short' })
    };
    await dbPut('scripts', entry);
    state.history.unshift(entry);
    renderHistory();
    toast(typeof t('scriptSavedToast') === 'function' ? t('scriptSavedToast')(text.length.toLocaleString(state.langCode)) : t('toastSaved'));
  }

  function renderHistory() {
    if (!state.history.length) {
      els.historyList.innerHTML = `<div class="empty-state">${esc(t('historyEmpty'))}</div>`;
      return;
    }
    els.historyList.innerHTML = '';
    state.history.forEach((h) => {
      const div = document.createElement('div');
      div.className = 'history-item';
      const preview = h.text.length > 260 ? h.text.slice(0, 260) + '…' : h.text;
      div.innerHTML = `
        <div style="min-width:0; flex:1;">
          <div class="history-meta">
            <strong>${esc(h.langNative)}</strong>
            <span>${h.speakerCount || 0} ${esc(t('speakersUnit'))}</span>
            <span>${(h.charCount || h.text.length).toLocaleString(state.langCode)} ${esc(t('charsUnit'))}</span>
            <span>${esc(h.createdAt)}</span>
          </div>
          <p class="history-text">${esc(preview)}</p>
        </div>
        <div class="history-actions">
          <button type="button" class="btn-secondary" data-load>${esc(t('btnLoadFull'))}</button>
          <button type="button" class="btn-ghost" data-del>${esc(t('btnDelete'))}</button>
        </div>
      `;
      div.querySelector('[data-load]').addEventListener('click', () => {
        els.scriptInput.value = h.text;
        selectLanguage(h.langCode, false);
        updateScriptAnalysis(true);
        toast(t('scriptLoadedToast'));
      });
      div.querySelector('[data-del]').addEventListener('click', async () => {
        await dbDelete('scripts', h.id);
        state.history = state.history.filter((x) => x.id !== h.id);
        renderHistory();
      });
      els.historyList.appendChild(div);
    });
  }

  // Voice Cloning Studio — Easy 3-Step Flow + Real Offline Studio Audio Cleaning DSP
  function encodeMonoWav(samples, sampleRate) {
    const len = samples.length;
    const dataSize = len * 2;
    const ab = new ArrayBuffer(44 + dataSize);
    const view = new DataView(ab);
    const ws = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
    ws(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    ws(8, 'WAVE');
    ws(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true); // Mono (best for voice cloning!)
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    ws(36, 'data');
    view.setUint32(40, dataSize, true);
    let offset = 44;
    for (let i = 0; i < len; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      offset += 2;
    }
    return new Blob([ab], { type: 'audio/wav' });
  }

  // Pure-JS Radix-2 Cooley-Tukey FFT (in-place) for real STFT spectral background noise removal
  function fftRadix2(re, im, inverse = false) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let tr = re[i]; re[i] = re[j]; re[j] = tr;
        let ti = im[i]; im[i] = im[j]; im[j] = ti;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = (inverse ? 2 : -2) * Math.PI / len;
      const wlenRe = Math.cos(ang);
      const wlenIm = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let wRe = 1, wIm = 0;
        const half = len >> 1;
        for (let j = 0; j < half; j++) {
          const uRe = re[i + j], uIm = im[i + j];
          const vRe = re[i + j + half] * wRe - im[i + j + half] * wIm;
          const vIm = re[i + j + half] * wIm + im[i + j + half] * wRe;
          re[i + j] = uRe + vRe;
          im[i + j] = uIm + vIm;
          re[i + j + half] = uRe - vRe;
          im[i + j + half] = uIm - vIm;
          const nextWRe = wRe * wlenRe - wIm * wlenIm;
          wIm = wRe * wlenIm + wIm * wlenRe;
          wRe = nextWRe;
        }
      }
    }
    if (inverse) {
      for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
    }
  }

  // Dual-pass STFT spectral subtraction: estimates stationary background noise (fan/AC/hum/hiss)
  // per frequency bin from the quietest 20% frames and suppresses it while preserving the speaker's voice.
  function spectralNoiseSuppress(samples, alpha = 2.6, floorBeta = 0.04) {
    const N = 512;
    const hop = 256;
    if (samples.length < N * 2) return samples;
    const win = new Float32Array(N);
    for (let i = 0; i < N; i++) win[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (N - 1)));

    const numFrames = Math.floor((samples.length - N) / hop) + 1;
    const halfBins = (N >> 1) + 1;
    const binMags = new Array(halfBins);
    for (let b = 0; b < halfBins; b++) binMags[b] = new Float32Array(numFrames);

    const re = new Float32Array(N);
    const im = new Float32Array(N);

    // Pass 1: collect magnitude spectrum per frame to estimate ambient noise floor
    for (let f = 0; f < numFrames; f++) {
      const off = f * hop;
      for (let i = 0; i < N; i++) { re[i] = samples[off + i] * win[i]; im[i] = 0; }
      fftRadix2(re, im, false);
      for (let b = 0; b < halfBins; b++) {
        binMags[b][f] = Math.hypot(re[b], im[b]);
      }
    }

    const noiseSpec = new Float32Array(halfBins);
    const pIdx = Math.max(0, Math.min(numFrames - 1, Math.floor(numFrames * 0.20)));
    for (let b = 0; b < halfBins; b++) {
      const sorted = Array.from(binMags[b]).sort((a, c) => a - c);
      noiseSpec[b] = sorted[pIdx];
    }

    // Pass 2: smooth Wiener-like spectral gain & overlap-add synthesis
    const out = new Float32Array(samples.length);
    const wSum = new Float32Array(samples.length);
    const prevGain = new Float32Array(halfBins);
    prevGain.fill(1.0);

    for (let f = 0; f < numFrames; f++) {
      const off = f * hop;
      for (let i = 0; i < N; i++) { re[i] = samples[off + i] * win[i]; im[i] = 0; }
      fftRadix2(re, im, false);

      for (let b = 0; b < halfBins; b++) {
        const mag = Math.hypot(re[b], im[b]) + 1e-9;
        const cleanMag = Math.max(floorBeta * mag, mag - alpha * noiseSpec[b]);
        const targetG = Math.max(floorBeta, Math.min(1.0, cleanMag / mag));
        // Temporal smoothing reduces "musical noise" artifacts
        const g = 0.65 * targetG + 0.35 * prevGain[b];
        prevGain[b] = g;
        re[b] *= g;
        im[b] *= g;
        if (b > 0 && b < N >> 1) {
          re[N - b] *= g;
          im[N - b] *= g;
        }
      }

      fftRadix2(re, im, true);
      for (let i = 0; i < N; i++) {
        out[off + i] += re[i] * win[i];
        wSum[off + i] += win[i] * win[i];
      }
    }

    for (let i = 0; i < out.length; i++) {
      out[i] = wSum[i] > 1e-4 ? out[i] / wSum[i] : samples[i];
    }
    return out;
  }

  // Compress long dead background gaps (> 1.1s) down to 250ms so cloning trains strictly on speech
  function compactDeadPauses(samples, sampleRate, gateThresh, maxGapSec = 1.1, keepGapSec = 0.25) {
    const win = Math.max(128, Math.round(sampleRate * 0.02));
    const maxGapFrames = Math.round(maxGapSec / 0.02);
    const keepGapFrames = Math.round(keepGapSec / 0.02);
    const out = [];
    let gapBuf = [];
    let gapFrames = 0;

    function flushGap() {
      if (!gapFrames) return;
      const keepLen = gapFrames > maxGapFrames ? keepGapFrames * win : gapBuf.length;
      const limit = Math.min(gapBuf.length, keepLen);
      for (let k = 0; k < limit; k++) out.push(gapBuf[k]);
      gapBuf = [];
      gapFrames = 0;
    }

    for (let off = 0; off < samples.length; off += win) {
      const lim = Math.min(samples.length, off + win);
      let e = 0;
      for (let j = off; j < lim; j++) e += samples[j] * samples[j];
      const rms = Math.sqrt(e / Math.max(1, lim - off));
      if (rms < gateThresh) {
        gapFrames++;
        for (let j = off; j < lim; j++) gapBuf.push(samples[j]);
      } else {
        flushGap();
        for (let j = off; j < lim; j++) out.push(samples[j]);
      }
    }
    flushGap();
    return out.length >= sampleRate * 0.5 ? Float32Array.from(out) : samples;
  }

  async function enhanceAudioForCloning(blob, modeOverride) {
    const mode = modeOverride || (els.cloneIsolationMode && els.cloneIsolationMode.value) || 'strict';
    const isStrict = mode === 'strict';
    const isBalanced = mode === 'balanced';

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!AudioCtx || !OfflineCtx) return null;
    const tmpCtx = new AudioCtx();
    let decoded;
    try {
      decoded = await tmpCtx.decodeAudioData(await blob.arrayBuffer());
    } finally {
      tmpCtx.close().catch(() => {});
    }

    const targetRate = 24000;
    const frameLen = Math.max(1, Math.ceil(decoded.duration * targetRate));
    const offline = new OfflineCtx(1, frameLen, targetRate);

    const srcNode = offline.createBufferSource();
    srcNode.buffer = decoded;

    // 1. Speech-band High-pass filter (100 Hz strict / 85 Hz balanced) — cuts fan hum, AC rumble, traffic & plosives
    const hp = offline.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = isStrict ? 105 : 85;
    hp.Q.value = 0.75;

    // 2. Mud-cut EQ (-2.4 dB @ 280 Hz) — removes boxy room boom / echo warmth
    const mud = offline.createBiquadFilter();
    mud.type = 'peaking';
    mud.frequency.value = 280;
    mud.Q.value = 1.25;
    mud.gain.value = isStrict ? -2.8 : -2.0;

    // 3. Vocal presence EQ (+2.5 dB @ 3.0 kHz) — locks focus onto the primary speaker's voice clarity
    const eq = offline.createBiquadFilter();
    eq.type = 'peaking';
    eq.frequency.value = 3000;
    eq.Q.value = 1.0;
    eq.gain.value = isStrict ? 2.6 : 2.2;

    // 4. Soft de-esser (-2.4 dB @ 6.8 kHz) — tames harsh s/sh sibilance
    const deEss = offline.createBiquadFilter();
    deEss.type = 'peaking';
    deEss.frequency.value = 6800;
    deEss.Q.value = 2.2;
    deEss.gain.value = -2.4;

    // 5. Tighter Low-pass filter (9.0 kHz strict / 11.5 kHz balanced) — cuts high-frequency mic hiss
    const lp = offline.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = isStrict ? 9000 : 11500;
    lp.Q.value = 0.75;

    // 6. Gentle dynamics compressor — keeps primary voice steady and prominent
    const comp = offline.createDynamicsCompressor();
    comp.threshold.value = isStrict ? -26 : -24;
    comp.knee.value = 16;
    comp.ratio.value = isStrict ? 3.5 : 3.0;
    comp.attack.value = 0.006;
    comp.release.value = 0.16;

    srcNode.connect(hp);
    hp.connect(mud);
    mud.connect(eq);
    eq.connect(deEss);
    deEss.connect(lp);
    lp.connect(comp);
    comp.connect(offline.destination);
    srcNode.start(0);

    const rendered = await offline.startRendering();
    const raw = rendered.getChannelData(0);

    // 7. DC-offset removal
    let sum = 0;
    for (let i = 0; i < raw.length; i++) sum += raw[i];
    const dc = raw.length ? sum / raw.length : 0;
    let ch = new Float32Array(raw.length);
    for (let i = 0; i < raw.length; i++) ch[i] = raw[i] - dc;

    // 8. Dual-pass STFT spectral background noise suppression (fan/AC/hum/hiss)
    if (isStrict) {
      ch = spectralNoiseSuppress(ch, 2.7, 0.035);
    } else if (isBalanced) {
      ch = spectralNoiseSuppress(ch, 1.4, 0.10);
    }

    // 9. Auto-trim dead silence from start and end (keep 120ms soft padding)
    const trimThresh = isStrict ? 0.014 : 0.012;
    const pad = Math.round(targetRate * 0.12);
    let start = 0;
    while (start < ch.length && Math.abs(ch[start]) < trimThresh) start++;
    let end = ch.length - 1;
    while (end > start && Math.abs(ch[end]) < trimThresh) end--;
    if (end - start < targetRate * 0.5) { start = 0; end = ch.length - 1; }
    else { start = Math.max(0, start - pad); end = Math.min(ch.length - 1, end + pad); }

    let trimmed = ch.slice(start, end + 1);

    // 10. Voice-Activity Detection (VAD) Gate with hangover & background mute
    const winLen = Math.max(128, Math.round(targetRate * 0.02));
    const frameRms = [];
    for (let off = 0; off < trimmed.length; off += winLen) {
      const lim = Math.min(trimmed.length, off + winLen);
      let e = 0;
      for (let j = off; j < lim; j++) e += trimmed[j] * trimmed[j];
      frameRms.push(Math.sqrt(e / Math.max(1, lim - off)));
    }
    const sortedRms = frameRms.slice().sort((a, b) => a - b);
    const noiseFloor = sortedRms.length ? sortedRms[Math.floor(sortedRms.length * 0.15)] : 0.002;
    const gateThresh = isStrict
      ? Math.max(0.010, noiseFloor * 3.0)
      : Math.max(0.006, noiseFloor * 2.3);
    const minGain = isStrict ? 0.02 : (isBalanced ? 0.125 : 0.25); // -34 dB strict / -18 dB balanced
    const hangoverFrames = 6; // 120 ms hold keeps word endings natural
    let holdLeft = 0;
    let env = 1.0;

    for (let f = 0; f < frameRms.length; f++) {
      let active = frameRms[f] >= gateThresh;
      if (active) holdLeft = hangoverFrames;
      else if (holdLeft > 0) { active = true; holdLeft--; }
      const target = active ? 1.0 : minGain;
      const off = f * winLen;
      const lim = Math.min(trimmed.length, off + winLen);
      const coeff = target > env ? 0.18 : (isStrict ? 0.028 : 0.015);
      for (let j = off; j < lim; j++) {
        env += (target - env) * coeff;
        trimmed[j] *= env;
      }
    }

    // 11. In strict mode, compact long background-only pauses (> 1.1s → 250ms)
    if (isStrict) {
      trimmed = compactDeadPauses(trimmed, targetRate, gateThresh * 0.85, 1.1, 0.25);
    }

    // 12. Micro fade-in / fade-out (15ms) to prevent WAV clicks/pops
    const fadeLen = Math.min(Math.round(targetRate * 0.015), Math.floor(trimmed.length / 4));
    for (let i = 0; i < fadeLen; i++) {
      const w = i / Math.max(1, fadeLen);
      trimmed[i] *= w;
      trimmed[trimmed.length - 1 - i] *= w;
    }

    // 13. Peak normalize to -1 dBFS (0.89) for clean neural cloning loudness
    let peak = 0;
    for (let i = 0; i < trimmed.length; i++) {
      const a = Math.abs(trimmed[i]);
      if (a > peak) peak = a;
    }
    const gain = peak > 1e-4 ? Math.min(8, 0.89 / peak) : 1;
    for (let i = 0; i < trimmed.length; i++) trimmed[i] = Math.max(-1, Math.min(1, trimmed[i] * gain));

    return encodeMonoWav(trimmed, targetRate);
  }

  async function analyzeAudioBlob(blob) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return { duration: 0, activeSec: 0, rmsDb: null, snrDb: null, clipPct: 0, score: 50, qualityKey: 'normalLabel', noiseKey: 'cloneNoiseMid' };
      const ctx = new AudioCtx();
      const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
      const ch = buf.getChannelData(0);
      let sumSq = 0; let peak = 0; let count = 0; let clipped = 0;
      const step = Math.max(1, Math.floor(ch.length / 60000));
      for (let i = 0; i < ch.length; i += step) {
        const a = Math.abs(ch[i]);
        sumSq += a * a;
        if (a > peak) peak = a;
        if (a > 0.985) clipped++;
        count++;
      }
      const rmsDb = Math.round(20 * Math.log10(Math.max(1e-5, Math.sqrt(sumSq / Math.max(1, count)))));
      const clipPct = Math.round((clipped / Math.max(1, count)) * 1000) / 10;

      // Estimate background noise floor & active speech duration from 50ms windows
      const winLen = Math.max(256, Math.floor(buf.sampleRate * 0.05));
      const energies = [];
      for (let off = 0; off + winLen <= ch.length; off += winLen) {
        let e = 0;
        for (let j = 0; j < winLen; j += 4) e += ch[off + j] * ch[off + j];
        energies.push(Math.sqrt(e / Math.max(1, winLen / 4)));
      }
      const sorted = energies.slice().sort((a, b) => a - b);
      const noiseFloor = sorted.length ? sorted[Math.floor(sorted.length * 0.12)] : 0.002;
      const noiseDb = Math.round(20 * Math.log10(Math.max(1e-5, noiseFloor)));
      const snrDb = Math.max(0, rmsDb - noiseDb);
      const speechThresh = Math.max(0.012, noiseFloor * 2.5);
      const activeWindows = energies.filter((e) => e >= speechThresh).length;
      const activeSec = Math.round((activeWindows * 0.05) * 10) / 10;
      await ctx.close();

      // Estimate fundamental pitch (F0 Hz) via lightweight autocorrelation on voiced frames (75–320 Hz)
      const sr = buf.sampleRate;
      const minLag = Math.max(20, Math.floor(sr / 320));
      const maxLag = Math.min(Math.floor(sr * 0.02), Math.floor(sr / 75));
      const fLen = Math.min(ch.length, Math.floor(sr * 0.04));
      const f0List = [];
      const stride = Math.max(fLen, Math.floor(ch.length / 18));
      for (let off = 0; off + fLen <= ch.length; off += stride) {
        let rmsF = 0;
        for (let i = 0; i < fLen; i += 2) rmsF += ch[off + i] * ch[off + i];
        rmsF = Math.sqrt(rmsF / Math.max(1, fLen / 2));
        if (rmsF < Math.max(0.015, noiseFloor * 2.2)) continue;
        let bestLag = 0; let bestCorr = 0;
        for (let lag = minLag; lag <= maxLag; lag += 2) {
          let num = 0; let d1 = 0; let d2 = 0;
          for (let i = 0; i + lag < fLen; i += 4) {
            const x = ch[off + i]; const y = ch[off + i + lag];
            num += x * y; d1 += x * x; d2 += y * y;
          }
          const corr = (d1 > 1e-6 && d2 > 1e-6) ? num / Math.sqrt(d1 * d2) : 0;
          if (corr > bestCorr) { bestCorr = corr; bestLag = lag; }
        }
        if (bestCorr > 0.45 && bestLag > 0) f0List.push(sr / bestLag);
      }
      f0List.sort((a, b) => a - b);
      const f0Hz = f0List.length ? Math.round(f0List[Math.floor(f0List.length / 2)]) : 0;
      const genderHint = f0Hz > 0 ? (f0Hz >= 165 ? 'female' : 'male') : 'male';
      const pitchEst = f0Hz > 0
        ? Math.round(clamp(genderHint === 'female' ? (1.0 + (f0Hz - 205) / 220) : (0.92 + (f0Hz - 125) / 170), 0.68, 1.38) * 100) / 100
        : 1.0;

      // Honest 0-100 neural cloning quality score calibrated to ~30s studio sample sweet spot
      let score = 100;
      if (buf.duration < 10) score -= 35;
      else if (buf.duration < 22) score -= 14;
      else if (buf.duration > 180) score -= 8;
      if (activeSec > 0 && activeSec < 8) score -= 15;
      if (rmsDb < -34) score -= 22;
      else if (rmsDb < -28) score -= 8;
      if (clipPct >= 0.5 || peak > 0.995) score -= 16;
      if (snrDb < 14) score -= 22;
      else if (snrDb < 22) score -= 8;
      score = clamp(Math.round(score), 10, 100);

      let qualityKey = score >= 82 ? 'cloneQualityGreat' : (score >= 58 ? 'cloneQualityFair' : 'qualityShort');
      if (buf.duration < 10) qualityKey = 'qualityShort';
      else if (rmsDb < -36) qualityKey = 'qualityLow';
      else if (clipPct >= 0.5) qualityKey = 'qualityClip';

      const noiseKey = snrDb >= 24 ? 'cloneNoiseQuiet' : (snrDb >= 15 ? 'cloneNoiseMid' : 'cloneNoiseLoud');
      return { duration: buf.duration, activeSec, rmsDb, snrDb, clipPct, f0Hz, pitchEst, genderHint, score, qualityKey, noiseKey };
    } catch { return { duration: 0, activeSec: 0, rmsDb: null, snrDb: null, clipPct: 0, f0Hz: 0, pitchEst: 1.0, genderHint: 'male', score: 0, qualityKey: 'qualityNA', noiseKey: 'cloneNoiseMid' }; }
  }

  function updateCrossLingualUI() {
    const srcCode = (els.cloneScriptLang && els.cloneScriptLang.value) || state.langCode;
    const tgtCode = (els.cloneTargetLang && els.cloneTargetLang.value) || state.langCode;
    const srcLang = getLang(srcCode);
    const tgtLang = getLang(tgtCode);
    if (els.cloneCrossNote) {
      const fn = t('cloneCrossHint');
      els.cloneCrossNote.textContent = typeof fn === 'function'
        ? fn(srcLang.native, tgtLang.native)
        : `${srcLang.native} → ${tgtLang.native}`;
    }
    if (els.colabCodeBlock) {
      const sampleLine = tgtCode === 'en-IN' ? 'Hello, this is my cloned voice speaking English!'
        : tgtCode === 'mr-IN' ? 'नमस्कार, हा माझा क्लोन आवाज मराठीत बोलत आहे!'
        : tgtCode === 'ur-IN' ? 'السلام علیکم، یہ میری کلون آواز اردو میں بول رہی ہے۔'
        : tgtCode === 'bn-IN' ? 'নমস্কার, এটি আমার ক্লোন করা বাংলা কণ্ঠ!'
        : tgtCode === 'ta-IN' ? 'வணக்கம், இது எனது குளோன் செய்யப்பட்ட தமிழ் குரல்!'
        : tgtCode === 'te-IN' ? 'నమస్కారం, ఇది నా క్లోన్ చేసిన తెలుగు స్వరం!'
        : tgtCode === 'gu-IN' ? 'નમસ્તે, આ મારો ક્લોન કરેલો ગુજરાતી અવાજ છે!'
        : 'नमस्ते, यह मेरी क्लोन आवाज़ हिंदी में बोल रही है!';
      const useXtts = (tgtCode === 'en-IN' || tgtCode === 'hi-IN');
      const xttsCode = tgtCode === 'en-IN' ? 'en' : 'hi';
      if (useXtts) {
        els.colabCodeBlock.textContent = `# ${srcLang.native} -> ${tgtLang.native} (Cross-Lingual XTTS-v2)\n!pip install -q TTS\nfrom TTS.api import TTS\ntts = TTS("tts_models/multilingual/multi-dataset/xtts_v2")\ntts.tts_to_file(\n  text="${sampleLine}",\n  speaker_wav="clean_voice.wav",\n  language="${xttsCode}",\n  file_path="output_${xttsCode}.wav"\n)`;
      } else {
        els.colabCodeBlock.textContent = `# ${srcLang.native} -> ${tgtLang.native} (IndicF5)\n!pip install -q git+https://github.com/ai4bharat/IndicF5.git soundfile\nimport soundfile as sf\nfrom transformers import AutoModel\nmodel = AutoModel.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True)\naudio = model("${sampleLine}", ref_audio_path="clean_voice.wav", ref_text="...")\nsf.write("output_${tgtCode}.wav", audio, 24000)`;
      }
    }
  }

  async function processAndSaveCloneSample(rawBlob, rawName) {
    const autoClean = els.cloneAutoCleanCheck ? els.cloneAutoCleanCheck.checked : true;
    const isolationMode = (els.cloneIsolationMode && els.cloneIsolationMode.value) || 'strict';
    let cleanBlob = null;
    let rawStats = null;
    if (autoClean) {
      if (els.recStatusBadge) {
        els.recStatusBadge.textContent = t('cloneCleaningNow');
        els.recStatusBadge.className = 'badge-small badge-fallback';
      }
      try { rawStats = await analyzeAudioBlob(rawBlob); } catch {}
      try { cleanBlob = await enhanceAudioForCloning(rawBlob, isolationMode); } catch { cleanBlob = null; }
    }
    const targetBlob = cleanBlob || rawBlob;
    const stats = await analyzeAudioBlob(targetBlob);
    const snrGainDb = (cleanBlob && rawStats && typeof rawStats.snrDb === 'number' && typeof stats.snrDb === 'number')
      ? +(stats.snrDb - rawStats.snrDb).toFixed(1)
      : null;
    const sample = {
      id: Date.now(),
      name: (rawName || `${t('sampleUnit')} ${state.samples.length + 1}`).trim(),
      blob: rawBlob,
      cleanBlob,
      isolationMode: cleanBlob ? isolationMode : 'off',
      snrGainDb,
      duration: stats.duration,
      activeSec: stats.activeSec,
      rmsDb: stats.rmsDb,
      snrDb: stats.snrDb,
      clipPct: stats.clipPct,
      f0Hz: stats.f0Hz || 0,
      pitchEst: stats.pitchEst || 1.0,
      genderHint: stats.genderHint || 'male',
      score: stats.score,
      qualityKey: stats.qualityKey,
      noiseKey: stats.noiseKey,
      sourceLang: (els.cloneScriptLang && els.cloneScriptLang.value) || state.langCode,
      targetLang: (els.cloneTargetLang && els.cloneTargetLang.value) || state.langCode,
      clonedVoiceId: ''
    };
    await dbPut('samples', sample);
    state.samples.unshift(sample);
    populateSelects();
    renderEmotionToolbar();
    if (document.getElementById('tab-characters')?.classList.contains('active')) renderCharacterGrid();
    renderCloneSamples();
    if (window.SWARVAANI_AI_STUDIO && typeof window.SWARVAANI_AI_STUDIO.refreshVoices === 'function') {
      window.SWARVAANI_AI_STUDIO.refreshVoices();
    }
    if (els.recStatusBadge) {
      els.recStatusBadge.textContent = t('recSaved');
      els.recStatusBadge.className = 'badge-small badge-native';
    }
    toast(cleanBlob ? `${t('cloneCleanedToast')} (${isolationMode.toUpperCase()})` : t('toastSaved'));
  }

  function renderCloneSamples() {
    if (Array.isArray(state.sampleObjectUrls)) {
      state.sampleObjectUrls.forEach((u) => URL.revokeObjectURL(u));
    }
    state.sampleObjectUrls = [];
    els.savedSampleCount.textContent = `${state.samples.length} ${t('sampleUnit')}`;
    if (!state.samples.length) {
      els.cloneSamplesList.innerHTML = `<div class="empty-state" style="padding:1.5rem;">${esc(t('cloneEmpty'))}</div>`;
      return;
    }
    els.cloneSamplesList.innerHTML = '';
    state.samples.forEach((s) => {
      const rawUrl = URL.createObjectURL(s.blob);
      state.sampleObjectUrls.push(rawUrl);
      const cleanUrl = s.cleanBlob ? URL.createObjectURL(s.cleanBlob) : null;
      if (cleanUrl) state.sampleObjectUrls.push(cleanUrl);
      const qKey = s.qualityKey || (s.quality === 'अच्छा' ? 'qualityGood' : 'normalLabel');
      const score = s.score ?? (qKey === 'qualityGood' ? 88 : 65);
      const scoreColor = score >= 82 ? 'var(--success)' : (score >= 58 ? 'var(--warning)' : 'var(--danger)');
      const isoLabel = s.isolationMode === 'strict' ? '🎙 Strict Voice Focus' : (s.isolationMode === 'balanced' ? '🎙 Balanced Focus' : (s.cleanBlob ? '🎙 Studio Clean' : ''));
      const gainStr = (typeof s.snrGainDb === 'number' && s.snrGainDb > 0) ? ` · SNR +${s.snrGainDb} dB` : '';
      const wrap = document.createElement('div');
      wrap.className = 'sample-item';
      wrap.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:0.4rem; flex-wrap:wrap;">
            <strong>${esc(s.name)}</strong>
            ${isoLabel ? `<span class="badge-small badge-native">${esc(isoLabel)}</span>` : ''}
            ${s.clonedVoiceId ? `<span class="badge-small badge-api">★ ${esc(t('cloneClonedBadge'))}</span>` : ''}
            <span class="badge-small badge-fallback">${esc(getLang(s.sourceLang || state.langCode).native)} → ${esc(getLang(s.targetLang || state.langCode).native)}</span>
          </div>
          <span class="badge-small" style="border:1px solid ${scoreColor}; color:${scoreColor}; font-weight:700;">${esc(t('cloneScoreLabel'))}: ${score}/100</span>
        </div>
        <div style="font-size:0.75rem; color:var(--text-muted);">${esc(t('durLabel'))}: ${s.duration ? s.duration.toFixed(1) + 's' : '—'}${s.activeSec ? ` (${s.activeSec.toFixed(1)}s)` : ''} · ${esc(t('volLabel'))}: ${s.rmsDb !== null ? s.rmsDb + ' dB' : '—'}${typeof s.snrDb === 'number' ? ` · SNR: ${s.snrDb} dB${gainStr}` : ''} · ${esc(t('cloneNoiseLabel'))}: ${esc(t(s.noiseKey || 'cloneNoiseMid'))}</div>
        ${cleanUrl ? `
          <div style="display:grid; gap:0.35rem;">
            <div style="font-size:0.72rem; font-weight:600; color:var(--primary);">${esc(t('cloneCleanLabel'))} (24 kHz Isolated WAV):</div>
            <audio controls src="${cleanUrl}" style="width:100%; height:34px;"></audio>
            <details style="font-size:0.72rem; color:var(--text-muted);">
              <summary style="cursor:pointer;">${esc(t('cloneRawLabel'))}</summary>
              <audio controls src="${rawUrl}" style="width:100%; height:32px; margin-top:0.25rem;"></audio>
            </details>
          </div>
        ` : `<audio controls src="${rawUrl}" style="width:100%; height:34px;"></audio>`}
        ${s.clonedVoiceId ? `<div style="font-size:0.72rem; font-family:var(--font-mono); color:var(--text-muted);">${esc(t('cloneIdLabel'))} ${esc(s.clonedVoiceId)}</div>` : ''}
        <div style="display:flex; align-items:center; gap:0.4rem; flex-wrap:wrap;">
          <select class="select-input" data-sample-target style="width:auto; min-width:130px; font-size:0.74rem; padding:0.25rem 0.45rem;">
            ${LANGUAGES.map((l) => `<option value="${l.code}"${l.code === (s.targetLang || state.langCode) ? ' selected' : ''}>${esc(l.native)}</option>`).join('')}
          </select>
          <a class="btn-secondary" style="font-size:0.75rem; padding:0.3rem 0.65rem;" href="${cleanUrl || rawUrl}" download="${esc(s.name)}${cleanUrl ? '-isolated.wav' : '.webm'}">${esc(cleanUrl ? t('cloneDownloadWav') : t('btnDownload'))}</a>
          <button type="button" class="btn-secondary" style="font-size:0.75rem; padding:0.3rem 0.65rem;" data-clean-now>🎙 ${cleanUrl ? 'फिर से साफ़ करें (Isolate)' : esc(t('cloneReClean'))}</button>
          <button type="button" class="btn-primary" style="font-size:0.75rem; padding:0.3rem 0.65rem;" data-clone-api>${esc(t('btnCloneApi'))}</button>
          <button type="button" class="btn-primary" style="font-size:0.75rem; padding:0.3rem 0.65rem;" data-use-studio>★ ${esc(t('cloneUseInStudio', 'Use in Studio'))}</button>
          <button type="button" class="btn-ghost" data-del-sample>${esc(t('btnDelete'))}</button>
        </div>
      `;
      wrap.querySelector('[data-del-sample]').addEventListener('click', async () => {
        await dbDelete('samples', s.id);
        state.samples = state.samples.filter((x) => x.id !== s.id);
        if (state.charId === `clone:${s.id}`) state.charId = 'ajay';
        populateSelects();
        renderEmotionToolbar();
        if (document.getElementById('tab-characters')?.classList.contains('active')) renderCharacterGrid();
        renderCloneSamples();
        if (window.SWARVAANI_AI_STUDIO && typeof window.SWARVAANI_AI_STUDIO.refreshVoices === 'function') {
          window.SWARVAANI_AI_STUDIO.refreshVoices();
        }
      });
      const cleanBtn = wrap.querySelector('[data-clean-now]');
      if (cleanBtn) {
        cleanBtn.addEventListener('click', async () => {
          const mode = (els.cloneIsolationMode && els.cloneIsolationMode.value) || 'strict';
          toast(`${t('cloneCleaningNow')} (${mode.toUpperCase()})`);
          let rawStats = null;
          try { rawStats = await analyzeAudioBlob(s.blob); } catch {}
          const cb = await enhanceAudioForCloning(s.blob, mode);
          if (cb) {
            s.cleanBlob = cb;
            s.isolationMode = mode;
            const st = await analyzeAudioBlob(cb);
            s.snrGainDb = (rawStats && typeof rawStats.snrDb === 'number' && typeof st.snrDb === 'number')
              ? +(st.snrDb - rawStats.snrDb).toFixed(1)
              : null;
            s.duration = st.duration; s.activeSec = st.activeSec; s.rmsDb = st.rmsDb; s.snrDb = st.snrDb; s.f0Hz = st.f0Hz || 0; s.pitchEst = st.pitchEst || 1.0; s.genderHint = st.genderHint || 'male'; s.score = st.score; s.qualityKey = st.qualityKey; s.noiseKey = st.noiseKey;
            await dbPut('samples', s);
            renderCloneSamples();
            if (window.SWARVAANI_AI_STUDIO && typeof window.SWARVAANI_AI_STUDIO.refreshVoices === 'function') {
              window.SWARVAANI_AI_STUDIO.refreshVoices();
            }
            toast(`${t('cloneCleanedToast')} (${mode.toUpperCase()})`);
          }
        });
      }
      const tgtSel = wrap.querySelector('[data-sample-target]');
      if (tgtSel) {
        tgtSel.addEventListener('change', async (e) => {
          s.targetLang = e.target.value;
          await dbPut('samples', s);
          if (els.cloneTargetLang) els.cloneTargetLang.value = s.targetLang;
          updateCrossLingualUI();
          renderCloneSamples();
        });
      }
      const useBtn = wrap.querySelector('[data-use-studio]');
      if (useBtn) {
        useBtn.addEventListener('click', () => {
          const outLang = s.targetLang || state.langCode;
          if (s.clonedVoiceId && state.apiConfig.key) {
            state.apiConfig.provider = 'elevenlabs';
            state.apiConfig.voiceId = s.clonedVoiceId;
            saveJSON(STORAGE.api, state.apiConfig);
          }
          state.charId = `clone:${s.id}`;
          selectLanguage(outLang, false);
          populateSelects();
          applyCharacter(`clone:${s.id}`, false);
          updateEngineBadge();
          switchTab('studio');
          setTimeout(() => playSpeech(), 120);
        });
      }
      wrap.querySelector('[data-clone-api]').addEventListener('click', async () => {
        if (!els.consentCheck.checked) return toast(t('consentFirst'));
        const base = (state.apiConfig.serverUrl || (window.SWARVAANI_CONFIG && window.SWARVAANI_CONFIG.defaultBackendUrl) || 'http://localhost:8000').replace(/\/+$/, '');
        try {
          toast('Uploading sample to backend cloning proxy…');
          const uploadBlob = s.cleanBlob || s.blob;
          const uploadName = s.cleanBlob ? `${s.name}-clean.wav` : `${s.name}.webm`;
          const fd = new FormData();
          fd.append('name', s.name);
          fd.append('source_lang', s.sourceLang || state.langCode);
          fd.append('target_lang', s.targetLang || state.langCode);
          fd.append('f0_hz', String(s.f0Hz || 0));
          fd.append('gender_hint', s.genderHint || 'male');
          fd.append('file', uploadBlob, uploadName);
          const headers = {};
          if (state.apiConfig.key) headers['X-API-Key'] = state.apiConfig.key;
          const res = await fetch(`${base}/api/clone`, { method: 'POST', headers, body: fd });
          const d = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(d.error || `Backend HTTP ${res.status}`);
          const prof = d.profile || {};
          if (prof.voice_id) {
            s.clonedVoiceId = prof.voice_id;
            s.serverProfileId = prof.id || '';
            state.apiConfig.provider = 'elevenlabs';
            state.apiConfig.voiceId = prof.voice_id;
            saveJSON(STORAGE.api, state.apiConfig);
            await dbPut('samples', s);
            populateSelects();
            updateEngineBadge();
            renderCloneSamples();
            if (window.SWARVAANI_AI_STUDIO && typeof window.SWARVAANI_AI_STUDIO.refreshProfiles === 'function') {
              window.SWARVAANI_AI_STUDIO.refreshProfiles();
            }
            toast(t('cloneCreated'));
          } else {
            throw new Error('Backend did not return a voice_id');
          }
        } catch (err) {
          toast(typeof t('cloneError') === 'function' ? t('cloneError')(err.message) : err.message);
        }
      });
      els.cloneSamplesList.appendChild(wrap);
    });
  }

  function drawMicIdle() {
    const c = els.micCanvas; if (!c) return;
    const ctx = c.getContext('2d'), dpr = window.devicePixelRatio || 1;
    const w = c.width = Math.max(200, Math.round((c.getBoundingClientRect().width || 400) * dpr));
    const h = c.height = Math.max(48, Math.round((c.getBoundingClientRect().height || 68) * dpr));
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--border-strong').trim();
    ctx.fillRect(0, h / 2 - dpr, w, 2 * dpr);
  }

  function startMicLiveMeter(stream) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx || !els.micCanvas) return;
    try {
      state.micCtx = new AudioCtx();
      const srcNode = state.micCtx.createMediaStreamSource(stream);
      state.micAnalyser = state.micCtx.createAnalyser();
      state.micAnalyser.fftSize = 128;
      srcNode.connect(state.micAnalyser);
      const data = new Uint8Array(state.micAnalyser.frequencyBinCount);
      const draw = () => {
        if (!state.micAnalyser) return;
        state.micAnalyser.getByteFrequencyData(data);
        const c = els.micCanvas, ctx = c.getContext('2d'), dpr = window.devicePixelRatio || 1;
        const w = c.width = Math.max(200, Math.round((c.getBoundingClientRect().width || 400) * dpr));
        const h = c.height = Math.max(48, Math.round((c.getBoundingClientRect().height || 68) * dpr));
        ctx.clearRect(0, 0, w, h);
        const n = 36, step = w / n, bw = Math.max(2 * dpr, step * 0.55);
        const prim = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#EA580C';
        ctx.fillStyle = prim;
        for (let i = 0; i < n; i++) {
          const val = (data[i] || 0) / 255;
          const bh = Math.max(3 * dpr, val * (h - 10 * dpr));
          ctx.fillRect(i * step + (step - bw) / 2, (h - bh) / 2, bw, bh);
        }
        state.micRaf = requestAnimationFrame(draw);
      };
      draw();
    } catch {}
  }

  async function startMicRecording() {
    if (!els.consentCheck.checked) return toast(t('consentFirst'));
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return toast(t('micUnavailable'));
    try {
      state.micStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false, channelCount: 1, sampleRate: 48000 }
      });
      state.recChunks = [];
      state.mediaRecorder = new MediaRecorder(state.micStream);
      state.mediaRecorder.ondataavailable = (e) => { if (e.data.size) state.recChunks.push(e.data); };
      state.mediaRecorder.onstop = async () => {
        clearInterval(state.recTimerId); cancelAnimationFrame(state.micRaf); state.micAnalyser = null;
        if (state.micCtx) { state.micCtx.close().catch(() => {}); state.micCtx = null; }
        if (state.micStream) { state.micStream.getTracks().forEach((tr) => tr.stop()); state.micStream = null; }
        els.btnStartRec.disabled = false; els.btnStopRec.disabled = true; drawMicIdle();
        if (els.recTargetBar) els.recTargetBar.style.width = '100%';
        const rawBlob = new Blob(state.recChunks, { type: state.mediaRecorder.mimeType || 'audio/webm' });
        await processAndSaveCloneSample(rawBlob, els.cloneNameInput.value);
      };
      state.mediaRecorder.start(); state.recStartAt = Date.now();
      startMicLiveMeter(state.micStream);
      els.btnStartRec.disabled = true; els.btnStopRec.disabled = false;
      els.recStatusBadge.textContent = t('recRecording'); els.recStatusBadge.className = 'badge-small badge-high';
      if (els.recTargetBar) els.recTargetBar.style.width = '0%';
      state.recTimerId = setInterval(() => {
        const s = Math.floor((Date.now() - state.recStartAt) / 1000);
        els.recTimer.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
        if (els.recTargetBar) els.recTargetBar.style.width = `${Math.min(100, Math.round((s / 30) * 100))}%`;
        if (els.recTargetText) els.recTargetText.textContent = s >= 25 ? t('cloneTargetGood') : t('cloneTargetShort');
      }, 250);
    } catch { toast(t('micDenied')); }
  }

  // Diagnostics & Problems
  function renderProblems() {
    const q = (els.problemSearch.value || '').toLowerCase().trim();
    const srcProblems = window.SWARVAANI_I18N.getProblems(state.langCode, PROBLEMS);
    const list = srcProblems.filter((p) => !q || p.title.toLowerCase().includes(q) || p.why.toLowerCase().includes(q) || p.solution.toLowerCase().includes(q));
    els.problemsList.innerHTML = list.map((p) => `
      <div class="problem-card">
        <h3><span>${esc(p.title)}</span><span class="badge-small ${p.severity === 'high' ? 'badge-high' : 'badge-fallback'}">${esc(p.severity === 'high' ? t('sevHigh') : t('sevMed'))}</span></h3>
        <p><strong>${esc(t('lblWhy'))}</strong> ${esc(p.why)}</p>
        <p style="color:var(--text);"><strong>${esc(t('lblSolution'))}</strong> ${esc(p.solution)}</p>
      </div>`).join('');
  }

  function runDiagnostics() {
    const hasTTS = 'speechSynthesis' in window;
    const allV = hasTTS ? (window.speechSynthesis.getVoices() || []) : [];
    const indianV = allV.filter((v) => {
      const vl = (v.lang || '').toLowerCase().replace('_', '-');
      const vn = (v.name || '').toLowerCase();
      return /-(in)$/.test(vl) ||
        /^(hi|mr|bn|ta|te|gu|kn|ml|pa|or|ur|as|ne|sa|kok|mai|bho|sd|doi|ks|mni|brx|sat)(-|$)/.test(vl) ||
        /hindi|हिन्दी|हिंदी|marathi|मराठी|tamil|தமிழ்|telugu|తెలుగు|bengali|বাংলা|gujarati|ગુજરાતી|kannada|ಕನ್ನಡ|malayalam|മലയാളം|punjabi|ਪੰਜਾਬੀ|urdu|اردو|india/.test(vn);
    });
    const nativeLangCount = LANGUAGES.filter((l) => findVoicesForLang(l).matchType === 'native').length;
    const hasMic = !!(navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined');
    const hasTabRec = !!(navigator.mediaDevices?.getDisplayMedia && typeof MediaRecorder !== 'undefined');
    const hasIDB = 'indexedDB' in window;
    const hasAudioCtx = !!(window.AudioContext || window.webkitAudioContext);

    const dl = t('diagLabels', ['TTS', 'Indian Voices', 'Mic', 'Tab Rec', 'Storage', 'Audio']);
    const okTxt = t('diagOk', 'OK');
    const noTxt = t('diagNo', 'No');
    const checks = [
      { label: dl[0], ok: hasTTS && allV.length > 0, detail: hasTTS ? `${allV.length} ${t('allVoicesSuffix')}` : noTxt },
      { label: dl[1], ok: indianV.length > 0, detail: `${indianV.length} · ${nativeLangCount}/24` },
      { label: dl[2], ok: hasMic, detail: hasMic ? okTxt : noTxt },
      { label: dl[3], ok: hasTabRec, detail: hasTabRec ? okTxt : noTxt },
      { label: dl[4], ok: hasIDB, detail: hasIDB ? okTxt : noTxt },
      { label: dl[5], ok: hasAudioCtx, detail: hasAudioCtx ? okTxt : noTxt }
    ];
    const passed = checks.filter((c) => c.ok).length;
    const pbFn = t('diagPassBadge');
    els.diagStatusTag.textContent = typeof pbFn === 'function' ? pbFn(passed, checks.length) : `${passed}/${checks.length}`;
    els.diagStatusTag.className = `badge-small ${passed >= 5 ? 'badge-native' : 'badge-fallback'}`;
    els.diagnosticsGrid.innerHTML = checks.map((c) => `
      <div class="diag-box">
        <strong style="color:${c.ok ? 'var(--success)' : 'var(--warning)'};">${c.ok ? '✓' : '⚠'} ${esc(c.label)}</strong>
        <span style="color:var(--text-muted);">${esc(c.detail)}</span>
      </div>`).join('');
  }

  const DELIVERY_STYLES = {
    story: { rate: 0.92, pitch: 0.95, expr: 1.05, pause: 0.42, labelKey: 'styleStory' },
    reels: { rate: 1.14, pitch: 1.06, expr: 1.15, pause: 0.16, labelKey: 'styleReels' },
    news:  { rate: 1.03, pitch: 0.96, expr: 0.45, pause: 0.24, labelKey: 'styleNews' },
    drama: { rate: 0.86, pitch: 0.84, expr: 1.35, pause: 0.50, labelKey: 'styleDrama' }
  };

  function smartCleanForSpeech(text) {
    if (!els.optSmartNumbers || !els.optSmartNumbers.checked) return text;
    let s = String(text || '');
    s = s.replace(/https?:\/\/\S+/gi, ' ');
    if (state.langCode === 'en-IN') {
      s = s.replace(/₹\s*(\d+(?:,\d+)*)/g, '$1 rupees ')
           .replace(/\bDr\./gi, 'Doctor')
           .replace(/\bMr\./gi, 'Mister')
           .replace(/\bMrs\./gi, 'Misses')
           .replace(/%/g, ' percent ');
    } else if (state.langCode === 'mr-IN') {
      s = s.replace(/₹\s*(\d+(?:,\d+)*)/g, '$1 रुपये ')
           .replace(/\bDr\./gi, 'डॉक्टर')
           .replace(/%/g, ' टक्के ');
    } else if (state.langCode === 'ur-IN') {
      s = s.replace(/₹\s*(\d+(?:,\d+)*)/g, '$1 روپے ')
           .replace(/%/g, ' فیصد ');
    } else {
      s = s.replace(/₹\s*(\d+(?:,\d+)*)/g, '$1 रुपये ')
           .replace(/\bDr\./gi, 'डॉक्टर')
           .replace(/%/g, ' प्रतिशत ');
    }
    return s.replace(/\s{2,}/g, ' ').trim();
  }

  function saveStudioPrefs() {
    saveJSON(STORAGE.prefs, {
      rate: parseFloat(els.rateSlider.value) || 1,
      pitch: parseFloat(els.pitchSlider.value) || 1,
      expr: els.exprSlider ? (parseFloat(els.exprSlider.value) ?? 1) : 1,
      volume: parseFloat(els.volumeSlider.value) ?? 1,
      pause: parseFloat(els.pauseSlider.value) ?? 0.25,
      autoExpr: els.optAutoExpr ? els.optAutoExpr.checked : true,
      commaPause: els.optCommaPause ? els.optCommaPause.checked : true,
      autoScroll: els.optAutoScroll ? els.optAutoScroll.checked : true,
      smartNumbers: els.optSmartNumbers ? els.optSmartNumbers.checked : true,
      autoSave: els.optAutoSave ? els.optAutoSave.checked : true,
      format: els.quickFormatSelect ? els.quickFormatSelect.value : 'mp3',
      activeStyle: state.activeStyle || ''
    });
  }

  function loadStudioPrefs() {
    const p = loadJSON(STORAGE.prefs, null);
    if (!p) return;
    if (typeof p.rate === 'number') els.rateSlider.value = String(clamp(p.rate, 0.5, 2));
    if (typeof p.pitch === 'number') els.pitchSlider.value = String(clamp(p.pitch, 0.5, 1.6));
    if (els.exprSlider && typeof p.expr === 'number') els.exprSlider.value = String(clamp(p.expr, 0, 1.5));
    if (typeof p.volume === 'number') els.volumeSlider.value = String(clamp(p.volume, 0, 1));
    if (typeof p.pause === 'number') els.pauseSlider.value = String(clamp(p.pause, 0, 1.5));
    if (els.optAutoExpr && typeof p.autoExpr === 'boolean') els.optAutoExpr.checked = p.autoExpr;
    if (els.optCommaPause && typeof p.commaPause === 'boolean') els.optCommaPause.checked = p.commaPause;
    if (els.optAutoScroll && typeof p.autoScroll === 'boolean') els.optAutoScroll.checked = p.autoScroll;
    if (els.optSmartNumbers && typeof p.smartNumbers === 'boolean') els.optSmartNumbers.checked = p.smartNumbers;
    if (els.optAutoSave && typeof p.autoSave === 'boolean') els.optAutoSave.checked = p.autoSave;
    if (p.format) {
      if (els.quickFormatSelect) els.quickFormatSelect.value = p.format;
      if (els.exportFormatSelect) els.exportFormatSelect.value = p.format;
    }
    if (p.activeStyle) {
      state.activeStyle = p.activeStyle;
      if (els.deliveryStyleGrid) {
        els.deliveryStyleGrid.querySelectorAll('[data-style]').forEach((b) => b.classList.toggle('active', b.dataset.style === p.activeStyle));
      }
    }
  }

  function applyDeliveryStyle(styleId) {
    const st = DELIVERY_STYLES[styleId];
    if (!st) return;
    state.activeStyle = styleId;
    els.rateSlider.value = String(st.rate);
    els.pitchSlider.value = String(st.pitch);
    if (els.exprSlider) els.exprSlider.value = String(st.expr);
    els.pauseSlider.value = String(st.pause);
    if (els.deliveryStyleGrid) {
      els.deliveryStyleGrid.querySelectorAll('[data-style]').forEach((b) => b.classList.toggle('active', b.dataset.style === styleId));
    }
    syncSliderLabels();
    saveStudioPrefs();
    updateScriptAnalysis(false);
    const fn = t('toastStyleApplied');
    toast(typeof fn === 'function' ? fn(t(st.labelKey)) : t(st.labelKey));
  }

  function syncSliderLabels() {
    els.rateValue.textContent = `${parseFloat(els.rateSlider.value).toFixed(2)}×`;
    els.pitchValue.textContent = parseFloat(els.pitchSlider.value).toFixed(2);
    if (els.exprSlider && els.exprValue) els.exprValue.textContent = `${Math.round(parseFloat(els.exprSlider.value) * 100)}%`;
    els.volumeValue.textContent = `${Math.round(parseFloat(els.volumeSlider.value) * 100)}%`;
    els.pauseValue.textContent = `${parseFloat(els.pauseSlider.value).toFixed(2)}s`;
    document.querySelectorAll('.quick-seg').forEach((g) => {
      const val = parseFloat(document.getElementById(g.dataset.target).value);
      g.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', Math.abs(parseFloat(b.dataset.val) - val) < 0.04));
    });
  }

  function syncRhythmButtons() {
    els.btnRhythmDistinct.classList.toggle('active', state.rhythmMode === 'distinct');
    els.btnRhythmSame.classList.toggle('active', state.rhythmMode === 'same');
  }

  function updateEngineBadge() {
    const p = state.apiConfig.provider;
    if (p === 'auto') {
      els.engineBadge.className = 'engine-badge api';
      els.engineBadge.textContent = state._liveTtsName || 'Auto AI (Render)';
    } else if (p === 'edgetts') {
      els.engineBadge.className = 'engine-badge api';
      els.engineBadge.textContent = t('engineEdgeBadge');
    } else if (p !== 'browser' && state.apiConfig.key) {
      els.engineBadge.className = 'engine-badge api';
      els.engineBadge.textContent = p === 'openai' ? t('engineOpenAiBadge') : t('engineElevenBadge');
    } else {
      els.engineBadge.className = 'engine-badge';
      els.engineBadge.textContent = t('badgeBrowser', '₹0 Browser Voice');
    }
  }

  function refreshLiveBackendBadge() {
    if (!state.apiConfig || state.apiConfig.provider !== 'auto') return;
    const base = (state.apiConfig.serverUrl || (window.SWARVAANI_CONFIG && window.SWARVAANI_CONFIG.defaultBackendUrl) || '').replace(/\/+$/, '');
    if (!base) return;
    fetch(`${base}/health`).then((r) => r.ok ? r.json() : null).then((h) => {
      if (!h || !h.capabilities) return;
      const pref = h.capabilities.preferred_tts;
      state._liveTtsName = pref === 'elevenlabs' ? '◆ ElevenLabs AI (Live)'
        : (pref === 'openai' ? '◆ OpenAI AI (Live)'
          : (pref === 'edgetts' ? '◆ Render AI (Edge-TTS)' : 'Auto AI (Render)'));
      updateEngineBadge();
    }).catch(() => {});
  }

  function syncApiFields() {
    const v = els.apiProvider.value;
    const isApi = v === 'openai' || v === 'elevenlabs';
    if (els.serverUrlWrap) els.serverUrlWrap.style.display = (v === 'auto' || v === 'edgetts') ? 'block' : 'none';
    els.apiKeyWrap.style.display = (isApi || v === 'auto' || v === 'edgetts') ? 'block' : 'none';
    els.apiVoiceWrap.style.display = isApi ? 'block' : 'none';
  }

  function bindEvents() {
    document.querySelectorAll('.nav-tab').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    document.querySelector('[data-tab-target="studio"]').addEventListener('click', () => switchTab('studio'));
    els.themeToggle.addEventListener('click', () => applyTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark'));

    els.scriptInput.addEventListener('input', () => {
      updateScriptAnalysis(true);
      if (!els.optAutoSave || els.optAutoSave.checked) {
        try { localStorage.setItem(STORAGE.draft, els.scriptInput.value); } catch {}
      }
    });
    els.scriptFileInput.addEventListener('change', async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const text = await f.text();
      els.scriptInput.value = text;
      updateScriptAnalysis(true);
      toast(typeof t('fileLoadedToast') === 'function' ? t('fileLoadedToast')(f.name, text.length.toLocaleString(state.langCode)) : f.name);
      e.target.value = '';
    });
    els.btnAddCharacterLine.addEventListener('click', () => {
      const nextNum = state.speakers.length + 1;
      const prefix = `${t('charPrefix', 'Character')} ${nextNum}: `;
      const cur = els.scriptInput.value;
      els.scriptInput.value = `${cur}${cur && !cur.endsWith('\n') ? '\n' : ''}${prefix}`;
      els.scriptInput.focus();
      updateScriptAnalysis(true);
    });

    els.detectSwitchBtn.addEventListener('click', () => state.detectedLang && selectLanguage(state.detectedLang, false));
    if (els.btnChatGptGuide && els.chatGptDrawer) {
      els.btnChatGptGuide.addEventListener('click', () => {
        const open = els.chatGptDrawer.style.display === 'none' || !els.chatGptDrawer.style.display;
        els.chatGptDrawer.style.display = open ? 'block' : 'none';
      });
    }
    if (els.btnCopyGptPrompt) {
      els.btnCopyGptPrompt.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(t('gptTemplate', '')); toast(t('toastGptCopied')); }
        catch { toast(t('copyFailedToast')); }
      });
    }
    els.btnCopySsml.addEventListener('click', async () => {
      const ex = buildExportFormats();
      const out = `--- Multi-Voice ElevenLabs Script ---\n${ex.elevenText}\n\n--- Multi-Voice SSML (Azure / Google Cloud TTS) ---\n${ex.ssml}`;
      try { await navigator.clipboard.writeText(out); toast(t('ssmlCopiedToast')); } catch { toast(t('copyFailedToast')); }
    });
    els.btnCopy.addEventListener('click', () => navigator.clipboard?.writeText(els.scriptInput.value).then(() => toast(t('toastCopied'))));
    els.btnDownloadTxt.addEventListener('click', () => {
      triggerDownload(new Blob([els.scriptInput.value], { type: 'text/plain;charset=utf-8' }), `swarvaani-${state.langCode}.txt`);
    });
    els.btnClear.addEventListener('click', () => { stopSpeech(); els.scriptInput.value = ''; updateScriptAnalysis(true); });

    document.querySelectorAll('.preset-btn').forEach((b) => b.addEventListener('click', () => {
      const set = PRESETS[b.dataset.preset];
      els.scriptInput.value = set[state.langCode] || set['hi-IN'];
      ensureCastForSpeakers(extractSpeakersFromScript(els.scriptInput.value), true);
      updateScriptAnalysis(true);
      toast(t('demoLoadedToast'));
    }));

    // Rhythm mode toggle
    els.btnRhythmDistinct.addEventListener('click', () => {
      state.rhythmMode = 'distinct'; lsSet(STORAGE.rhythm, 'distinct');
      syncRhythmButtons(); updateScriptAnalysis(false);
      toast(t('toastDistinctOn'));
    });
    els.btnRhythmSame.addEventListener('click', () => {
      state.rhythmMode = 'same'; lsSet(STORAGE.rhythm, 'same');
      syncRhythmButtons(); updateScriptAnalysis(false);
      toast(t('toastSameOn'));
    });
    els.btnAutoCast.addEventListener('click', () => {
      ensureCastForSpeakers(state.speakers, true);
      renderCastingBoard();
      updateScriptAnalysis(false);
      toast(t('toastReassigned'));
    });

    els.btnPlay.addEventListener('click', playSpeech);
    els.btnPause.addEventListener('click', () => {
      if (!state.isSpeaking) return;
      if (state.currentAudio) {
        if (state.currentAudio.paused) { state.currentAudio.play(); setTransport(true, false, t('btnResumePlay')); }
        else { state.currentAudio.pause(); setTransport(true, true, t('btnPause')); }
      } else if ('speechSynthesis' in window) {
        if (state.isPaused) { window.speechSynthesis.resume(); setTransport(true, false, t('btnResumePlay')); }
        else { window.speechSynthesis.pause(); setTransport(true, true, t('btnPause')); }
      }
    });
    els.btnStop.addEventListener('click', stopSpeech);
    els.btnTestAudio.addEventListener('click', playSpeakerTestChime);
    els.btnSaveHistory.addEventListener('click', saveHistory);
    els.btnClearHistory.addEventListener('click', async () => { await dbClear('scripts'); state.history = []; renderHistory(); toast(t('toastCleared')); });

    els.languageSelect.addEventListener('change', (e) => selectLanguage(e.target.value, true));
    if (els.headerLangSelect) {
      els.headerLangSelect.addEventListener('change', (e) => selectLanguage(e.target.value, true));
    }
    els.characterSelect.addEventListener('change', (e) => applyCharacter(e.target.value, true));
    els.voiceSelect.addEventListener('change', (e) => { state.selectedVoiceURI = e.target.value; });
    els.btnRefreshVoices.addEventListener('click', () => { loadVoices(); toast(t('btnRefresh')); });

    [els.rateSlider, els.pitchSlider, els.exprSlider, els.volumeSlider, els.pauseSlider].filter(Boolean).forEach((s) => s.addEventListener('input', () => {
      state.activeStyle = '';
      if (els.deliveryStyleGrid) els.deliveryStyleGrid.querySelectorAll('[data-style]').forEach((b) => b.classList.remove('active'));
      syncSliderLabels(); saveStudioPrefs(); updateScriptAnalysis(false);
    }));
    if (els.deliveryStyleGrid) {
      els.deliveryStyleGrid.querySelectorAll('[data-style]').forEach((b) => b.addEventListener('click', () => applyDeliveryStyle(b.dataset.style)));
    }
    [els.optAutoExpr, els.optCommaPause, els.optAutoScroll, els.optSmartNumbers, els.optAutoSave].filter(Boolean).forEach((cb) => cb.addEventListener('change', () => {
      saveStudioPrefs();
      if (cb === els.optAutoSave && !cb.checked) try { localStorage.removeItem(STORAGE.draft); } catch {}
      updateScriptAnalysis(false);
    }));
    if (els.quickFormatSelect && els.exportFormatSelect) {
      els.quickFormatSelect.addEventListener('change', (e) => { els.exportFormatSelect.value = e.target.value; saveStudioPrefs(); });
      els.exportFormatSelect.addEventListener('change', (e) => { els.quickFormatSelect.value = e.target.value; saveStudioPrefs(); });
    }
    document.querySelectorAll('.quick-seg .seg-btn').forEach((b) => b.addEventListener('click', () => {
      document.getElementById(b.parentElement.dataset.target).value = b.dataset.val;
      syncSliderLabels(); updateScriptAnalysis(false);
    }));
    els.btnResetSettings.addEventListener('click', () => {
      state.activeStyle = '';
      if (els.deliveryStyleGrid) els.deliveryStyleGrid.querySelectorAll('[data-style]').forEach((b) => b.classList.remove('active'));
      if (els.exprSlider) els.exprSlider.value = '1';
      [els.optAutoExpr, els.optCommaPause, els.optAutoScroll, els.optSmartNumbers, els.optAutoSave].filter(Boolean).forEach((cb) => { cb.checked = true; });
      if (els.quickFormatSelect) els.quickFormatSelect.value = 'mp3';
      if (els.exportFormatSelect) els.exportFormatSelect.value = 'mp3';
      applyCharacter('ajay', false);
      saveStudioPrefs();
      toast(t('toastSettingsReset'));
    });

    els.charSearch.addEventListener('input', renderCharacterGrid);
    els.charCategoryPills.querySelectorAll('.lang-chip').forEach((p) => p.addEventListener('click', () => {
      els.charCategoryPills.querySelectorAll('.lang-chip').forEach((x) => x.classList.remove('active'));
      p.classList.add('active'); state.charCatFilter = p.dataset.cat; renderCharacterGrid();
    }));
    els.langSearch.addEventListener('input', renderLanguageDirectory);
    els.regionPills.querySelectorAll('.lang-chip').forEach((p) => p.addEventListener('click', () => {
      els.regionPills.querySelectorAll('.lang-chip').forEach((x) => x.classList.remove('active'));
      p.classList.add('active'); state.regionFilter = p.dataset.region; renderLanguageDirectory();
    }));

    els.cloneScriptLang.addEventListener('change', (e) => { state.cloneScriptIdx = 0; loadCloneScript(e.target.value, false); updateCrossLingualUI(); });
    if (els.btnNextCloneScript) els.btnNextCloneScript.addEventListener('click', () => loadCloneScript(els.cloneScriptLang ? els.cloneScriptLang.value : state.langCode, true));
    if (els.cloneTargetLang) els.cloneTargetLang.addEventListener('change', updateCrossLingualUI);
    els.btnStartRec.addEventListener('click', startMicRecording);
    els.btnStopRec.addEventListener('click', () => { if (state.mediaRecorder && state.mediaRecorder.state !== 'inactive') state.mediaRecorder.stop(); });
    els.cloneFileInput.addEventListener('change', async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      if (!els.consentCheck.checked) { e.target.value = ''; return toast(t('consentFirst')); }
      const baseName = (els.cloneNameInput.value || f.name.replace(/\.[^.]+$/, '')).trim();
      await processAndSaveCloneSample(f, baseName);
      e.target.value = '';
    });
    if (els.btnCopyColabCode && els.colabCodeBlock) {
      els.btnCopyColabCode.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(els.colabCodeBlock.textContent); toast(t('toastColabCopied')); }
        catch { toast(t('copyFailedToast')); }
      });
    }

    els.btnRunDiagnostics.addEventListener('click', () => { runDiagnostics(); toast(t('toastDiagDone')); });
    els.problemSearch.addEventListener('input', renderProblems);

    if (els.converterFileInput) {
      els.converterFileInput.addEventListener('change', async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
          if (els.converterStatus) els.converterStatus.textContent = t('toastConverting');
          const wavBlob = await convertBlobToWav(f);
          const outName = f.name.replace(/\.[^.]+$/, '') + '.wav';
          triggerDownload(wavBlob, outName);
          const fn = t('toastConverted');
          const msg = typeof fn === 'function' ? fn(outName, Math.round(wavBlob.size / 1024)) : outName;
          if (els.converterStatus) els.converterStatus.textContent = msg;
          toast(msg);
        } catch (err) {
          if (els.converterStatus) els.converterStatus.textContent = err.message;
          toast(err.message);
        } finally {
          e.target.value = '';
        }
      });
    }

    const defSrv = () => (window.SWARVAANI_CONFIG && window.SWARVAANI_CONFIG.defaultBackendUrl) || 'http://localhost:8000';
    const openModal = () => {
      els.apiProvider.value = state.apiConfig.provider;
      els.apiKeyInput.value = state.apiConfig.key || '';
      els.apiVoiceId.value = state.apiConfig.voiceId || '';
      if (els.serverUrlInput) els.serverUrlInput.value = state.apiConfig.serverUrl || defSrv();
      syncApiFields(); els.exportModal.classList.add('open');
    };
    if (els.openSettingsBtn && els.settingsPanel) {
      els.openSettingsBtn.addEventListener('click', () => {
        switchTab('studio');
        setTimeout(() => {
          els.settingsPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
          els.settingsPanel.classList.add('settings-flash');
          setTimeout(() => els.settingsPanel.classList.remove('settings-flash'), 1600);
        }, 60);
      });
    }
    els.openExportBtn.addEventListener('click', openModal);
    els.btnOpenMp3Card.addEventListener('click', openModal);
    els.closeExportBtn.addEventListener('click', () => els.exportModal.classList.remove('open'));
    els.exportModal.addEventListener('click', (e) => { if (e.target === els.exportModal) els.exportModal.classList.remove('open'); });
    els.apiProvider.addEventListener('change', syncApiFields);
    els.btnUseBrowserEngine.addEventListener('click', () => { state.apiConfig = { provider: 'browser', key: '', voiceId: '', serverUrl: '', manualBrowser: true, manualProvider: true }; saveJSON(STORAGE.api, state.apiConfig); updateEngineBadge(); els.exportModal.classList.remove('open'); toast(t('toastReset')); });
    els.btnSaveApi.addEventListener('click', () => {
      const p = els.apiProvider.value, k = els.apiKeyInput.value.trim(), v = els.apiVoiceId.value.trim();
      const sUrl = els.serverUrlInput ? els.serverUrlInput.value.trim() : defSrv();
      state.apiConfig = { provider: p, key: k, voiceId: v, serverUrl: sUrl, manualBrowser: p === 'browser', manualProvider: true }; saveJSON(STORAGE.api, state.apiConfig); state._liveTtsName = ''; updateEngineBadge(); refreshLiveBackendBadge(); els.exportModal.classList.remove('open'); toast(t('toastSaved'));
    });
    els.btnClearApi.addEventListener('click', () => { state.apiConfig = { provider: 'browser', key: '', voiceId: '', serverUrl: '', manualBrowser: true, manualProvider: true }; saveJSON(STORAGE.api, state.apiConfig); els.apiProvider.value = 'browser'; els.apiKeyInput.value = ''; els.apiVoiceId.value = ''; syncApiFields(); updateEngineBadge(); toast(t('toastReset')); });
    els.btnRecordTab.addEventListener('click', recordTabAudio);

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); state.isSpeaking && !state.isPaused ? stopSpeech() : playSpeech(); }
      else if (e.key === 'Escape') els.exportModal.classList.remove('open');
    });
    window.addEventListener('resize', () => drawContour());
  }

  window.SWARVAANI_HOOKS = {
    getAllVoices,
    getClonedVoices,
    getLangCode: () => state.langCode,
    getServerUrl: () => (state.apiConfig.serverUrl || (window.SWARVAANI_CONFIG && window.SWARVAANI_CONFIG.defaultBackendUrl) || 'http://localhost:8000').replace(/\/+$/, ''),
    getServerApiKey: () => state.apiConfig.key || '',
    setServerUrl: (url) => {
      const def = (window.SWARVAANI_CONFIG && window.SWARVAANI_CONFIG.defaultBackendUrl) || 'http://localhost:8000';
      state.apiConfig.serverUrl = (url || def).trim();
      saveJSON(STORAGE.api, state.apiConfig);
      if (els.serverUrlInput) els.serverUrlInput.value = state.apiConfig.serverUrl;
    },
    getSamples: () => state.samples || [],
    toast,
    switchTab,
    getScriptText: () => (els.scriptInput ? els.scriptInput.value : '')
  };

  async function init() {
    cacheElements();
    applyTheme(lsGet(STORAGE.theme) || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    populateSelects();
    applyLanguageUI(state.langCode);
    syncRhythmButtons();
    updateEngineBadge();
    refreshLiveBackendBadge();
    loadCloneScript(state.langCode, false);

    // Default to rich 4-character multi-voice drama!
    applyCharacter(state.charId, false);
    loadStudioPrefs();
    syncSliderLabels();
    const savedDraft = (!els.optAutoSave || els.optAutoSave.checked) ? lsGet(STORAGE.draft, null) : null;
    els.scriptInput.value = (savedDraft && savedDraft.trim()) ? savedDraft : (PRESETS.fourchar[state.langCode] || PRESETS.fourchar['hi-IN']);
    bindEvents();
    loadVoices();
    if ('speechSynthesis' in window && 'onvoiceschanged' in window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    state.samples = await dbGetAll('samples');
    populateSelects();
    renderEmotionToolbar();
    state.history = (await dbGetAll('scripts')).sort((a, b) => b.id - a.id);
    renderHistory();
    updateCrossLingualUI();
    renderCloneSamples();
    if (window.SWARVAANI_AI_STUDIO && typeof window.SWARVAANI_AI_STUDIO.refreshVoices === 'function') {
      window.SWARVAANI_AI_STUDIO.refreshVoices();
    }
    renderProblems();
    runDiagnostics();
    drawMicIdle();
    updateScriptAnalysis(true);
    startWaveform();
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
