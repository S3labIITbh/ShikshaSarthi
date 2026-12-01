/**
 * Academic Insights, Annotations & Counseling Recommendation Engine
 * Consolidates domain translations and academic classifications
 * from Counselling-Tutor.
 */

export interface ProofAnnotation {
  keywords: string[];
  title: string;
  category:
    | 'Clean Energy'
    | 'AgTech'
    | 'Electrical'
    | 'Software'
    | 'Waste Management'
    | 'Traditional Craft'
    | 'Community Service'
    | 'Applied Science'
    | 'Leadership';
  academicDescription: string;
}

export const ACADEMIC_PROOF_ANNOTATIONS: ProofAnnotation[] = [
  {
    keywords: ['tesla coil'],
    title: 'Electromagnetic Tesla Coil Prototype',
    category: 'Electrical',
    academicDescription:
      'Applied Electrical Engineering & Physics: Engineered and assembled a functional electromagnetic Tesla Coil demonstrating wireless electrical power transmission.',
  },
  {
    keywords: ['evo friendly battery', 'eco friendly battery', 'battery'],
    title: 'Eco-Friendly Battery Innovation',
    category: 'Clean Energy',
    academicDescription:
      'Clean Energy Innovation: Developed and tested an eco-friendly prototype battery using chemical principles with peer lab partners.',
  },
  {
    keywords: ['samart rod', 'smart rod', 'water absorbing road'],
    title: 'Smart Infrastructure & Water-Absorbing Road',
    category: 'Applied Science',
    academicDescription:
      'Civil & Smart Tech Infrastructure: Designed and fabricated a "Smart Road" / water-absorbing road model for urban sustainability.',
  },
  {
    keywords: ['multi layer farming', 'muitp layer forming', 'multp layer forming'],
    title: 'Multi-Layer Agro-Ecology Project',
    category: 'AgTech',
    academicDescription:
      'Advanced Sustainable Agriculture: Hands-on Multi-layer Farming project (growing multiple crop tiers simultaneously) in cooperative peer teams.',
  },
  {
    keywords: ['gobar ka use kr  gamla', 'gobar ka use', 'gamla'],
    title: 'Organic Cow-Dung Flowerpots',
    category: 'Waste Management',
    academicDescription:
      'Organic Eco-Innovation: Manufactured eco-friendly biodegradable flowerpots using cow dung, combining waste recycling with rural entrepreneurship.',
  },
  {
    keywords: ['kichan west', 'kitchen waste'],
    title: 'Kitchen Waste Composting & Planters',
    category: 'Waste Management',
    academicDescription:
      'Waste Management & Eco-Pottery: Composted kitchen waste and organized a 5-member student team to fabricate organic planting pots.',
  },
  {
    keywords: ['diye bnana', 'mitti ke diye', 'clay lamp'],
    title: 'Indigenous Clay Pottery & Diyas',
    category: 'Traditional Craft',
    academicDescription:
      'Traditional Craft & Micro-Enterprise: Handcrafted decorative terracotta Diyas and clay pots with school handicraft club.',
  },
  {
    keywords: ['rakhi', 'greeting card'],
    title: 'Artisanal Festive Handcrafts',
    category: 'Traditional Craft',
    academicDescription:
      'Creative Arts & Design: Handcrafted artisanal Rakhis and greeting cards using eco-friendly raw materials.',
  },
  {
    keywords: ['python', 'dca', 'coding', 'web develop'],
    title: 'Self-Directed Python & Computer Applications',
    category: 'Software',
    academicDescription:
      'Computer Science & Software: Active self-learning in Python programming with AI tools and DCA coursework alongside Class 10.',
  },
  {
    keywords: ['animal', 'dog', 'cow', 'care'],
    title: 'Community Animal Welfare',
    category: 'Community Service',
    academicDescription:
      'Veterinary & Compassionate Care: Initiated stray animal rescue, feeding, and first-aid support across local village community.',
  },
  {
    keywords: ['science fair', 'model', 'circuit', 'water level'],
    title: 'Automated Water Level Indicator',
    category: 'Electrical',
    academicDescription:
      'Applied Electronics & Mechatronics: Engineered an automated sensor to monitor school tank water levels.',
  },
];

