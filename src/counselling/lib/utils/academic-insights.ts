/**
 * Academic Insights, Annotations & Counseling Recommendation Engine
 * Consolidates the domain translations and academic classifications
 * previously maintained across Python and Node scripts.
 */

export interface ProofAnnotation {
  keywords: string[];
  title: string;
  category: 'Clean Energy' | 'AgTech' | 'Electrical' | 'Software' | 'Waste Management' | 'Traditional Craft' | 'Community Service' | 'Applied Science' | 'Leadership';
  academicDescription: string;
}

export const ACADEMIC_PROOF_ANNOTATIONS: ProofAnnotation[] = [
  {
    keywords: ['tesla coil'],
    title: 'Electromagnetic Tesla Coil Prototype',
    category: 'Electrical',
    academicDescription: 'Applied Electrical Engineering & Physics: Engineered and assembled a functional electromagnetic Tesla Coil demonstrating wireless electrical power transmission.',
  },
  {
    keywords: ['evo friendly battery', 'eco friendly battery', 'battery'],
    title: 'Eco-Friendly Battery Innovation',
    category: 'Clean Energy',
    academicDescription: 'Clean Energy Innovation: Developed and tested an eco-friendly prototype battery using chemical principles with peer lab partners.',
  },
  {
    keywords: ['samart rod', 'smart rod', 'water absorbing road'],
    title: 'Smart Infrastructure & Water-Absorbing Road',
    category: 'Applied Science',
    academicDescription: 'Civil & Smart Tech Infrastructure: Designed and fabricated a "Smart Road" / water-absorbing road model for urban sustainability.',
  },
  {
    keywords: ['multi layer farming', 'muitp layer forming', 'multp layer forming'],
    title: 'Multi-Layer Agro-Ecology Project',
    category: 'AgTech',
    academicDescription: 'Advanced Sustainable Agriculture: Hands-on Multi-layer Farming project (growing multiple crop tiers simultaneously) in cooperative peer teams.',
  },
  {
    keywords: ['gobar ka use kr  gamla', 'gobar ka use', 'gamla'],
    title: 'Organic Cow-Dung Flowerpots',
    category: 'Waste Management',
    academicDescription: 'Organic Eco-Innovation: Manufactured eco-friendly biodegradable flowerpots using cow dung, combining waste recycling with rural entrepreneurship.',
  },
  {
    keywords: ['kichan west', 'kitchen waste'],
    title: 'Kitchen Waste Composting & Planters',
    category: 'Waste Management',
    academicDescription: 'Waste Management & Eco-Pottery: Composted kitchen waste and organized a 5-member student team to fabricate organic planting pots.',
  },
  {
    keywords: ['khad banane', 'vibhinn prakar ke khad', 'vibhin prakar ke khad'],
    title: 'Indigenous Bio-Fertilizer Formulation',
    category: 'AgTech',
    academicDescription: 'Agricultural Chemistry: Formulated and tested diverse organic manures and indigenous bio-fertilizers with student peers.',
  },
  {
    keywords: ['khrpatvar', 'khrpatvarkeupar'],
    title: 'Agronomic Weed Control & Soil Study',
    category: 'AgTech',
    academicDescription: 'Agronomy & Crop Science: Scientific inquiry into weed management and local crop yield optimization conducted with a study partner.',
  },
  {
    keywords: ['coding seekhna', 'python', 'chatgpt'],
    title: 'Self-Directed Python & AI Programming',
    category: 'Software',
    academicDescription: 'Self-Taught Software Development: Independent Python programming; actively leverages AI tools to design, write, and debug algorithmic scripts.',
  },
  {
    keywords: ['pot banana', 'kumhar'],
    title: 'Traditional Ceramic Craftsmanship',
    category: 'Traditional Craft',
    academicDescription: 'Traditional Craftsmanship & Design: Clay pot manufacturing, modeling, and micro-enterprise pottery creation.',
  },
  {
    keywords: ['animals'],
    title: 'Agro-Veterinary & Animal Welfare',
    category: 'Community Service',
    academicDescription: 'Compassionate Agro-Veterinary Service: Combined collective family farming with proactive first-aid and rescue assistance for injured animals.',
  },
  {
    keywords: ['dhan ki ropai', 'farming'],
    title: 'Collaborative Agricultural Fieldwork',
    category: 'AgTech',
    academicDescription: 'Agro-Ecological Fieldwork & Team Leadership: Organized and executed collaborative paddy transplantation and synchronized labor in agricultural fields.',
  },
  {
    keywords: ['scout guide', 'red cross', 'redcross'],
    title: 'Civic Service & Scouts Teamwork',
    category: 'Community Service',
    academicDescription: 'Civic Engagement & Group Performance: Cultural group performance, first-aid drills, and collaborative leadership in Red Cross and Scouts.',
  },
  {
    keywords: ['iti'],
    title: 'Applied Polytechnic Workshop Tasks',
    category: 'Applied Science',
    academicDescription: 'Applied Technical Innovation: Hands-on fabrication, ITI-style technical workshop tasks, and school science project construction.',
  },
  {
    keywords: ['team project', 'dosto ke sath project', '4 dosto'],
    title: 'Collaborative Science Exhibition Model',
    category: 'Leadership',
    academicDescription: 'Collaborative Project Leadership: Coordinated peer science exhibition projects, delegating tasks and seeking teacher mentorship.',
  },
];

