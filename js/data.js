/*************************************************************************
 * IQ Guru (IQ ගුරු) — Curriculum, Exam-Filtered Papers, FAQ & Bank Data
 * File: js/data.js
 *************************************************************************/

export const UPDATED_DATE_LABEL = '2026 දෙසැම්බර්';

export const EXAM_OPTIONS = [
  'MSO 2026',
  'SLFS 2026',
  'SLAS / SLEAS',
  'IRD (දේශීය ආදායම්)',
  'පුස්තකාලයාධිපති',
  'Law Entrance (නීති ප්‍රවේශ)',
  'Excise (සුරාබදු)',
  'Banking Exams (බැංකු)',
  'General IQ'
];

export const FAQ_ITEMS = [
  {
    q: 'මාසික සැලසුම (රු. 900/-) සහ 3-මාසික සැලසුම (රු. 2,200/-) අතර වෙනස කුමක්ද?',
    a: 'සැලසුම් දෙකෙන්ම සියලුම IQ Theory පාඩම්, කෙටි ක්‍රම, PRO Model Papers සහ Smart Mistake Bank සම්පූර්ණයෙන්ම විවෘත වේ. 3-මාසික සැලසුම (රු. 2,200/-) තේරීමෙන් මසකට වැය වන්නේ රු. 733/- පමණක් වන අතර රු. 500/- ක ඉතිරියක් ලැබේ.'
  },
  {
    q: 'නොමිලේ ගිණුමෙන් (Free Account) මට ලැබෙන්නේ මොනවාද?',
    a: 'මුල් IQ Theory පාඩම් 2ක්, ඊට අදාළ පෙරහුරු ප්‍රශ්න, ඔබ තෝරන විභාගයට අදාළ Diagnostic Timed Paper 1ක්, වේගය හා නිරවද්‍යතා විශ්ලේෂණය සහ Weekly Scoreboard ප්‍රවේශය නොමිලේ ලැබේ.'
  },
  {
    q: 'බැංකු රිසිට්පත (Bank Slip) යොමු කළ පසු කොපමණ වේලාවකින් PRO සක්‍රිය වේද?',
    a: 'සාමාන්‍යයෙන් විනාඩි 15ත් පැය 1ත් අතර කාලයකදී Admin මගින් පරීක්ෂා කර PRO සක්‍රිය කෙරේ. හදිසි නම් WhatsApp (070 252 9347) හරහා දැනුම් දිය හැක.'
  },
  {
    q: 'ජංගම දුරකථනයෙන් සහ පරිගණකයෙන් (Laptop) දෙකෙන්ම භාවිතා කළ හැකිද?',
    a: 'ඔව්! මෙය Mobile-First PWA වෙබ් යෙදුමක් නිසා Android, iPhone හෝ Laptop ඕනෑම උපාංගයකින් භාවිතා කළ හැක.'
  }
];