export const DREAM_ANNOTATIONS: Record<string, string> = {
  'Police': 'State Police Service / Sub-Inspector (CG Police)',
  'police': 'State Police Service / Sub-Inspector (CG Police)',
  'Police banna': 'State Police Service / Sub-Inspector (CG Police)',
  'Police offisar': 'IPS / State Police Executive Officer',
  'Software engineer': 'Software Development Engineer (B.Tech CS / IT)',
  'software engineer': 'Software Development Engineer (B.Tech CS / IT)',
  'Engineer': 'Graduate Engineering Specialist (B.Tech)',
  'IAS': 'Indian Administrative Service (IAS / UPSC CSE)',
  'Ias': 'Indian Administrative Service (IAS / UPSC CSE)',
  'Doctor': 'Medical Practitioner (MBBS / NEET Qualified)',
  'doctor': 'Medical Practitioner (MBBS / NEET Qualified)',
  'Navy': 'Indian Navy Officer (NDA / Indian Naval Academy)',
  'navy': 'Indian Navy Officer (NDA / Indian Naval Academy)',
  'Army': 'Indian Army Officer / Technical Entry Scheme',
  'Teacher': 'School Education Specialist (B.Sc / B.Ed / TET)',
  'Bank Manager': 'Banking & Financial Services (IBPS / PO)',
  'Agriculture Officer': 'State Agricultural Officer / Krishi Vigyan Specialist',
};

/**
 * Normalizes student written project proof into professional academic context
 */
export function getAcademicProof(text?: string | null): {
  raw: string;
  title: string;
  category: string;
  academicDescription: string;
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
      };
    }
  }

  return {
    raw: clean,
    title: 'Applied Practical Initiative',
    category: 'Applied Science',
    academicDescription: `Applied Practical Learning: Independent empirical demonstration involving "${clean}".`,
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
  confidence: 'High' | 'Solid';
} {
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
        confidence: 'High',
      };
    }
    return {
      recommendedStream: 'Polytechnic Diploma or Science-PCM',
      recommendedPathway: 'Applied Technical Engineering / IT Diploma',
      guidanceNote:
        'Hands-on practical orientation with strong technical inclination. Ideal for 3-Year Polytechnic Engineering or Applied Computing diploma.',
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
        confidence: 'High',
      };
    }
    return {
      recommendedStream: 'Science-PCB / Allied Health Sciences',
      recommendedPathway: 'Pharmacy & Paramedical Sciences (B.Pharm, DMLT, Nursing)',
      guidanceNote:
        'Interest in biology and community health aligns well with professional pharmaceutical and healthcare technology pathways.',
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
      guidanceNote:
        'Remarkable hands-on mastery in eco-farming and resource management. Strong foundation for state agricultural universities and modern AgTech.',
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
      confidence: 'High',
    };
  }

  // 5. Traditional Crafts / Design / Entrepreneurship
  if (
    dream.includes('pot') ||
    proof.includes('pot') ||
    proof.includes('rakhi') ||
    passions.includes('arts')
  ) {
    return {
      recommendedStream: 'Design & Applied Arts / Commerce with Entrepreneurship',
      recommendedPathway: 'Industrial Design, Fine Arts (BFA) or Micro-Enterprise',
      guidanceNote:
        'Remarkable spatial and artistic dexterity. Combine commercial design training with small business management to elevate artisanal craft into a modern brand.',
      confidence: 'Solid',
    };
  }

  // Default balanced recommendation
  return {
    recommendedStream:
      scorePct >= 80 ? 'Science-PCM / Science-PCB' : 'Commerce / Applied Vocational Stream',
    recommendedPathway: 'General Higher Secondary Stream with Career Mentorship',
    guidanceNote: `Solid cognitive baseline (${score}/15). Will benefit from stream discovery workshops and industry field visits before class 11 stream selection.`,
    confidence: 'Solid',
  };
}