// Hindi for the innovation annotations above (keyed by English title / category).
export const PROOF_CATEGORY_HI: Record<string, string> = {
  'Clean Energy': 'स्वच्छ ऊर्जा',
  'AgTech': 'कृषि तकनीक',
  'Electrical': 'विद्युत',
  'Software': 'सॉफ़्टवेयर',
  'Waste Management': 'अपशिष्ट प्रबंधन',
  'Traditional Craft': 'पारंपरिक शिल्प',
  'Community Service': 'समाज सेवा',
  'Applied Science': 'व्यावहारिक विज्ञान',
  'Leadership': 'नेतृत्व',
};

export const PROOF_HI: Record<string, { title: string; academicDescription: string }> = {
  'Electromagnetic Tesla Coil Prototype': { title: 'विद्युत-चुंबकीय टेस्ला कॉइल मॉडल', academicDescription: 'व्यावहारिक विद्युत अभियांत्रिकी एवं भौतिकी: बिना तार के विद्युत ऊर्जा संचरण दिखाने वाली कार्यशील टेस्ला कॉइल बनाई।' },
  'Eco-Friendly Battery Innovation': { title: 'पर्यावरण-अनुकूल बैटरी नवाचार', academicDescription: 'स्वच्छ ऊर्जा नवाचार: साथियों के साथ रासायनिक सिद्धांतों से पर्यावरण-अनुकूल बैटरी का मॉडल बनाकर परखा।' },
  'Smart Infrastructure & Water-Absorbing Road': { title: 'स्मार्ट सड़क एवं जल-सोखने वाली सड़क', academicDescription: 'स्मार्ट सिविल अवसंरचना: शहरी टिकाऊपन के लिए "स्मार्ट रोड" / पानी सोखने वाली सड़क का मॉडल डिज़ाइन कर बनाया।' },
  'Multi-Layer Agro-Ecology Project': { title: 'बहु-स्तरीय खेती परियोजना', academicDescription: 'उन्नत टिकाऊ कृषि: साथियों की टीम में बहु-स्तरीय खेती (एक साथ कई फसलें) का व्यावहारिक प्रोजेक्ट किया।' },
  'Organic Cow-Dung Flowerpots': { title: 'गोबर से बने जैविक गमले', academicDescription: 'जैविक पर्यावरण नवाचार: गोबर से पर्यावरण-अनुकूल गमले बनाए, जिससे अपशिष्ट पुनर्चक्रण और ग्रामीण उद्यमिता दोनों जुड़ीं।' },
  'Kitchen Waste Composting & Planters': { title: 'रसोई कचरे से खाद एवं गमले', academicDescription: 'अपशिष्ट प्रबंधन: रसोई के कचरे से खाद बनाई और 5 विद्यार्थियों की टीम के साथ जैविक गमले तैयार किए।' },
  'Indigenous Bio-Fertilizer Formulation': { title: 'देसी जैविक खाद निर्माण', academicDescription: 'कृषि रसायन: साथियों के साथ विभिन्न जैविक खाद और देसी जैव-उर्वरक बनाकर परखे।' },
  'Agronomic Weed Control & Soil Study': { title: 'खरपतवार नियंत्रण एवं मिट्टी अध्ययन', academicDescription: 'फसल विज्ञान: साथी के साथ खरपतवार प्रबंधन और स्थानीय फसल उत्पादन बढ़ाने का वैज्ञानिक अध्ययन किया।' },
  'Self-Directed Python & AI Programming': { title: 'स्वयं सीखी Python एवं AI प्रोग्रामिंग', academicDescription: 'स्वयं सीखा सॉफ़्टवेयर विकास: स्वतंत्र रूप से Python प्रोग्रामिंग; प्रोग्राम लिखने और सुधारने में AI टूल का उपयोग।' },
  'Traditional Ceramic Craftsmanship': { title: 'पारंपरिक मिट्टी शिल्प', academicDescription: 'पारंपरिक शिल्प एवं डिज़ाइन: मिट्टी के बर्तन बनाना, आकार देना और छोटे स्तर पर कुम्हारी का व्यवसाय।' },
  'Agro-Veterinary & Animal Welfare': { title: 'पशु सेवा एवं देखभाल', academicDescription: 'पशु सेवा: पारिवारिक खेती के साथ घायल पशुओं की प्राथमिक चिकित्सा और बचाव में मदद की।' },
  'Collaborative Agricultural Fieldwork': { title: 'सामूहिक खेती कार्य', academicDescription: 'खेत में टीम नेतृत्व: धान की रोपाई का सामूहिक कार्य व्यवस्थित ढंग से कराया और उसमें भाग लिया।' },
  'Civic Service & Scouts Teamwork': { title: 'नागरिक सेवा एवं स्काउट टीमवर्क', academicDescription: 'नागरिक सहभागिता: रेड क्रॉस और स्काउट में सांस्कृतिक प्रस्तुति, प्राथमिक चिकित्सा अभ्यास और नेतृत्व।' },
  'Applied Polytechnic Workshop Tasks': { title: 'व्यावहारिक तकनीकी कार्यशाला कार्य', academicDescription: 'व्यावहारिक तकनीकी नवाचार: ITI जैसे कार्यशाला कार्य और स्कूल के विज्ञान प्रोजेक्ट का निर्माण।' },
  'Collaborative Science Exhibition Model': { title: 'सामूहिक विज्ञान प्रदर्शनी मॉडल', academicDescription: 'प्रोजेक्ट नेतृत्व: साथियों के विज्ञान प्रदर्शनी प्रोजेक्ट का समन्वय किया, काम बाँटा और शिक्षक से मार्गदर्शन लिया।' },
};

