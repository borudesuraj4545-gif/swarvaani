/* स्वरवाणी (SwarVaani) — AI Emotion-Based Character Voiceover Studio
 * Integrates directly with the real backend APIs in server.py:
 *   GET  /health
 *   GET  /api/capabilities
 *   GET  /api/profiles
 *   POST /api/analyze
 *   POST /api/synthesize-line
 *   POST /api/export-mix
 *
 * Security & Honesty Rules:
 * - NO secret API keys hardcoded or stored for third-party providers.
 * - NO fake voice cloning, NO simulated audio generation, NO fake progress bars.
 * - Every button calls the real backend and surfaces honest HTTP errors when unconfigured.
 */

(function () {
  'use strict';

  const FALLBACK_EMOTIONS = [
    { id: 'happy', label_en: 'Happy', label_hi: 'खुश', label_mr: 'आनंदी' },
    { id: 'sad', label_en: 'Sad', label_hi: 'दुखी', label_mr: 'दुःखी' },
    { id: 'crying', label_en: 'Crying', label_hi: 'रोते हुए', label_mr: 'रडत' },
    { id: 'angry', label_en: 'Angry', label_hi: 'गुस्सा', label_mr: 'रागावलेला' },
    { id: 'extremely_angry', label_en: 'Extremely Angry', label_hi: 'बेहद गुस्सा', label_mr: 'अत्यंत राग' },
    { id: 'fear', label_en: 'Fear', label_hi: 'भय', label_mr: 'भीती' },
    { id: 'scared', label_en: 'Scared', label_hi: 'डरा हुआ', label_mr: 'घाबरलेला' },
    { id: 'shocked', label_en: 'Shocked', label_hi: 'स्तब्ध', label_mr: 'धक्का बसलेला' },
    { id: 'surprised', label_en: 'Surprised', label_hi: 'आश्चर्य', label_mr: 'आश्चर्यचकित' },
    { id: 'emotional', label_en: 'Emotional', label_hi: 'भावुक', label_mr: 'भावनिक' },
    { id: 'romantic', label_en: 'Romantic', label_hi: 'रोमांटिक', label_mr: 'रोमँटिक' },
    { id: 'whispering', label_en: 'Whispering', label_hi: 'फुसफुसाहट', label_mr: 'कुजबुज' },
    { id: 'shouting', label_en: 'Shouting', label_hi: 'चिल्लाना', label_mr: 'ओरडून' },
    { id: 'nervous', label_en: 'Nervous', label_hi: 'घबराहट', label_mr: 'अस्वस्थ' },
    { id: 'confident', label_en: 'Confident', label_hi: 'आत्मविश्वासी', label_mr: 'आत्मविश्वासू' },
    { id: 'suspenseful', label_en: 'Suspenseful', label_hi: 'सस्पेंस', label_mr: 'रहस्यमय' },
    { id: 'serious', label_en: 'Serious', label_hi: 'गंभीर', label_mr: 'गंभीर' },
    { id: 'sarcastic', label_en: 'Sarcastic', label_hi: 'व्यंग्यात्मक', label_mr: 'उपरोधिक' },
    { id: 'laughing', label_en: 'Laughing', label_hi: 'हँसते हुए', label_mr: 'हसत' },
    { id: 'disappointed', label_en: 'Disappointed', label_hi: 'निराश', label_mr: 'निराश' },
    { id: 'excited', label_en: 'Excited', label_hi: 'उत्साहित', label_mr: 'उत्साही' },
    { id: 'normal_conversation', label_en: 'Normal Conversation', label_hi: 'सामान्य बातचीत', label_mr: 'सामान्य संभाषण' }
  ];

  const SAMPLE_SCRIPTS = {
    horror: [
      'Scene 1: आधी रात की दस्तक',
      'Narrator: रात के बारह बजे अचानक दरवाजे पर दस्तक हुई। चारों तरफ गहरा सन्नाटा था।',
      'राज: कौन है बाहर?',
      'माँ: बेटा, दरवाजा मत खोलना! मुझे बहुत डर लग रहा है।',
      'राज: लेकिन माँ, बाहर कोई मदद माँग रहा है।',
      '---',
      'Scene 2: रहस्य',
      'Narrator: जैसे ही राज ने कदम बढ़ाया, बाहर से एक धीमी फुसफुसाहट आई…',
      'माँ: (फुसफुसाते हुए) चुपचाप पीछे हटो… कोई सुन लेगा!'
    ].join('\n'),
    betrayal: [
      'Scene 1: धोखा',
      'Narrator: सालों की दोस्ती आज एक ही पल में टूट चुकी थी।',
      'आदित्य: (गुस्से में) तुम्हें शर्म नहीं आई झूठ बोलते हुए?',
      'प्रिया: मैंने सब तुम्हारे भले के लिए किया था…',
      'आदित्य: तुमने मेरे साथ ऐसा क्यों किया?',
      '---',
      'Scene 2: टूटा दिल',
      'प्रिया: (रोते हुए) मेरे आँसू देखो, मैं सच कह रही हूँ… मुझे मत छोड़ो!',
      'आदित्य: (निराश) मुझे तुमसे ऐसी उम्मीद नहीं थी।'
    ].join('\n')
  };

  const state = {
    serverUrl: 'http://localhost:8000',
    connected: false,
    capabilities: null,
    emotions: FALLBACK_EMOTIONS,
    profiles: [],
    scenes: [],
    characters: [],
    lines: [],
    language: 'hi-IN',
    analysisEngine: '',
    generating: false,
    stopRequested: false,
    previewUrl: null
  };

  const els = {};

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getHooks() {
    return window.SWARVAANI_HOOKS || {};
  }

  function getLang() {
    const h = getHooks();
    return (h.getLangCode && h.getLangCode()) || 'hi-IN';
  }

  function notify(msg) {
    const h = getHooks();
    if (h.toast) h.toast(msg);
    else console.log('[SwarVaani AI Studio]', msg);
  }

  function emoLabel(emoId) {
    const e = state.emotions.find((x) => x.id === emoId) || { id: emoId, label_en: emoId, label_hi: emoId, label_mr: emoId };
    const l = getLang();
    if (l.startsWith('mr')) return `${e.label_mr} (${e.label_en})`;
    if (l.startsWith('en')) return e.label_en;
    return `${e.label_hi} (${e.label_en})`;
  }

  function defaultServerUrl() {
    return (window.SWARVAANI_CONFIG && window.SWARVAANI_CONFIG.defaultBackendUrl) || 'http://localhost:8000';
  }

  function getBaseUrl() {
    let raw = ((els.serverUrl && els.serverUrl.value.trim()) || state.serverUrl || defaultServerUrl()).trim();
    if (!/^https?:\/\//i.test(raw)) {
      if (/^[a-zA-Z]+:/.test(raw)) {
        raw = defaultServerUrl();
      } else {
        raw = `http://${raw}`;
      }
    }
    return raw.replace(/\/+$/, '');
  }

  function authHeaders(extra = {}) {
    const h = getHooks();
    const key = h.getServerApiKey ? h.getServerApiKey() : '';
    const tok = window.SWARVAANI_AUTH && window.SWARVAANI_AUTH.getToken ? window.SWARVAANI_AUTH.getToken() : '';
    const out = { ...extra };
    if (key) out['X-API-Key'] = key;
    if (tok) out['X-Session-Token'] = tok;
    return out;
  }

  function showError(msg) {
    if (!els.errorBanner) return;
    if (!msg) {
      els.errorBanner.style.display = 'none';
      els.errorBanner.textContent = '';
      return;
    }
    els.errorBanner.style.display = 'block';
    els.errorBanner.textContent = msg;
  }

  function cacheEls() {
    [
      'aisConnDot', 'aisConnText', 'aisServerUrl', 'aisAnalysisEngine', 'aisTtsProvider',
      'aisBtnCheckServer', 'aisBtnSyncProfiles', 'aisCapPills', 'aisCapNotice',
      'aisTagBar', 'aisCostMeta', 'aisScriptInput', 'aisFileInput', 'aisBtnLoadStudioScript', 'aisBtnSampleHorror', 'aisBtnSampleBetrayal',
      'aisBtnAnalyze', 'aisAnalysisMeta', 'aisErrorBanner',
      'aisCharCountBadge', 'aisBulkVoiceSelect', 'aisBtnApplyBulkVoice', 'aisBtnGoClone', 'aisClonedVoicesBar', 'aisCharGrid',
      'aisLineCountBadge', 'aisSceneFilter', 'aisTimeline',
      'aisGenStatus', 'aisBgSilenceMs', 'aisMasterVol', 'aisMasterVolVal', 'aisExportFormat',
      'aisProgressFill', 'aisBtnGenAll', 'aisBtnGenScene', 'aisBtnStopGen',
      'aisBtnPreviewMix', 'aisBtnDownloadFull', 'aisBtnDownloadScene', 'aisPreviewAudio'
    ].forEach((id) => {
      const key = id.replace(/^ais/, '').replace(/^./, (c) => c.toLowerCase());
      els[key] = document.getElementById(id);
    });
  }

  function updateCostMeta() {
    if (!els.costMeta || !els.scriptInput) return;
    const chars = els.scriptInput.value.length;
    const estInr = ((chars / 10000) * 18).toFixed(2);
    els.costMeta.textContent = `${chars.toLocaleString()} chars · ₹${estInr} est. (@₹18/10K)`;
  }

  async function apiJson(path, opts = {}) {
    const url = `${getBaseUrl()}${path}`;
    const res = await fetch(url, {
      ...opts,
      headers: authHeaders({ 'Content-Type': 'application/json', ...(opts.headers || {}) })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
  }

  function renderCapPills() {
    if (!els.capPills) return;
    if (!state.connected || !state.capabilities) {
      els.capPills.innerHTML = `<span class="ais-pill err">● Backend Offline — run: python server.py</span>`;
      return;
    }
    const c = state.capabilities;
    const p = c.providers || {};
    const pill = (label, ok, warn = false) =>
      `<span class="ais-pill ${ok ? 'ok' : (warn ? 'warn' : 'err')}">${ok ? '✓' : '•'} ${esc(label)}</span>`;

    els.capPills.innerHTML = [
      pill(`Analyzer: ${c.preferred_analyzer}`, true),
      pill(`ElevenLabs Clone`, !!(p.elevenlabs && p.elevenlabs.configured), !(p.elevenlabs && p.elevenlabs.configured)),
      pill(`OpenAI Expressive`, !!(p.openai && p.openai.configured), !(p.openai && p.openai.configured)),
      pill(`Edge-TTS (₹0)`, !!(p.edgetts && p.edgetts.installed), !(p.edgetts && p.edgetts.installed)),
      pill(`ffmpeg (MP3/WAV mix)`, !!c.ffmpeg, !c.ffmpeg),
      pill(`WAV Pure-Python Mixer`, !!c.wav_mixing_available),
      pill(`22 Emotions Ready`, true),
      pill(`Saved Profiles: ${state.profiles.length}`, state.profiles.length > 0, state.profiles.length === 0)
    ].join('');

    if (els.capNotice) {
      const notes = [];
      if (c.preferred_tts === 'none') {
        notes.push('⚠ अभी सर्वर पर कोई TTS provider सेट नहीं है। असली आवाज़ बनाने के लिए सर्वर पर ELEVENLABS_API_KEY, OPENAI_API_KEY सेट करें या `pip install edge-tts` चलाएँ।');
      } else {
        notes.push(`✓ सक्रिय TTS इंजन: ${c.preferred_tts}`);
      }
      if (!c.voice_cloning_available) {
        notes.push('असली वॉइस क्लोनिंग के लिए सर्वर पर ELEVENLABS_API_KEY आवश्यक है (कोई नक़ली क्लोन नहीं बनता)।');
      }
      if (!c.ffmpeg) {
        notes.push('ffmpeg अभी नहीं मिला — pure-Python WAV मिक्सर चालू है; MP3 कन्वर्ज़न के लिए ffmpeg इंस्टॉल करें।');
      }
      els.capNotice.textContent = notes.join(' · ');
    }
  }

  async function checkServer(silent = false) {
    const base = getBaseUrl();
    state.serverUrl = base;
    const h = getHooks();
    if (h.setServerUrl) h.setServerUrl(base);

    try {
      const health = await apiJson('/health', { method: 'GET' });
      const capsRes = await apiJson('/api/capabilities', { method: 'GET' });
      state.connected = true;
      state.capabilities = capsRes;
      if (Array.isArray(capsRes.emotions) && capsRes.emotions.length) {
        state.emotions = capsRes.emotions;
      }
      if (els.connDot) {
        els.connDot.style.background = health.capabilities?.preferred_tts !== 'none' ? 'var(--success)' : 'var(--warning)';
      }
      if (els.connText) {
        els.connText.textContent = `Connected (${health.capabilities?.preferred_analyzer || 'rule-context'} · TTS: ${health.capabilities?.preferred_tts || 'none'})`;
      }
      await refreshProfiles(true);
      renderCapPills();
      showError('');
      if (!silent) notify('Backend connected ✓');
    } catch (err) {
      state.connected = false;
      state.capabilities = null;
      if (els.connDot) els.connDot.style.background = 'var(--danger)';
      if (els.connText) els.connText.textContent = 'Backend Offline';
      renderCapPills();
      if (!silent) {
        showError(`Backend server unreachable at ${base}. Start it with \`python server.py\` (Error: ${err.message})`);
      }
    }
  }

  async function refreshProfiles(silent = false) {
    if (!state.connected) return;
    try {
      const data = await apiJson('/api/profiles', { method: 'GET' });
      state.profiles = Array.isArray(data.profiles) ? data.profiles : [];
      populateBulkVoiceSelect();
      renderCharacters();
      renderCapPills();
      if (!silent) notify(`Loaded ${state.profiles.length} saved voice profile(s)`);
    } catch (err) {
      if (!silent) notify(`Profile load failed: ${err.message}`);
    }
  }

  function getAllClonedChoices() {
    const list = [];
    const seenVids = new Set();
    // 1. Server-saved cloned voice profiles
    state.profiles.forEach((p) => {
      if (p.voice_id) seenVids.add(p.voice_id);
      list.push({
        val: `profile:${p.id}`,
        name: p.name || 'Cloned Voice',
        kind: 'server',
        provider: p.provider || 'elevenlabs',
        gender_hint: p.gender_hint || 'male',
        f0_hz: p.f0_hz || 0,
        pitchEst: 1.0,
        voice_id: p.voice_id || '',
        profile_id: p.id,
        label: `★ ${p.name} [${p.provider}]`
      });
    });
    // 2. Local browser cloned voices (from Tab 3 IndexedDB — BOTH API-linked and local-only!)
    const h = getHooks();
    const localClones = h.getClonedVoices ? h.getClonedVoices() : [];
    localClones.forEach((c) => {
      if (c.clonedVoiceId && seenVids.has(c.clonedVoiceId)) return;
      if (c.clonedVoiceId) seenVids.add(c.clonedVoiceId);
      const isLinked = !!c.clonedVoiceId;
      const val = isLinked ? `vid:${c.clonedVoiceId}` : `local:${c.sampleId}`;
      const gTag = c.genderHint === 'female' ? 'महिला' : 'पुरुष';
      const f0Tag = c.f0Hz ? ` · ${c.f0Hz} Hz` : '';
      list.push({
        val,
        name: c.name || 'My Cloned Voice',
        kind: isLinked ? 'linked' : 'local',
        provider: isLinked ? 'elevenlabs' : 'local',
        gender_hint: c.genderHint || 'male',
        f0_hz: c.f0Hz || 0,
        pitchEst: typeof c.pitch === 'number' ? c.pitch : 1.0,
        voice_id: c.clonedVoiceId || '',
        sampleId: c.sampleId,
        label: isLinked
          ? `★ ${c.name} [API क्लोन${f0Tag}]`
          : `★ ${c.name} [लोकल क्लोन · ${gTag}${f0Tag}]`
      });
    });
    return list;
  }

  function buildVoiceOptions(selectedVal) {
    const opts = [];
    const cloned = getAllClonedChoices();
    if (cloned.length) {
      opts.push(`<optgroup label="★ क्लोन की हुई आवाज़ें (Cloned Voices — ${cloned.length})">`);
      cloned.forEach((c) => {
        opts.push(`<option value="${esc(c.val)}"${selectedVal === c.val ? ' selected' : ''}>${esc(c.label)}</option>`);
      });
      opts.push(`</optgroup>`);
    }
    opts.push(`<option value=""${!selectedVal ? ' selected' : ''}>Auto (Provider Default)</option>`);
    const edgeChoices = [
      ['edge:hi-IN-SwaraNeural', 'Edge Hindi Female (Swara)'],
      ['edge:hi-IN-MadhurNeural', 'Edge Hindi Male (Madhur)'],
      ['edge:mr-IN-AarohiNeural', 'Edge Marathi Female (Aarohi)'],
      ['edge:mr-IN-ManoharNeural', 'Edge Marathi Male (Manohar)'],
      ['edge:en-IN-NeerjaExpressiveNeural', 'Edge English-IN Female (Neerja Expressive)'],
      ['edge:en-IN-PrabhatNeural', 'Edge English-IN Male (Prabhat)']
    ];
    opts.push(`<optgroup label="Free Neural (Edge-TTS)">`);
    edgeChoices.forEach(([val, lbl]) => {
      opts.push(`<option value="${esc(val)}"${selectedVal === val ? ' selected' : ''}>${esc(lbl)}</option>`);
    });
    opts.push(`</optgroup>`);
    const oaiVoices = ['alloy', 'ash', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer', 'verse'];
    opts.push(`<optgroup label="OpenAI Expressive (gpt-4o-mini-tts)">`);
    oaiVoices.forEach((v) => {
      const val = `oai:${v}`;
      opts.push(`<option value="${esc(val)}"${selectedVal === val ? ' selected' : ''}>OpenAI: ${esc(v)}</option>`);
    });
    opts.push(`</optgroup>`);
    return opts.join('');
  }

  function renderClonedVoicesBar() {
    if (!els.clonedVoicesBar) return;
    const cloned = getAllClonedChoices();
    if (!cloned.length) {
      els.clonedVoicesBar.innerHTML =
        `<span class="ais-cloned-bar-label">★ क्लोन की हुई आवाज़ें:</span>` +
        `<span style="font-size:0.77rem; color:var(--text-muted);">अभी कोई आवाज़ क्लोन नहीं है। जिस व्यक्ति की आवाज़ चाहिए, उसे <strong>वॉइस क्लोनिंग</strong> टैब में रिकॉर्ड/अपलोड करें — वह अपने आप यहाँ चुनने के लिए दिखेगी।</span>` +
        `<button type="button" class="ais-clone-chip" data-go-clone-chip>+ अभी आवाज़ क्लोन करें</button>`;
      const btn = els.clonedVoicesBar.querySelector('[data-go-clone-chip]');
      if (btn) btn.addEventListener('click', () => { const h = getHooks(); if (h.switchTab) h.switchTab('cloning'); });
      return;
    }
    const activeVal = (els.bulkVoiceSelect && els.bulkVoiceSelect.value) || '';
    els.clonedVoicesBar.innerHTML =
      `<span class="ais-cloned-bar-label">★ क्लोन की हुई आवाज़ें (${cloned.length}) — क्लिक कर सभी किरदारों पर लगाएँ:</span>` +
      cloned.map((c) => {
        const tag = c.kind === 'server' ? 'सर्वर' : (c.kind === 'linked' ? 'API' : 'लोकल');
        const active = activeVal === c.val ? ' active' : '';
        return `<button type="button" class="ais-clone-chip${active}" data-apply-clone="${esc(c.val)}">★ ${esc(c.name)} <small>(${tag}${c.f0_hz ? ' · ' + c.f0_hz + 'Hz' : ''})</small></button>`;
      }).join('');
    els.clonedVoicesBar.querySelectorAll('[data-apply-clone]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const val = chip.getAttribute('data-apply-clone') || '';
        if (els.bulkVoiceSelect) els.bulkVoiceSelect.value = val;
        if (!state.characters.length) return notify('पहले ऊपर स्क्रिप्ट विश्लेषित करें।');
        state.characters.forEach((ch) => applyVoiceSelectionToChar(ch, val));
        renderClonedVoicesBar();
        renderCharacters();
        const found = cloned.find((x) => x.val === val);
        notify(`"${found ? found.name : 'Cloned Voice'}" सभी किरदारों पर लागू हुई ✓`);
      });
    });
  }

  function populateBulkVoiceSelect() {
    if (!els.bulkVoiceSelect) return;
    const prev = els.bulkVoiceSelect.value;
    const cloned = getAllClonedChoices();
    const fallback = cloned.length ? cloned[0].val : '';
    const keepPrev = prev && Array.from(els.bulkVoiceSelect.options || []).length && (cloned.some((c) => c.val === prev) || prev.startsWith('edge:') || prev.startsWith('oai:'));
    els.bulkVoiceSelect.innerHTML = buildVoiceOptions(keepPrev ? prev : fallback);
    renderClonedVoicesBar();
  }

  function applyVoiceSelectionToChar(char, selVal) {
    char.voice_selection = selVal;
    char.profile_id = '';
    char.voice_id = '';
    char.local_sample_id = '';
    char.provider = 'auto';
    if (selVal.startsWith('profile:')) {
      char.profile_id = selVal.slice(8);
      const prof = state.profiles.find((p) => p.id === char.profile_id);
      if (prof) {
        char.voice_id = prof.voice_id;
        char.provider = prof.provider || 'elevenlabs';
        if (prof.gender_hint) char.gender_hint = prof.gender_hint;
      }
    } else if (selVal.startsWith('vid:')) {
      char.voice_id = selVal.slice(4);
      char.provider = 'elevenlabs';
    } else if (selVal.startsWith('local:')) {
      char.local_sample_id = selVal.slice(6);
      char.provider = 'local';
      const h = getHooks();
      const match = (h.getClonedVoices ? h.getClonedVoices() : []).find((c) => String(c.sampleId) === char.local_sample_id);
      if (match) {
        if (match.genderHint) char.gender_hint = match.genderHint;
        if (typeof match.pitch === 'number') char.pitch = +match.pitch.toFixed(2);
      }
    } else if (selVal.startsWith('edge:')) {
      char.voice_id = selVal.slice(5);
      char.provider = 'edgetts';
    } else if (selVal.startsWith('oai:')) {
      char.voice_id = selVal.slice(4);
      char.provider = 'openai';
    }
  }

  async function analyzeScriptNow() {
    const raw = (els.scriptInput && els.scriptInput.value.trim()) || '';
    if (!raw) return notify('कृपया पहले स्क्रिप्ट पेस्ट करें।');
    showError('');
    if (els.btnAnalyze) els.btnAnalyze.disabled = true;
    if (els.analysisMeta) els.analysisMeta.textContent = 'Analyzing script on backend…';
    try {
      const engine = (els.analysisEngine && els.analysisEngine.value) || 'auto';
      const data = await apiJson('/api/analyze', {
        method: 'POST',
        body: JSON.stringify({ script: raw, engine })
      });
      state.connected = true;
      state.language = data.language || 'hi-IN';
      state.analysisEngine = data.analysis_engine || 'rule-context';
      state.scenes = Array.isArray(data.scenes) ? data.scenes : [];
      state.characters = Array.isArray(data.characters) ? data.characters : [];
      state.lines = Array.isArray(data.lines) ? data.lines : [];

      // Auto-assign first saved server cloned profile as base identity if available
      if (state.profiles.length) {
        const baseSel = `profile:${state.profiles[0].id}`;
        state.characters.forEach((c) => applyVoiceSelectionToChar(c, baseSel));
      }

      populateBulkVoiceSelect();
      populateSceneFilter();
      renderCharacters();
      renderTimeline();
      if (els.analysisMeta) {
        els.analysisMeta.textContent = `✓ ${state.scenes.length} Scene(s) · ${state.characters.length} Character(s) · ${state.lines.length} Dialogue line(s) · Engine: ${state.analysisEngine} · Lang: ${state.language}`;
      }
      if (data.note) notify(data.note);
    } catch (err) {
      showError(`Analysis failed: ${err.message}. Make sure \`python server.py\` is running at ${getBaseUrl()}.`);
      if (els.analysisMeta) els.analysisMeta.textContent = 'Analysis failed';
    } finally {
      if (els.btnAnalyze) els.btnAnalyze.disabled = false;
    }
  }

  function populateSceneFilter() {
    if (!els.sceneFilter) return;
    const prev = els.sceneFilter.value || 'all';
    els.sceneFilter.innerHTML = `<option value="all">सभी सीन (${state.scenes.length})</option>` +
      state.scenes.map((s) => `<option value="${esc(s.id)}">${esc(s.title)}</option>`).join('');
    if (prev === 'all' || state.scenes.some((s) => s.id === prev)) els.sceneFilter.value = prev;
  }

  function renderCharacters() {
    if (!els.charGrid) return;
    if (els.charCountBadge) els.charCountBadge.textContent = String(state.characters.length);
    if (!state.characters.length) {
      els.charGrid.innerHTML = `<div class="empty-state" style="padding:1.25rem;">पहले ऊपर स्क्रिप्ट डालें और "स्क्रिप्ट विश्लेषित करें" दबाएँ।</div>`;
      return;
    }
    els.charGrid.innerHTML = '';
    state.characters.forEach((ch) => {
      const count = state.lines.filter((l) => l.character_id === ch.id).length;
      const card = document.createElement('div');
      card.className = 'ais-char-card';
      card.innerHTML = `
        <div class="ais-char-top">
          <div>
            <div class="ais-char-name">${esc(ch.name)}</div>
            <div style="font-size:0.72rem; color:var(--text-muted);">${esc(ch.role)} · ${esc(ch.gender_hint)} · ${count} line(s)</div>
          </div>
          <button type="button" class="btn-secondary" style="font-size:0.74rem; padding:0.28rem 0.6rem;" data-preview-char>▶ Preview</button>
        </div>
        <label class="ais-mini-field">
          <span>Assigned Voice / Cloned Profile</span>
          <select class="select-input" style="font-size:0.76rem; padding:0.28rem 0.45rem;" data-char-voice>
            ${buildVoiceOptions(ch.voice_selection || '')}
          </select>
        </label>
        <div class="ais-sliders">
          <label class="ais-mini-field"><span>Pitch (<strong data-lbl-pitch>${ch.pitch.toFixed(2)}</strong>)</span><input type="range" class="range-input" min="0.7" max="1.4" step="0.02" value="${ch.pitch}" data-pitch /></label>
          <label class="ais-mini-field"><span>Speed (<strong data-lbl-speed>${ch.speed.toFixed(2)}×</strong>)</span><input type="range" class="range-input" min="0.6" max="1.5" step="0.02" value="${ch.speed}" data-speed /></label>
          <label class="ais-mini-field"><span>Intensity (<strong data-lbl-int>${Math.round(ch.intensity * 100)}%</strong>)</span><input type="range" class="range-input" min="0.1" max="1" step="0.05" value="${ch.intensity}" data-intensity /></label>
          <label class="ais-mini-field"><span>Expression (<strong data-lbl-expr>${Math.round(ch.emotional_expression * 100)}%</strong>)</span><input type="range" class="range-input" min="0" max="1" step="0.05" value="${ch.emotional_expression}" data-expr /></label>
        </div>
        <div class="ais-sliders">
          <label class="ais-mini-field"><span>Vocal Delivery</span><input type="text" class="text-input" style="font-size:0.74rem; padding:0.25rem 0.45rem;" value="${esc(ch.vocal_delivery || '')}" data-delivery /></label>
          <label class="ais-mini-field"><span>Accent / Pronunciation</span><input type="text" class="text-input" style="font-size:0.74rem; padding:0.25rem 0.45rem;" value="${esc(ch.accent_pronunciation || '')}" data-accent /></label>
        </div>
        <label class="ais-mini-field">
          <span>Personality</span>
          <input type="text" class="text-input" style="font-size:0.74rem; padding:0.25rem 0.45rem;" value="${esc(ch.personality || '')}" data-personality />
        </label>
      `;

      const markCharStale = () => {
        state.lines.filter((l) => l.character_id === ch.id && l.clip_id).forEach((l) => {
          l.clip_id = '';
          l.audio_url = '';
          l.stale = true;
        });
        renderTimeline();
      };

      card.querySelector('[data-char-voice]').addEventListener('change', (e) => {
        applyVoiceSelectionToChar(ch, e.target.value);
        card.querySelector('[data-pitch]').value = ch.pitch;
        card.querySelector('[data-lbl-pitch]').textContent = ch.pitch.toFixed(2);
        renderClonedVoicesBar();
        markCharStale();
      });
      card.querySelector('[data-pitch]').addEventListener('input', (e) => { ch.pitch = parseFloat(e.target.value); card.querySelector('[data-lbl-pitch]').textContent = ch.pitch.toFixed(2); markCharStale(); });
      card.querySelector('[data-speed]').addEventListener('input', (e) => { ch.speed = parseFloat(e.target.value); card.querySelector('[data-lbl-speed]').textContent = ch.speed.toFixed(2) + '×'; markCharStale(); });
      card.querySelector('[data-intensity]').addEventListener('input', (e) => { ch.intensity = parseFloat(e.target.value); card.querySelector('[data-lbl-int]').textContent = Math.round(ch.intensity * 100) + '%'; markCharStale(); });
      card.querySelector('[data-expr]').addEventListener('input', (e) => { ch.emotional_expression = parseFloat(e.target.value); card.querySelector('[data-lbl-expr]').textContent = Math.round(ch.emotional_expression * 100) + '%'; markCharStale(); });
      card.querySelector('[data-delivery]').addEventListener('input', (e) => { ch.vocal_delivery = e.target.value; });
      card.querySelector('[data-accent]').addEventListener('input', (e) => { ch.accent_pronunciation = e.target.value; });
      card.querySelector('[data-personality]').addEventListener('input', (e) => { ch.personality = e.target.value; });

      card.querySelector('[data-preview-char]').addEventListener('click', async () => {
        const sampleLine = state.lines.find((l) => l.character_id === ch.id);
        if (!sampleLine) return notify('No dialogue line found for this character.');
        await synthesizeOneLine(sampleLine, true, true);
      });

      els.charGrid.appendChild(card);
    });
  }

  function getFilteredLines() {
    const f = (els.sceneFilter && els.sceneFilter.value) || 'all';
    return f === 'all' ? state.lines : state.lines.filter((l) => l.scene_id === f);
  }

  function renderTimeline() {
    if (!els.timeline) return;
    const rows = getFilteredLines();
    if (els.lineCountBadge) els.lineCountBadge.textContent = String(rows.length);
    if (!rows.length) {
      els.timeline.innerHTML = `<div class="empty-state" style="padding:1.25rem;">विश्लेषण के बाद हर संवाद, उसका इमोशन, तीव्रता, विराम और अकेली लाइन री-जनरेट बटन यहाँ दिखेंगे।</div>`;
      return;
    }
    els.timeline.innerHTML = '';
    rows.forEach((line) => {
      const card = document.createElement('div');
      card.className = `ais-line-card${line.clip_id ? ' has-audio' : ''}`;
      card.dataset.lineId = line.id;
      const emoOpts = state.emotions.map((e) =>
        `<option value="${esc(e.id)}"${e.id === line.emotion ? ' selected' : ''}>${esc(emoLabel(e.id))}</option>`
      ).join('');
      const shifts = Array.isArray(line.intra_sentence_shifts) && line.intra_sentence_shifts.length > 1
        ? `<div class="ais-shift-row">${line.intra_sentence_shifts.map((s) => `<span class="ais-shift-chip">${esc(s.emotion)}: ${esc(s.text.slice(0, 28))}${s.text.length > 28 ? '…' : ''}</span>`).join('')}</div>`
        : '';

      const metaStatus = line.clip_id
        ? `✓ ${esc(line.provider_used)} ${line.duration_ms ? `· ${(line.duration_ms / 1000).toFixed(2)}s` : ''}`
        : (line.stale ? 'Needs Regen (edited)' : 'Not generated');

      card.innerHTML = `
        <div class="ais-line-top">
          <div class="ais-line-badges">
            <span class="badge-small badge-fallback">#${line.index}</span>
            <span class="badge-small badge-native">${esc(line.scene_title)}</span>
            <span class="badge-small badge-api">${esc(line.speaker)}</span>
            <span class="ais-line-status">${esc(line.reason || '')}</span>
          </div>
          <span class="ais-line-status" data-clip-meta>${metaStatus}</span>
        </div>
        <textarea class="ais-line-text" data-line-text>${esc(line.text)}</textarea>
        ${shifts}
        <div class="ais-line-controls">
          <label class="ais-mini-field"><span>Emotion (22 supported)</span><select class="select-input" style="font-size:0.76rem; padding:0.28rem 0.45rem;" data-line-emo>${emoOpts}</select></label>
          <label class="ais-mini-field"><span>Intensity (<strong data-lbl-li>${Math.round(line.intensity * 100)}%</strong>)</span><input type="range" class="range-input" min="0.1" max="1" step="0.05" value="${line.intensity}" data-line-int /></label>
          <label class="ais-mini-field"><span>Volume (<strong data-lbl-lv>${Math.round(line.volume * 100)}%</strong>)</span><input type="range" class="range-input" min="0" max="1.5" step="0.05" value="${line.volume}" data-line-vol /></label>
          <label class="ais-mini-field"><span>Pause ms</span><input type="number" class="text-input" style="font-size:0.74rem; padding:0.25rem 0.4rem;" min="0" max="5000" step="50" value="${line.pause_after_ms}" data-line-pause /></label>
          <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
            <button type="button" class="btn-primary" style="font-size:0.74rem; padding:0.34rem 0.65rem;" data-regen-line>↻ Regen</button>
            <button type="button" class="btn-secondary" style="font-size:0.74rem; padding:0.34rem 0.6rem;" data-play-line${line.clip_id ? '' : ' disabled'}>▶</button>
          </div>
        </div>
      `;

      const markLineStale = () => {
        if (!line.clip_id) return;
        line.clip_id = '';
        line.audio_url = '';
        line.stale = true;
        card.classList.remove('has-audio');
        card.querySelector('[data-play-line]').disabled = true;
        const m = card.querySelector('[data-clip-meta]');
        if (m) m.textContent = 'Needs Regen (edited)';
      };

      card.querySelector('[data-line-text]').addEventListener('input', (e) => { line.text = e.target.value; markLineStale(); });
      card.querySelector('[data-line-emo]').addEventListener('change', (e) => { line.emotion = e.target.value; markLineStale(); });
      card.querySelector('[data-line-int]').addEventListener('input', (e) => { line.intensity = parseFloat(e.target.value); card.querySelector('[data-lbl-li]').textContent = Math.round(line.intensity * 100) + '%'; markLineStale(); });
      card.querySelector('[data-line-vol]').addEventListener('input', (e) => { line.volume = parseFloat(e.target.value); card.querySelector('[data-lbl-lv]').textContent = Math.round(line.volume * 100) + '%'; });
      card.querySelector('[data-line-pause]').addEventListener('change', (e) => {
        const parsed = parseInt(e.target.value, 10);
        line.pause_after_ms = Number.isFinite(parsed) ? Math.max(0, Math.min(5000, parsed)) : 0;
        e.target.value = line.pause_after_ms;
      });
      card.querySelector('[data-regen-line]').addEventListener('click', () => synthesizeOneLine(line, true, true));
      card.querySelector('[data-play-line]').addEventListener('click', () => playClip(line));
      els.timeline.appendChild(card);
    });
  }

  async function synthesizeOneLine(line, force = false, autoPlay = false) {
    const ch = state.characters.find((c) => c.id === line.character_id) || {};
    const uiProvider = (els.ttsProvider && els.ttsProvider.value) || 'auto';
    const provider = uiProvider !== 'auto' ? uiProvider : (ch.provider || 'auto');
    const targetFmt = (els.exportFormat && els.exportFormat.value) || 'wav';
    const card = els.timeline ? els.timeline.querySelector(`[data-line-id="${line.id}"]`) : null;
    const metaEl = card ? card.querySelector('[data-clip-meta]') : null;
    if (provider === 'local' || (ch.local_sample_id && !ch.voice_id && !ch.profile_id)) {
      const msg = 'यह आवाज़ अभी सिर्फ़ लोकल ब्राउज़र क्लोन है। असली AI वॉइस जनरेशन के लिए वॉइस क्लोनिंग टैब में जाकर "API से क्लोन करें" दबाएँ (बैकएंड पर ELEVENLABS_API_KEY ज़रूरी)।';
      if (metaEl) metaEl.textContent = 'Needs API Clone';
      showError(msg);
      return false;
    }
    if (metaEl) metaEl.textContent = 'Generating…';
    showError('');

    try {
      const res = await apiJson('/api/synthesize-line', {
        method: 'POST',
        body: JSON.stringify({
          text: line.text,
          emotion: line.emotion,
          intensity: line.intensity,
          lang: state.language,
          profile_id: ch.profile_id || '',
          voice_id: ch.voice_id || '',
          provider,
          gender_hint: ch.gender_hint || 'male',
          pitch: ch.pitch || 1.0,
          speed: ch.speed || 1.0,
          emotional_expression: ch.emotional_expression ?? 0.8,
          volume: line.volume || 1.0,
          personality: ch.personality || '',
          format: targetFmt,
          force
        })
      });
      line.clip_id = res.clip_id;
      line.audio_url = res.audio_url;
      line.duration_ms = res.duration_ms;
      line.provider_used = res.provider_used;
      if (card) {
        card.classList.add('has-audio');
        const playBtn = card.querySelector('[data-play-line]');
        if (playBtn) playBtn.disabled = false;
      }
      if (metaEl) {
        metaEl.textContent = `✓ ${res.provider_used}${res.cached ? ' (cached)' : ''}${res.duration_ms ? ` · ${(res.duration_ms / 1000).toFixed(2)}s` : ''}`;
      }
      if (autoPlay) playClip(line);
      return true;
    } catch (err) {
      if (metaEl) metaEl.textContent = `Error: ${err.message}`;
      showError(`Line #${line.index} synthesis failed: ${err.message}`);
      return false;
    }
  }

  function playClip(line) {
    if (!line.audio_url) return notify('Generate this line first.');
    if (state.currentLineAudio) {
      try { state.currentLineAudio.pause(); } catch {}
      state.currentLineAudio = null;
    }
    const url = `${getBaseUrl()}${line.audio_url}`;
    const audio = new Audio(url);
    const vol = Number.isFinite(line.volume) ? line.volume : 1;
    audio.volume = Math.max(0, Math.min(1, vol));
    state.currentLineAudio = audio;
    audio.play().catch((err) => notify(`Playback error: ${err.message}`));
  }

  async function generateBatch(targetLines) {
    if (!targetLines.length) return notify('No lines to generate. Analyze a script first.');
    if (state.generating) return;
    state.generating = true;
    state.stopRequested = false;
    if (els.btnStopGen) els.btnStopGen.disabled = false;
    if (els.btnGenAll) els.btnGenAll.disabled = true;
    if (els.btnGenScene) els.btnGenScene.disabled = true;
    if (els.genStatus) els.genStatus.textContent = `0/${targetLines.length}`;
    if (els.progressFill) els.progressFill.style.width = '0%';

    let okCount = 0;
    for (let i = 0; i < targetLines.length; i++) {
      if (state.stopRequested) break;
      const ok = await synthesizeOneLine(targetLines[i], false, false);
      if (ok) okCount++;
      const pct = Math.round(((i + 1) / targetLines.length) * 100);
      if (els.progressFill) els.progressFill.style.width = `${pct}%`;
      if (els.genStatus) els.genStatus.textContent = `${okCount}/${targetLines.length} done`;
      if (!ok) break; // stop early on real provider error (e.g. HTTP 501 missing API key)
    }

    state.generating = false;
    if (els.btnStopGen) els.btnStopGen.disabled = true;
    if (els.btnGenAll) els.btnGenAll.disabled = false;
    if (els.btnGenScene) els.btnGenScene.disabled = false;
    if (okCount === targetLines.length) notify(`Generated all ${okCount} dialogue line(s) ✓`);
  }

  async function exportMix(targetLines, filename, previewOnly = false) {
    const ready = targetLines.filter((l) => l.clip_id);
    if (!ready.length) return notify('Generate at least one dialogue line first.');
    const skipped = targetLines.length - ready.length;
    showError('');
    const fmt = (els.exportFormat && els.exportFormat.value) || 'wav';
    const parsedBg = parseInt(els.bgSilenceMs ? els.bgSilenceMs.value : '0', 10);
    const bgMs = Number.isFinite(parsedBg) ? Math.max(0, Math.min(5000, parsedBg)) : 0;
    const parsedMv = parseFloat(els.masterVol ? els.masterVol.value : '1');
    const mVol = Number.isFinite(parsedMv) ? Math.max(0, Math.min(1.5, parsedMv)) : 1;
    try {
      const res = await fetch(`${getBaseUrl()}/api/export-mix`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          format: fmt,
          background_silence_ms: bgMs,
          master_volume: mVol,
          filename,
          items: ready.map((l) => ({
            clip_id: l.clip_id,
            volume: Number.isFinite(l.volume) ? l.volume : 1,
            breath_before_ms: Number.isFinite(l.breath_before_ms) ? l.breath_before_ms : 0,
            pause_after_ms: Number.isFinite(l.pause_after_ms) ? l.pause_after_ms : 300
          }))
        })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      const warnHdr = res.headers.get('X-SwarVaani-Warning') || '';
      const ct = res.headers.get('Content-Type') || '';
      const realExt = ct.includes('mpeg') ? 'mp3' : (ct.includes('wav') ? 'wav' : fmt);
      const blob = await res.blob();
      if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
      const url = URL.createObjectURL(blob);
      state.previewUrl = url;
      if (els.previewAudio) {
        els.previewAudio.src = url;
        els.previewAudio.style.display = 'block';
        if (previewOnly) els.previewAudio.play().catch(() => {});
      }
      if (!previewOnly) {
        const a = document.createElement('a');
        a.href = url;
        a.download = `${filename}.${realExt}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        notify(`Downloaded ${filename}.${realExt} ✓${skipped ? ` (${skipped} ungenerated line skipped)` : ''}`);
      } else {
        notify(`Preview ready ✓${skipped ? ` (${skipped} ungenerated line skipped)` : ''}`);
      }
      if (warnHdr || skipped > 0) {
        const notes = [];
        if (skipped > 0) notes.push(`Note: ${skipped} ungenerated/edited line(s) were skipped in this export.`);
        if (warnHdr) notes.push(warnHdr);
        showError(notes.join(' · '));
      }
    } catch (err) {
      showError(`Export failed: ${err.message}`);
    }
  }

  function bindEvents() {
    if (els.btnCheckServer) els.btnCheckServer.addEventListener('click', () => checkServer(false));
    if (els.btnSyncProfiles) els.btnSyncProfiles.addEventListener('click', () => refreshProfiles(false));
    if (els.scriptInput) els.scriptInput.addEventListener('input', updateCostMeta);
    if (els.tagBar && els.scriptInput) {
      els.tagBar.querySelectorAll('[data-ins-tag]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tag = btn.getAttribute('data-ins-tag') || '';
          const ta = els.scriptInput;
          const start = ta.selectionStart ?? ta.value.length;
          const end = ta.selectionEnd ?? ta.value.length;
          const ins = `${tag} `;
          ta.value = ta.value.slice(0, start) + ins + ta.value.slice(end);
          ta.focus();
          ta.selectionStart = ta.selectionEnd = start + ins.length;
          updateCostMeta();
        });
      });
    }
    if (els.btnSampleHorror) els.btnSampleHorror.addEventListener('click', () => { els.scriptInput.value = SAMPLE_SCRIPTS.horror; updateCostMeta(); });
    if (els.btnSampleBetrayal) els.btnSampleBetrayal.addEventListener('click', () => { els.scriptInput.value = SAMPLE_SCRIPTS.betrayal; updateCostMeta(); });
    if (els.btnLoadStudioScript) {
      els.btnLoadStudioScript.addEventListener('click', () => {
        const h = getHooks();
        const txt = h.getScriptText ? h.getScriptText() : '';
        if (txt) { els.scriptInput.value = txt; updateCostMeta(); }
      });
    }
    if (els.fileInput) {
      els.fileInput.addEventListener('change', async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        els.scriptInput.value = await f.text();
        updateCostMeta();
        e.target.value = '';
      });
    }
    if (els.btnAnalyze) els.btnAnalyze.addEventListener('click', analyzeScriptNow);
    if (els.btnApplyBulkVoice) {
      els.btnApplyBulkVoice.addEventListener('click', () => {
        const val = els.bulkVoiceSelect ? els.bulkVoiceSelect.value : '';
        if (!state.characters.length) return notify('Analyze a script first.');
        state.characters.forEach((c) => applyVoiceSelectionToChar(c, val));
        renderClonedVoicesBar();
        renderCharacters();
        notify('Assigned selected voice to all characters ✓');
      });
    }
    if (els.bulkVoiceSelect) {
      els.bulkVoiceSelect.addEventListener('change', renderClonedVoicesBar);
    }
    if (els.btnGoClone) {
      els.btnGoClone.addEventListener('click', () => {
        const h = getHooks();
        if (h.switchTab) h.switchTab('cloning');
      });
    }
    if (els.sceneFilter) els.sceneFilter.addEventListener('change', renderTimeline);
    if (els.masterVol) {
      els.masterVol.addEventListener('input', () => {
        if (els.masterVolVal) els.masterVolVal.textContent = `${Math.round(parseFloat(els.masterVol.value) * 100)}%`;
      });
    }
    if (els.btnGenAll) els.btnGenAll.addEventListener('click', () => generateBatch(state.lines));
    if (els.btnGenScene) els.btnGenScene.addEventListener('click', () => generateBatch(getFilteredLines()));
    if (els.btnStopGen) els.btnStopGen.addEventListener('click', () => { state.stopRequested = true; });
    if (els.btnPreviewMix) els.btnPreviewMix.addEventListener('click', () => exportMix(getFilteredLines(), 'swarvaani-preview', true));
    if (els.btnDownloadFull) els.btnDownloadFull.addEventListener('click', () => exportMix(state.lines, 'swarvaani-full-story', false));
    if (els.btnDownloadScene) {
      els.btnDownloadScene.addEventListener('click', () => {
        const sid = (els.sceneFilter && els.sceneFilter.value) || 'all';
        exportMix(getFilteredLines(), sid === 'all' ? 'swarvaani-all-scenes' : `swarvaani-${sid}`, false);
      });
    }

    // Check server quietly when user opens AI Character Studio tab & refresh all cloned voices
    const navBtn = document.getElementById('navAiStudioBtn');
    if (navBtn) {
      navBtn.addEventListener('click', () => {
        populateBulkVoiceSelect();
        renderCharacters();
        if (!state.connected) checkServer(true);
        else refreshProfiles(true);
      });
    }
  }

  const NAV_LABELS = {
    'hi': 'AI कैरेक्टर स्टूडियो',
    'mr': 'AI कॅरेक्टर स्टुडिओ',
    'en': 'AI Character Studio',
    'ur': 'AI کریکٹر اسٹوڈیو',
    'bn': 'AI ক্যারেক্টার স্টুডিও',
    'gu': 'AI કેરેક્ટર સ્ટુડિયો',
    'ta': 'AI கதாபாத்திர ஸ்டுடியோ',
    'te': 'AI క్యారెక్టర్ స్టూడియో',
    'kn': 'AI ಕ್ಯಾರೆಕ್ಟರ್ ಸ್ಟುಡಿಯೋ',
    'ml': 'AI ക്യാരക്ടർ സ്റ്റുഡിയോ',
    'pa': 'AI ਕੈਰੈਕਟਰ ਸਟੂਡੀਓ',
    'or': 'AI କ୍ୟାରେକ୍ଟର ଷ୍ଟୁଡିଓ',
    'as': 'AI কেৰেক্টাৰ ষ্টুডিঅ’',
    'ne': 'AI क्यारेक्टर स्टुडियो',
    'sa': 'AI चरित्र स्टूडियो',
    'bho': 'AI कैरेक्टर स्टूडियो'
  };

  function onLanguageChange(code) {
    const base = String(code || getLang() || 'hi-IN').split('-')[0].toLowerCase();
    const navBtn = document.getElementById('navAiStudioBtn');
    if (navBtn) navBtn.textContent = NAV_LABELS[base] || NAV_LABELS.en;
    if (state.lines.length) renderTimeline();
  }

  function refreshVoices() {
    populateBulkVoiceSelect();
    renderCharacters();
    renderCapPills();
  }

  function init() {
    cacheEls();
    if (!els.scriptInput) return;
    const h = getHooks();
    if (h.getServerUrl && els.serverUrl) {
      state.serverUrl = h.getServerUrl();
      els.serverUrl.value = state.serverUrl;
    }
    els.scriptInput.value = SAMPLE_SCRIPTS.horror;
    updateCostMeta();
    populateBulkVoiceSelect();
    renderCapPills();
    onLanguageChange(getLang());
    bindEvents();
    window.addEventListener('beforeunload', () => {
      if (state.previewUrl) { URL.revokeObjectURL(state.previewUrl); state.previewUrl = null; }
      if (state.currentLineAudio) { try { state.currentLineAudio.pause(); } catch {} }
    });
  }

  window.SWARVAANI_AI_STUDIO = {
    refreshProfiles: () => refreshProfiles(true),
    refreshVoices,
    onLanguageChange,
    buildVoiceOptions,
    getAllClonedChoices,
    applyVoiceSelectionToChar,
    renderClonedVoicesBar,
    checkServer: () => checkServer(true),
    getState: () => state
  };

  document.addEventListener('DOMContentLoaded', init);
})();
