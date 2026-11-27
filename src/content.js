// Redaktionelle Inhalte der statischen Seiten (übernommen von der Live-Website).
import fs from 'node:fs';

const read = (file) => fs.readFileSync(new URL(`../content/${file}`, import.meta.url), 'utf8');
export const content = {
  impressum: read('impressum.html'),
  datenschutz: read('datenschutz.html'),
  ueberUns: read('ueber-uns.html'),
  redaktion: JSON.parse(read('redaktion.json')),
  faq: JSON.parse(read('faq.json')),
  blackFriday: JSON.parse(read('black-friday.json')),
  categoryTips: JSON.parse(read('category-tips.json'))
};

// Kategorie-Icons aus der Datenbank (Lucide-Namen in PascalCase) auf Dateinamen abbilden.
const iconMap = { Briefcase: 'briefcase', ShoppingBag: 'shopping-bag', Baby: 'baby', Sparkles: 'sparkles', BookOpen: 'book-open', ShoppingCart: 'shopping-cart', Home: 'house', Garden: 'sprout', Plane: 'plane', Activity: 'activity', Smartphone: 'smartphone', PawPrint: 'paw-print' };
export const categoryIcon = (name) => iconMap[name] || 'shopping-bag';
