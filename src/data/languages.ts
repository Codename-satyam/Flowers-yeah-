export type Language = {
  name: string;
  code: string;
  phrase: string;
  transliteration?: string;
  dir: 'ltr' | 'rtl';
};

export const LANGUAGES: Language[] = [
  { name: 'English', code: 'en', phrase: 'I love you', dir: 'ltr' },
  { name: 'French', code: 'fr', phrase: 'Je t’aime', dir: 'ltr' },
  { name: 'Spanish', code: 'es', phrase: 'Te amo', dir: 'ltr' },
  { name: 'German', code: 'de', phrase: 'Ich liebe dich', dir: 'ltr' },
  { name: 'Italian', code: 'it', phrase: 'Ti amo', dir: 'ltr' },
  { name: 'Portuguese', code: 'pt', phrase: 'Eu te amo', dir: 'ltr' },
  { name: 'Dutch', code: 'nl', phrase: 'Ik hou van jou', dir: 'ltr' },
  { name: 'Russian', code: 'ru', phrase: 'Я тебя люблю', dir: 'ltr' },
  { name: 'Hindi', code: 'hi', phrase: 'मैं तुमसे प्यार करता हूँ', dir: 'ltr' },
  { name: 'Punjabi', code: 'pa', phrase: 'ਮੈਂ ਤੁਹਾਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ', dir: 'ltr' },
  { name: 'Bengali', code: 'bn', phrase: 'আমি তোমায় ভালোবাসি', dir: 'ltr' },
  { name: 'Urdu', code: 'ur', phrase: 'میں تم سے پیار کرتا ہوں', dir: 'rtl' },
  { name: 'Tamil', code: 'ta', phrase: 'நான் உன்னை காதலிக்கிறேன்', dir: 'ltr' },
  { name: 'Telugu', code: 'te', phrase: 'నేను నిన్ను ప్రేమిస్తున్నాను', dir: 'ltr' },
  { name: 'Marathi', code: 'mr', phrase: 'मी तुझ्यावर प्रेम करतो', dir: 'ltr' },
  { name: 'Gujarati', code: 'gu', phrase: 'હું તને પ્રેમ કરું છું', dir: 'ltr' },
  { name: 'Japanese', code: 'ja', phrase: '愛してる', dir: 'ltr' },
  { name: 'Korean', code: 'ko', phrase: '사랑해', dir: 'ltr' },
  { name: 'Chinese', code: 'zh', phrase: '我爱你', dir: 'ltr' },
  { name: 'Arabic', code: 'ar', phrase: 'أحبك', dir: 'rtl' },
  { name: 'Persian', code: 'fa', phrase: 'دوستت دارم', dir: 'rtl' },
  { name: 'Turkish', code: 'tr', phrase: 'Seni seviyorum', dir: 'ltr' },
  { name: 'Hebrew', code: 'he', phrase: 'אני אוהב אותך', dir: 'rtl' },
  { name: 'Thai', code: 'th', phrase: 'ฉันรักเธอ', dir: 'ltr' },
  { name: 'Vietnamese', code: 'vi', phrase: 'Anh yêu em', dir: 'ltr' },
  { name: 'Indonesian', code: 'id', phrase: 'Aku mencintaimu', dir: 'ltr' },
  { name: 'Filipino', code: 'fil', phrase: 'Mahal kita', dir: 'ltr' },
];