export const PAPER_01_QUESTIONS = [
  {
    id: 'p1_q1',
    topic: 'අංක රටා',
    q: '3, 7, 15, 31, 63, ? මෙම අංක රටාවේ ඊළඟ සංඛ්‍යාව කුමක්ද?',
    options: ['125', '127', '129', '131'],
    correct: 1,
    explanation: 'කෙටි ක්‍රමය: සෑම සංඛ්‍යාවක්ම 2න් ගුණ කර 1ක් එකතු කරන්න (×2 + 1). 63 × 2 + 1 = 127.'
  },
  {
    id: 'p1_q2',
    topic: 'වයස් ගැටලු',
    q: 'පියාගේ වයස පුතාගේ වයස මෙන් 4 ගුණයකි. වසර 5කට පසු පියාගේ වයස පුතාගේ වයස මෙන් 3 ගුණයක් වේ නම්, දැනට පුතාගේ වයස කීයද?',
    options: ['අවුරුදු 8', 'අවුරුදු 10', 'අවුරුදු 12', 'අවුරුදු 15'],
    correct: 1,
    explanation: 'පුතා x නම් පියා 4x. 4x + 5 = 3(x + 5) → 4x + 5 = 3x + 15 → x = අවුරුදු 10.'
  },
  {
    id: 'p1_q3',
    topic: 'කාලය හා දුර',
    q: 'කිලෝමීටර 216ක දුරක් පැය 3කින් ගමන් කරන මෝටර් රථයක වේගය තත්පරයට මීටර (m/s) වලින් කොපමණද?',
    options: ['15 m/s', '18 m/s', '20 m/s', '24 m/s'],
    correct: 2,
    explanation: 'වේගය = 216 ÷ 3 = 72 km/h. km/h සිට m/s වලට හැරවීමට 5/18 න් ගුණ කරන්න: 72 × (5/18) = 20 m/s.'
  },
  {
    id: 'p1_q4',
    topic: 'දිශාවන්',
    q: 'කමල් උතුරට කි.මී. 6ක් ගොස් නැගෙනහිරට හැරී කි.මී. 8ක් ගමන් කළේය. දැන් ඔහු ආරම්භක ස්ථානයේ සිට කොපමණ කෙළින් දුරකින් සිටීද?',
    options: ['කි.මී. 10', 'කි.මී. 12', 'කි.මී. 14', 'කි.මී. 9'],
    correct: 0,
    explanation: 'පයිතගරස් ත්‍රිකය (6, 8, 10): √(6² + 8²) = √(36 + 64) = √100 = කි.මී. 10.'
  },
  {
    id: 'p1_q5',
    topic: 'සම්භාවිතාව සහ ප්‍රතිශත',
    q: 'භාණ්ඩයක මිල 20%කින් වැඩි කර පසුව නව මිලෙන් 20%ක වට්ටමක් ලබා දුනහොත් මුල් මිලට සිදුවන වෙනස කුමක්ද?',
    options: ['වෙනසක් නැත', '4% වැඩි වීමක්', '4% අඩු වීමක්', '2% අඩු වීමක්'],
    correct: 2,
    explanation: 'කෙටි ක්‍රමය: සමාන x% කින් වැඩි කර අඩු කළ විට හැමවිටම (x² / 100)% අඩු වේ. 20² / 100 = 4% අඩු වීමක්.'
  },
  {
    id: 'p1_q6',
    topic: 'තාර්කික අවබෝධය',
    q: 'A ට වැඩක් කිරීමට දින 10ක් ද, B ට එම වැඩයම කිරීමට දින 15ක් ද ගත වේ. දෙදෙනාම එක්ව එම වැඩය කළහොත් දින කීයක් ගත වේද?',
    options: ['දින 5', 'දින 6', 'දින 8', 'දින 12.5'],
    correct: 1,
    explanation: 'කෙටි ක්‍රමය: (A × B) ÷ (A + B) = (10 × 15) ÷ (10 + 15) = 150 ÷ 25 = දින 6.'
  },
  {
    id: 'p1_q7',
    topic: 'අනුපාත',
    q: 'රු. 3,600ක මුදලක් A සහ B අතර 4 : 5 අනුපාතයට බෙදා දුනහොත් B ට ලැබෙන මුදල කොපමණද?',
    options: ['රු. 1,600', 'රු. 1,800', 'රු. 2,000', 'රු. 2,400'],
    correct: 2,
    explanation: 'මුළු කොටස් = 4 + 5 = 9. 1 කොටසක් = 3,600 ÷ 9 = රු. 400. B ට කොටස් 5ක් = 5 × 400 = රු. 2,000.'
  },
  {
    id: 'p1_q8',
    topic: 'දින දර්ශන',
    q: '2026 ජනවාරි 1 වනදා බ්‍රහස්පතින්දා නම්, 2026 ජනවාරි 31 වනදා කවර දවසක්ද?',
    options: ['සිකුරාදා', 'සෙනසුරාදා', 'ඉරිදා', 'බදාදා'],
    correct: 1,
    explanation: 'වෙනස දින 30කි. 30 ÷ 7 = ඉතිරිය දින 2කි. බ්‍රහස්පතින්දා + දින 2 = සෙනසුරාදා.'
  },
  {
    id: 'p1_q9',
    topic: 'සම්භාවිතාව සහ ප්‍රතිශත',
    q: 'රු. 1,600කට මිලදී ගත් භාණ්ඩයක් රු. 2,000කට විකුණූ විට ලැබෙන ලාභ ප්‍රතිශතය කොපමණද?',
    options: ['20%', '25%', '30%', '40%'],
    correct: 1,
    explanation: 'ලාභය = 2,000 - 1,600 = රු. 400. ලාභ % = (400 ÷ 1,600) × 100 = 25%.'
  },
  {
    id: 'p1_q10',
    topic: 'තාර්කික අවබෝධය',
    q: 'රැස්වීමකට පැමිණි පුද්ගලයන් 10 දෙනෙකු එකිනෙකාට එක් වරක් බැගින් අතට අත දුනහොත් මුළු අතට අත දීම් ගණන කීයද?',
    options: ['40', '45', '50', '90'],
    correct: 1,
    explanation: 'කෙටි ක්‍රමය: n(n - 1) ÷ 2 = (10 × 9) ÷ 2 = 45.'
  }
];