export const DREAM_ANNOTATIONS: Record<string, string> = {
  'saftvair enginear': 'Software Engineer (IT & Computing)',
  'ias': 'IAS Officer (Indian Administrative Service / Civil Services)',
  'police,': 'Police Officer / Public Law Enforcement',
  'police': 'Police Officer / Public Law Enforcement',
  'pot banana ': 'Craftsperson / Ceramic & Pottery Entrepreneur',
  'human body ,doctor': 'Medical Doctor / Physician (Human Anatomy & Medicine)',
  'IES OFFISAR': 'IES / Civil Services Officer (Indian Engineering / Administrative Services)',
  'ENGYR': 'Engineer (Technical & Innovation)',
  'water absorbing road': 'Civil & Environmental Infrastructure Engineer (Smart Roads)',
  'projakt me kam karna': 'Applied Research Scientist / Project Engineer',
  'docter ': 'Medical Doctor / Healthcare Professional',
  'doctor': 'Medical Doctor / Healthcare Professional',
  'air cart engineer': 'Aeronautical / Mechanical Engineer (Aircraft & Vehicles)',
  'Engineer': 'Engineer (Technology & Hardware)',
  'agriculture': 'Agricultural Sciences & Modern Agronomy',
  'computer science': 'Computer Science & Software Engineering (DCA Enrolled)',
};

