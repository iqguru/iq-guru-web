/*************************************************************************
 * IQ Guru (IQ ගුරු) — Full Trilingual Curriculum (si / en / ta),
 *                     Exam-Filtered Model Papers, Daily 5-Min Pool & FAQ
 * File: js/data.js
 *************************************************************************/

import { pick } from './i18n.js';

export const UPDATED_DATE_LABEL = {
  si: '2026 දෙසැම්බර්',
  en: 'Dec 2026',
  ta: 'டிசம்பர் 2026'
};

// Fixed 9 Sri Lankan Competitive Exams (Clean values stored in DB)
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

export const EXAM_DISPLAY_LABELS = {
  'MSO 2026': {
    si: 'MSO 2026 (කළමනාකරණ සේවා)',
    en: 'MSO 2026 (Management Service)',
    ta: 'MSO 2026 (முகாமைத்துவ சேவை)'
  },
  'SLFS 2026': {
    si: 'SLFS 2026 (විදේශ සේවා)',
    en: 'SLFS 2026 (Foreign Service)',
    ta: 'SLFS 2026 (வெளிநாட்டு சேவை)'
  },
  'SLAS / SLEAS': {
    si: 'SLAS / SLEAS (පරිපාලන සේවා)',
    en: 'SLAS / SLEAS (Admin Service)',
    ta: 'SLAS / SLEAS (நிர்வாக சேவை)'
  },
  'IRD (දේශීය ආදායම්)': {
    si: 'IRD (දේශීය ආදායම්)',
    en: 'IRD (Inland Revenue)',
    ta: 'IRD (உள்நாட்டு இறைவரி)'
  },
  'පුස්තකාලයාධිපති': {
    si: 'පුස්තකාලයාධිපති (Librarian)',
    en: 'Librarian Service Exam',
    ta: 'நூலகர் சேவைத் தேர்வு'
  },
  'Law Entrance (නීති ප්‍රවේශ)': {
    si: 'Law Entrance (නීති ප්‍රවේශ)',
    en: 'Law College Entrance',
    ta: 'சட்டக் கல்லூரி நுழைவுத் தேர்வு'
  },
  'Excise (සුරාබදු)': {
    si: 'Excise (සුරාබදු නිලධාරී)',
    en: 'Excise Department Exam',
    ta: 'மதுவரித் திணைக்களத் தேர்வு'
  },
  'Banking Exams (බැංකු)': {
    si: 'Banking Exams (බැංකු විභාග)',
    en: 'Banking Exams (BOC / PB / NSB)',
    ta: 'வங்கித் தேர்வுகள் (BOC / PB / NSB)'
  },
  'General IQ': {
    si: 'General IQ (පොදු බුද්ධි පරීක්ෂණ)',
    en: 'General Competitive IQ',
    ta: 'பொது நுண்ணறிவுத் தேர்வு'
  }
};

export function getExamLabel(examKey) {
  const entry = EXAM_DISPLAY_LABELS[examKey];
  return entry ? pick(entry) : (examKey || 'General IQ');
}

export const FAQ_ITEMS = [
  {
    q: {
      si: 'මාසික සැලසුම (රු. 900/-) සහ 3-මාසික සැලසුම (රු. 2,200/-) අතර වෙනස කුමක්ද?',
      en: 'What is the difference between Monthly (Rs. 900) and 3-Month (Rs. 2,200) plans?',
      ta: 'மாதாந்திர (ரூ. 900) மற்றும் 3-மாத (ரூ. 2,200) திட்டங்களுக்கு இடையிலான வித்தியாசம் என்ன?'
    },
    a: {
      si: 'සැලසුම් දෙකෙන්ම සියලුම IQ පාඩම්, කෙටි ක්‍රම, Model Papers සහ Mistake Bank විවෘත වේ. 3-මාසික සැලසුම (රු. 2,200/-) තේරීමෙන් මසකට රු. 733/- පමණක් වැය වන අතර රු. 500/- ක ඉතිරියක් ලැබේ.',
      en: 'Both plans unlock all IQ lessons, shortcuts, timed model papers, and the Smart Mistake Bank. The 3-Month Pass (Rs. 2,200) costs only Rs. 733/month — saving you Rs. 500.',
      ta: 'இரு திட்டங்களும் அனைத்து IQ பாடங்கள், குறுக்குவழிகள், மாதிரித் தாள்கள் மற்றும் தவறுகள் வங்கியைத் திறக்கும். 3-மாத திட்டம் (ரூ. 2,200) மூலம் ரூ. 500 சேமிக்கலாம்.'
    }
  },
  {
    q: {
      si: 'යාළුවන්ට Invite කර අමතර PRO දින ලබාගන්නේ කෙසේද?',
      en: 'How do I earn +5 extra PRO days via Referrals?',
      ta: 'நண்பர்களை அழைத்து +5 கூடுதல் PRO நாட்கள் பெறுவது எப்படி?'
    },
    a: {
      si: 'PRO සැලසුම සක්‍රිය කළ සිසුන්ට Dashboard හි Invite Link එකක් හිමිවේ. එම Link එකෙන් යාළුවෙක් පළමු වරට PRO මිලදී ගත් විට යාළුවාට රු. 150/- වට්ටමක් සහ ඔබට ස්වයංක්‍රීයව අමතර PRO දින 5ක් හිමිවේ.',
      en: 'Paid PRO members unlock an Invite Link on their Dashboard. When a friend purchases their first PRO Pass via your link, they get Rs. 150/- OFF and you automatically receive +5 extra PRO days.',
      ta: 'கட்டணம் செலுத்திய PRO உறுப்பினர்களுக்கு அழைப்பு இணைப்பு கிடைக்கும். அதன் மூலம் நண்பர் முதல் முறை PRO வாங்கும்போது அவருக்கு ரூ. 150/- தள்ளுபடியும் உங்களுக்கு +5 PRO நாட்களும் கிடைக்கும்.'
    }
  },
  {
    q: {
      si: 'බැංකු රිසිට්පත (Bank Slip) යොමු කළ පසු කොපමණ වේලාවකින් PRO සක්‍රිය වේද?',
      en: 'How fast is PRO activated after uploading a Bank Slip?',
      ta: 'வங்கி ரசீதை பதிவேற்றிய எவ்வளவு நேரத்தில் PRO செயல்படும்?'
    },
    a: {
      si: 'සාමාන්‍යයෙන් විනාඩි 15ත් පැය 1ත් අතර කාලයකදී Admin මගින් පරීක්ෂා කර PRO සක්‍රිය කෙරේ. හදිසි නම් WhatsApp (070 252 9347) හරහා දැනුම් දිය හැක.',
      en: 'Usually within 15 minutes to 1 hour after Admin verification. For urgent activation, message us on WhatsApp at 070 252 9347.',
      ta: 'பொதுவாக 15 நிமிடங்கள் முதல் 1 மணி நேரத்திற்குள் Admin சரிபார்த்து PRO இயக்கப்படும். அவசரத்திற்கு WhatsApp (070 252 9347) தொடர்பு கொள்ளலாம்.'
    }
  },
  {
    q: {
      si: 'සිංහල, ඉංග්‍රීසි සහ දෙමළ භාෂා 3න්ම පාඩම් සහ ප්‍රශ්න තිබේද?',
      en: 'Are lessons and exam questions available in Sinhala, English, and Tamil?',
      ta: 'பாடங்களும் தேர்வு வினாக்களும் சிங்களம், ஆங்கிலம் மற்றும் தமிழில் உள்ளனவா?'
    },
    a: {
      si: 'ඔව්! ඉහළ Header එකේ ඇති භාෂා තේරීම (සිං / EN / த) මගින් ඕනෑම මොහොතක සියලුම පාඩම්, කෙටි ක්‍රම සහ ප්‍රශ්න පත්‍ර ඔබ කැමති භාෂාවට මාරු කළ හැක.',
      en: 'Yes! Use the language selector (සිං / EN / த) in the top header anytime to switch all lessons, shortcuts, and exam papers instantly.',
      ta: 'ஆம்! மேலே உள்ள மொழித் தேர்வை (සිං / EN / த) பயன்படுத்தி எப்போது வேண்டுமானாலும் அனைத்துப் பாடங்களையும் வினாக்களையும் உங்கள் மொழியில் மாற்றலாம்.'
    }
  }
];