const SET_REVERSED = [...PAPER_01_QUESTIONS].reverse();
const SET_SHUFFLED_A = [
  PAPER_01_QUESTIONS[1], PAPER_01_QUESTIONS[4], PAPER_01_QUESTIONS[5],
  PAPER_01_QUESTIONS[9], PAPER_01_QUESTIONS[2], PAPER_01_QUESTIONS[7],
  PAPER_01_QUESTIONS[0], PAPER_01_QUESTIONS[3], PAPER_01_QUESTIONS[6],
  PAPER_01_QUESTIONS[8]
];
const SET_SHUFFLED_B = [
  PAPER_01_QUESTIONS[9], PAPER_01_QUESTIONS[8], PAPER_01_QUESTIONS[0],
  PAPER_01_QUESTIONS[2], PAPER_01_QUESTIONS[4], PAPER_01_QUESTIONS[6],
  PAPER_01_QUESTIONS[1], PAPER_01_QUESTIONS[3], PAPER_01_QUESTIONS[5],
  PAPER_01_QUESTIONS[7]
];

export const IQ_TOPICS = [
  {
    id: 'number_series',
    title: 'අංක රටා',
    subtitle: 'Number Series',
    keywords: 'අංක රටා number series sequence math',
    updated: UPDATED_DATE_LABEL,
    isPro: false,
    icon: '🔢',
    theory: [
      { title: '1. වෙනස්කම් රටාව (Difference Pattern)', desc: 'අනුයාත සංඛ්‍යා දෙකක් අතර වෙනස සොයන්න. එය නියතයක්, වර්ග සංඛ්‍යා හෝ ඉරට්ටේ සංඛ්‍යා විය හැක.' },
      { title: '2. ගුණ කිරීම + එකතු කිරීම (×n ± k)', desc: 'සංඛ්‍යා වේගයෙන් වැඩි වේ නම් ×2+1, ×2-1, ×3+1 වැනි රටා පරීක්ෂා කරන්න.' }
    ],
    workedExample: {
      q: 'උදාහරණය: 2, 6, 14, 30, ?',
      steps: 'වෙනස්කම්: +4, +8, +16... ඊළඟ වෙනස +32 වේ. 30 + 32 = 62 (හෝ ×2 + 2 ක්‍රමය).'
    },
    practice: [
      {
        id: 't1_q1', topic: 'අංක රටා',
        q: '5, 11, 23, 47, ? ඊළඟ සංඛ්‍යාව කුමක්ද?',
        options: ['91', '95', '96', '99'], correct: 1,
        explanation: 'කෙටි ක්‍රමය: ×2 + 1 රටාව. 47 × 2 + 1 = 95.'
      },
      {
        id: 't1_q2', topic: 'අංක රටා',
        q: '4, 9, 16, 25, 36, ? ඊළඟ සංඛ්‍යාව කුමක්ද?',
        options: ['42', '48', '49', '64'], correct: 2,
        explanation: 'වර්ග සංඛ්‍යා රටාව: 2², 3², 4², 5², 6², 7² = 49.'
      },
      {
        id: 't1_q3', topic: 'අංක රටා',
        q: '100, 95, 85, 70, 50, ? ඊළඟ සංඛ්‍යාව කුමක්ද?',
        options: ['25', '30', '35', '20'], correct: 0,
        explanation: 'අඩුවන වෙනස්කම්: -5, -10, -15, -20, ඊළඟට -25. 50 - 25 = 25.'
      }
    ]
  },
  {
    id: 'age_problems',
    title: 'වයස් ගැටලු',
    subtitle: 'Age Problems',
    keywords: 'වයස් ගැටලු age problems father son ratio',
    updated: UPDATED_DATE_LABEL,
    isPro: false,
    icon: '⏳',
    theory: [
      { title: '1. වයස් පරතරය නියතයි', desc: 'පුද්ගලයන් දෙදෙනෙකු අතර වයස් පරතරය අතීතයේත්, වර්තමානයේත්, අනාගතයේත් කිසිවිටෙක වෙනස් නොවේ.' },
      { title: '2. අනුපාත කෙටි ක්‍රමය', desc: 'වර්තමාන වයස x ලෙස ගෙන, වසර n කට පසු නම් +n ද, පෙර නම් -n ද යොදා සමීකරණය සාදන්න.' }
    ],
    workedExample: {
      q: 'උදාහරණය: A සහ B ගේ වයස් අනුපාතය 3:5 කි. එකතුව 40 නම් A ගේ වයස?',
      steps: 'මුළු කොටස් = 3 + 5 = 8. 1 කොටසක් = 40 ÷ 8 = 5. A = 3 × 5 = අවුරුදු 15.'
    },
    practice: [
      {
        id: 't2_q1', topic: 'වයස් ගැටලු',
        q: 'මවගේ වයස දියණියගේ වයස මෙන් 3 ගුණයකි. දෙදෙනාගේ වයස් එකතුව 48 නම් දියණියගේ වයස කීයද?',
        options: ['10', '12', '14', '16'], correct: 1,
        explanation: 'දියණිය x නම් මව 3x. x + 3x = 48 → 4x = 48 → x = 12.'
      },
      {
        id: 't2_q2', topic: 'වයස් ගැටලු',
        q: 'නිමල් සහ කමල්ගේ වයස් අතර වෙනස අවුරුදු 8කි. වසර 10කට පසු ඔවුන්ගේ වයස් අතර වෙනස කීයද?',
        options: ['අවුරුදු 8', 'අවුරුදු 18', 'අවුරුදු 10', 'අවුරුදු 2'], correct: 0,
        explanation: 'පුද්ගලයන් දෙදෙනෙකුගේ වයස් පරතරය කිසිදා වෙනස් නොවේ — එය තවමත් අවුරුදු 8කි.'
      },
      {
        id: 't2_q3', topic: 'වයස් ගැටලු',
        q: 'වසර 5කට පෙර සුනිල්ගේ වයස අවුරුදු 18කි. තව වසර 7කින් ඔහුගේ වයස කීයද?',
        options: ['25', '28', '30', '32'], correct: 2,
        explanation: 'දැන් වයස = 18 + 5 = 23. තව වසර 7කින් = 23 + 7 = 30.'
      }
    ]
  },
  {
    id: 'time_speed',
    title: 'කාලය හා දුර',
    subtitle: 'Time, Distance & Speed',
    keywords: 'කාලය දුර වේගය time speed distance train',
    updated: UPDATED_DATE_LABEL,
    isPro: true,
    icon: '🚄',
    theory: [
      { title: '1. මූලික සූත්‍රය (D = S × T)', desc: 'දුර = වේගය × කාලය. කාලය = දුර ÷ වේගය.' },
      { title: '2. ඒකක පරිවර්තනය (5/18 නීතිය)', desc: 'km/h සිට m/s වලට හැරවීමට 5/18 න් ගුණ කරන්න. m/s සිට km/h වලට හැරවීමට 18/5 න් ගුණ කරන්න.' }
    ],
    workedExample: {
      q: 'උදාහරණය: 54 km/h වේගය m/s වලින් කීයද?',
      steps: '54 × (5 / 18) = 3 × 5 = 15 m/s.'
    },
    practice: [
      {
        id: 't3_q1', topic: 'කාලය හා දුර',
        q: 'පැයට කි.මී. 90ක වේගයෙන් යන දුම්රියක වේගය m/s වලින් කීයද?',
        options: ['20 m/s', '25 m/s', '30 m/s', '18 m/s'], correct: 1,
        explanation: '90 × (5 / 18) = 5 × 5 = 25 m/s.'
      },
      {
        id: 't3_q2', topic: 'කාලය හා දුර',
        q: 'පැයට කි.මී. 60ක වේගයෙන් යන බසයක් විනාඩි 45කින් ගමන් කරන දුර කොපමණද?',
        options: ['35 km', '40 km', '45 km', '50 km'], correct: 2,
        explanation: 'විනාඩි 45 = පැය 3/4. දුර = 60 × (3/4) = 45 km.'
      }
    ]
  },
  {
    id: 'directions',
    title: 'දිශාවන්',
    subtitle: 'Directions & Pythagoras',
    keywords: 'දිශාවන් directions north east pythagoras',
    updated: UPDATED_DATE_LABEL,
    isPro: true,
    icon: '🧭',
    theory: [
      { title: '1. පයිතගරස් ත්‍රික (Pythagorean Triplets)', desc: 'විභාගයේ කාලය ඉතිරි කරගන්න මේ ත්‍රික මතක තබා ගන්න: (3,4,5), (6,8,10), (5,12,13), (8,15,17).' },
      { title: '2. දකුණ / වම හැරීම්', desc: 'උතුරට මුහුණ ලා සිටින විට දකුණ = නැගෙනහිර, වම = බටහිර.' }
    ],
    workedExample: {
      q: 'උදාහරණය: උතුරට 3 km ගොස් නැගෙනහිරට 4 km ගියහොත් කෙළින් දුර?',
      steps: 'පයිතගරස් ත්‍රිකය (3, 4, 5) අනුව කෙළින් දුර = 5 km.'
    },
    practice: [
      {
        id: 't4_q1', topic: 'දිශාවන්',
        q: 'නුවන් නැගෙනහිරට කි.මී. 5ක් ගොස් උතුරට කි.මී. 12ක් ගියේය. ආරම්භක ස්ථානයේ සිට කෙළින් දුර කීයද?',
        options: ['13 km', '15 km', '17 km', '14 km'], correct: 0,
        explanation: '(5, 12, 13) පයිතගරස් ත්‍රිකය: √(5² + 12²) = √169 = 13 km.'
      },
      {
        id: 't4_q2', topic: 'දිශාවන්',
        q: 'දකුණට මුහුණ ලා සිටින අයෙක් වමට හැරුණහොත් ඔහු දැන් මුහුණ ලා සිටින දිශාව කුමක්ද?',
        options: ['බටහිර', 'නැගෙනහිර', 'උතුර', 'ගිනිකොන'], correct: 1,
        explanation: 'දකුණට මුහුණ ලා සිටින විට වම් අත පැත්ත නැගෙනහිර වේ.'
      }
    ]
  },
  {
    id: 'probability',
    title: 'සම්භාවිතාව සහ ප්‍රතිශත',
    subtitle: 'Probability & Percentages',
    keywords: 'සම්භාවිතාව ප්‍රතිශත probability percentage profit loss',
    updated: UPDATED_DATE_LABEL,
    isPro: true,
    icon: '🎲',
    theory: [
      { title: '1. සම්භාවිතා සූත්‍රය', desc: 'P(A) = අදාළ ප්‍රතිඵල ගණන ÷ සමස්ත හැකි ප්‍රතිඵල ගණන. සම්භාවිතාව හැමවිටම 0 සහ 1 අතර පවතී.' },
      { title: '2. සමාන ප්‍රතිශත වෙනස', desc: 'යමක් x% කින් වැඩි කර නැවත x% කින් අඩු කළහොත් හැමවිටම (x² / 100)% ක අඩුවීමක් සිදුවේ.' }
    ],
    workedExample: {
      q: 'උදාහරණය: සාධාරණ දාදු කැටයක් උඩ දැමූ විට 4ට වැඩි අංකයක් ලැබීමේ සම්භාවිතාව?',
      steps: '4ට වැඩි අංක = {5, 6} (2කි). මුළු අංක = 6. සම්භාවිතාව = 2/6 = 1/3.'
    },
    practice: [
      {
        id: 't5_q1', topic: 'සම්භාවිතාව සහ ප්‍රතිශත',
        q: 'සාධාරණ දාදු කැටයක් එක් වරක් උඩ දැමූ විට ඉරට්ටේ සංඛ්‍යාවක් ලැබීමේ සම්භාවිතාව කොපමණද?',
        options: ['1/6', '1/3', '1/2', '2/3'], correct: 2,
        explanation: 'ඉරට්ටේ සංඛ්‍යා {2, 4, 6} = 3කි. සම්භාවිතාව = 3/6 = 1/2.'
      },
      {
        id: 't5_q2', topic: 'සම්භාවිතාව සහ ප්‍රතිශත',
        q: 'රු. 2,500ක භාණ්ඩයකට 10%ක වට්ටමක් ලබා දුනහොත් විකුණුම් මිල කීයද?',
        options: ['රු. 2,200', 'රු. 2,250', 'රු. 2,300', 'රු. 2,400'], correct: 1,
        explanation: '10% = රු. 250. විකුණුම් මිල = 2,500 - 250 = රු. 2,250.'
      }
    ]
  },
  {
    id: 'logical_reasoning',
    title: 'තාර්කික අවබෝධය',
    subtitle: 'Logical Reasoning & Work',
    keywords: 'තාර්කික අවබෝධය logic reasoning time work',
    updated: UPDATED_DATE_LABEL,
    isPro: true,
    icon: '🧩',
    theory: [
      { title: '1. සංසන්දන රේඛා ක්‍රමය', desc: 'උස, වයස හෝ ලකුණු සංසන්දන ගැටලුවලදී වැඩි අගය ඉහළට සිටින සේ > ලකුණ භාවිතයෙන් පෙළගස්වන්න.' },
      { title: '2. මිනිස්-දින නීතිය (M₁ × D₁ = M₂ × D₂)', desc: 'මිනිසුන් ගණන × දින ගණන = මුළු වැඩ ප්‍රමාණය. දින අඩු වන විට මිනිසුන් වැඩි වේ.' }
    ],
    workedExample: {
      q: 'උදාහරණය: A, B ට වඩා උසයි. C, B ට වඩා මිටියි. D, A ට වඩා උසයි. උසම කවුද?',
      steps: 'පෙළගැස්ම: D > A > B > C. එබැවින් උසම පුද්ගලයා D වේ.'
    },
    practice: [
      {
        id: 't6_q1', topic: 'තාර්කික අවබෝධය',
        q: 'මිනිසුන් 8 දෙනෙකුට දින 15කින් නිම කළ හැකි වැඩක් දින 10කින් නිම කිරීමට මිනිසුන් කී දෙනෙකු අවශ්‍යද?',
        options: ['10', '12', '14', '16'], correct: 1,
        explanation: '8 × 15 = M × 10 → 120 = 10M → M = 12.'
      },
      {
        id: 't6_q2', topic: 'තාර්කික අවබෝධය',
        q: 'කසුන් අමල්ට වඩා වැඩිමල්ය. නුවන් කසුන්ට වඩා වැඩිමල්ය. රුවන් අමල්ට වඩා බාලය. මොවුන්ගෙන් බාලම පුද්ගලයා කවුද?',
        options: ['කසුන්', 'අමල්', 'නුවන්', 'රුවන්'], correct: 3,
        explanation: 'පෙළගැස්ම: නුවන් > කසුන් > අමල් > රුවන්. බාලම පුද්ගලයා රුවන් වේ.'
      }
    ]
  }
];