// Hindi for the standardised dream-career titles above.
export const DREAM_HI: Record<string, string> = {
  'Exploring Diverse Options': 'विभिन्न विकल्पों की खोज',
  'Software Engineer (IT & Computing)': 'सॉफ़्टवेयर इंजीनियर (IT एवं कंप्यूटिंग)',
  'IAS Officer (Indian Administrative Service / Civil Services)': 'IAS अधिकारी (भारतीय प्रशासनिक सेवा)',
  'Police Officer / Public Law Enforcement': 'पुलिस अधिकारी / कानून व्यवस्था',
  'Craftsperson / Ceramic & Pottery Entrepreneur': 'शिल्पकार / मिट्टी शिल्प उद्यमी',
  'Medical Doctor / Physician (Human Anatomy & Medicine)': 'डॉक्टर / चिकित्सक',
  'IES / Civil Services Officer (Indian Engineering / Administrative Services)': 'IES / सिविल सेवा अधिकारी',
  'Engineer (Technical & Innovation)': 'इंजीनियर (तकनीक एवं नवाचार)',
  'Civil & Environmental Infrastructure Engineer (Smart Roads)': 'सिविल एवं पर्यावरण इंजीनियर (स्मार्ट सड़कें)',
  'Applied Research Scientist / Project Engineer': 'शोध वैज्ञानिक / प्रोजेक्ट इंजीनियर',
  'Medical Doctor / Healthcare Professional': 'डॉक्टर / स्वास्थ्य सेवा पेशेवर',
  'Aeronautical / Mechanical Engineer (Aircraft & Vehicles)': 'एरोनॉटिकल / मैकेनिकल इंजीनियर',
  'Engineer (Technology & Hardware)': 'इंजीनियर (तकनीक एवं हार्डवेयर)',
  'Agricultural Sciences & Modern Agronomy': 'कृषि विज्ञान एवं आधुनिक खेती',
  'Computer Science & Software Engineering (DCA Enrolled)': 'कंप्यूटर विज्ञान एवं सॉफ़्टवेयर इंजीनियरिंग',
};

export const KNOWN_STUDENT_CAREER_AIMS: Record<string, string> = {
  '01153FE4': 'Business Management & Entrepreneurship',
  '2C6D5135': 'Polytechnic / Applied Technical Science',
  'A85B63B8': 'Sustainable Agriculture & Agribusiness',
  '06EA7A34': 'Agricultural Sciences & Veterinary Medicine',
  'E4EBE837': 'Mechanical / Computer Engineering',
  'F6413650': 'Electrical Engineering & Robotics (Tesla Coil Maker)',
  'E0010B46': 'Sports Leadership & Public Administration',
  'AF386902': 'Computer Science & IT (Python Coder / DCA Student)',
};

export const KNOWN_COUNSELING_RECOMMENDATIONS: Record<string, string> = {
  '01153FE4': 'Commerce with Entrepreneurship or Applied Sciences. Benefits from structured stream orientation and confidence-building workshops to elevate career certainty.',
  '2C6D5135': 'Science-PCM or Polytechnic Diploma in Mechanical/Electrical Engineering. Flawless cognitive logic (15/15) combined with enthusiasm for ITI practical workshops.',
  'A85B63B8': 'Agricultural Sciences (B.Sc. Agriculture) or Commerce with Agribusiness. Demonstrates high intrinsic work ethic, flawless cognitive score (15/15), and natural group leadership.',
  '06EA7A34': 'Science-PCB / Agriculture Stream (B.Sc. Agriculture or Veterinary Medicine - B.V.Sc). Distinct synergy between stated dream career, animal rescue experience, and 100% aptitude score.',
  'E4EBE837': 'Science-PCM (Physics, Chemistry, Mathematics). Strong polytechnic aptitude and analytical inquiry suited for Computer Science, Electrical, or Mechanical Engineering.',
  'F6413650': 'Science-PCM with Focus on Core Electrical/Electronics or Robotics Engineering. Exceptional empirical hardware achievement ("Tesla Coil" working model) and 100% cognitive test result.',
  'E0010B46': 'Commerce / Humanities with Civil Services or Physical Education & Sports Leadership. Strong interpersonal synergy, peer management acumen, and perfect cognitive ability (15/15).',
  'AF386902': 'Science-PCM with Computer Science (Direct Pathway to B.Tech CS / BCA). Exceptional self-directed initiative: currently learning Python with AI and pursuing DCA alongside Class 10.',
};