export const PAPER_01_QUESTIONS = [
  {
    id: 'p1_q1',
    topic: { si: 'අංක රටා', en: 'Number Series', ta: 'எண் தொடர்கள்' },
    q: {
      si: '3, 7, 15, 31, 63, ? මෙම අංක රටාවේ ඊළඟ සංඛ්‍යාව කුමක්ද?',
      en: '3, 7, 15, 31, 63, ? What is the next number in this series?',
      ta: '3, 7, 15, 31, 63, ? இந்த எண் தொடரில் அடுத்து வரும் எண் எது?'
    },
    options: [
      { si: '125', en: '125', ta: '125' },
      { si: '127', en: '127', ta: '127' },
      { si: '129', en: '129', ta: '129' },
      { si: '131', en: '131', ta: '131' }
    ],
    correct: 1,
    explanation: {
      si: 'සෑම සංඛ්‍යාවක්ම 2න් ගුණ කර 1ක් එකතු කරන්න (×2 + 1). 63 × 2 + 1 = 127.',
      en: 'Multiply each term by 2 and add 1 (×2 + 1). 63 × 2 + 1 = 127.',
      ta: 'ஒவ்வொரு எண்ணையும் 2 ஆல் பெருக்கி 1 கூட்டவும் (×2 + 1). 63 × 2 + 1 = 127.'
    }
  },
  {
    id: 'p1_q2',
    topic: { si: 'වයස් ගැටලු', en: 'Age Problems', ta: 'வயது கணக்குகள்' },
    q: {
      si: 'පියාගේ වයස පුතාගේ වයස මෙන් 4 ගුණයකි. වසර 5කට පසු පියාගේ වයස පුතාගේ වයස මෙන් 3 ගුණයක් වේ නම්, දැනට පුතාගේ වයස කීයද?',
      en: 'A father is 4 times as old as his son. After 5 years, the father will be 3 times as old as his son. What is the son’s present age?',
      ta: 'தந்தையின் வயது மகனின் வயதைப் போல் 4 மடங்கு ஆகும். 5 ஆண்டுகளுக்குப் பிறகு தந்தையின் வயது மகனின் வயதைப் போல் 3 மடங்காக இருந்தால், மகனின் தற்போதைய வயது என்ன?'
    },
    options: [
      { si: 'අවුරුදු 8', en: '8 years', ta: '8 வயது' },
      { si: 'අවුරුදු 10', en: '10 years', ta: '10 வயது' },
      { si: 'අවුරුදු 12', en: '12 years', ta: '12 வயது' },
      { si: 'අවුරුදු 15', en: '15 years', ta: '15 வயது' }
    ],
    correct: 1,
    explanation: {
      si: 'පුතා x නම් පියා 4x. 4x + 5 = 3(x + 5) → 4x + 5 = 3x + 15 → x = අවුරුදු 10.',
      en: 'Let son = x, father = 4x. Then 4x + 5 = 3(x + 5) → 4x + 5 = 3x + 15 → x = 10 years.',
      ta: 'மகன் = x, தந்தை = 4x எனக் கொள்க. 4x + 5 = 3(x + 5) → 4x + 5 = 3x + 15 → x = 10 வயது.'
    }
  },
  {
    id: 'p1_q3',
    topic: { si: 'කාලය හා දුර', en: 'Time & Distance', ta: 'நேரம் மற்றும் தூரம்' },
    q: {
      si: 'කිලෝමීටර 216ක දුරක් පැය 3කින් ගමන් කරන මෝටර් රථයක වේගය තත්පරයට මීටර (m/s) වලින් කොපමණද?',
      en: 'A car covers 216 km in 3 hours. What is its speed in meters per second (m/s)?',
      ta: 'ஒரு கார் 216 கி.மீ தூரத்தை 3 மணி நேரத்தில் கடக்கிறது. அதன் வேகம் வினாடிக்கு மீட்டரில் (m/s) எவ்வளவு?'
    },
    options: [
      { si: '15 m/s', en: '15 m/s', ta: '15 m/s' },
      { si: '18 m/s', en: '18 m/s', ta: '18 m/s' },
      { si: '20 m/s', en: '20 m/s', ta: '20 m/s' },
      { si: '24 m/s', en: '24 m/s', ta: '24 m/s' }
    ],
    correct: 2,
    explanation: {
      si: 'වේගය = 216 ÷ 3 = 72 km/h. km/h සිට m/s වලට හැරවීමට 5/18 න් ගුණ කරන්න: 72 × (5/18) = 20 m/s.',
      en: 'Speed = 216 ÷ 3 = 72 km/h. Multiply by 5/18 to convert to m/s: 72 × (5/18) = 20 m/s.',
      ta: 'வேகம் = 216 ÷ 3 = 72 km/h. m/s ஆக மாற்ற 5/18 ஆல் பெருக்கவும்: 72 × (5/18) = 20 m/s.'
    }
  },
  {
    id: 'p1_q4',
    topic: { si: 'දිශාවන්', en: 'Directions', ta: 'திசைகள்' },
    q: {
      si: 'කමල් උතුරට කි.මී. 6ක් ගොස් නැගෙනහිරට හැරී කි.මී. 8ක් ගමන් කළේය. දැන් ඔහු ආරම්භක ස්ථානයේ සිට කොපමණ කෙළින් දුරකින් සිටීද?',
      en: 'Kamal walks 6 km North, then turns East and walks 8 km. What is his straight-line distance from the starting point?',
      ta: 'கமல் வடக்கு நோக்கி 6 கி.மீ நடந்து, பின்னர் கிழக்கு நோக்கித் திரும்பி 8 கி.மீ நடந்தார். ஆரம்ப இடத்திலிருந்து அவர் எவ்வளவு நேரடித் தூரத்தில் உள்ளார்?'
    },
    options: [
      { si: 'කි.මී. 10', en: '10 km', ta: '10 கி.மீ' },
      { si: 'කි.මී. 12', en: '12 km', ta: '12 கி.மீ' },
      { si: 'කි.මී. 14', en: '14 km', ta: '14 கி.மீ' },
      { si: 'කි.මී. 9', en: '9 km', ta: '9 கி.மீ' }
    ],
    correct: 0,
    explanation: {
      si: 'පයිතගරස් ත්‍රිකය (6, 8, 10): √(6² + 8²) = √(36 + 64) = √100 = කි.මී. 10.',
      en: 'Pythagorean triplet (6, 8, 10): √(6² + 8²) = √(36 + 64) = √100 = 10 km.',
      ta: 'பிதாகரஸ் மும்மை (6, 8, 10): √(6² + 8²) = √(36 + 64) = √100 = 10 கி.மீ.'
    }
  },
  {
    id: 'p1_q5',
    topic: { si: 'ප්‍රතිශත', en: 'Percentages', ta: 'சதவீதம்' },
    q: {
      si: 'භාණ්ඩයක මිල 20%කින් වැඩි කර පසුව නව මිලෙන් 20%ක වට්ටමක් ලබා දුනහොත් මුල් මිලට සිදුවන වෙනස කුමක්ද?',
      en: 'The price of an item is increased by 20% and then decreased by 20%. What is the net change in price?',
      ta: 'ஒரு பொருளின் விலை 20% அதிகரிக்கப்பட்டு பின்னர் புதிய விலையில் 20% தள்ளுபடி செய்யப்பட்டால், அசல் விலையில் ஏற்படும் மாற்றம் என்ன?'
    },
    options: [
      { si: 'වෙනසක් නැත', en: 'No change', ta: 'மாற்றமில்லை' },
      { si: '4% වැඩි වීමක්', en: '4% increase', ta: '4% அதிகரிப்பு' },
      { si: '4% අඩු වීමක්', en: '4% decrease', ta: '4% குறைவு' },
      { si: '2% අඩු වීමක්', en: '2% decrease', ta: '2% குறைவு' }
    ],
    correct: 2,
    explanation: {
      si: 'සමාන x% කින් වැඩි කර අඩු කළ විට හැමවිටම (x² / 100)% අඩු වේ. 20² / 100 = 4% අඩු වීමක්.',
      en: 'Equal +x% and -x% always yields a net decrease of (x² / 100)%. 20² / 100 = 4% decrease.',
      ta: 'ஒரே x% அதிகரித்து குறைத்தால் எப்போதும் (x² / 100)% குறையும். 20² / 100 = 4% குறைவு.'
    }
  },
  {
    id: 'p1_q6',
    topic: { si: 'කාලය හා වැඩ', en: 'Time & Work', ta: 'நேரம் மற்றும் வேலை' },
    q: {
      si: 'A ට වැඩක් කිරීමට දින 10ක් ද, B ට එම වැඩයම කිරීමට දින 15ක් ද ගත වේ. දෙදෙනාම එක්ව එම වැඩය කළහොත් දින කීයක් ගත වේද?',
      en: 'A can finish a task in 10 days and B can finish the same task in 15 days. How many days will they take working together?',
      ta: 'A ஒரு வேலையை 10 நாட்களிலும், B அதே வேலையை 15 நாட்களிலும் முடிப்பார். இருவரும் சேர்ந்து அந்த வேலையை எத்தனை நாட்களில் முடிப்பார்கள்?'
    },
    options: [
      { si: 'දින 5', en: '5 days', ta: '5 நாட்கள்' },
      { si: 'දින 6', en: '6 days', ta: '6 நாட்கள்' },
      { si: 'දින 8', en: '8 days', ta: '8 நாட்கள்' },
      { si: 'දින 12.5', en: '12.5 days', ta: '12.5 நாட்கள்' }
    ],
    correct: 1,
    explanation: {
      si: 'කෙටි ක්‍රමය: (A × B) ÷ (A + B) = (10 × 15) ÷ (10 + 15) = 150 ÷ 25 = දින 6.',
      en: 'Shortcut: (A × B) ÷ (A + B) = (10 × 15) ÷ (10 + 15) = 150 ÷ 25 = 6 days.',
      ta: 'குறுக்குவழி: (A × B) ÷ (A + B) = (10 × 15) ÷ (10 + 15) = 150 ÷ 25 = 6 நாட்கள்.'
    }
  },
  {
    id: 'p1_q7',
    topic: { si: 'අනුපාත', en: 'Ratios', ta: 'விகிதங்கள்' },
    q: {
      si: 'රු. 3,600ක මුදලක් A සහ B අතර 4 : 5 අනුපාතයට බෙදා දුනහොත් B ට ලැබෙන මුදල කොපමණද?',
      en: 'If Rs. 3,600 is divided between A and B in the ratio 4 : 5, how much does B receive?',
      ta: 'ரூ. 3,600 பணம் A மற்றும் B இடையே 4 : 5 என்ற விகிதத்தில் பிரித்துக் கொடுக்கப்பட்டால், B க்குக் கிடைக்கும் தொகை எவ்வளவு?'
    },
    options: [
      { si: 'රු. 1,600', en: 'Rs. 1,600', ta: 'ரூ. 1,600' },
      { si: 'රු. 1,800', en: 'Rs. 1,800', ta: 'ரூ. 1,800' },
      { si: 'රු. 2,000', en: 'Rs. 2,000', ta: 'ரூ. 2,000' },
      { si: 'රු. 2,400', en: 'Rs. 2,400', ta: 'ரூ. 2,400' }
    ],
    correct: 2,
    explanation: {
      si: 'මුළු කොටස් = 4 + 5 = 9. 1 කොටසක් = 3,600 ÷ 9 = රු. 400. B ට කොටස් 5ක් = 5 × 400 = රු. 2,000.',
      en: 'Total parts = 4 + 5 = 9. One part = 3,600 ÷ 9 = Rs. 400. B’s share = 5 × 400 = Rs. 2,000.',
      ta: 'மொத்த பங்குகள் = 4 + 5 = 9. 1 பங்கு = 3,600 ÷ 9 = ரூ. 400. B இன் பங்கு = 5 × 400 = ரூ. 2,000.'
    }
  },
  {
    id: 'p1_q8',
    topic: { si: 'දින දර්ශන', en: 'Calendar', ta: 'நாட்காட்டி' },
    q: {
      si: '2026 ජනවාරි 1 වනදා බ්‍රහස්පතින්දා නම්, 2026 ජනවාරි 31 වනදා කවර දවසක්ද?',
      en: 'If January 1, 2026 is a Thursday, what day of the week is January 31, 2026?',
      ta: '2026 ஜனவரி 1 வியாழக்கிழமை என்றால், 2026 ஜனவரி 31 எந்தக் கிழமை?'
    },
    options: [
      { si: 'සිකුරාදා', en: 'Friday', ta: 'வெள்ளி' },
      { si: 'සෙනසුරාදා', en: 'Saturday', ta: 'சனி' },
      { si: 'ඉරිදා', en: 'Sunday', ta: 'ஞாயிறு' },
      { si: 'බදාදා', en: 'Wednesday', ta: 'புதன்' }
    ],
    correct: 1,
    explanation: {
      si: 'වෙනස දින 30කි. 30 ÷ 7 = ඉතිරිය දින 2කි. බ්‍රහස්පතින්දා + දින 2 = සෙනසුරාදා.',
      en: 'Difference is 30 days. 30 ÷ 7 leaves remainder 2. Thursday + 2 days = Saturday.',
      ta: 'வித்தியாசம் 30 நாட்கள். 30 ÷ 7 மீதி 2 நாட்கள். வியாழன் + 2 நாட்கள் = சனிக்கிழமை.'
    }
  },
  {
    id: 'p1_q9',
    topic: { si: 'ලාභ හා අලාභ', en: 'Profit & Loss', ta: 'லாபம் & நட்டம்' },
    q: {
      si: 'රු. 1,600කට මිලදී ගත් භාණ්ඩයක් රු. 2,000කට විකුණූ විට ලැබෙන ලාභ ප්‍රතිශතය කොපමණද?',
      en: 'An item bought for Rs. 1,600 is sold for Rs. 2,000. What is the profit percentage?',
      ta: 'ரூ. 1,600 க்கு வாங்கிய ஒரு பொருளை ரூ. 2,000 க்கு விற்றால் கிடைக்கும் லாப சதவீதம் எவ்வளவு?'
    },
    options: [
      { si: '20%', en: '20%', ta: '20%' },
      { si: '25%', en: '25%', ta: '25%' },
      { si: '30%', en: '30%', ta: '30%' },
      { si: '40%', en: '40%', ta: '40%' }
    ],
    correct: 1,
    explanation: {
      si: 'ලාභය = 2,000 - 1,600 = රු. 400. ලාභ % = (400 ÷ 1,600) × 100 = 25%.',
      en: 'Profit = 2,000 - 1,600 = Rs. 400. Profit % = (400 ÷ 1,600) × 100 = 25%.',
      ta: 'லாபம் = 2,000 - 1,600 = ரூ. 400. லாப % = (400 ÷ 1,600) × 100 = 25%.'
    }
  },
  {
    id: 'p1_q10',
    topic: { si: 'තාර්කික අවබෝධය', en: 'Logical Reasoning', ta: 'தர்க்க அறிவு' },
    q: {
      si: 'රැස්වීමකට පැමිණි පුද්ගලයන් 10 දෙනෙකු එකිනෙකාට එක් වරක් බැගින් අතට අත දුනහොත් මුළු අතට අත දීම් ගණන කීයද?',
      en: 'If 10 people at a meeting shake hands with each other exactly once, how many handshakes occur in total?',
      ta: 'ஒரு கூட்டத்தில் உள்ள 10 நபர்கள் ஒருவருக்கொருவர் ஒருமுறை கைகுலுக்கினால், மொத்தம் எத்தனை கைகுலுக்கல்கள் நடைபெறும்?'
    },
    options: [
      { si: '40', en: '40', ta: '40' },
      { si: '45', en: '45', ta: '45' },
      { si: '50', en: '50', ta: '50' },
      { si: '90', en: '90', ta: '90' }
    ],
    correct: 1,
    explanation: {
      si: 'කෙටි ක්‍රමය: n(n - 1) ÷ 2 = (10 × 9) ÷ 2 = 45.',
      en: 'Shortcut formula: n(n - 1) ÷ 2 = (10 × 9) ÷ 2 = 45.',
      ta: 'குறுக்குவழி: n(n - 1) ÷ 2 = (10 × 9) ÷ 2 = 45.'
    }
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
    title: { si: 'අංක රටා', en: 'Number Series', ta: 'எண் தொடர்கள்' },
    subtitle: { si: 'Number Series', en: 'Patterns & Sequences', ta: 'எண் வரிசை முறைகள்' },
    keywords: 'අංක රටා number series sequence math எண் தொடர்',
    updated: UPDATED_DATE_LABEL,
    isPro: false,
    icon: '🔢',
    theory: [
      {
        title: {
          si: '1. වෙනස්කම් රටාව (Difference Pattern)',
          en: '1. Difference Pattern',
          ta: '1. வித்தியாச முறை (Difference Pattern)'
        },
        desc: {
          si: 'අනුයාත සංඛ්‍යා දෙකක් අතර වෙනස සොයන්න. එය නියතයක්, වර්ග සංඛ්‍යා හෝ ඉරට්ටේ සංඛ්‍යා විය හැක.',
          en: 'Find the gap between consecutive numbers. It often follows a constant step, squares, or even/odd sequences.',
          ta: 'அடுத்தடுத்த இரண்டு எண்களுக்கு இடையிலான வித்தியாசத்தைக் காண்க. அது மாறிலி, வர்க்க எண் அல்லது இரட்டை எண்ணாக இருக்கலாம்.'
        }
      },
      {
        title: {
          si: '2. ගුණ කිරීම + එකතු කිරීම (×n ± k)',
          en: '2. Multiply & Adjust (×n ± k)',
          ta: '2. பெருக்கல் + கூட்டல் (×n ± k)'
        },
        desc: {
          si: 'සංඛ්‍යා වේගයෙන් වැඩි වේ නම් ×2+1, ×2-1, ×3+1 වැනි රටා පරීක්ෂා කරන්න.',
          en: 'When numbers grow rapidly, test patterns like ×2+1, ×2-1, or ×3+1.',
          ta: 'எண்கள் வேகமாக அதிகரித்தால் ×2+1, ×2-1, ×3+1 போன்ற முறைகளைச் சோதிக்கவும்.'
        }
      }
    ],
    workedExample: {
      q: {
        si: 'උදාහරණය: 2, 6, 14, 30, ?',
        en: 'Example: 2, 6, 14, 30, ?',
        ta: 'உதாரணம்: 2, 6, 14, 30, ?'
      },
      steps: {
        si: 'වෙනස්කම්: +4, +8, +16... ඊළඟ වෙනස +32 වේ. 30 + 32 = 62 (හෝ ×2 + 2 ක්‍රමය).',
        en: 'Differences: +4, +8, +16... Next difference is +32. 30 + 32 = 62 (or ×2 + 2).',
        ta: 'வித்தியாசம்: +4, +8, +16... அடுத்த வித்தியாசம் +32. எனவே 30 + 32 = 62 (அல்லது ×2 + 2).'
      }
    },
    practice: [
      {
        id: 't1_q1',
        topic: { si: 'අංක රටා', en: 'Number Series', ta: 'எண் தொடர்கள்' },
        q: {
          si: '5, 11, 23, 47, ? ඊළඟ සංඛ්‍යාව කුමක්ද?',
          en: '5, 11, 23, 47, ? What is the next number?',
          ta: '5, 11, 23, 47, ? அடுத்து வரும் எண் எது?'
        },
        options: [
          { si: '91', en: '91', ta: '91' },
          { si: '95', en: '95', ta: '95' },
          { si: '96', en: '96', ta: '96' },
          { si: '99', en: '99', ta: '99' }
        ],
        correct: 1,
        explanation: {
          si: '×2 + 1 රටාව. 47 × 2 + 1 = 95.',
          en: 'Pattern is ×2 + 1. 47 × 2 + 1 = 95.',
          ta: 'முறை: ×2 + 1. 47 × 2 + 1 = 95.'
        }
      },
      {
        id: 't1_q2',
        topic: { si: 'අංක රටා', en: 'Number Series', ta: 'எண் தொடர்கள்' },
        q: {
          si: '4, 9, 16, 25, 36, ? ඊළඟ සංඛ්‍යාව කුමක්ද?',
          en: '4, 9, 16, 25, 36, ? What is the next number?',
          ta: '4, 9, 16, 25, 36, ? அடுத்து வரும் எண் எது?'
        },
        options: [
          { si: '42', en: '42', ta: '42' },
          { si: '48', en: '48', ta: '48' },
          { si: '49', en: '49', ta: '49' },
          { si: '64', en: '64', ta: '64' }
        ],
        correct: 2,
        explanation: {
          si: 'වර්ග සංඛ්‍යා රටාව: 2², 3², 4², 5², 6², 7² = 49.',
          en: 'Perfect squares: 2², 3², 4², 5², 6², 7² = 49.',
          ta: 'வர்க்க எண் தொடர்: 2², 3², 4², 5², 6², 7² = 49.'
        }
      },
      {
        id: 't1_q3',
        topic: { si: 'අංක රටා', en: 'Number Series', ta: 'எண் தொடர்கள்' },
        q: {
          si: '100, 95, 85, 70, 50, ? ඊළඟ සංඛ්‍යාව කුමක්ද?',
          en: '100, 95, 85, 70, 50, ? What is the next number?',
          ta: '100, 95, 85, 70, 50, ? அடுத்து வரும் எண் எது?'
        },
        options: [
          { si: '25', en: '25', ta: '25' },
          { si: '30', en: '30', ta: '30' },
          { si: '35', en: '35', ta: '35' },
          { si: '20', en: '20', ta: '20' }
        ],
        correct: 0,
        explanation: {
          si: 'අඩුවන වෙනස්කම්: -5, -10, -15, -20, ඊළඟට -25. 50 - 25 = 25.',
          en: 'Decreasing steps: -5, -10, -15, -20, then -25. 50 - 25 = 25.',
          ta: 'குறையும் வித்தியாசம்: -5, -10, -15, -20, அடுத்து -25. 50 - 25 = 25.'
        }
      }
    ]
  },
  {
    id: 'age_problems',
    title: { si: 'වයස් ගැටලු', en: 'Age Problems', ta: 'வயது கணக்குகள்' },
    subtitle: { si: 'Age Problems', en: 'Ratio & Age Equations', ta: 'விகிதம் மற்றும் வயது' },
    keywords: 'වයස් ගැටලු age problems father son ratio வயது',
    updated: UPDATED_DATE_LABEL,
    isPro: false,
    icon: '⏳',
    theory: [
      {
        title: {
          si: '1. වයස් පරතරය නියතයි',
          en: '1. Age Difference Never Changes',
          ta: '1. வயது வித்தியாசம் மாறாது'
        },
        desc: {
          si: 'පුද්ගලයන් දෙදෙනෙකු අතර වයස් පරතරය අතීතයේත්, වර්තමානයේත්, අනාගතයේත් කිසිවිටෙක වෙනස් නොවේ.',
          en: 'The age difference between two people stays identical in the past, present, and future.',
          ta: 'இரு நபர்களுக்கு இடையிலான வயது வித்தியாசம் கடந்த காலம், நிகழ்காலம், எதிர்காலம் என எப்போதும் மாறாது.'
        }
      },
      {
        title: {
          si: '2. අනුපාත කෙටි ක්‍රමය',
          en: '2. Quick Ratio Equation',
          ta: '2. விகித குறுக்குவழி'
        },
        desc: {
          si: 'වර්තමාන වයස x ලෙස ගෙන, වසර n කට පසු නම් +n ද, පෙර නම් -n ද යොදා සමීකරණය සාදන්න.',
          en: 'Set present age as x. Add +n for n years later, and subtract -n for n years ago.',
          ta: 'தற்போதைய வயதை x என எடுத்து, n ஆண்டுகளுக்குப் பிறகு +n மற்றும் முன்பு -n எனச் சமன்பாடு அமைக்கவும்.'
        }
      }
    ],
    workedExample: {
      q: {
        si: 'උදාහරණය: A සහ B ගේ වයස් අනුපාතය 3:5 කි. එකතුව 40 නම් A ගේ වයස?',
        en: 'Example: Ages of A and B are in ratio 3:5 and sum to 40. Find A’s age.',
        ta: 'உதாரணம்: A, B வயது விகிதம் 3:5. கூட்டுத்தொகை 40 எனில் A இன் வயது?'
      },
      steps: {
        si: 'මුළු කොටස් = 3 + 5 = 8. 1 කොටසක් = 40 ÷ 8 = 5. A = 3 × 5 = අවුරුදු 15.',
        en: 'Total parts = 3 + 5 = 8. One part = 40 ÷ 8 = 5. A = 3 × 5 = 15 years.',
        ta: 'மொத்த பங்கு = 3 + 5 = 8. 1 பங்கு = 40 ÷ 8 = 5. A = 3 × 5 = 15 வயது.'
      }
    },
    practice: [
      {
        id: 't2_q1',
        topic: { si: 'වයස් ගැටලු', en: 'Age Problems', ta: 'வயது கணக்குகள்' },
        q: {
          si: 'මවගේ වයස දියණියගේ වයස මෙන් 3 ගුණයකි. දෙදෙනාගේ වයස් එකතුව 48 නම් දියණියගේ වයස කීයද?',
          en: 'A mother is 3 times as old as her daughter. If their combined age is 48, how old is the daughter?',
          ta: 'தாயின் வயது மகளின் வயதைப் போல் 3 மடங்கு. இருவரின் வயது கூட்டுத்தொகை 48 எனில் மகளின் வயது என்ன?'
        },
        options: [
          { si: '10', en: '10', ta: '10' },
          { si: '12', en: '12', ta: '12' },
          { si: '14', en: '14', ta: '14' },
          { si: '16', en: '16', ta: '16' }
        ],
        correct: 1,
        explanation: {
          si: 'දියණිය x නම් මව 3x. x + 3x = 48 → 4x = 48 → x = 12.',
          en: 'Daughter = x, mother = 3x. x + 3x = 48 → 4x = 48 → x = 12.',
          ta: 'மகள் = x, தாய் = 3x. x + 3x = 48 → 4x = 48 → x = 12.'
        }
      },
      {
        id: 't2_q2',
        topic: { si: 'වයස් ගැටලු', en: 'Age Problems', ta: 'வயது கணக்குகள்' },
        q: {
          si: 'නිමල් සහ කමල්ගේ වයස් අතර වෙනස අවුරුදු 8කි. වසර 10කට පසු ඔවුන්ගේ වයස් අතර වෙනස කීයද?',
          en: 'The age difference between Nimal and Kamal is 8 years. What will their age difference be after 10 years?',
          ta: 'நிமல் மற்றும் கமல் இடையிலான வயது வித்தியாசம் 8 ஆண்டுகள். 10 ஆண்டுகளுக்குப் பிறகு அவர்களின் வயது வித்தியாசம் என்ன?'
        },
        options: [
          { si: 'අවුරුදු 8', en: '8 years', ta: '8 ஆண்டுகள்' },
          { si: 'අවුරුදු 18', en: '18 years', ta: '18 ஆண்டுகள்' },
          { si: 'අවුරුදු 10', en: '10 years', ta: '10 ஆண்டுகள்' },
          { si: 'අවුරුදු 2', en: '2 years', ta: '2 ஆண்டுகள்' }
        ],
        correct: 0,
        explanation: {
          si: 'පුද්ගලයන් දෙදෙනෙකුගේ වයස් පරතරය කිසිදා වෙනස් නොවේ — එය තවමත් අවුරුදු 8කි.',
          en: 'Age difference between two people never changes — it remains 8 years.',
          ta: 'இருவரின் வயது வித்தியாசம் எப்போதும் மாறாது — அது இன்னும் 8 ஆண்டுகளே.'
        }
      },
      {
        id: 't2_q3',
        topic: { si: 'වයස් ගැටලු', en: 'Age Problems', ta: 'வயது கணக்குகள்' },
        q: {
          si: 'වසර 5කට පෙර සුනිල්ගේ වයස අවුරුදු 18කි. තව වසර 7කින් ඔහුගේ වයස කීයද?',
          en: 'Five years ago, Sunil was 18 years old. How old will he be 7 years from now?',
          ta: '5 ஆண்டுகளுக்கு முன்பு சுனிலின் வயது 18. இன்னும் 7 ஆண்டுகளில் அவரது வயது என்ன?'
        },
        options: [
          { si: '25', en: '25', ta: '25' },
          { si: '28', en: '28', ta: '28' },
          { si: '30', en: '30', ta: '30' },
          { si: '32', en: '32', ta: '32' }
        ],
        correct: 2,
        explanation: {
          si: 'දැන් වයස = 18 + 5 = 23. තව වසර 7කින් = 23 + 7 = 30.',
          en: 'Present age = 18 + 5 = 23. In 7 years = 23 + 7 = 30.',
          ta: 'தற்போதைய வயது = 18 + 5 = 23. 7 ஆண்டுகளில் = 23 + 7 = 30.'
        }
      }
    ]
  },
  {
    id: 'time_speed',
    title: { si: 'කාලය හා දුර', en: 'Time, Distance & Speed', ta: 'நேரம், தூரம் & வேகம்' },
    subtitle: { si: 'Time, Distance & Speed', en: '5/18 Conversion & Trains', ta: 'வேக மாற்றம் & ரயில் கணக்குகள்' },
    keywords: 'කාලය දුර වේගය time speed distance train நேரம் வேகம்',
    updated: UPDATED_DATE_LABEL,
    isPro: true,
    icon: '🚄',
    theory: [
      {
        title: {
          si: '1. මූලික සූත්‍රය (D = S × T)',
          en: '1. Core Formula (D = S × T)',
          ta: '1. அடிப்படைச் சூத்திரம் (D = S × T)'
        },
        desc: {
          si: 'දුර = වේගය × කාලය. කාලය = දුර ÷ වේගය.',
          en: 'Distance = Speed × Time. Time = Distance ÷ Speed.',
          ta: 'தூரம் = வேகம் × நேரம். நேரம் = தூரம் ÷ வேகம்.'
        }
      },
      {
        title: {
          si: '2. ඒකක පරිවර්තනය (5/18 නීතිය)',
          en: '2. Unit Conversion (5/18 Rule)',
          ta: '2. அலகு மாற்றம் (5/18 விதி)'
        },
        desc: {
          si: 'km/h සිට m/s වලට හැරවීමට 5/18 න් ගුණ කරන්න. m/s සිට km/h වලට 18/5 න් ගුණ කරන්න.',
          en: 'Multiply km/h by 5/18 to get m/s. Multiply m/s by 18/5 to get km/h.',
          ta: 'km/h ஐ m/s ஆக மாற்ற 5/18 ஆல் பெருக்கவும். m/s ஐ km/h ஆக மாற்ற 18/5 ஆல் பெருக்கவும்.'
        }
      }
    ],
    workedExample: {
      q: {
        si: 'උදාහරණය: 54 km/h වේගය m/s වලින් කීයද?',
        en: 'Example: Convert 54 km/h into m/s.',
        ta: 'உதாரணம்: 54 km/h வேகத்தை m/s ஆக மாற்றுக.'
      },
      steps: {
        si: '54 × (5 / 18) = 3 × 5 = 15 m/s.',
        en: '54 × (5 / 18) = 3 × 5 = 15 m/s.',
        ta: '54 × (5 / 18) = 3 × 5 = 15 m/s.'
      }
    },
    practice: [
      {
        id: 't3_q1',
        topic: { si: 'කාලය හා දුර', en: 'Time & Distance', ta: 'நேரம் & தூரம்' },
        q: {
          si: 'පැයට කි.මී. 90ක වේගයෙන් යන දුම්රියක වේගය m/s වලින් කීයද?',
          en: 'What is the speed in m/s of a train travelling at 90 km/h?',
          ta: 'மணிக்கு 90 கி.மீ வேகத்தில் செல்லும் ரயிலின் வேகம் m/s இல் எவ்வளவு?'
        },
        options: [
          { si: '20 m/s', en: '20 m/s', ta: '20 m/s' },
          { si: '25 m/s', en: '25 m/s', ta: '25 m/s' },
          { si: '30 m/s', en: '30 m/s', ta: '30 m/s' },
          { si: '18 m/s', en: '18 m/s', ta: '18 m/s' }
        ],
        correct: 1,
        explanation: {
          si: '90 × (5 / 18) = 5 × 5 = 25 m/s.',
          en: '90 × (5 / 18) = 5 × 5 = 25 m/s.',
          ta: '90 × (5 / 18) = 5 × 5 = 25 m/s.'
        }
      },
      {
        id: 't3_q2',
        topic: { si: 'කාලය හා දුර', en: 'Time & Distance', ta: 'நேரம் & தூரம்' },
        q: {
          si: 'පැයට කි.මී. 60ක වේගයෙන් යන බසයක් විනාඩි 45කින් ගමන් කරන දුර කොපමණද?',
          en: 'How far does a bus travelling at 60 km/h go in 45 minutes?',
          ta: 'மணிக்கு 60 கி.மீ வேகத்தில் செல்லும் பேருந்து 45 நிமிடங்களில் கடக்கும் தூரம் எவ்வளவு?'
        },
        options: [
          { si: '35 km', en: '35 km', ta: '35 கி.மீ' },
          { si: '40 km', en: '40 km', ta: '40 கி.மீ' },
          { si: '45 km', en: '45 km', ta: '45 கி.மீ' },
          { si: '50 km', en: '50 km', ta: '50 கி.மீ' }
        ],
        correct: 2,
        explanation: {
          si: 'විනාඩි 45 = පැය 3/4. දුර = 60 × (3/4) = 45 km.',
          en: '45 minutes = 3/4 hour. Distance = 60 × (3/4) = 45 km.',
          ta: '45 நிமிடம் = 3/4 மணி. தூரம் = 60 × (3/4) = 45 கி.மீ.'
        }
      }
    ]
  },
  {
    id: 'directions',
    title: { si: 'දිශාවන්', en: 'Directions & Pythagoras', ta: 'திசைகள் & பிதாகரஸ்' },
    subtitle: { si: 'Directions & Pythagoras', en: 'Triplets & Turns', ta: 'திசை மாற்றங்கள்' },
    keywords: 'දිශාවන් directions north east pythagoras திசைகள்',
    updated: UPDATED_DATE_LABEL,
    isPro: true,
    icon: '🧭',
    theory: [
      {
        title: {
          si: '1. පයිතගරස් ත්‍රික (Pythagorean Triplets)',
          en: '1. Pythagorean Triplets',
          ta: '1. பிதாகரஸ் மும்மைகள்'
        },
        desc: {
          si: 'විභාගයේ කාලය ඉතිරි කරගන්න මේ ත්‍රික මතක තබා ගන්න: (3,4,5), (6,8,10), (5,12,13), (8,15,17).',
          en: 'Memorize common right-triangle triplets to save exam time: (3,4,5), (6,8,10), (5,12,13), (8,15,17).',
          ta: 'நேரத்தைச் சேமிக்க இவற்றை நினைவில் கொள்க: (3,4,5), (6,8,10), (5,12,13), (8,15,17).'
        }
      },
      {
        title: {
          si: '2. දකුණ / වම හැරීම්',
          en: '2. Right & Left Turns',
          ta: '2. வலது / இடது திருப்பங்கள்'
        },
        desc: {
          si: 'උතුරට මුහුණ ලා සිටින විට දකුණ = නැගෙනහිර, වම = බටහිර. දකුණට මුහුණ ලා සිටින විට වම = නැගෙනහිර.',
          en: 'Facing North: Right = East, Left = West. Facing South: Left = East, Right = West.',
          ta: 'வடக்கு நோக்கி: வலது = கிழக்கு, இடது = மேற்கு. தெற்கு நோக்கி: இடது = கிழக்கு, வலது = மேற்கு.'
        }
      }
    ],
    workedExample: {
      q: {
        si: 'උදාහරණය: උතුරට 3 km ගොස් නැගෙනහිරට 4 km ගියහොත් කෙළින් දුර?',
        en: 'Example: Walk 3 km North, then 4 km East. Find straight-line distance.',
        ta: 'உதாரணம்: வடக்கே 3 கி.மீ, பின்னர் கிழக்கே 4 கி.மீ சென்றால் நேரடித் தூரம்?'
      },
      steps: {
        si: 'පයිතගරස් ත්‍රිකය (3, 4, 5) අනුව කෙළින් දුර = 5 km.',
        en: 'Using Pythagorean triplet (3, 4, 5), direct distance = 5 km.',
        ta: 'பிதாகரஸ் மும்மை (3, 4, 5) படி நேரடித் தூரம் = 5 கி.மீ.'
      }
    },
    practice: [
      {
        id: 't4_q1',
        topic: { si: 'දිශාවන්', en: 'Directions', ta: 'திசைகள்' },
        q: {
          si: 'නුවන් නැගෙනහිරට කි.මී. 5ක් ගොස් උතුරට කි.මී. 12ක් ගියේය. ආරම්භක ස්ථානයේ සිට කෙළින් දුර කීයද?',
          en: 'Nuwan walks 5 km East and then 12 km North. What is the shortest distance from the start?',
          ta: 'நுவன் கிழக்கே 5 கி.மீ நடந்து, பின்னர் வடக்கே 12 கி.மீ சென்றார். ஆரம்ப இடத்திலிருந்து நேரடித் தூரம் என்ன?'
        },
        options: [
          { si: '13 km', en: '13 km', ta: '13 கி.மீ' },
          { si: '15 km', en: '15 km', ta: '15 கி.மீ' },
          { si: '17 km', en: '17 km', ta: '17 கி.மீ' },
          { si: '14 km', en: '14 km', ta: '14 கி.மீ' }
        ],
        correct: 0,
        explanation: {
          si: '(5, 12, 13) පයිතගරස් ත්‍රිකය: √(5² + 12²) = √169 = 13 km.',
          en: '(5, 12, 13) triplet: √(5² + 12²) = √169 = 13 km.',
          ta: '(5, 12, 13) பிதாகரஸ் மும்மை: √(5² + 12²) = √169 = 13 கி.மீ.'
        }
      },
      {
        id: 't4_q2',
        topic: { si: 'දිශාවන්', en: 'Directions', ta: 'திசைகள்' },
        q: {
          si: 'දකුණට මුහුණ ලා සිටින අයෙක් වමට හැරුණහොත් ඔහු දැන් මුහුණ ලා සිටින දිශාව කුමක්ද?',
          en: 'If a person facing South turns left, which direction are they facing now?',
          ta: 'தெற்கு நோக்கி நிற்கும் ஒருவர் இடதுபுறம் திரும்பினால், அவர் இப்போது எந்தத் திசையை நோக்கி இருப்பார்?'
        },
        options: [
          { si: 'බටහිර', en: 'West', ta: 'மேற்கு' },
          { si: 'නැගෙනහිර', en: 'East', ta: 'கிழக்கு' },
          { si: 'උතුර', en: 'North', ta: 'வடக்கு' },
          { si: 'ගිනිකොන', en: 'South-East', ta: 'தென்கிழக்கு' }
        ],
        correct: 1,
        explanation: {
          si: 'දකුණට මුහුණ ලා සිටින විට වම් අත පැත්ත නැගෙනහිර වේ.',
          en: 'When facing South, turning left points directly East.',
          ta: 'தெற்கு நோக்கி நிற்கும்போது இடதுபுறம் கிழக்குத் திசையாகும்.'
        }
      }
    ]
  },
  {
    id: 'probability',
    title: { si: 'සම්භාවිතාව සහ ප්‍රතිශත', en: 'Probability & Percentages', ta: 'நிகழ்தகவு & சதவீதம்' },
    subtitle: { si: 'Probability & Percentages', en: 'Dice, Discounts & Net Change', ta: 'பகடை, தள்ளுபடி & சதவீதம்' },
    keywords: 'සම්භාවිතාව ප්‍රතිශත probability percentage profit loss நிகழ்தகவு சதவீதம்',
    updated: UPDATED_DATE_LABEL,
    isPro: true,
    icon: '🎲',
    theory: [
      {
        title: {
          si: '1. සම්භාවිතා සූත්‍රය',
          en: '1. Probability Formula',
          ta: '1. நிகழ்தகவு சூத்திரம்'
        },
        desc: {
          si: 'P(A) = අදාළ ප්‍රතිඵල ගණන ÷ සමස්ත හැකි ප්‍රතිඵල ගණන. සම්භාවිතාව හැමවිටම 0 සහ 1 අතර පවතී.',
          en: 'P(A) = Favorable outcomes ÷ Total possible outcomes. Probability is always between 0 and 1.',
          ta: 'P(A) = சாதகமான விளைவுகள் ÷ மொத்த சாத்தியமான விளைவுகள். நிகழ்தகவு எப்போதும் 0 முதல் 1 வரை இருக்கும்.'
        }
      },
      {
        title: {
          si: '2. සමාන ප්‍රතිශත වෙනස',
          en: '2. Equal Successive % Change',
          ta: '2. சம சதவீத மாற்றம்'
        },
        desc: {
          si: 'යමක් x% කින් වැඩි කර නැවත x% කින් අඩු කළහොත් හැමවිටම (x² / 100)% ක අඩුවීමක් සිදුවේ.',
          en: 'Increasing by x% and decreasing by x% always causes a net drop of (x² / 100)%.',
          ta: 'x% அதிகரித்து மீண்டும் x% குறைத்தால் எப்போதும் (x² / 100)% குறைவு ஏற்படும்.'
        }
      }
    ],
    workedExample: {
      q: {
        si: 'උදාහරණය: සාධාරණ දාදු කැටයක් උඩ දැමූ විට 4ට වැඩි අංකයක් ලැබීමේ සම්භාවිතාව?',
        en: 'Example: What is the probability of rolling a number greater than 4 on a fair die?',
        ta: 'உதாரணம்: ஒரு பகடையை உருட்டும்போது 4 ஐ விடப் பெரிய எண் கிடைப்பதற்கான நிகழ்தகவு?'
      },
      steps: {
        si: '4ට වැඩි අංක = {5, 6} (2කි). මුළු අංක = 6. සම්භාවිතාව = 2/6 = 1/3.',
        en: 'Numbers > 4 are {5, 6} (2 outcomes). Total = 6. Probability = 2/6 = 1/3.',
        ta: '4 ஐ விடப் பெரிய எண்கள் = {5, 6} (2). மொத்தம் = 6. நிகழ்தகவு = 2/6 = 1/3.'
      }
    },
    practice: [
      {
        id: 't5_q1',
        topic: { si: 'සම්භාවිතාව සහ ප්‍රතිශත', en: 'Probability & Percentages', ta: 'நிகழ்தகவு & சதவீதம்' },
        q: {
          si: 'සාධාරණ දාදු කැටයක් එක් වරක් උඩ දැමූ විට ඉරට්ටේ සංඛ්‍යාවක් ලැබීමේ සම්භාවිතාව කොපමණද?',
          en: 'What is the probability of getting an even number when rolling a fair die once?',
          ta: 'ஒரு பகடையை ஒருமுறை உருட்டும்போது இரட்டை எண் கிடைப்பதற்கான நிகழ்தகவு என்ன?'
        },
        options: [
          { si: '1/6', en: '1/6', ta: '1/6' },
          { si: '1/3', en: '1/3', ta: '1/3' },
          { si: '1/2', en: '1/2', ta: '1/2' },
          { si: '2/3', en: '2/3', ta: '2/3' }
        ],
        correct: 2,
        explanation: {
          si: 'ඉරට්ටේ සංඛ්‍යා {2, 4, 6} = 3කි. සම්භාවිතාව = 3/6 = 1/2.',
          en: 'Even numbers are {2, 4, 6} = 3 outcomes. Probability = 3/6 = 1/2.',
          ta: 'இரட்டை எண்கள் {2, 4, 6} = 3. நிகழ்தகவு = 3/6 = 1/2.'
        }
      },
      {
        id: 't5_q2',
        topic: { si: 'සම්භාවිතාව සහ ප්‍රතිශත', en: 'Probability & Percentages', ta: 'நிகழ்தகவு & சதவீதம்' },
        q: {
          si: 'රු. 2,500ක භාණ්ඩයකට 10%ක වට්ටමක් ලබා දුනහොත් විකුණුම් මිල කීයද?',
          en: 'What is the selling price of a Rs. 2,500 item after a 10% discount?',
          ta: 'ரூ. 2,500 மதிப்புள்ள பொருளுக்கு 10% தள்ளுபடி வழங்கப்பட்டால் விற்பனை விலை என்ன?'
        },
        options: [
          { si: 'රු. 2,200', en: 'Rs. 2,200', ta: 'ரூ. 2,200' },
          { si: 'රු. 2,250', en: 'Rs. 2,250', ta: 'ரூ. 2,250' },
          { si: 'රු. 2,300', en: 'Rs. 2,300', ta: 'ரூ. 2,300' },
          { si: 'රු. 2,400', en: 'Rs. 2,400', ta: 'ரூ. 2,400' }
        ],
        correct: 1,
        explanation: {
          si: '10% = රු. 250. විකුණුම් මිල = 2,500 - 250 = රු. 2,250.',
          en: '10% of 2,500 = Rs. 250. Selling price = 2,500 - 250 = Rs. 2,250.',
          ta: '10% = ரூ. 250. விற்பனை விலை = 2,500 - 250 = ரூ. 2,250.'
        }
      }
    ]
  },
  {
    id: 'logical_reasoning',
    title: { si: 'තාර්කික අවබෝධය', en: 'Logical Reasoning & Work', ta: 'தர்க்க அறிவு & வேலை' },
    subtitle: { si: 'Logical Reasoning & Work', en: 'Ranking & Man-Days Rule', ta: 'வரிசைப்படுத்தல் & ஆள்-நாள் விதி' },
    keywords: 'තාර්කික අවබෝධය logic reasoning time work தர்க்கம் வேலை',
    updated: UPDATED_DATE_LABEL,
    isPro: true,
    icon: '🧩',
    theory: [
      {
        title: {
          si: '1. සංසන්දන රේඛා ක්‍රමය',
          en: '1. Inequality Chain Method',
          ta: '1. ஒப்பீட்டு வரிசை முறை'
        },
        desc: {
          si: 'උස, වයස හෝ ලකුණු සංසන්දන ගැටලුවලදී වැඩි අගය ඉහළට සිටින සේ > ලකුණ භාවිතයෙන් පෙළගස්වන්න.',
          en: 'For height, age, or score ranking puzzles, order items immediately using > symbols.',
          ta: 'உயரம், வயது அல்லது மதிப்பெண் ஒப்பீடுகளில் > குறியீட்டைப் பயன்படுத்தி வரிசைப்படுத்தவும்.'
        }
      },
      {
        title: {
          si: '2. මිනිස්-දින නීතිය (M₁ × D₁ = M₂ × D₂)',
          en: '2. Man-Days Rule (M₁ × D₁ = M₂ × D₂)',
          ta: '2. ஆள்-நாள் விதி (M₁ × D₁ = M₂ × D₂)'
        },
        desc: {
          si: 'මිනිසුන් ගණන × දින ගණන = මුළු වැඩ ප්‍රමාණය. දින අඩු වන විට මිනිසුන් වැඩි වේ.',
          en: 'Workers × Days = Constant Work. Fewer days require proportionally more workers.',
          ta: 'ஆட்கள் × நாட்கள் = மொத்த வேலை. நாட்கள் குறையும்போது ஆட்கள் அதிகரிக்க வேண்டும்.'
        }
      }
    ],
    workedExample: {
      q: {
        si: 'උදාහරණය: A, B ට වඩා උසයි. C, B ට වඩා මිටියි. D, A ට වඩා උසයි. උසම කවුද?',
        en: 'Example: A is taller than B. C is shorter than B. D is taller than A. Who is tallest?',
        ta: 'உதாரணம்: A, B ஐ விட உயரமானவர். C, B ஐ விடக் குள்ளமானவர். D, A ஐ விட உயரமானவர். உயரமானவர் யார்?'
      },
      steps: {
        si: 'පෙළගැස්ම: D > A > B > C. එබැවින් උසම පුද්ගලයා D වේ.',
        en: 'Order: D > A > B > C. Therefore, D is the tallest.',
        ta: 'வரிசை: D > A > B > C. எனவே உயரமானவர் D ஆவார்.'
      }
    },
    practice: [
      {
        id: 't6_q1',
        topic: { si: 'තාර්කික අවබෝධය', en: 'Logical Reasoning', ta: 'தர்க்க அறிவு' },
        q: {
          si: 'මිනිසුන් 8 දෙනෙකුට දින 15කින් නිම කළ හැකි වැඩක් දින 10කින් නිම කිරීමට මිනිසුන් කී දෙනෙකු අවශ්‍යද?',
          en: '8 workers can complete a job in 15 days. How many workers are needed to finish it in 10 days?',
          ta: '8 தொழிலாளர்கள் ஒரு வேலையை 15 நாட்களில் முடிப்பார்கள். அதை 10 நாட்களில் முடிக்க எத்தனை தொழிலாளர்கள் தேவை?'
        },
        options: [
          { si: '10', en: '10', ta: '10' },
          { si: '12', en: '12', ta: '12' },
          { si: '14', en: '14', ta: '14' },
          { si: '16', en: '16', ta: '16' }
        ],
        correct: 1,
        explanation: {
          si: '8 × 15 = M × 10 → 120 = 10M → M = 12.',
          en: '8 × 15 = M × 10 → 120 = 10M → M = 12 workers.',
          ta: '8 × 15 = M × 10 → 120 = 10M → M = 12 தொழிலாளர்கள்.'
        }
      },
      {
        id: 't6_q2',
        topic: { si: 'තාර්කික අවබෝධය', en: 'Logical Reasoning', ta: 'தர்க்க அறிவு' },
        q: {
          si: 'කසුන් අමල්ට වඩා වැඩිමල්ය. නුවන් කසුන්ට වඩා වැඩිමල්ය. රුවන් අමල්ට වඩා බාලය. මොවුන්ගෙන් බාලම පුද්ගලයා කවුද?',
          en: 'Kasun is older than Amal. Nuwan is older than Kasun. Ruwan is younger than Amal. Who is the youngest?',
          ta: 'கசுன் அமலை விட மூத்தவர். நுவன் கசுனை விட மூத்தவர். ருவன் அமலை விட இளையவர். இவர்களில் மிகவும் இளையவர் யார்?'
        },
        options: [
          { si: 'කසුන්', en: 'Kasun', ta: 'கசுன்' },
          { si: 'අමල්', en: 'Amal', ta: 'அமல்' },
          { si: 'නුවන්', en: 'Nuwan', ta: 'நுவன்' },
          { si: 'රුවන්', en: 'Ruwan', ta: 'ருவன்' }
        ],
        correct: 3,
        explanation: {
          si: 'පෙළගැස්ම: නුවන් > කසුන් > අමල් > රුවන්. බාලම පුද්ගලයා රුවන් වේ.',
          en: 'Order: Nuwan > Kasun > Amal > Ruwan. Ruwan is the youngest.',
          ta: 'வரிசை: நுவன் > கசுன் > அமல் > ருவன். மிகவும் இளையவர் ருவன்.'
        }
      }
    ]
  }
];