// Exam-specific model papers catalog (each linked to a valid DB paper_id)
export const MODEL_PAPERS = [
  // MSO 2026
  {
    id: 'mso_free_01',
    dbPaperId: 'paper_01',
    title: 'MSO 2026 — Diagnostic IQ පත්‍රය',
    examType: 'MSO 2026',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    note: 'කළමනාකරණ සේවා නිලධාරී (MSO) විභාගය සඳහා මූලික IQ හා වේග පරීක්ෂණය.',
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'mso_pro_02',
    dbPaperId: 'paper_02',
    title: 'MSO 2026 — විශේෂිත IQ අනුමාන පත්‍රය',
    examType: 'MSO 2026',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    note: 'MSO තරග විභාග මට්ටමේ තෝරාගත් ගණිතමය හා තාර්කික ගැටලු.',
    questions: SET_REVERSED
  },

  // SLFS 2026
  {
    id: 'slfs_free_01',
    dbPaperId: 'paper_01',
    title: 'SLFS 2026 — Diagnostic IQ පත්‍රය',
    examType: 'SLFS 2026',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    note: 'ශ්‍රී ලංකා විදේශ සේවා (SLFS) මූලික බුද්ධි පරීක්ෂණ පෙරහුරු පත්‍රය.',
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'slfs_pro_03',
    dbPaperId: 'paper_03',
    title: 'SLFS 2026 — උසස් බුද්ධි පරීක්ෂණ පත්‍රය',
    examType: 'SLFS 2026',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    note: 'විදේශ සේවා විභාග මට්ටමේ උසස් තාර්කික හා ගැටලු විසඳීමේ පත්‍රය.',
    questions: SET_SHUFFLED_A
  },

  // SLAS / SLEAS
  {
    id: 'slas_free_01',
    dbPaperId: 'paper_01',
    title: 'SLAS / SLEAS — Diagnostic IQ පත්‍රය',
    examType: 'SLAS / SLEAS',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    note: 'පරිපාලන සහ අධ්‍යාපන පරිපාලන සේවා සඳහා මූලික IQ පත්‍රය.',
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'slas_pro_03',
    dbPaperId: 'paper_03',
    title: 'SLAS / SLEAS — විශ්ලේෂණාත්මක IQ පත්‍රය',
    examType: 'SLAS / SLEAS',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    note: 'SLAS / SLEAS තරග විභාග සඳහා කාලයට අනුව සැකසූ විශේෂ පත්‍රය.',
    questions: SET_SHUFFLED_A
  },

  // IRD
  {
    id: 'ird_free_01',
    dbPaperId: 'paper_01',
    title: 'IRD — Diagnostic IQ පත්‍රය',
    examType: 'IRD (දේශීය ආදායම්)',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    note: 'දේශීය ආදායම් දෙපාර්තමේන්තු විභාගය සඳහා මූලික IQ පත්‍රය.',
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'ird_pro_04',
    dbPaperId: 'paper_04',
    title: 'IRD — ගණිතමය හා බුද්ධි පරීක්ෂණ පත්‍රය',
    examType: 'IRD (දේශීය ආදායම්)',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    note: 'ප්‍රතිශත, අනුපාත සහ තාර්කික ගැටලු ඉලක්ක කළ IRD පත්‍රය.',
    questions: SET_SHUFFLED_B
  },

  // Library Science
  {
    id: 'lib_free_01',
    dbPaperId: 'paper_01',
    title: 'පුස්තකාලයාධිපති — Diagnostic IQ පත්‍රය',
    examType: 'පුස්තකාලයාධිපති',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    note: 'පුස්තකාලයාධිපති තරග විභාගය සඳහා මූලික IQ පෙරහුරු පත්‍රය.',
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'lib_pro_04',
    dbPaperId: 'paper_04',
    title: 'පුස්තකාලයාධිපති — විශේෂ IQ අනුමාන පත්‍රය',
    examType: 'පුස්තකාලයාධිපති',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    note: 'පුස්තකාල සේවා තරග විභාග මට්ටමේ සම්පූර්ණ IQ පත්‍රය.',
    questions: SET_SHUFFLED_B
  },

  // Law Entrance
  {
    id: 'law_free_01',
    dbPaperId: 'paper_01',
    title: 'Law Entrance — Diagnostic IQ පත්‍රය',
    examType: 'Law Entrance (නීති ප්‍රවේශ)',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    note: 'නීති විද්‍යාල ප්‍රවේශ විභාගය සඳහා මූලික තාර්කික බුද්ධි පත්‍රය.',
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'law_pro_03',
    dbPaperId: 'paper_03',
    title: 'Law Entrance — තාර්කික අවබෝධය Master පත්‍රය',
    examType: 'Law Entrance (නීති ප්‍රවේශ)',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    note: 'නීති ප්‍රවේශ විභාගයේ තාර්කික හා විශ්ලේෂණ ගැටලු පෙළ.',
    questions: SET_SHUFFLED_A
  },

  // Excise
  {
    id: 'excise_free_01',
    dbPaperId: 'paper_01',
    title: 'Excise — Diagnostic IQ පත්‍රය',
    examType: 'Excise (සුරාබදු)',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    note: 'සුරාබදු නිලධාරී තරග විභාගය සඳහා මූලික IQ පත්‍රය.',
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'excise_pro_02',
    dbPaperId: 'paper_02',
    title: 'Excise — විශේෂිත IQ අනුමාන පත්‍රය',
    examType: 'Excise (සුරාබදු)',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    note: 'සුරාබදු විභාග මට්ටමේ වේගවත් ගැටලු විසඳීමේ පත්‍රය.',
    questions: SET_REVERSED
  },

  // Banking
  {
    id: 'bank_free_01',
    dbPaperId: 'paper_01',
    title: 'Banking Exams — Diagnostic IQ පත්‍රය',
    examType: 'Banking Exams (බැංකු)',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    note: 'BOC, People’s Bank, NSB ඇතුළු බැංකු විභාග සඳහා මූලික පත්‍රය.',
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'bank_pro_04',
    dbPaperId: 'paper_04',
    title: 'Banking Exams — Numerical & IQ Master පත්‍රය',
    examType: 'Banking Exams (බැංකු)',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    note: 'බැංකු තරග විභාගවල ප්‍රතිශත, ලාභ-අලාභ සහ කාල කළමනාකරණ පත්‍රය.',
    questions: SET_SHUFFLED_B
  },

  // General IQ
  {
    id: 'paper_01',
    dbPaperId: 'paper_01',
    title: 'General IQ — Diagnostic Model Paper',
    examType: 'General IQ',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    note: 'ඕනෑම රජයේ තරග විභාගයක් සඳහා මූලික Diagnostic IQ පත්‍රය.',
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'paper_04',
    dbPaperId: 'paper_04',
    title: 'General IQ — Master අනුමාන පත්‍රය',
    examType: 'General IQ',
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    note: 'සියලුම දීප ව්‍යාප්ත සේවා සඳහා සම්පූර්ණ උසස් IQ පත්‍රය.',
    questions: SET_SHUFFLED_B
  }
];