/**
 * Normalizes student written project proof into professional academic context
 */
export function getAcademicProof(text?: string | null): {
  raw: string;
  title: string;
  category: string;
  academicDescription: string;
  titleHi: string;
  categoryHi: string;
  academicDescriptionHi: string;
} | null {
  if (!text || !text.trim()) return null;
  const clean = text.trim();
  const lower = clean.toLowerCase();

  for (const ann of ACADEMIC_PROOF_ANNOTATIONS) {
    if (ann.keywords.some((kw) => lower.includes(kw.toLowerCase()))) {
      return {
        raw: clean,
        title: ann.title,
        category: ann.category,
        academicDescription: ann.academicDescription,
        titleHi: PROOF_HI[ann.title]?.title || ann.title,
        categoryHi: PROOF_CATEGORY_HI[ann.category] || ann.category,
        academicDescriptionHi: PROOF_HI[ann.title]?.academicDescription || ann.academicDescription,
      };
    }
  }

  return {
    raw: clean,
    title: 'Applied Practical Initiative',
    category: 'Applied Science',
    academicDescription: `Applied Practical Learning: Independent empirical demonstration involving "${clean}".`,
    titleHi: 'व्यावहारिक पहल',
    categoryHi: PROOF_CATEGORY_HI['Applied Science'],
    academicDescriptionHi: `व्यावहारिक सीख: "${clean}" से जुड़ा स्वतंत्र व्यावहारिक प्रदर्शन।`,
  };
}

/**
 * Standardizes raw phonetic dream input into professional career title
 */
export function getStandardizedDreamCareer(rawDream?: string | null): string {
  if (!rawDream || !rawDream.trim()) return 'Exploring Diverse Options';
  const clean = rawDream.trim();
  if (DREAM_ANNOTATIONS[clean]) {
    return DREAM_ANNOTATIONS[clean];
  }
  const lower = clean.toLowerCase();
  for (const [key, val] of Object.entries(DREAM_ANNOTATIONS)) {
    if (lower.includes(key.toLowerCase().trim())) {
      return val;
    }
  }
  return clean;
}

/**
 * Deduce recommended educational stream & counseling guidance for any student
 */
