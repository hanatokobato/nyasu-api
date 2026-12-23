// The filter for a name search such as GET /decks?search=: every word typed
// must be somewhere in the name, even as part of a word, in any order. Case
// and Vietnamese accents don't count, so 'gia dinh' finds 'Gia Đình'.

// Each base letter with all its accented forms, in both cases, so the match
// doesn't rely on the database folding the case of non-ASCII letters.
const LETTER_GROUPS = [
  'aàáảãạăằắẳẵặâầấẩẫậ',
  'dđ',
  'eèéẻẽẹêềếểễệ',
  'iìíỉĩị',
  'oòóỏõọôồốổỗộơờớởỡợ',
  'uùúủũụưừứửữự',
  'yỳýỷỹỵ',
].map((letters) => letters + letters.toUpperCase());

// A longer search is cut to this many characters: the pattern of a few
// hundred is too large for MongoDB (error 51091).
const MAX_SEARCH_LENGTH = 100;

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const letterPattern = (char: string) => {
  const group = LETTER_GROUPS.find((letters) => letters.includes(char));
  return group ? `[${group}]` : escapeRegExp(char);
};

const nameSearchFilter = (search: unknown) => {
  const typed = typeof search === 'string' ? search.normalize('NFC') : '';
  const text = [...typed.trim()].slice(0, MAX_SEARCH_LENGTH).join('');
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return {};

  return {
    $and: words.map((word) => ({
      name: { $regex: [...word].map(letterPattern).join(''), $options: 'i' },
    })),
  };
};

export { nameSearchFilter, LETTER_GROUPS, escapeRegExp };
