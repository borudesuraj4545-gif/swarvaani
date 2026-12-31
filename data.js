/* स्वरवाणी (SwarVaani) v2 — Data Catalog
 * - 24 Indian Languages (All 22 Eighth Schedule + English-IN + Bhojpuri)
 * - 22 Character Voice Archetypes per language (22 × 24 = 528 curated profiles)
 * - 12 Inline Emotion & Intonation Markup Tags with real acoustic tuning rules
 * - 10 Real-World Problems, Limitations & Solutions (Hindi)
 * - Voice Cloning Guided Reading Scripts
 */

window.SWARVAANI_DATA = (function () {
  'use strict';

  const LANGUAGES = [
    {
      code: 'hi-IN', native: 'हिन्दी', nameEn: 'Hindi', nameHi: 'हिंदी',
      script: 'Devanagari', region: 'major', fallback: 'hi-IN', quick: true,
      whereAvailable: 'Windows (Edge/Chrome: Swara, Madhur), Android (Google), macOS/iOS (Lekha), ElevenLabs, OpenAI, Google Cloud TTS',
      whereMissing: 'न्यूनतम Linux/headless ब्राउज़र में डिफ़ॉल्ट आवाज़ नहीं मिलती',
      sample: 'नमस्ते! [खुश] स्वरवाणी में आपका स्वागत है। [विराम 0.5s] आज हम एक ऐसी कहानी सुनेंगे जहाँ [इमोशनल] हर शब्द दिल को छू जाएगा — [आवाज़ ऊपर] क्या आप तैयार हैं? [हँसी]'
    },
    {
      code: 'en-IN', native: 'English (India)', nameEn: 'English (India)', nameHi: 'अंग्रेज़ी (भारत)',
      script: 'Latin', region: 'major', fallback: 'en-GB', quick: true,
      whereAvailable: 'Windows Edge (Neerja, Prabhat), Chrome, Android, macOS (Veena/Rishi), ElevenLabs, OpenAI, Azure, Google',
      whereMissing: 'लगभग सभी आधुनिक डिवाइस पर उपलब्ध',
      sample: 'Hello and welcome to SwarVaani! [Happy] Right here, you can shape every pause, [Louder] raise the energy for your hook, [Pause 0.5s] or [Whisper] drop down to a quiet secret. [Laugh]'
    },
    {
      code: 'mr-IN', native: 'मराठी', nameEn: 'Marathi', nameHi: 'मराठी',
      script: 'Devanagari', region: 'major', fallback: 'hi-IN', quick: true,
      whereAvailable: 'Windows Edge (Aarohi, Manohar), Android Chrome (Google मराठी), Google Cloud TTS, Azure, ElevenLabs Multilingual',
      whereMissing: 'पुराने macOS/iOS Safari और डेस्कटॉप Firefox में सीधे अलग मराठी आवाज़ अक्सर नहीं मिलती (हिन्दी फ़ॉलबैक)',
      sample: 'नमस्कार! [आनंदी] स्वरवाणीमध्ये तुमचे स्वागत आहे. [विराम 0.5] येथे तुम्ही [वर] आवाजाचा चढ-उतार आणि [भावनिक] भावना अगदी सहजपणे बदलू शकता!'
    },
    {
      code: 'bn-IN', native: 'বাংলা', nameEn: 'Bengali', nameHi: 'बंगाली',
      script: 'Bengali', region: 'major', fallback: 'bn-BD', quick: true,
      whereAvailable: 'Windows Edge (Tanishaa, Bashkar), Android Chrome, Google Cloud TTS, Azure, ElevenLabs',
      whereMissing: 'कुछ डेस्कटॉप ब्राउज़र में बिना पैक के उपलब्ध नहीं',
      sample: 'নমস্কার! [খুশি] স্বরবাণীতে আপনাকে স্বাগতম। [বিরতি 0.5] এখানে আপনি প্রতিটি লাইনের [আবেগী] আবেগ এবং সুর নিয়ন্ত্রণ করতে পারবেন।'
    },
    {
      code: 'ta-IN', native: 'தமிழ்', nameEn: 'Tamil', nameHi: 'तमिल',
      script: 'Tamil', region: 'major', fallback: 'ta-IN', quick: true,
      whereAvailable: 'Windows Edge (Pallavi, Valluvar), Android Chrome, iOS, Google Cloud TTS, Azure, ElevenLabs',
      whereMissing: 'बिना भाषा पैक वाले Linux सिस्टम पर उपलब्ध नहीं',
      sample: 'வணக்கம்! [மகிழ்ச்சி] ஸ்வர்வாணிக்கு உங்களை வரவேற்கிறோம். [இடை 0.5] இங்கே உங்கள் குரலின் உணர்ச்சியையும் வேகத்தையும் எளிதாக மாற்றலாம்.'
    },
    {
      code: 'te-IN', native: 'తెలుగు', nameEn: 'Telugu', nameHi: 'तेलुगु',
      script: 'Telugu', region: 'major', fallback: 'te-IN', quick: true,
      whereAvailable: 'Windows Edge (Shruti, Mohan), Android Chrome, Google Cloud TTS, Azure',
      whereMissing: 'पुराने Safari और कुछ डेस्कटॉप सिस्टम पर सीमित',
      sample: 'నమస్కారం! [సంతోషం] స్వరవాణికి స్వాగతం. [విరామం 0.5] ఇక్కడ మీ తెలుగు కథకు [భావోద్వేగం] అందమైన భావోద్వేగాన్ని జోడించవచ్చు.'
    },
    {
      code: 'gu-IN', native: 'ગુજરાતી', nameEn: 'Gujarati', nameHi: 'गुजराती',
      script: 'Gujarati', region: 'major', fallback: 'gu-IN', quick: true,
      whereAvailable: 'Windows Edge (Dhwani, Niranjan), Android Chrome, Google Cloud TTS, Azure',
      whereMissing: 'कुछ macOS/Linux ब्राउज़र में नेटिव पैक नहीं मिलता',
      sample: 'નમસ્તે! [ખુશ] સ્વરવાણીમાં આપનું સ્વાગત છે. [વિરામ 0.5] અહીં અવાજનો ઉતાર-ચઢાવ અને ભાવનાઓ સહેલાઈથી બદલી શકાય છે.'
    },
    {
      code: 'kn-IN', native: 'ಕನ್ನಡ', nameEn: 'Kannada', nameHi: 'कन्नड़',
      script: 'Kannada', region: 'south', fallback: 'kn-IN', quick: true,
      whereAvailable: 'Windows Edge (Sapna, Gagan), Android Chrome, Google Cloud TTS, Azure',
      whereMissing: 'डेस्कटॉप Firefox और पुराने डिवाइस पर सीमित',
      sample: 'ನಮಸ್ಕಾರ! ಸ್ವರವಾಣಿಗೆ ಸುಸ್ವಾಗತ. ಇಲ್ಲಿ ನೀವು ಧ್ವನಿಯ ಏರಿಳಿತವನ್ನು ನಿಯಂತ್ರಿಸಬಹುದು.'
    },
    {
      code: 'ml-IN', native: 'മലയാളം', nameEn: 'Malayalam', nameHi: 'मलयालम',
      script: 'Malayalam', region: 'south', fallback: 'ml-IN', quick: false,
      whereAvailable: 'Windows Edge (Sobhana, Midhun), Android Chrome, Google Cloud TTS, Azure',
      whereMissing: 'कुछ डेस्कटॉप ब्राउज़र में अलग पैक ज़रूरी',
      sample: 'നമസ്കാരം! സ്വരവാണിയിലേക്ക് സ്വാഗതം. ഇവിടെ നിങ്ങൾക്ക് മലയാളത്തിലും മറ്റ് ഇന്ത്യൻ ഭാഷകളിലും ശബ്ദം നിർമ്മിക്കാം.'
    },
    {
      code: 'pa-IN', native: 'ਪੰਜਾਬੀ', nameEn: 'Punjabi', nameHi: 'पंजाबी',
      script: 'Gurmukhi', region: 'north', fallback: 'hi-IN', quick: false,
      whereAvailable: 'Android Chrome (Google ਪੰਜਾਬੀ), Google Cloud TTS, Azure',
      whereMissing: 'Windows Edge और Safari में अक्सर अलग गुरुमुखी वॉइस नहीं मिलती (हिन्दी फ़ॉलबैक)',
      sample: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! ਸਵਰਵਾਣੀ ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ। ਇੱਥੇ ਪੰਜਾਬੀ ਟੈਕਸਟ ਨੂੰ ਸਾਫ਼ ਆਵਾਜ਼ ਵਿੱਚ ਬਦਲ ਸਕਦੇ ਹੋ।'
    },
    {
      code: 'or-IN', native: 'ଓଡ଼ିଆ', nameEn: 'Odia', nameHi: 'ओड़िया',
      script: 'Odia', region: 'east', fallback: 'hi-IN', quick: false,
      whereAvailable: 'Azure (कुछ वर्ज़न), AI4Bharat Indic-TTS / IndicF5',
      whereMissing: 'अधिकतर ब्राउज़र में नेटिव Web Speech वॉइस नहीं मिलती (फ़ॉलबैक / AI API ज़रूरी)',
      sample: 'ନମସ୍କାର! ସ୍ୱରବାଣୀକୁ ଆପଣଙ୍କୁ ସ୍ୱାଗତ। ଏଠାରେ ଓଡ଼ିଆ ଲେଖାକୁ ସ୍ପଷ୍ଟ କণ্ଠସ୍ୱରରେ ବଦଳାଇ ପାରିବେ।'
    },
    {
      code: 'ur-IN', native: 'اردو', nameEn: 'Urdu', nameHi: 'उर्दू',
      script: 'Arabic/Nastaliq', region: 'north', fallback: 'ur-PK', quick: false,
      whereAvailable: 'Windows Edge (Salman/Gul), Android Chrome, Google Cloud TTS, Azure',
      whereMissing: 'Safari/Linux में सीमित (ur-PK फ़ॉलबैक)',
      sample: 'السلام علیکم! [خوش] سوروآنی میں آپ کا خوش آمدید۔ یہاں اردو تحریر کو خوبصورت آواز میں سنیں۔'
    },
    {
      code: 'as-IN', native: 'অসমীয়া', nameEn: 'Assamese', nameHi: 'असमिया',
      script: 'Bengali-Assamese', region: 'east', fallback: 'bn-IN', quick: false,
      whereAvailable: 'Azure, AI4Bharat IndicF5 / Indic-TTS',
      whereMissing: 'ब्राउज़र Web Speech में नेटिव असमिया वॉइस नहीं मिलती (बंगाली फ़ॉलबैक)',
      sample: 'নমস্কাৰ! স্বৰবাণীলৈ আপোনাক স্বাগতম। অসমীয়া লিখনি স্পষ্ট কণ্ঠস্বৰলৈ সলনি কৰক।'
    },
    {
      code: 'sa-IN', native: 'संस्कृतम्', nameEn: 'Sanskrit', nameHi: 'संस्कृत',
      script: 'Devanagari', region: 'classical', fallback: 'hi-IN', quick: false,
      whereAvailable: 'AI4Bharat मॉडल व कस्टम न्यूरल TTS',
      whereMissing: 'सामान्य ब्राउज़र में अलग संस्कृत वॉइस नहीं (हिन्दी देवनागरी फ़ॉलबैक)',
      sample: 'नमः! स्वरवाण्यां भवतां स्वागतम्। अत्र भवन्तः संस्कृतेन पाठं मधुरेण स्वरेण श्रोतुं शक्नुवन्ति।'
    },
    {
      code: 'ne-IN', native: 'नेपाली', nameEn: 'Nepali', nameHi: 'नेपाली',
      script: 'Devanagari', region: 'east', fallback: 'hi-IN', quick: false,
      whereAvailable: 'Android Chrome, Windows Edge (Sagar, Hemkala), Azure',
      whereMissing: 'iOS/macOS और कुछ Linux सिस्टम में हिन्दी फ़ॉलबैक',
      sample: 'नमस्कार! स्वरवाणीमा तपाईंलाई स्वागत छ। नेपाली पाठलाई स्पष्ट आवाजमा सुन्न सक्नुहुन्छ।'
    },
    {
      code: 'kok-IN', native: 'कोंकणी', nameEn: 'Konkani', nameHi: 'कोंकणी',
      script: 'Devanagari', region: 'west', fallback: 'mr-IN', quick: false,
      whereAvailable: 'AI4Bharat Indic-TTS / कस्टम AI मॉडल',
      whereMissing: 'ब्राउज़र में नेटिव वॉइस उपलब्ध नहीं (मराठी फ़ॉलबैक)',
      sample: 'नमस्कार! स्वरवाणींत तुमचें येवकार आसा। कोंकणी मजकूर सोप्या आवाजान आयकूंक शकतात।'
    },
    {
      code: 'mai-IN', native: 'मैथिली', nameEn: 'Maithili', nameHi: 'मैथिली',
      script: 'Devanagari', region: 'east', fallback: 'hi-IN', quick: false,
      whereAvailable: 'AI4Bharat IndicF5 / ओपन-सोर्स भारतीय TTS',
      whereMissing: 'ब्राउज़र Web Speech में नेटिव मैथिली नहीं (हिन्दी फ़ॉलबैक)',
      sample: 'प्रणाम! स्वरवाणी में अहाँक स्वागत अछि। मैथिली बात केँ साफ आवाज में सुनू।'
    },
    {
      code: 'bho-IN', native: 'भोजपुरी', nameEn: 'Bhojpuri', nameHi: 'भोजपुरी',
      script: 'Devanagari', region: 'north', fallback: 'hi-IN', quick: false,
      whereAvailable: 'AI4Bharat IndicF5, कस्टम ElevenLabs / XTTS क्लोनिंग',
      whereMissing: 'ब्राउज़र में अलग भोजपुरी वॉइस नहीं (हिन्दी फ़ॉलबैक)',
      sample: 'प्रणाम! [खुश] स्वरवाणी में रउआ सब के स्वागत बा। इहाँ भोजपुरी में लिखल बात साफ़ आवाज में सुन सकेनी।'
    },
    {
      code: 'sd-IN', native: 'सिन्धी / سنڌي', nameEn: 'Sindhi', nameHi: 'सिंधी',
      script: 'Arabic/Devanagari', region: 'west', fallback: 'ur-PK', quick: false,
      whereAvailable: 'कस्टम AI TTS / कुछ Azure रीज़न',
      whereMissing: 'अधिकतर ब्राउज़र में नेटिव वॉइस उपलब्ध नहीं (उर्दू/हिन्दी फ़ॉलबैक)',
      sample: 'سلام! سورواڻي ۾ توهان جو ڀليڪار آهي. سنڌي متن کي صاف آواز ۾ ٻڌو.'
    },
    {
      code: 'doi-IN', native: 'डोगरी', nameEn: 'Dogri', nameHi: 'डोगरी',
      script: 'Devanagari', region: 'north', fallback: 'hi-IN', quick: false,
      whereAvailable: 'AI4Bharat IndicF5 / कस्टम क्लोनिंग',
      whereMissing: 'ब्राउज़र में नेटिव वॉइस उपलब्ध नहीं (हिन्दी फ़ॉलबैक)',
      sample: 'नमस्कार! स्वरवाणी च तुंदा स्वागत ऐ। डोगरी शब्द साफ़ अवाज़ च सुणो।'
    },
    {
      code: 'ks-IN', native: 'कॉशुर / کٲشُر', nameEn: 'Kashmiri', nameHi: 'कश्मीरी',
      script: 'Perso-Arabic/Devanagari', region: 'north', fallback: 'hi-IN', quick: false,
      whereAvailable: 'AI4Bharat रिसर्च मॉडल / कस्टम क्लोनिंग',
      whereMissing: 'कमर्शियल API और ब्राउज़र दोनों में बेहद सीमित',
      sample: 'आदाब! स्वरवाणी मंज़ तुहंज़ खैर मक़दम छु। कॉशुर लफ़्ज़ साफ़ आवाज़ मंज़ बोजिव।'
    },
    {
      code: 'mni-IN', native: 'মৈতৈলোন্', nameEn: 'Manipuri (Meitei)', nameHi: 'मणिपुरी',
      script: 'Bengali/Meitei Mayek', region: 'east', fallback: 'bn-IN', quick: false,
      whereAvailable: 'AI4Bharat Indic-TTS / IndicF5',
      whereMissing: 'ब्राउज़र व सामान्य API में नेटिव वॉइस उपलब्ध नहीं (बंगाली फ़ॉलबैक)',
      sample: 'খুরুমজরি! স্বরবাণীদা অদোমবু তরাম্না ওকচরি। মৈতৈলোন্দা ইবা ৱাহৈশিং তাবা ফংগনি।'
    },
    {
      code: 'brx-IN', native: 'बड़ो', nameEn: 'Bodo', nameHi: 'बोडो',
      script: 'Devanagari', region: 'east', fallback: 'hi-IN', quick: false,
      whereAvailable: 'AI4Bharat Indic-TTS / IndicF5',
      whereMissing: 'ब्राउज़र में नेटिव वॉइस उपलब्ध नहीं (हिन्दी फ़ॉलबैक)',
      sample: 'खुलुमबाय! स्वरवाणीयाव नोंथांनि बरायबाय। बड़ो रावजों लिरनाय फरायबिलायखौ रोखा गारांङाव खोनानो हागोन।'
    },
    {
      code: 'sat-IN', native: 'ᱥᱟᱱᱛᱟᱲᱤ', nameEn: 'Santali', nameHi: 'संताली',
      script: 'Ol Chiki', region: 'east', fallback: 'hi-IN', quick: false,
      whereAvailable: 'सीमित रिसर्च मॉडल (AI4Bharat IndicF5)',
      whereMissing: 'ब्राउज़र व कमर्शियल TTS में ओल चिकी लिपि पढ़ना मुश्किल है',
      sample: 'ᱡᱚᱦᱟᱨ! ᱥᱣᱚᱨᱵᱟᱬᱤ ᱨᱮ ᱟᱯᱮ ᱥᱟᱹᱜᱩᱱ ᱫᱟᱨᱟᱢ᱾ ᱥᱟᱱᱛᱟᱲᱤ ᱠᱟᱛᱷᱟ ᱥᱟᱯᱷᱟ ᱟᱲᱟᱝ ᱛᱮ ᱟᱸᱡᱚᱢ ᱜᱟᱱᱚᱜᱼᱟ।'
    }
  ];

  // 34 Named Human Voice Artists (17 Male + 17 Female)
  // Each artist has a unique (rate, pitch, pause) + real vocal style archetype (narration,
  // broadcast, friendly, news, documentary, podcast, radio, story, dramatic, commercial, calm, motivational)
  // and subtle humanization cadence so speech sounds natural rather than flat/robotic.
  // Honest tagging:
  // - mode: 'browser-tuned' => works at ₹0 today via pitch/rate/volume/pause + device voice
  // - mode: 'api-best'      => best distinct actor timbre with neural TTS server/API
  const CHARACTERS = [
    // 17 Male Voice Artists
    { id: 'ajay', name: 'अजय', nameEn: 'Ajay', category: 'पुरुष', age: 'युवा', style: 'friendly', genderHint: 'male', rate: 1.02, pitch: 0.96, volume: 1.0, pause: 0.28, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'rohit', name: 'रोहित', nameEn: 'Rohit', category: 'पुरुष', age: 'युवा', style: 'radio', genderHint: 'male', rate: 1.14, pitch: 1.08, volume: 1.0, pause: 0.22, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'vikram', name: 'विक्रम', nameEn: 'Vikram', category: 'पुरुष', age: 'वयस्क', style: 'narration', genderHint: 'male', rate: 0.84, pitch: 0.68, volume: 1.0, pause: 0.42, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'aarav', name: 'आरव', nameEn: 'Aarav', category: 'पुरुष', age: 'युवा', style: 'podcast', genderHint: 'male', rate: 0.98, pitch: 1.03, volume: 0.96, pause: 0.30, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'kabir', name: 'कबीर', nameEn: 'Kabir', category: 'पुरुष', age: 'वयस्क', style: 'story', genderHint: 'male', rate: 0.86, pitch: 0.78, volume: 0.95, pause: 0.44, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'arjun', name: 'अर्जुन', nameEn: 'Arjun', category: 'पुरुष', age: 'वयस्क', style: 'dramatic', genderHint: 'male', rate: 1.06, pitch: 0.74, volume: 1.0, pause: 0.30, mode: 'api-best', useFor: 'all', availability: '' },
    { id: 'rahul', name: 'राहुल', nameEn: 'Rahul', category: 'पुरुष', age: 'युवा', style: 'commercial', genderHint: 'male', rate: 1.18, pitch: 1.12, volume: 1.0, pause: 0.20, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'sanjay', name: 'संजय', nameEn: 'Sanjay', category: 'पुरुष', age: 'वयस्क', style: 'broadcast', genderHint: 'male', rate: 0.95, pitch: 0.82, volume: 1.0, pause: 0.32, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'amit', name: 'अमित', nameEn: 'Amit', category: 'पुरुष', age: 'वयस्क', style: 'news', genderHint: 'male', rate: 1.00, pitch: 0.90, volume: 0.98, pause: 0.30, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'deepak', name: 'दीपक', nameEn: 'Deepak', category: 'पुरुष', age: 'वयस्क', style: 'documentary', genderHint: 'male', rate: 0.90, pitch: 0.86, volume: 0.94, pause: 0.38, mode: 'api-best', useFor: 'all', availability: '' },
    { id: 'raghav', name: 'राघव', nameEn: 'Raghav', category: 'पुरुष', age: 'वरिष्ठ', style: 'narration', genderHint: 'male', rate: 0.75, pitch: 0.62, volume: 0.94, pause: 0.52, mode: 'api-best', useFor: 'all', availability: '' },
    { id: 'neeraj', name: 'नीरज', nameEn: 'Neeraj', category: 'पुरुष', age: 'किशोर', style: 'friendly', genderHint: 'male', rate: 1.16, pitch: 1.36, volume: 1.0, pause: 0.18, mode: 'api-best', useFor: 'all', availability: '' },
    { id: 'manoj', name: 'मनोज', nameEn: 'Manoj', category: 'पुरुष', age: 'वयस्क', style: 'broadcast', genderHint: 'male', rate: 0.99, pitch: 0.85, volume: 1.0, pause: 0.26, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'harish', name: 'हरीश', nameEn: 'Harish', category: 'पुरुष', age: 'वयस्क', style: 'news', genderHint: 'male', rate: 1.09, pitch: 0.89, volume: 1.0, pause: 0.23, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'devansh', name: 'देवांश', nameEn: 'Devansh', category: 'पुरुष', age: 'युवा', style: 'friendly', genderHint: 'male', rate: 1.04, pitch: 1.06, volume: 0.98, pause: 0.25, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'siddharth', name: 'सिद्धार्थ', nameEn: 'Siddharth', category: 'पुरुष', age: 'वयस्क', style: 'documentary', genderHint: 'male', rate: 0.82, pitch: 0.65, volume: 0.97, pause: 0.46, mode: 'api-best', useFor: 'all', availability: '' },
    { id: 'tarun', name: 'तरुण', nameEn: 'Tarun', category: 'पुरुष', age: 'युवा', style: 'podcast', genderHint: 'male', rate: 0.97, pitch: 0.93, volume: 0.96, pause: 0.29, mode: 'browser-tuned', useFor: 'all', availability: '' },

    // 17 Female Voice Artists
    { id: 'priya', name: 'प्रिया', nameEn: 'Priya', category: 'महिला', age: 'युवा', style: 'friendly', genderHint: 'female', rate: 1.00, pitch: 1.14, volume: 0.98, pause: 0.30, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'kavya', name: 'काव्या', nameEn: 'Kavya', category: 'महिला', age: 'युवा', style: 'story', genderHint: 'female', rate: 0.90, pitch: 1.22, volume: 0.92, pause: 0.38, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'meera', name: 'मीरा', nameEn: 'Meera', category: 'महिला', age: 'वयस्क', style: 'narration', genderHint: 'female', rate: 0.98, pitch: 1.04, volume: 0.98, pause: 0.32, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'anjali', name: 'अंजलि', nameEn: 'Anjali', category: 'महिला', age: 'युवा', style: 'radio', genderHint: 'female', rate: 1.16, pitch: 1.28, volume: 1.0, pause: 0.20, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'neha', name: 'नेहा', nameEn: 'Neha', category: 'महिला', age: 'वयस्क', style: 'broadcast', genderHint: 'female', rate: 1.08, pitch: 1.00, volume: 1.0, pause: 0.24, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'diya', name: 'दिया', nameEn: 'Diya', category: 'महिला', age: 'युवा', style: 'commercial', genderHint: 'female', rate: 0.96, pitch: 1.32, volume: 0.94, pause: 0.30, mode: 'api-best', useFor: 'all', availability: '' },
    { id: 'radha', name: 'राधा', nameEn: 'Radha', category: 'महिला', age: 'वयस्क', style: 'calm', genderHint: 'female', rate: 0.80, pitch: 0.96, volume: 0.92, pause: 0.46, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'sonal', name: 'सोनल', nameEn: 'Sonal', category: 'महिला', age: 'वयस्क', style: 'motivational', genderHint: 'female', rate: 1.04, pitch: 0.88, volume: 1.0, pause: 0.28, mode: 'api-best', useFor: 'all', availability: '' },
    { id: 'nisha', name: 'निशा', nameEn: 'Nisha', category: 'महिला', age: 'वयस्क', style: 'dramatic', genderHint: 'female', rate: 0.84, pitch: 0.80, volume: 0.86, pause: 0.44, mode: 'api-best', useFor: 'all', availability: '' },
    { id: 'pooja', name: 'पूजा', nameEn: 'Pooja', category: 'महिला', age: 'युवा', style: 'news', genderHint: 'female', rate: 1.12, pitch: 1.18, volume: 1.0, pause: 0.22, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'savita', name: 'सविता', nameEn: 'Savita', category: 'महिला', age: 'वरिष्ठ', style: 'story', genderHint: 'female', rate: 0.76, pitch: 0.76, volume: 0.92, pause: 0.52, mode: 'api-best', useFor: 'all', availability: '' },
    { id: 'riya', name: 'रिया', nameEn: 'Riya', category: 'महिला', age: 'किशोर', style: 'friendly', genderHint: 'female', rate: 1.18, pitch: 1.48, volume: 1.0, pause: 0.18, mode: 'api-best', useFor: 'all', availability: '' },
    { id: 'sunita', name: 'सुनीता', nameEn: 'Sunita', category: 'महिला', age: 'वयस्क', style: 'broadcast', genderHint: 'female', rate: 1.01, pitch: 1.09, volume: 1.0, pause: 0.25, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'kiran', name: 'किरण', nameEn: 'Kiran', category: 'महिला', age: 'वयस्क', style: 'news', genderHint: 'female', rate: 1.11, pitch: 1.03, volume: 1.0, pause: 0.22, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'tanya', name: 'तान्या', nameEn: 'Tanya', category: 'महिला', age: 'युवा', style: 'friendly', genderHint: 'female', rate: 1.05, pitch: 1.25, volume: 0.97, pause: 0.24, mode: 'browser-tuned', useFor: 'all', availability: '' },
    { id: 'aarti', name: 'आरती', nameEn: 'Aarti', category: 'महिला', age: 'वयस्क', style: 'narration', genderHint: 'female', rate: 0.88, pitch: 1.11, volume: 0.95, pause: 0.40, mode: 'api-best', useFor: 'all', availability: '' },
    { id: 'bhavna', name: 'भावना', nameEn: 'Bhavna', category: 'महिला', age: 'युवा', style: 'podcast', genderHint: 'female', rate: 0.94, pitch: 1.16, volume: 0.95, pause: 0.31, mode: 'browser-tuned', useFor: 'all', availability: '' }
  ];

  // 16 Universal Emotion & Character Performance Styles
  // Applied on top of ANY selected voice artist (e.g. Ajay can perform Happy, Sad, Angry, Villain, Narration, Whisper!)
  const EMOTIONS = [
    { tag: '[खुश]', apiTag: '[happily]', label: 'खुश', rateMult: 1.08, pitchDelta: 0.14, volMult: 1.0, pauseAfter: 180, ssmlRate: '+8%', ssmlPitch: '+10%' },
    { tag: '[हँसी]', apiTag: '[laughs]', label: 'हँसी', rateMult: 1.15, pitchDelta: 0.22, volMult: 1.0, pauseAfter: 250, ssmlRate: '+14%', ssmlPitch: '+16%' },
    { tag: '[दुख]', apiTag: '[sadly]', label: 'दुख', rateMult: 0.82, pitchDelta: -0.10, volMult: 0.84, pauseAfter: 480, ssmlRate: '-16%', ssmlPitch: '-10%' },
    { tag: '[रोना]', apiTag: '[cries]', label: 'रोना', rateMult: 0.74, pitchDelta: -0.15, volMult: 0.78, pauseAfter: 650, ssmlRate: '-22%', ssmlPitch: '-12%' },
    { tag: '[गुस्सा]', apiTag: '[angrily]', label: 'गुस्सा', rateMult: 1.18, pitchDelta: 0.16, volMult: 1.0, pauseAfter: 220, ssmlRate: '+18%', ssmlPitch: '+14%' },
    { tag: '[इमोशनल]', apiTag: '[emotionally]', label: 'इमोशनल', rateMult: 0.80, pitchDelta: -0.06, volMult: 0.88, pauseAfter: 550, ssmlRate: '-18%', ssmlPitch: '-5%' },
    { tag: '[नरेशन]', apiTag: '[narrates]', label: 'नरेशन', rateMult: 0.90, pitchDelta: -0.04, volMult: 0.96, pauseAfter: 420, ssmlRate: '-10%', ssmlPitch: '-4%' },
    { tag: '[विलेन]', apiTag: '[menacingly]', label: 'विलेन', rateMult: 0.78, pitchDelta: -0.28, volMult: 0.98, pauseAfter: 560, ssmlRate: '-20%', ssmlPitch: '-24%' },
    { tag: '[आवाज़ ऊपर]', apiTag: '[loudly]', label: 'ऊपर ↑', rateMult: 1.04, pitchDelta: 0.20, volMult: 1.0, pauseAfter: 180, ssmlRate: '+4%', ssmlPitch: '+18%' },
    { tag: '[आवाज़ नीचे]', apiTag: '[softly]', label: 'नीचे ↓', rateMult: 0.88, pitchDelta: -0.18, volMult: 0.80, pauseAfter: 300, ssmlRate: '-12%', ssmlPitch: '-15%' },
    { tag: '[फुसफुसाना]', apiTag: '[whispers]', label: 'फुसफुसाना', rateMult: 0.84, pitchDelta: -0.08, volMult: 0.45, pauseAfter: 380, ssmlRate: '-15%', ssmlPitch: '-6%' },
    { tag: '[आश्चर्य]', apiTag: '[surprised]', label: 'आश्चर्य', rateMult: 1.06, pitchDelta: 0.26, volMult: 1.0, pauseAfter: 300, ssmlRate: '+6%', ssmlPitch: '+20%' },
    { tag: '[डर]', apiTag: '[scared]', label: 'डर', rateMult: 1.12, pitchDelta: 0.12, volMult: 0.82, pauseAfter: 420, ssmlRate: '+12%', ssmlPitch: '+10%' },
    { tag: '[धीमे]', apiTag: '[slowly]', label: 'धीमे', rateMult: 0.74, pitchDelta: -0.02, volMult: 0.92, pauseAfter: 420, ssmlRate: '-24%', ssmlPitch: '-2%' },
    { tag: '[विराम 0.5s]', apiTag: '', label: 'विराम 0.5', pauseOnly: 500 },
    { tag: '[विराम 1s]', apiTag: '', label: 'विराम 1', pauseOnly: 1000 }
  ];

  // Real-world problems & honest solutions
  const PROBLEMS = [
    {
      severity: 'high',
      title: '1. हर भाषा में 34 "अलग असली इंसान जैसी" आवाज़ें ₹0 में नहीं मिलतीं',
      why: 'आपका ब्राउज़र (Web Speech API) हर भाषा में आमतौर पर केवल 1 से 3 डिफ़ॉल्ट सिस्टम आवाज़ें देता है। स्वरवाणी में दिए गए 34 कलाकार ₹0 मोड में पिच, गति, वॉल्यूम, शैली और प्राकृतिक विराम बदलकर अलग-अलग अंदाज़ देते हैं, लेकिन वे उसी सिस्टम आवाज़ की ट्यूनिंग होते हैं।',
      solution: 'बिल्कुल अलग 34 असली इंसानी आवाज़ें पाने के लिए "ऑडियो / फ़ॉर्मेट" से ElevenLabs, OpenAI TTS, Google Cloud TTS या Azure जोड़ें, अथवा अपने GPU सर्वर पर ओपन-सोर्स AI4Bharat IndicF5 / XTTS-v2 चलाएँ।'
    },
    {
      severity: 'high',
      title: '2. कुछ भारतीय भाषाओं (संताली, बोडो, डोगरी, भोजपुरी, मैथिली, कोंकणी) की नेटिव आवाज़ न मिलना',
      why: 'Windows/Android/macOS में हिंदी, इंग्लिश, मराठी, बंगाली, तमिल, तेलुगु, गुजराती, कन्नड़ और मलयालम ज़्यादातर मिल जाती हैं। लेकिन ओड़िया, असमिया, कोंकणी, बोडो, संताली, मैथिली, भोजपुरी और डोगरी के लिए डिफ़ॉल्ट ब्राउज़र वॉइस पैक नहीं होते।',
      solution: 'स्वरवाणी इन्हें अपने आप नज़दीकी लिपि (जैसे हिन्दी या बंगाली) पर फ़ॉलबैक करता है और साफ़ चेतावनी दिखाता है। 100% सटीक उच्चारण के लिए AI4Bharat Indic-TTS / IndicF5 जैसे भारतीय मॉडल इस्तेमाल करें।'
    },
    {
      severity: 'high',
      title: '3. असली हँसी, रोना, सिसकी और ठहाका सिर्फ़ पिच/गति से नहीं आता',
      why: 'सामान्य Text-to-Speech इंजन सांस, सिसकी, चीख या असली हँसी की ध्वनि उत्पन्न नहीं कर सकते। ब्राउज़र मोड में [हँसी], [रोना], [गुस्सा] टैग गति, पिच, वॉल्यूम और ठहराव बदलकर भाव का अनुभव देते हैं।',
      solution: 'असली रोने, हँसने, गुस्से और फुसफुसाने के लिए "SSML / AI प्रॉम्प्ट कॉपी करें" बटन से टेक्स्ट एक्सपोर्ट कर ElevenLabs v3 / एक्सप्रेसिव न्यूरल TTS API में चलाएँ।'
    },
    {
      severity: 'medium',
      title: '4. Chrome में 15 सेकंड से ज़्यादा लंबा ऑडियो अपने आप बंद हो जाना',
      why: 'Google Chrome का Web Speech API लंबी पैराग्राफ स्क्रिप्ट को लगभग 14–15 सेकंड बाद चुपचाप रोक देता है — यह Chrome का पुराना ज्ञात बग है।',
      solution: 'स्वरवाणी आपकी स्क्रिप्ट को अपने आप छोटे-छोटे वाक्यों और इमोशन हिस्सों में तोड़कर एक-एक करके चलाता है, इसलिए लंबी कहानी भी नहीं कटती।'
    },
    {
      severity: 'medium',
      title: '5. ₹0 ब्राउज़र वॉइस से सीधा .MP3 डाउनलोड न होना',
      why: 'ब्राउज़र सुरक्षा नियमों के कारण speechSynthesis की आवाज़ को सीधे MP3 Blob फ़ाइल में एक्सपोर्ट नहीं किया जा सकता।',
      solution: 'स्वरवाणी में 2 हल दिए हैं: (क) ₹0 टैब ऑडियो रिकॉर्डर (Chrome/Edge में .WebM ऑडियो सेव), (ख) अपनी ElevenLabs / OpenAI API Key जोड़कर सीधा .MP3 डाउनलोड।'
    },
    {
      severity: 'medium',
      title: '6. खुद की वॉइस क्लोनिंग में क्या दिक्कतें आती हैं?',
      why: 'असली न्यूरल वॉइस क्लोनिंग सिर्फ़ ब्राउज़र की JavaScript से नहीं हो सकती — उसे भारी AI मॉडल (GPU) चाहिए। इसके अलावा बैकग्राउंड शोर, इको या बहुत छोटी रिकॉर्डिंग होने पर क्लोन की आवाज़ रोबोट जैसी निकलती है।',
      solution: 'शांत कमरे में 20–30 सेकंड साफ़ रिकॉर्ड करें (बैकग्राउंड म्यूज़िक न हो)। स्वरवाणी असली सैंपल रिकॉर्ड कर IndexedDB में रखता है और ElevenLabs Key देने पर असली क्लोन बनाता है, या Google Colab पर XTTS-v2/OpenVoice चलाने की गाइड देता है।'
    },
    {
      severity: 'medium',
      title: '7. Hinglish (रोमन हिंदी) और संख्याओं का गलत उच्चारण',
      why: 'अगर आप हिंदी आवाज़ चुनकर अंग्रेज़ी अक्षरों में "mera naam rahul hai" लिखें, तो बहुत से TTS मॉडल उच्चारण बिगाड़ देते हैं। तारीख़, प्रतिशत और संक्षिप्त शब्दों में भी यही होता है।',
      solution: 'हमेशा मूल लिपि (देवनागरी/मराठी/বাংলা/தமிழ்) में लिखें। "₹500" की जगह "पाँच सौ रुपये" और "Dr." की जगह "डॉक्टर" लिखने से आवाज़ काफी बेहतर हो जाती है।'
    },
    {
      severity: 'medium',
      title: '8. मोबाइल Safari / iOS पर ऑटो-प्ले या खाली आवाज़ सूची',
      why: 'iPhone/iPad और कुछ Android ब्राउज़र पहली क्लिक से पहले ऑडियो चलाने नहीं देते और आवाज़ों की सूची 1–2 सेकंड देर से लोड होती है।',
      solution: 'हमेशा यूज़र के "आवाज़ चलाएँ" दबाने के बाद ऑडियो शुरू होता है, और "रीफ़्रेश" बटन से आवाज़ सूची दोबारा लोड की जा सकती है।'
    },
    {
      severity: 'high',
      title: '9. API Key सुरक्षा और बढ़ता बिल',
      why: 'अगर आप भविष्य में इस वेबसाइट को पब्लिक कर दें और अपनी पेड API key सीधे फ्रंटएंड JavaScript में लिख दें, तो कोई भी आपकी Key चुराकर लाखों का बिल बना सकता है।',
      solution: 'अभी Key सिर्फ़ आपके अपने ब्राउज़र (localStorage) में रहती है। पब्लिक लॉन्च पर हमेशा सर्वर/Firebase Cloud Functions/Vercel API रूट के पीछे Key छुपाएँ और रेट-लिमिट लगाएँ।'
    },
    {
      severity: 'high',
      title: '10. वॉइस क्लोनिंग की अनुमति (Consent) और कानून',
      why: 'बिना किसी व्यक्ति की लिखित अनुमति के उसकी आवाज़ क्लोन करना गैर-कानूनी और अनैतिक हो सकता है (डीपफ़ेक धोखाधड़ी जोखिम)।',
      solution: 'सिर्फ़ अपनी खुद की आवाज़ या ऐसे कलाकार की आवाज़ क्लोन करें जिसकी स्पष्ट अनुमति आपके पास हो। स्वरवाणी के क्लोनिंग टैब में सहमति चेक़बॉक्स अनिवार्य है।'
    },
    {
      severity: 'medium',
      title: '11. 4 या ज़्यादा किरदारों की अलग-अलग आवाज़ें (₹0 बनाम AI API)',
      why: 'स्वरवाणी में स्क्रिप्ट की लंबाई या किरदारों की संख्या पर कोई सीमा नहीं है — आप 4, 10 या 50 किरदार लिख सकते हैं। ₹0 ब्राउज़र मोड में सभी किरदारों को अलग-अलग पिच, गति, वॉल्यूम, विराम और उपलब्ध डिवाइस आवाज़ें मिलती हैं। लेकिन यदि ब्राउज़र में सिर्फ़ 1 ही हिंदी आवाज़ हो, तो वे सब एक ही मुख्य आवाज़ के अलग टोन लगते हैं।',
      solution: 'असली 4+ बिल्कुल अलग इंसानी आवाज़ों के लिए कास्टिंग बोर्ड में हर किरदार के कार्ड पर अलग ElevenLabs Voice ID डालें, या Windows Edge (जिसमें हिंदी/मराठी की कई आवाज़ें हैं) में चलाएँ।'
    }
  ];

  // Rich natural guided scripts for voice cloning (captures happy, calm, serious, question & pause range!)
  const CLONE_SCRIPT_SETS = {
    'hi-IN': [
      'नमस्ते! आज मैं आपको अपनी असली और स्वाभाविक आवाज़ का पूरा तीस सेकंड का नमूना दे रहा हूँ। सुबह की ठंडी हवा, चमकती धूप और पक्षियों की चहचहाहट मन को कितना सुकून देती है! क्या आप कभी शांत नदी किनारे बैठकर बहते पानी की आवाज़ सुनते हैं? कई बार ज़िंदगी की छोटी-छोटी बातें दिल को गहराई से छू जाती हैं… और फिर एक नई उम्मीद, आत्मविश्वास और मुस्कुराहट के साथ हम आगे बढ़ते हैं। अब आराम से, साफ़ उच्चारण में हर शब्द समाप्त कीजिए।',
      'एक सुनहरी शाम की बात है जब पूरे गाँव में शांत और पीली रोशनी फैली हुई थी। अचानक सबको शानदार खुशखबरी मिली — हमारी वर्षों की मेहनत आखिरकार सफल हो गई! लोग ख़ुशी से झूम उठे। लेकिन रुकिए… असली परीक्षा तो अभी शुरू हुई थी! मैंने गंभीर स्वर में खुद से कहा, चाहे रास्ता कितना भी कठिन या लंबा क्यों न हो, मैं कभी हार नहीं मानूँगा। क्या आप इस नए सफ़र के लिए पूरी तरह तैयार हैं?',
      'स्वागत है आपका! आज मैं आपके साथ बचपन की एक प्यारी और यादगार कहानी बाँटना चाहता हूँ। वो दिन कितने सरल और ऊर्जा से भरे होते थे, जब हर सुबह दोस्तों की हँसी, हल्की बारिश की फुहार और दादी की कहानियों से शुरू होती थी। धीरे-धीरे समय आगे बढ़ता गया… कुछ पुरानी यादें आज भी भावुक कर देती हैं, तो कुछ हौसला बढ़ाती हैं। साफ़, स्थिर और मधुर लय में बोलने से आपकी आवाज़ का क्लोन बेहद असरदार बनता है।'
    ],
    'mr-IN': [
      'नमस्कार! आज मी तुम्हाला माझ्या स्वतःच्या नैसर्गिक आणि स्पष्ट आवाजाचा पूर्ण तीस सेकंदांचा नमुना देत आहे. सकाळची थंडगार हवा, कोवळे ऊन आणि पक्ष्यांचा गोड किलबिलाट मनाला किती प्रसन्न करतो! तुम्ही कधी शांत नदीकाठी बसून वाहत्या पाण्याचा आवाज ऐकला आहे का? काही आठवणी आपल्या मनाला हळूच स्पर्श करून जातात… आणि मग नव्या आशेने, आत्मविश्वासाने व स्मितहास्याने आपण पुन्हा पुढे चालतो. आता प्रत्येक शब्द स्पष्ट आणि शांत लयीत पूर्ण करा.',
      'एका शांत संध्याकाळी संपूर्ण गावात मंद आणि सोनेरी प्रकाश पसरला होता. इतक्यात एक आनंदाची बातमी आली — आपली अनेक वर्षांची मेहनत अखेर यशस्वी झाली! सगळ्यांच्या चेहऱ्यावर हसू उमटले. पण थांबा… खरी परीक्षा अजून बाकी होती! मी ठाम आणि गंभीर आवाजात स्वतःला सांगितले, काहीही झाले आणि रस्ता कितीही कठीण असला तरी मी हार मानणार नाही. तुम्ही या नव्या प्रवासासाठी पूर्ण तयार आहात का?',
      'मनापासून स्वागत आहे! आज मी तुम्हाला बालपणीची एक सुंदर आणि भावुक कथा सांगणार आहे. ते दिवस किती आनंदी व उत्साही असायचे, जेव्हा प्रत्येक सकाळ मित्रांचे हसणे, पहिल्या पावसाचा गंध आणि आजीच्या गोष्टींनी सुरू व्हायची. काळ पुढे सरकत जातो… काही क्षण आपल्याला हळवे करतात, तर काही क्षण जगण्याची नवी उमेद देतात. स्पष्ट उच्चारात आणि नैसर्गिक लयीत वाचल्यामुळे तुमचा आवाज क्लोन खूपच दमदार तयार होतो.'
    ],
    'en-IN': [
      'Hello! This is a clear, natural thirty-second recording of my own speaking voice. Early morning sunlight, cool fresh air, and quiet streets bring remarkable calm to the mind! Have you ever paused beside a peaceful river just to listen to the flowing water? Sometimes small everyday moments touch the heart deeply… and then, with renewed hope, steady confidence, and a warm smile, we step boldly forward into a brighter day. Thank you for listening.',
      'One golden evening, surprising news echoed right across our quiet neighbourhood — after months of patient effort, our biggest dream had finally come true! Everyone laughed and celebrated together. Wait a second… the real challenge was only just beginning! Speaking with calm, firm determination, I promised myself I would never lose focus, no matter how steep or unexpected the path became. Are you truly ready to take this exciting next step with me?',
      'Welcome! Today I am sharing a short reflection in my everyday natural tone. Notice how easily a human voice shifts from bright joy to thoughtful silence, from crisp questions to reassuring warmth. When you speak clearly at a comfortable pace — with genuine feeling and steady distance from the microphone — neural cloning captures the unique texture, rhythm, and personality that make your voice unmistakably yours.'
    ],
    'ur-IN': [
      'السلام علیکم! آج میں آپ کو اپنی قدرتی اور صاف آواز کا مکمل تیس سیکنڈ کا نمونہ دے رہا ہوں۔ صبح کی ٹھنڈی ہوا، چمکتی دھوپ اور پرندوں کی چہچہاہٹ دل کو کتنا سکون دیتی ہے! کیا آپ کبھی خاموش دریا کے کنارے بیٹھ کر بہتے پانی کی آواز سنتے ہیں؟ کئی بار زندگی کی چھوٹی چھوٹی باتیں دل کو چھو جاتی ہیں… اور پھر ایک نئی امید، اعتماد اور مسکراہٹ کے ساتھ ہم آگے بڑھتے ہیں۔ اب ہر لفظ صاف لہجے میں مکمل کیجیے۔',
      'ایک سنہری شام کی بات ہے جب پورے شہر میں پرسکون روشنی پھیلی ہوئی تھی۔ اچانک ایک شاندار خوشخبری ملی — ہماری برسوں کی محنت بالآخر رنگ لے آئی! ہر چہرہ خوشی سے کھل اٹھا۔ لیکن رکیے… اصل امتحان تو ابھی باقی تھا! میں نے سنجیدہ اور مضبوط لہجے میں خود سے کہا، چاہے راستہ کتنا ہی مشکل کیوں نہ ہو، میں کبھی ہار نہیں مانوں گا۔ کیا آپ میرے ساتھ اس نئے سفر کے لیے تیار ہیں؟',
      'خوش آمدید! آج میں آپ کو بچپن کی ایک خوبصورت اور یادگار کہانی سنانا چاہتا ہوں۔ وہ دن کتنے سادہ اور جوش سے بھرے تھے جب ہر صبح دوستوں کی ہنسی، ہلکی بارش اور دادی کی باتوں سے شروع ہوتی تھی۔ وقت گزرتا گیا… کچھ یادیں جذباتی کر دیتی ہیں، تو کچھ آج بھی حوصلہ بخشتی ہیں۔ پرسکون رفتار اور صاف تلفظ میں پڑھنے سے آپ کی آواز کا کلون بہت حقیقی اور جاندار بنتا ہے۔'
    ],
    'bn-IN': [
      'নমস্কার! আজ আমি আপনাকে আমার নিজের স্বাভাবিক এবং পরিষ্কার কণ্ঠস্বরের একটি সম্পূর্ণ ত্রিশ সেকেন্ডের নমুনা শোনাচ্ছি। সকালের ঠান্ডা বাতাস, নরম রোদ আর পাখির ডাক মনকে কত শান্তি দেয়! আপনি কি কখনো নিরিবিলি নদীর ধারে বসে বয়ে চলা জলের শব্দ শুনেছেন? জীবনের ছোট ছোট মুহূর্ত অনেক সময় গভীরভাবে হৃদয় ছুঁয়ে যায়… তারপর নতুন আশা, আত্মবিশ্বাস আর মিষ্টি হাসি নিয়ে আমরা আবার সামনে এগিয়ে যাই। প্রতিটি শব্দ শান্ত ও স্পষ্টভাবে উচ্চারণ করুন।'
    ],
    'ta-IN': [
      'வணக்கம்! இன்று எனது இயல்பான மற்றும் தெளிவான குரலின் முழுமையான முப்பது வினாடி மாதிரியைப் பதிவு செய்கிறேன். காலை நேரக் குளிர்ந்த காற்று, இளவெயில் மற்றும் பறவைகளின் இனிமையான ஒலி மனதுக்கு எவ்வளவு அமைதி தருகிறது! அமைதியான ஆற்றங்கரையில் அமர்ந்து ஓடும் நீரின் ஓசையை நீங்கள் கேட்டிருக்கிறீர்களா? சில சிறிய தருணங்கள் இதயத்தை ஆழமாகத் தொடுகின்றன… பின்னர் புதிய நம்பிக்கை, உறுதி மற்றும் புன்னகையுடன் நாம் முன்னேறுகிறோம். ஒவ்வொரு சொல்லையும் தெளிவாகப் பேசுங்கள்.'
    ],
    'te-IN': [
      'నమస్కారం! ఈరోజు నా సహజమైన మరియు స్పష్టమైన గొంతుతో ముప్పై సెకన్ల పూర్తి నమూనాను రికార్డ్ చేస్తున్నాను. ఉదయాన్నే వీచే చల్లని గాలి, లేత ఎండ మరియు పక్షుల కిలకిలారావాలు మనసుకు ఎంత ప్రశాంతతను ఇస్తాయి! మీరు ఎప్పుడైనా నిశ్శబ్దమైన నదీ తీరాన కూర్చుని ప్రవహించే నీటి శబ్దాన్ని విన్నారా? జీవితంలోని చిన్న చిన్న క్షణాలు హృదయాన్ని లోతుగా తాకుతాయి… ఆపై కొత్త ఆశ, ధైర్యం మరియు చిరునవ్వుతో మనం ముందుకు సాగుతాము. ప్రతి పదాన్ని స్పష్టంగా చదవండి.'
    ],
    'gu-IN': [
      'નમસ્તે! આજે હું તમને મારા પોતાના કુદરતી અને સ્પષ્ટ અવાજનો પૂરો ત્રીસ સેકંડનો નમૂનો આપી રહ્યો છું. સવારની ઠંડી હવા, મીઠો તડકો અને પંખીઓનો કલરવ મનને કેટલી શાંતિ આપે છે! શું તમે ક્યારેય શાંત નદીના કિનારે બેસીને વહેતા પાણીનો અવાજ સાંભળ્યો છે? જીવનની નાની-નાની વાતો દિલને ઊંડાણથી સ્પર્શી જાય છે… અને પછી નવી આશા, આત્મવિશ્વાસ અને સ્મિત સાથે આપણે આગળ વધીએ છીએ. હવે દરેક શબ્દ સ્પષ્ટ રીતે પૂરો કરો.'
    ],
    'kn-IN': [
      'ನಮಸ್ಕಾರ! ಇಂದು ನನ್ನ ಸಹಜವಾದ ಮತ್ತು ಸ್ಪಷ್ಟವಾದ ಧ್ವನಿಯ ಪೂರ್ಣ ಮೂವತ್ತು ಸೆಕೆಂಡುಗಳ ಮಾದರಿಯನ್ನು ದಾಖಲಿಸುತ್ತಿದ್ದೇನೆ. ಬೆಳಗಿನ ತಂಪಾದ ಗಾಳಿ, ಎಳೆ ಬಿಸಿಲು ಮತ್ತು ಹಕ್ಕಿಗಳ ಚಿಲಿಪಿಲಿ ಮನಸ್ಸಿಗೆ ಎಷ್ಟು ನೆಮ್ಮದಿ ನೀಡುತ್ತದೆ! ನೀವು ಎಂದಾದರೂ ಶಾಂತ ನದಿಯ ತೀರದಲ್ಲಿ ಕುಳಿತು ಹರಿಯುವ ನೀರಿನ ಸದ್ದು ಕೇಳಿದ್ದೀರಾ? ಜೀವನದ ಸಣ್ಣ ಕ್ಷಣಗಳು ಹೃದಯವನ್ನು ಆಳವಾಗಿ ಸ್ಪರ್ಶಿಸುತ್ತವೆ… ನಂತರ ಹೊಸ ಭರವಸೆ, ಆತ್ಮವಿಶ್ವಾಸ ಮತ್ತು ನಗುವಿನೊಂದಿಗೆ ನಾವು ಮುಂದೆ ಸಾಗುತ್ತೇವೆ. ಪ್ರತಿಯೊಂದು ಪದವನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಉಚ್ಚರಿಸಿ.'
    ],
    'ml-IN': [
      'നമസ്കാരം! ഇന്ന് എന്റെ സ്വന്തം സ്വാഭാവികവും വ്യക്തവുമായ ശബ്ദത്തിന്റെ മുപ്പത് സെക്കൻഡ് സാമ്പിളാണ് ഞാൻ റെക്കോർഡ് ചെയ്യുന്നത്. പ്രഭാതത്തിലെ തണുത്ത കാറ്റും ഇളം വെയിലും പക്ഷികളുടെ പാട്ടും മനസ്സിന് എത്ര വലിയ സമാധാനമാണ് നൽകുന്നത്! ശാന്തമായ നദിക്കരയിൽ ഇരുന്ന് ഒഴുകുന്ന വെള്ളത്തിന്റെ ശബ്ദം നിങ്ങൾ കേട്ടിട്ടുണ്ടോ? ചെറിയ നിമിഷങ്ങൾ പോലും ഹൃദയത്തെ ആഴത്തിൽ സ്പർശിക്കാറുണ്ട്… പിന്നെ പുതിയ പ്രതീക്ഷയോടും ആത്മവിശ്വാസത്തോടും പുഞ്ചിരിയോടും കൂടി നമ്മൾ മുന്നോട്ട് പോകുന്നു.'
    ],
    'pa-IN': [
      'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! ਅੱਜ ਮੈਂ ਤੁਹਾਨੂੰ ਆਪਣੀ ਅਸਲੀ ਅਤੇ ਸਾਫ਼ ਆਵਾਜ਼ ਦਾ ਪੂਰਾ ਤੀਹ ਸਕਿੰਟ ਦਾ ਨਮੂਨਾ ਦੇ ਰਿਹਾ ਹਾਂ। ਸਵੇਰ ਦੀ ਠੰਢੀ ਹਵਾ, ਨਰਮ ਧੁੱਪ ਅਤੇ ਪੰਛੀਆਂ ਦੀ ਚਹਿਚਹਾਹਟ ਮਨ ਨੂੰ ਕਿੰਨਾ ਸਕੂਨ ਦਿੰਦੀ ਹੈ! ਕੀ ਤੁਸੀਂ ਕਦੇ ਸ਼ਾਂਤ ਨਦੀ ਦੇ ਕੰਢੇ ਬੈਠ ਕੇ ਵਹਿੰਦੇ ਪਾਣੀ ਦੀ ਆਵਾਜ਼ ਸੁਣੀ ਹੈ? ਕਈ ਵਾਰ ਜ਼ਿੰਦਗੀ ਦੀਆਂ ਛੋਟੀਆਂ-ਛੋਟੀਆਂ ਗੱਲਾਂ ਦਿਲ ਨੂੰ ਛੂਹ ਜਾਂਦੀਆਂ ਹਨ… ਅਤੇ ਫਿਰ ਨਵੀਂ ਉਮੀਦ, ਹੌਸਲੇ ਤੇ ਮੁਸਕਰਾਹਟ ਨਾਲ ਅਸੀਂ ਅੱਗੇ ਵਧਦੇ ਹਾਂ।'
    ],
    'or-IN': [
      'ନମସ୍କାର! ଆଜି ମୁଁ ମୋର ନିଜସ୍ୱ ସ୍ୱାଭାବିକ ଓ ସ୍ପଷ୍ଟ କଣ୍ଠସ୍ୱରର ସମ୍ପୂର୍ଣ୍ଣ ତିରିଶ ସେକେଣ୍ଡର ନମୁନା ଦେଉଛି। ସକାଳର ଥଣ୍ଡା ପବନ, କୋମଳ ଖରା ଏବଂ ପକ୍ଷୀମାନଙ୍କର କିଚିରିମିଚିରି ମନକୁ କେତେ ଶାନ୍ତି ଦିଏ! ଆପଣ କେବେ ଶାନ୍ତ ନଦୀ କୂଳରେ ବସି ବହିଯାଉଥିବା ପାଣିର ଶବ୍ଦ ଶୁଣିଛନ୍ତି କି? ଜୀବନର ଛୋଟ ଛୋଟ ମୁହୂର୍ତ୍ତ ହୃଦୟକୁ ଗଭୀର ଭାବରେ ସ୍ପର୍ଶ କରେ… ଆଉ ତା’ପରେ ନୂଆ ଆଶା, ଆତ୍ମବିଶ୍ୱାସ ଓ ହସ ସହିତ ଆମେ ଆଗକୁ ବଢ଼ୁ।'
    ],
    'as-IN': [
      'নমস্কাৰ! আজি মই আপোনাক মোৰ নিজৰ স্বাভাৱিক আৰু স্পষ্ট কণ্ঠস্বৰৰ সম্পূৰ্ণ ত্ৰিশ ছেকেণ্ডৰ নমুনা শুনাইছো। পুৱাৰ ঠাণ্ডা বতাহ, কোমল ৰ’দ আৰু চৰাইৰ মাত মনটোক কিমান শান্তি দিয়ে! আপুনি কেতিয়াবা শান্ত নদীৰ পাৰত বহি বৈ থকা পানীৰ শব্দ শুনিছেনে? জীৱনৰ সৰু সৰু মুহূৰ্তবোৰে হৃদয়ক গভীৰভাৱে চুই যায়… তাৰপাছত নতুন আশা, আত্মবিশ্বাস আৰু হাঁহিৰে আমি আগবাঢ়ো।'
    ],
    'ne-IN': [
      'नमस्कार! आज म तपाईंलाई मेरो आफ्नै प्राकृतिक र स्पष्ट आवाजको पूरा तीस सेकेन्डको नमुना दिँदै छु। बिहानको चिसो हावा, न्यानो घाम र चराचुरुङ्गीको मधुर स्वरले मनलाई कति शान्ति दिन्छ! के तपाईं कहिल्यै शान्त नदीको किनारमा बसेर बग्ने पानीको आवाज सुन्नुभएको छ? कहिलेकाहीं जीवनका साना पलहरूले मनलाई गहिरो गरी छुन्छन्… अनि नयाँ आशा, आत्मविश्वास र मुस्कानका साथ हामी फेरि अघि बढ्छौं।'
    ],
    'sa-IN': [
      'नमः! अद्य अहं स्वस्य प्राकृतिकस्य स्पष्टस्य च स्वरस्य पूर्णं त्रिंशत्-क्षण-परिमितं निदर्शनं ददामि। प्रातःकालस्य शीतलः पवनः, कोमलाः रश्मयः, खगानां मधुरः कलरवः च मनसि महतीं शान्तिं जनयन्ति! किं भवन्तः कदाचित् शान्तनद्याः तीरे उपविश्य प्रवहज्जलस्य नादं श्रुतवन्तः? जीवने लघु-क्षणा अपि हृदयं गभीरं स्पृशन्ति… ततः नूतनया आशया आत्मविश्वासेन च वयं अग्रे गच्छामः।'
    ],
    'bho-IN': [
      'प्रणाम! आज हम रउआ के आपन असली आ साफ़ आवाज़ के पूरा तीस सेकंड के नमूना सुना रहल बानी। सुबह के ठंडा हवा, नरम घाम आ चिरईन के चहचहाहट मन के केतना सुकून देला! का रउआ कबो शांत नदी के किनारे बैठ के बहत पानी के आवाज़ सुनले बानी? कई बेर ज़िंदगी के छोट-छोट बात दिल के छू जाला… आ फेर नई उम्मीद आ मुस्कान के साथ हम आगे बढ़ जाइले।'
    ]
  };
  const CLONE_SCRIPT_FALLBACK = {
    'mai-IN': 'hi-IN', 'doi-IN': 'hi-IN', 'kok-IN': 'mr-IN', 'brx-IN': 'hi-IN',
    'sd-IN': 'ur-IN', 'ks-IN': 'ur-IN', 'mni-IN': 'bn-IN', 'sat-IN': 'en-IN'
  };
  const CLONE_SCRIPTS = {
    'hi-IN': CLONE_SCRIPT_SETS['hi-IN'][0],
    'mr-IN': CLONE_SCRIPT_SETS['mr-IN'][0],
    'en-IN': CLONE_SCRIPT_SETS['en-IN'][0],
    'ur-IN': CLONE_SCRIPT_SETS['ur-IN'][0]
  };

  return { LANGUAGES, CHARACTERS, EMOTIONS, PROBLEMS, CLONE_SCRIPTS, CLONE_SCRIPT_SETS, CLONE_SCRIPT_FALLBACK };
})();