/**
 * Returns ONLY the model papers matching the user's selected exam.
 * Also supports any custom competitive exam name entered by the user.
 */
export function getPapersForExam(examName) {
  const cleanExam = (examName || 'General IQ').trim();
  const exact = MODEL_PAPERS.filter(p => p.examType === cleanExam);
  if (exact.length > 0) return exact;

  // Dynamic tailored papers for any custom competitive exam entered by user
  return [
    {
      id: 'custom_free_01',
      dbPaperId: 'paper_01',
      title: `${cleanExam} — Diagnostic IQ පත්‍රය`,
      examType: cleanExam,
      updated: UPDATED_DATE_LABEL,
      durationSec: 600,
      isPro: false,
      note: `${cleanExam} තරග විභාගය සඳහා මූලික Diagnostic IQ හා වේග පරීක්ෂණය.`,
      questions: PAPER_01_QUESTIONS
    },
    {
      id: 'custom_pro_04',
      dbPaperId: 'paper_04',
      title: `${cleanExam} — Master IQ අනුමාන පත්‍රය`,
      examType: cleanExam,
      updated: UPDATED_DATE_LABEL,
      durationSec: 600,
      isPro: true,
      note: `${cleanExam} විභාගය සඳහා උසස් මට්ටමේ සම්පූර්ණ Timed IQ පත්‍රය.`,
      questions: SET_SHUFFLED_B
    }
  ];
}