export function deduceRecommendedStream(params: {
  accessCode?: string;
  score?: number;
  totalQuestions?: number;
  passions?: string[];
  superpowers?: string[];
  dreamCareer?: string;
  rawProof?: string;
}): {
  recommendedStream: string;
  recommendedPathway: string;
  guidanceNote: string;
  recommendedStreamHi?: string;
  recommendedPathwayHi?: string;
  guidanceNoteHi?: string;
  confidence: 'High' | 'Solid';
} {
  const code = (params.accessCode || '').toUpperCase();
  if (KNOWN_COUNSELING_RECOMMENDATIONS[code]) {
    const stream = KNOWN_COUNSELING_RECOMMENDATIONS[code].split('.')[0];
    return {
      recommendedStream: stream,
      recommendedPathway: KNOWN_STUDENT_CAREER_AIMS[code] || stream,
      guidanceNote: KNOWN_COUNSELING_RECOMMENDATIONS[code],
      confidence: 'High',
    };
  }

  const passions = (params.passions || []).map((p) => p.toLowerCase());
  const powers = (params.superpowers || []).map((p) => p.toLowerCase());
  const dream = (params.dreamCareer || '').toLowerCase();
  const proof = (params.rawProof || '').toLowerCase();
  const score = params.score ?? 0;
  const scorePct = params.totalQuestions ? Math.round((score / params.totalQuestions) * 100) : 0;

  // 1. Computer Science / Software / Robotics / Electronics
  if (
    dream.includes('software') ||
    dream.includes('computer') ||
    dream.includes('enginear') ||
    dream.includes('engineer') ||
    dream.includes('smart rod') ||
    dream.includes('battery') ||
    proof.includes('tesla') ||
    proof.includes('python') ||
    proof.includes('battery') ||
    passions.includes('computers') ||
    powers.includes('computers')
  ) {
    if (scorePct >= 80) {
      return {
        recommendedStream: 'Science-PCM (Physics, Chemistry, Mathematics)',
        recommendedPathway: 'Engineering & Computing (B.Tech / B.E / BCA)',
        guidanceNote: `Demonstrates strong analytical thinking (${score}/15) and keen enthusiasm for technology and hardware. Direct pathway to Computer Science, Electronics, or Mechanical Engineering.`,
        recommendedStreamHi: 'विज्ञान-PCM (भौतिकी, रसायन, गणित)',
        recommendedPathwayHi: 'इंजीनियरिंग एवं कंप्यूटिंग (B.Tech / B.E / BCA)',
        guidanceNoteHi: `मज़बूत तार्किक सोच (${score}/15) और तकनीक व हार्डवेयर में गहरी रुचि। कंप्यूटर विज्ञान, इलेक्ट्रॉनिक्स या मैकेनिकल इंजीनियरिंग की ओर सीधा मार्ग।`,
        confidence: 'High',
      };
    }
    return {
      recommendedStream: 'Polytechnic Diploma or Science-PCM',
      recommendedPathway: 'Applied Technical Engineering / IT Diploma',
      guidanceNote: 'Hands-on practical orientation with strong technical inclination. Ideal for 3-Year Polytechnic Engineering or Applied Computing diploma.',
      recommendedStreamHi: 'पॉलिटेक्निक डिप्लोमा या विज्ञान-PCM',
      recommendedPathwayHi: 'व्यावहारिक तकनीकी इंजीनियरिंग / IT डिप्लोमा',
      guidanceNoteHi: 'व्यावहारिक कार्य की ओर झुकाव और तकनीकी रुचि। 3-वर्षीय पॉलिटेक्निक इंजीनियरिंग या कंप्यूटिंग डिप्लोमा के लिए उपयुक्त।',
      confidence: 'Solid',
    };
  }

  // 2. Medicine / Life Sciences / Healthcare
  if (
    dream.includes('doctor') ||
    dream.includes('docter') ||
    dream.includes('human body') ||
    dream.includes('biology') ||
    proof.includes('biology') ||
    proof.includes('animal') ||
    passions.includes('science')
  ) {
    if (scorePct >= 80) {
      return {
        recommendedStream: 'Science-PCB (Physics, Chemistry, Biology)',
        recommendedPathway: 'Medical & Healthcare Sciences (MBBS, BDS, BAMS, B.Sc Biotech)',
        guidanceNote: `Strong academic aptitude (${score}/15) paired with deep scientific curiosity. Prime candidate for medical, veterinary, or biotechnology streams.`,
        recommendedStreamHi: 'विज्ञान-PCB (भौतिकी, रसायन, जीव विज्ञान)',
        recommendedPathwayHi: 'चिकित्सा एवं स्वास्थ्य विज्ञान (MBBS, BDS, BAMS, B.Sc बायोटेक)',
        guidanceNoteHi: `अच्छी शैक्षणिक क्षमता (${score}/15) और गहरी वैज्ञानिक जिज्ञासा। चिकित्सा, पशु चिकित्सा या बायोटेक्नोलॉजी के लिए उपयुक्त।`,
        confidence: 'High',
      };
    }
    return {
      recommendedStream: 'Science-PCB / Allied Health Sciences',
      recommendedPathway: 'Pharmacy & Paramedical Sciences (B.Pharm, DMLT, Nursing)',
      guidanceNote: 'Interest in biology and community health aligns well with professional pharmaceutical and healthcare technology pathways.',
      recommendedStreamHi: 'विज्ञान-PCB / संबद्ध स्वास्थ्य विज्ञान',
      recommendedPathwayHi: 'फार्मेसी एवं पैरामेडिकल (B.Pharm, DMLT, नर्सिंग)',
      guidanceNoteHi: 'जीव विज्ञान और जन-स्वास्थ्य में रुचि फार्मेसी और स्वास्थ्य तकनीक के मार्गों से मेल खाती है।',
      confidence: 'Solid',
    };
  }

  // 3. Agriculture & Environmental Sciences
  if (
    dream.includes('agriculture') ||
    proof.includes('farming') ||
    proof.includes('khad') ||
    proof.includes('crop') ||
    proof.includes('gobar') ||
    proof.includes('waste') ||
    passions.includes('nature') ||
    passions.includes('working_nature')
  ) {
    return {
      recommendedStream: 'Agricultural Sciences (Science-Agriculture Stream)',
      recommendedPathway: 'B.Sc Agriculture / Horticulture / Agribusiness',
      guidanceNote: 'Remarkable hands-on mastery in eco-farming and resource management. Strong foundation for state agricultural universities and modern AgTech.',
      recommendedStreamHi: 'कृषि विज्ञान (विज्ञान-कृषि संकाय)',
      recommendedPathwayHi: 'B.Sc कृषि / उद्यानिकी / कृषि व्यवसाय',
      guidanceNoteHi: 'जैविक खेती और संसाधन प्रबंधन में उल्लेखनीय व्यावहारिक दक्षता। राज्य कृषि विश्वविद्यालयों और आधुनिक कृषि तकनीक के लिए मज़बूत आधार।',
      confidence: 'High',
    };
  }

  // 4. Civil Services / Administration / Law / Police
  if (
    dream.includes('ias') ||
    dream.includes('ies') ||
    dream.includes('police') ||
    dream.includes('offisar') ||
    powers.includes('leadership') ||
    powers.includes('communication')
  ) {
    return {
      recommendedStream: 'Humanities or Commerce with Public Administration',
      recommendedPathway: 'Civil Services (UPSC/State PSC), Defense & Law (BALLB)',
      guidanceNote: `High civic awareness and verbal communication skills (${score}/15). Excellent alignment with competitive civil services exams, defense academy, and public administration.`,
      recommendedStreamHi: 'कला या वाणिज्य (लोक प्रशासन सहित)',
      recommendedPathwayHi: 'सिविल सेवा (UPSC/राज्य PSC), रक्षा एवं विधि (BALLB)',
      guidanceNoteHi: `अच्छी नागरिक जागरूकता और संवाद कौशल (${score}/15)। सिविल सेवा, रक्षा अकादमी और लोक प्रशासन के लिए उपयुक्त।`,
      confidence: 'High',
    };
  }

  // 5. Traditional Crafts / Design / Entrepreneurship
  if (dream.includes('pot') || proof.includes('pot') || proof.includes('rakhi') || passions.includes('arts')) {
    return {
      recommendedStream: 'Design & Applied Arts / Commerce with Entrepreneurship',
      recommendedPathway: 'Industrial Design, Fine Arts (BFA) or Micro-Enterprise',
      guidanceNote: 'Remarkable spatial and artistic dexterity. Combine commercial design training with small business management to elevate artisanal craft into a modern brand.',
      recommendedStreamHi: 'डिज़ाइन एवं कला / वाणिज्य (उद्यमिता सहित)',
      recommendedPathwayHi: 'औद्योगिक डिज़ाइन, ललित कला (BFA) या लघु उद्यम',
      guidanceNoteHi: 'उल्लेखनीय कलात्मक कौशल। डिज़ाइन प्रशिक्षण और छोटे व्यवसाय प्रबंधन से अपने शिल्प को आधुनिक ब्रांड बना सकते हैं।',
      confidence: 'Solid',
    };
  }

  // Default balanced recommendation
  return {
    recommendedStream: scorePct >= 80 ? 'Science-PCM / Science-PCB' : 'Commerce / Applied Vocational Stream',
    recommendedPathway: 'General Higher Secondary Stream with Career Mentorship',
    guidanceNote: `Solid cognitive baseline (${score}/15). Will benefit from stream discovery workshops and industry field visits before class 11 stream selection.`,
    recommendedStreamHi: scorePct >= 80 ? 'विज्ञान-PCM / विज्ञान-PCB' : 'वाणिज्य / व्यावसायिक संकाय',
    recommendedPathwayHi: 'करियर मार्गदर्शन के साथ सामान्य उच्चतर माध्यमिक',
    guidanceNoteHi: `अच्छी बुनियादी क्षमता (${score}/15)। 11वीं में संकाय चुनने से पहले करियर कार्यशालाएं और उद्योग भ्रमण उपयोगी रहेंगे।`,
    confidence: 'Solid',
  };
}
