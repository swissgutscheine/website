// Kleiner lokaler Datensatz für Entwicklung und als Notfall, wenn Supabase nicht erreichbar ist.
export const fallback = {
  categories: [
    { id: 'k1', name: 'Reisen', slug: 'reisen', icon: 'Plane', intro_kurz: 'Gutscheine und Aktionen für Reisen, Hotels und Reisezubehör.', text_lang: null },
    { id: 'k2', name: 'Parfumerie', slug: 'parfumerie', icon: 'ShoppingBag', intro_kurz: 'Rabattcodes für Damen- und Herrendüfte.', text_lang: null }
  ],
  shops: [
    {
      id: 's1', name: 'koffer.ch', slug: 'koffer-ch', url: 'https://www.koffer.ch', logo: null, rating: 4.5, review_count: 0,
      beschreibung_kurz: 'Schweizer Online-Shop für Koffer, Trolleys, Reisetaschen und Rucksäcke.',
      beschreibung_lang: '<p>koffer.ch ist ein reiner Online-Shop mit Sitz in Zug.</p>',
      wichtige_links: [{ url: 'https://www.koffer.ch', label: 'koffer.ch' }], tracking_url: 'https://www.koffer.ch',
      ratgeber_text: '<h2>Das passende Handgepäck finden</h2><p>Die erlaubten Masse unterscheiden sich je nach Airline.</p>',
      faq: [{ frage: 'Kann ich mehrere Gutscheine kombinieren?', antwort: 'Nein, nur ein Gutschein pro Bestellung.' }],
      einloese_anleitung: '<ol><li>Angebot wählen.</li><li>Code im Warenkorb eingeben.</li></ol>', standard_kategorien: ['reisen']
    },
    {
      id: 's2', name: 'XXL Parfum', slug: 'xxl-parfum', url: 'https://www.xxl-parfum.ch', logo: null, rating: 4.5, review_count: 0,
      beschreibung_kurz: 'Schweizer Online-Shop für Markendüfte aus Jegenstorf.', beschreibung_lang: null,
      wichtige_links: [], tracking_url: 'https://www.xxl-parfum.ch', ratgeber_text: null, faq: [], einloese_anleitung: null, standard_kategorien: ['parfumerie']
    }
  ],
  coupons: [
    { id: 'g1', titel: '10 % auf das ganze Sortiment mit Code HERBST10', code: 'HERBST10', beschreibung: '10 % Rabatt, ausgenommen reduzierte Artikel.', shop_id: 's1', enddatum: null, affiliate_link: 'https://www.koffer.ch', highlight: true, typ: 'code', erfolgsrate: 95, rabatt_art: 'percent', is_top_deal: true, discount_amount: '10%' },
    { id: 'g2', titel: 'Sale: Koffer bis zu 50 % reduziert', code: null, beschreibung: 'Viele Koffer und Taschen im Sale.', shop_id: 's1', enddatum: null, affiliate_link: 'https://www.koffer.ch', highlight: false, typ: 'deal', erfolgsrate: 95, rabatt_art: 'percent', is_top_deal: false, discount_amount: 'bis zu 50%' },
    { id: 'g3', titel: 'Duftproben ab CHF 2', code: null, beschreibung: 'Erst testen, dann kaufen.', shop_id: 's2', enddatum: null, affiliate_link: 'https://www.xxl-parfum.ch', highlight: false, typ: 'offer', erfolgsrate: null, rabatt_art: 'other', is_top_deal: false, discount_amount: null }
  ]
};