/**
 * Resolves any static or custom paper by ID (supports legacy paper_01..04 IDs too).
 */
export function getPaperById(paperId, targetExam = 'General IQ') {
  const examPapers = getPapersForExam(targetExam);
  return (
    examPapers.find(p => p.id === paperId || p.dbPaperId === paperId) ||
    MODEL_PAPERS.find(p => p.id === paperId || p.dbPaperId === paperId) ||
    examPapers[0]
  );
}

export const DAILY_SPRINT_QUESTIONS = [
  PAPER_01_QUESTIONS[0],
  PAPER_01_QUESTIONS[4],
  PAPER_01_QUESTIONS[9]
];

export const FALLBACK_LEADERBOARD = [
  { id: 'f1', nickname: 'Kavinda_SLAS', exam: 'SLAS / SLEAS', accuracy: 94, avgSpeed: 42, xp: 680, isMe: false },
  { id: 'f2', nickname: 'Nethmi_MSO', exam: 'MSO 2026', accuracy: 91, avgSpeed: 46, xp: 610, isMe: false },
  { id: 'f3', nickname: 'Dilshan_SLFS', exam: 'SLFS 2026', accuracy: 88, avgSpeed: 49, xp: 540, isMe: false },
  { id: 'f4', nickname: 'Sachini_Lib', exam: 'පුස්තකාලයාධිපති', accuracy: 86, avgSpeed: 52, xp: 470, isMe: false },
  { id: 'f5', nickname: 'Tharindu_Matara', exam: 'MSO 2026', accuracy: 83, avgSpeed: 53, xp: 410, isMe: false }
];

export const BANK_ACCOUNTS = [
  { bank: 'NSB - Matara', acc: '100046112978', name: 'I.A. Kandamby' },
  { bank: "People's Bank - Matara", acc: '152200220053766', name: 'I.A. Kandamby' },
  { bank: 'BOC - Walgama', acc: '80015989', name: 'I.A. Kandamby' },
  { bank: 'HNB - Matara', acc: '042020483757', name: 'I.A. Kandamby' }
];