// Exam-specific model papers catalog (Strict 9 exams, full trilingual titles & notes)
export const MODEL_PAPERS = [
  // MSO 2026
  {
    id: 'mso_free_01',
    dbPaperId: 'paper_01',
    examType: 'MSO 2026',
    title: {
      si: 'MSO 2026 — Diagnostic IQ පත්‍රය',
      en: 'MSO 2026 — Diagnostic IQ Paper',
      ta: 'MSO 2026 — அடிப்படை IQ மாதிரித் தாள்'
    },
    note: {
      si: 'කළමනාකරණ සේවා නිලධාරී (MSO) විභාගය සඳහා මූලික IQ හා වේග පරීක්ෂණය.',
      en: 'Core IQ & speed diagnostic timed paper for Management Service Officer (MSO) exam.',
      ta: 'முகாமைத்துவ சேவை உத்தியோகத்தர் (MSO) தேர்வுக்கான அடிப்படை IQ மற்றும் வேகப் பயிற்சித் தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'mso_pro_02',
    dbPaperId: 'paper_02',
    examType: 'MSO 2026',
    title: {
      si: 'MSO 2026 — විශේෂිත IQ අනුමාන පත්‍රය',
      en: 'MSO 2026 — Special IQ Model Paper',
      ta: 'MSO 2026 — சிறப்பு IQ மாதிரித் தாள்'
    },
    note: {
      si: 'MSO තරග විභාග මට්ටමේ තෝරාගත් ගණිතමය හා තාර්කික ගැටලු.',
      en: 'Targeted numerical and logical reasoning problems modeled on MSO past papers.',
      ta: 'MSO போட்டித் தேர்வு தரத்திலான கணித மற்றும் தர்க்க வினாக்கள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    questions: SET_REVERSED
  },

  // SLFS 2026
  {
    id: 'slfs_free_01',
    dbPaperId: 'paper_01',
    examType: 'SLFS 2026',
    title: {
      si: 'SLFS 2026 — Diagnostic IQ පත්‍රය',
      en: 'SLFS 2026 — Diagnostic IQ Paper',
      ta: 'SLFS 2026 — அடிப்படை IQ மாதிரித் தாள்'
    },
    note: {
      si: 'ශ්‍රී ලංකා විදේශ සේවා (SLFS) මූලික බුද්ධි පරීක්ෂණ පෙරහුරු පත්‍රය.',
      en: 'Diagnostic aptitude & speed assessment for Sri Lanka Foreign Service (SLFS).',
      ta: 'இலங்கை வெளிநாட்டு சேவை (SLFS) தேர்வுக்கான அடிப்படை நுண்ணறிவுத் தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'slfs_pro_03',
    dbPaperId: 'paper_03',
    examType: 'SLFS 2026',
    title: {
      si: 'SLFS 2026 — උසස් බුද්ධි පරීක්ෂණ පත්‍රය',
      en: 'SLFS 2026 — Advanced Aptitude Paper',
      ta: 'SLFS 2026 — உயர் நுண்ணறிவு மாதிரித் தாள்'
    },
    note: {
      si: 'විදේශ සේවා විභාග මට්ටමේ උසස් තාර්කික හා ගැටලු විසඳීමේ පත්‍රය.',
      en: 'Advanced analytical and time-pressure reasoning set for SLFS candidates.',
      ta: 'வெளிநாட்டு சேவைத் தேர்வுக்கான உயர் தர்க்க மற்றும் பகுப்பாய்வு வினாத்தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    questions: SET_SHUFFLED_A
  },

  // SLAS / SLEAS
  {
    id: 'slas_free_01',
    dbPaperId: 'paper_01',
    examType: 'SLAS / SLEAS',
    title: {
      si: 'SLAS / SLEAS — Diagnostic IQ පත්‍රය',
      en: 'SLAS / SLEAS — Diagnostic IQ Paper',
      ta: 'SLAS / SLEAS — அடிப்படை IQ மாதிரித் தாள்'
    },
    note: {
      si: 'පරිපාලන සහ අධ්‍යාපන පරිපාලන සේවා සඳහා මූලික IQ පත්‍රය.',
      en: 'Baseline timed aptitude test for SLAS & SLEAS competitive exams.',
      ta: 'இலங்கை நிர்வாக சேவை (SLAS / SLEAS) தேர்வுக்கான அடிப்படை IQ தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'slas_pro_03',
    dbPaperId: 'paper_03',
    examType: 'SLAS / SLEAS',
    title: {
      si: 'SLAS / SLEAS — විශ්ලේෂණාත්මක IQ පත්‍රය',
      en: 'SLAS / SLEAS — Analytical IQ Paper',
      ta: 'SLAS / SLEAS — பகுப்பாய்வு IQ தாள்'
    },
    note: {
      si: 'SLAS / SLEAS තරග විභාග සඳහා කාලයට අනුව සැකසූ විශේෂ පත්‍රය.',
      en: 'Analytical reasoning & quantitative aptitude timed paper for SLAS / SLEAS.',
      ta: 'SLAS / SLEAS போட்டித் தேர்விற்கான நேர வரம்பு பகுப்பாய்வு வினாத்தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    questions: SET_SHUFFLED_A
  },

  // IRD
  {
    id: 'ird_free_01',
    dbPaperId: 'paper_01',
    examType: 'IRD (දේශීය ආදායම්)',
    title: {
      si: 'IRD — Diagnostic IQ පත්‍රය',
      en: 'IRD — Diagnostic IQ Paper',
      ta: 'IRD — அடிப்படை IQ மாதிரித் தாள்'
    },
    note: {
      si: 'දේශීය ආදායම් දෙපාර්තමේන්තු විභාගය සඳහා මූලික IQ පත්‍රය.',
      en: 'Diagnostic numerical & IQ assessment for Inland Revenue Department (IRD) exam.',
      ta: 'உள்நாட்டு இறைவரித் திணைக்களத் தேர்வுக்கான அடிப்படை IQ தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'ird_pro_04',
    dbPaperId: 'paper_04',
    examType: 'IRD (දේශීය ආදායම්)',
    title: {
      si: 'IRD — ගණිතමය හා බුද්ධි පරීක්ෂණ පත්‍රය',
      en: 'IRD — Quantitative & IQ Master Paper',
      ta: 'IRD — கணித மற்றும் நுண்ணறிவுத் தாள்'
    },
    note: {
      si: 'ප්‍රතිශත, අනුපාත සහ තාර්කික ගැටලු ඉලක්ක කළ IRD පත්‍රය.',
      en: 'Percentages, ratios, profit-loss and reasoning paper tailored for IRD.',
      ta: 'சதவீதம், விகிதம் மற்றும் தர்க்க வினாக்களை உள்ளடக்கிய IRD தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    questions: SET_SHUFFLED_B
  },

  // Librarian
  {
    id: 'lib_free_01',
    dbPaperId: 'paper_01',
    examType: 'පුස්තකාලයාධිපති',
    title: {
      si: 'පුස්තකාලයාධිපති — Diagnostic IQ පත්‍රය',
      en: 'Librarian Exam — Diagnostic IQ Paper',
      ta: 'நூலகர் தேர்வு — அடிப்படை IQ மாதிரித் தாள்'
    },
    note: {
      si: 'පුස්තකාලයාධිපති තරග විභාගය සඳහා මූලික IQ පෙරහුරු පත්‍රය.',
      en: 'Core aptitude & speed practice test for Sri Lanka Librarian exams.',
      ta: 'நூலகர் போட்டித் தேர்வுக்கான அடிப்படை நுண்ணறிவுப் பயிற்சித் தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'lib_pro_04',
    dbPaperId: 'paper_04',
    examType: 'පුස්තකාලයාධිපති',
    title: {
      si: 'පුස්තකාලයාධිපති — විශේෂ IQ අනුමාන පත්‍රය',
      en: 'Librarian Exam — Special Model Paper',
      ta: 'நூலகர் தேர்வு — சிறப்பு IQ மாதிரித் தாள்'
    },
    note: {
      si: 'පුස්තකාල සේවා තරග විභාග මට්ටමේ සම්පූර්ණ IQ පත්‍රය.',
      en: 'Full timed model IQ paper designed for Librarian Service recruitment.',
      ta: 'நூலகர் சேவை ஆட்சேர்ப்புத் தேர்விற்கான முழுமையான IQ மாதிரித் தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    questions: SET_SHUFFLED_B
  },

  // Law Entrance
  {
    id: 'law_free_01',
    dbPaperId: 'paper_01',
    examType: 'Law Entrance (නීති ප්‍රවේශ)',
    title: {
      si: 'Law Entrance — Diagnostic IQ පත්‍රය',
      en: 'Law Entrance — Diagnostic Logic Paper',
      ta: 'சட்டக் கல்லூரி — அடிப்படை தர்க்க தாள்'
    },
    note: {
      si: 'නීති විද්‍යාල ප්‍රවේශ විභාගය සඳහා මූලික තාර්කික බුද්ධි පත්‍රය.',
      en: 'Diagnostic logical & numerical reasoning paper for Sri Lanka Law College Entrance.',
      ta: 'சட்டக் கல்லூரி நுழைவுத் தேர்வுக்கான அடிப்படை தர்க்க நுண்ணறிவுத் தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'law_pro_03',
    dbPaperId: 'paper_03',
    examType: 'Law Entrance (නීති ප්‍රවේශ)',
    title: {
      si: 'Law Entrance — තාර්කික අවබෝධය Master පත්‍රය',
      en: 'Law Entrance — Logic Master Paper',
      ta: 'சட்டக் கல்லூரி — உயர் தர்க்க மாதிரித் தாள்'
    },
    note: {
      si: 'නීති ප්‍රවේශ විභාගයේ තාර්කික හා විශ්ලේෂණ ගැටලු පෙළ.',
      en: 'High-accuracy analytical and logical problem set for Law Entrance.',
      ta: 'சட்ட நுழைவுத் தேர்விற்கான பகுப்பாய்வு மற்றும் தர்க்க வினாத் தொகுப்பு.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    questions: SET_SHUFFLED_A
  },

  // Excise
  {
    id: 'excise_free_01',
    dbPaperId: 'paper_01',
    examType: 'Excise (සුරාබදු)',
    title: {
      si: 'Excise — Diagnostic IQ පත්‍රය',
      en: 'Excise Exam — Diagnostic IQ Paper',
      ta: 'மதுவரித் தேர்வு — அடிப்படை IQ தாள்'
    },
    note: {
      si: 'සුරාබදු නිලධාරී තරග විභාගය සඳහා මූලික IQ පත්‍රය.',
      en: 'Baseline timed IQ & speed test for Excise Inspector / Officer exams.',
      ta: 'மதுவரி உத்தியோகத்தர் போட்டித் தேர்வுக்கான அடிப்படை IQ தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'excise_pro_02',
    dbPaperId: 'paper_02',
    examType: 'Excise (සුරාබදු)',
    title: {
      si: 'Excise — විශේෂිත IQ අනුමාන පත්‍රය',
      en: 'Excise Exam — Special Model Paper',
      ta: 'மதுவரித் தேர்வு — சிறப்பு IQ தாள்'
    },
    note: {
      si: 'සුරාබදු විභාග මට්ටමේ වේගවත් ගැටලු විසඳීමේ පත්‍රය.',
      en: 'Fast-paced quantitative & logic model paper for Excise recruitment.',
      ta: 'மதுவரித் தேர்வு தரத்திலான வேக கணித மற்றும் தர்க்க வினாத்தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    questions: SET_REVERSED
  },

  // Banking
  {
    id: 'bank_free_01',
    dbPaperId: 'paper_01',
    examType: 'Banking Exams (බැංකු)',
    title: {
      si: 'Banking Exams — Diagnostic IQ පත්‍රය',
      en: 'Banking Exams — Diagnostic IQ Paper',
      ta: 'வங்கித் தேர்வுகள் — அடிப்படை IQ தாள்'
    },
    note: {
      si: 'BOC, People’s Bank, NSB ඇතුළු බැංකු විභාග සඳහා මූලික පත්‍රය.',
      en: 'Diagnostic speed & aptitude test for BOC, People’s Bank & NSB exams.',
      ta: 'BOC, People’s Bank, NSB வங்கித் தேர்வுகளுக்கான அடிப்படை IQ தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'bank_pro_04',
    dbPaperId: 'paper_04',
    examType: 'Banking Exams (බැංකු)',
    title: {
      si: 'Banking Exams — Numerical & IQ Master පත්‍රය',
      en: 'Banking Exams — Numerical Master Paper',
      ta: 'வங்கித் தேர்வுகள் — கணித & IQ மாதிரித் தாள்'
    },
    note: {
      si: 'බැංකු තරග විභාගවල ප්‍රතිශත, ලාභ-අලාභ සහ කාල කළමනාකරණ පත්‍රය.',
      en: 'Profit-loss, percentages, ratios & speed drills for state bank exams.',
      ta: 'வங்கித் தேர்வுகளுக்கான சதவீதம், லாப-நட்டம் மற்றும் நேர மேலாண்மை தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    questions: SET_SHUFFLED_B
  },

  // General IQ
  {
    id: 'paper_01',
    dbPaperId: 'paper_01',
    examType: 'General IQ',
    title: {
      si: 'General IQ — Diagnostic Model Paper',
      en: 'General IQ — Diagnostic Model Paper',
      ta: 'பொது IQ — அடிப்படை மாதிரித் தாள்'
    },
    note: {
      si: 'ඕනෑම රජයේ තරග විභාගයක් සඳහා මූලික Diagnostic IQ පත්‍රය.',
      en: 'All-in-one diagnostic timed IQ paper suitable for any competitive exam.',
      ta: 'அனைத்து அரசாங்க போட்டித் தேர்வுகளுக்கும் ஏற்ற அடிப்படை IQ தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: false,
    questions: PAPER_01_QUESTIONS
  },
  {
    id: 'paper_04',
    dbPaperId: 'paper_04',
    examType: 'General IQ',
    title: {
      si: 'General IQ — Master අනුමාන පත්‍රය',
      en: 'General IQ — Master Model Paper',
      ta: 'பொது IQ — உயர் மாதிரித் தாள்'
    },
    note: {
      si: 'සියලුම දීප ව්‍යාප්ත සේවා සඳහා සම්පූර්ණ උසස් IQ පත්‍රය.',
      en: 'Comprehensive timed IQ challenge covering all major island-wide exam topics.',
      ta: 'அனைத்துத் தீவு தழுவிய சேவைத் தேர்வுகளுக்கும் உரிய முழுமையான IQ தாள்.'
    },
    updated: UPDATED_DATE_LABEL,
    durationSec: 600,
    isPro: true,
    questions: SET_SHUFFLED_B
  }
];

// Full pool of all trilingual questions (used for Mistake Bank re-hydration & Daily Challenge)
const ALL_QUESTIONS_POOL = [
  ...PAPER_01_QUESTIONS,
  ...IQ_TOPICS.flatMap(topic => topic.practice)
];

export function getQuestionById(qId) {
  return ALL_QUESTIONS_POOL.find(q => q.id === qId) || null;
}

/**
 * Returns ONLY the model papers matching the user's selected competitive exam.
 */
export function getPapersForExam(examName) {
  const cleanExam = EXAM_OPTIONS.includes(examName) ? examName : 'General IQ';
  return MODEL_PAPERS.filter(p => p.examType === cleanExam);
}

export function getPaperById(paperId, targetExam = 'General IQ') {
  const examPapers = getPapersForExam(targetExam);
  return (
    examPapers.find(p => p.id === paperId || p.dbPaperId === paperId) ||
    MODEL_PAPERS.find(p => p.id === paperId || p.dbPaperId === paperId) ||
    examPapers[0]
  );
}

/**
 * Daily 5-Minute Challenge: 5 trilingual questions rotated automatically every day
 */
/**
 * Daily 5-Minute Challenge: 5 trilingual questions uniquely shuffled
 * every day at midnight (Asia/Colombo) from the full question pool.
 */
export function getDailyChallengeQuestions() {
  let dateKey = '';
  try {
    dateKey = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Colombo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
  } catch (e) {
    dateKey = new Date().toISOString().slice(0, 10);
  }

  // Deterministic seed from Colombo YYYY-MM-DD
  let seed = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    seed ^= dateKey.charCodeAt(i);
    seed = Math.imul(seed, 16777619) >>> 0;
  }

  // Seeded Fisher-Yates shuffle over ALL questions
  const pool = [...ALL_QUESTIONS_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, 5);
}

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
