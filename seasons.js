// Seasonal cookbooks: each shows up on the home page from `lead` days before its start until its end.
// A recipe lands in a season if she picked it in the form, or its name/tags hit a word, or its ingredients hit an `ing` word.
const SEASONS = [
  { id: 'valentines', name: "Valentine's", start: [2, 1], end: [2, 14],
    words: ['valentine', 'heart', 'red velvet', 'love', 'chocolate covered', 'chocolate-covered', 'truffle'], ing: [] },
  { id: 'spring', name: 'Spring', start: [3, 20], end: [5, 31],
    words: ['spring', 'easter', 'lemon', 'carrot cake', 'strawberry', 'peeps', 'pastel', 'brunch'], ing: ['rhubarb', 'asparagus'] },
  { id: 'summer', name: 'Summer', start: [6, 1], end: [8, 31],
    words: ['summer', 'bbq', 'barbecue', 'grill', 'grilled', 'popsicle', 'ice cream', 'lemonade', 'watermelon', 'smoothie', 'salad', 'iced', 'frozen', 'no-bake', 'no bake'], ing: ['watermelon', 'peach', 'peaches'] },
  { id: 'fall', name: 'Fall', start: [9, 1], end: [11, 30],
    words: ['fall', 'autumn', 'apple', 'pumpkin', 'cinnamon', 'maple', 'pecan', 'chili', 'soup', 'cider', 'spice'], ing: ['pumpkin', 'apple cider', 'butternut squash'] },
  { id: 'halloween', name: 'Halloween', start: [10, 1], end: [10, 31],
    words: ['halloween', 'spooky', 'monster', 'mummy', 'ghost', 'witch', 'bat', 'skull', 'candy corn', 'caramel apple', 'pumpkin', 'blood', 'zombie', 'graveyard', 'spider'], ing: ['candy corn'] },
  { id: 'thanksgiving', name: 'Thanksgiving', start: [11, 1], end: [11, 30],
    words: ['thanksgiving', 'turkey', 'stuffing', 'cranberry', 'pumpkin pie', 'pecan pie', 'sweet potato', 'gravy', 'mashed potatoes', 'green bean casserole', 'dinner rolls'], ing: ['cranberries', 'cranberry'] },
  { id: 'christmas', name: 'Christmas', start: [12, 1], end: [12, 26],
    words: ['christmas', 'xmas', 'holiday', 'gingerbread', 'peppermint', 'candy cane', 'sugar cookie', 'eggnog', 'snowball', 'fudge', 'yule', 'santa', 'reindeer', 'snowman'], ing: ['peppermint', 'eggnog', 'molasses'] },
  { id: 'winter', name: 'Winter', start: [12, 1], end: [2, 28],
    words: ['winter', 'cozy', 'hot chocolate', 'hot cocoa', 'stew', 'soup', 'chili', 'casserole', 'pot pie', 'snow'], ing: [] },
];
const SEASON_LEAD_DAYS = 14;

// day-of-year style number, ignoring leap years (good enough for seasons)
const mdNum = (m, d) => new Date(2001, m - 1, d).getTime();
function seasonActive(s, now = new Date()){
  const today = mdNum(now.getMonth() + 1, now.getDate());
  const lead = SEASON_LEAD_DAYS * 864e5, YEAR = 365 * 864e5;
  let start = mdNum(...s.start) - lead, end = mdNum(...s.end);
  if (end < mdNum(...s.start)) end += YEAR;            // wraps past New Year (winter)
  return [today, today + YEAR, today - YEAR].some(t => t >= start && t <= end);
}
const activeSeasons = (now) => SEASONS.filter(s => seasonActive(s, now));
const seasonById = id => SEASONS.find(s => s.id === id);

const wordHit = (text, w) => new RegExp('(^|[^a-z])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(e?s)?(?![a-z])').test(text);
function inSeason(r, s){
  if ((r.seasons || []).includes(s.id)) return true;
  const head = [r.name, ...(r.tags || [])].join(' | ').toLowerCase();
  if (s.words.some(w => wordHit(head, w))) return true;
  const ing = (r.ingredients || []).join(' | ').toLowerCase();
  return s.ing.some(w => wordHit(ing, w));
}
