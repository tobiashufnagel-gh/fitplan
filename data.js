'use strict';
/*
 * Lebensmittel-Datenbank – Nährwerte pro 100 g (bzw. 100 ml), Richtwerte.
 * k = kcal, p = Eiweiß, c = Kohlenhydrate, f = Fett (jeweils g)
 * pc = Gewicht eines Stücks/einer Packung (für die Einkaufsliste), pcn = Bezeichnung
 */
const CAT = {
  obst: 'Obst & Gemüse',
  milch: 'Milchprodukte & Eier',
  fleisch: 'Fleisch, Fisch & Tofu',
  getreide: 'Brot, Getreide & Beilagen',
  konserve: 'Hülsenfrüchte & Konserven',
  sonst: 'Nüsse, Öle & Sonstiges',
};

const ING = {
  hafer:        { n: 'Haferflocken',               k: 370, p: 13.5, c: 58.7, f: 7,   cat: 'getreide' },
  vkbrot:       { n: 'Vollkornbrot',               k: 220, p: 8,    c: 39,   f: 1.5, cat: 'getreide', pc: 50, pcn: 'Scheibe(n)' },
  reis:         { n: 'Reis (roh)',                 k: 350, p: 7,    c: 78,   f: 0.6, cat: 'getreide' },
  vknudeln:     { n: 'Vollkornnudeln (roh)',       k: 350, p: 13,   c: 65,   f: 2.5, cat: 'getreide' },
  quinoa:       { n: 'Quinoa (roh)',               k: 368, p: 14,   c: 64,   f: 6,   cat: 'getreide' },
  wrap:         { n: 'Vollkorn-Wrap',              k: 300, p: 9,    c: 48,   f: 7,   cat: 'getreide', pc: 65, pcn: 'Stk' },
  reiswaffel:   { n: 'Reiswaffeln',                k: 390, p: 8,    c: 80,   f: 3,   cat: 'getreide', pc: 8, pcn: 'Stk' },
  kartoffel:    { n: 'Kartoffeln',                 k: 77,  p: 2,    c: 17,   f: 0.1, cat: 'obst' },
  suesskart:    { n: 'Süßkartoffel',               k: 86,  p: 1.6,  c: 20,   f: 0.1, cat: 'obst' },

  magerquark:   { n: 'Magerquark',                 k: 67,  p: 12,   c: 4,    f: 0.2, cat: 'milch', pc: 500, pcn: 'Becher (500 g)' },
  skyr:         { n: 'Skyr natur',                 k: 63,  p: 11,   c: 4,    f: 0.2, cat: 'milch', pc: 450, pcn: 'Becher (450 g)' },
  griechjog:    { n: 'Griech. Joghurt 2 %',        k: 75,  p: 9,    c: 4,    f: 2,   cat: 'milch' },
  milch:        { n: 'Milch 1,5 %',                k: 47,  p: 3.4,  c: 4.8,  f: 1.5, cat: 'milch', u: 'ml' },
  ei:           { n: 'Eier',                       k: 155, p: 13,   c: 1.1,  f: 11,  cat: 'milch', pc: 60, pcn: 'Stk' },
  huettenk:     { n: 'Hüttenkäse',                 k: 98,  p: 12,   c: 3,    f: 4.3, cat: 'milch', pc: 200, pcn: 'Becher (200 g)' },
  kaese:        { n: 'Käse (light, 30 % F.i.Tr.)', k: 270, p: 30,   c: 0,    f: 16,  cat: 'milch' },
  feta:         { n: 'Feta',                       k: 264, p: 14,   c: 4,    f: 21,  cat: 'milch' },
  mozzarella:   { n: 'Mozzarella light',           k: 160, p: 19,   c: 1,    f: 9,   cat: 'milch', pc: 125, pcn: 'Kugel' },
  frischk:      { n: 'Frischkäse light',           k: 120, p: 9,    c: 4,    f: 7,   cat: 'milch' },

  haehnchen:    { n: 'Hähnchenbrust',              k: 110, p: 23,   c: 0,    f: 1.5, cat: 'fleisch' },
  pute:         { n: 'Putenbrust-Aufschnitt',      k: 105, p: 22,   c: 1,    f: 1.5, cat: 'fleisch' },
  rinderhack:   { n: 'Rinderhack mager (5 %)',     k: 121, p: 21,   c: 0,    f: 5,   cat: 'fleisch' },
  lachs:        { n: 'Lachsfilet',                 k: 208, p: 20,   c: 0,    f: 13,  cat: 'fleisch' },
  seelachs:     { n: 'Seelachs-/Kabeljaufilet',    k: 82,  p: 18,   c: 0,    f: 0.7, cat: 'fleisch' },
  thunfisch:    { n: 'Thunfisch (eigener Saft)',   k: 116, p: 26,   c: 0,    f: 1,   cat: 'konserve', pc: 130, pcn: 'Dose' },
  tofu:         { n: 'Tofu natur',                 k: 120, p: 13,   c: 2,    f: 7,   cat: 'fleisch', pc: 200, pcn: 'Pkg' },

  linsen:       { n: 'Rote Linsen (roh)',          k: 340, p: 25,   c: 50,   f: 1.5, cat: 'konserve' },
  kichererbsen: { n: 'Kichererbsen (Dose, abgetr.)', k: 120, p: 7,  c: 16,   f: 2.6, cat: 'konserve', pc: 240, pcn: 'Dose' },
  kidney:       { n: 'Kidneybohnen (Dose, abgetr.)', k: 100, p: 7,  c: 14,   f: 0.5, cat: 'konserve', pc: 250, pcn: 'Dose' },
  passiert:     { n: 'Passierte Tomaten',          k: 32,  p: 1.5,  c: 6,    f: 0.2, cat: 'konserve', pc: 500, pcn: 'Pkg (500 g)' },
  kokosmilch:   { n: 'Kokosmilch light',           k: 75,  p: 0.7,  c: 2.5,  f: 7,   cat: 'konserve', u: 'ml', pc: 400, pcn: 'Dose' },
  bruehe:       { n: 'Gemüsebrühe',                k: 5,   p: 0,    c: 1,    f: 0,   cat: 'sonst', u: 'ml' },

  banane:       { n: 'Banane',                     k: 89,  p: 1.1,  c: 23,   f: 0.3, cat: 'obst', pc: 120, pcn: 'Stk' },
  beeren:       { n: 'Beeren (TK)',                k: 45,  p: 1,    c: 8,    f: 0.5, cat: 'obst' },
  apfel:        { n: 'Apfel',                      k: 52,  p: 0.3,  c: 14,   f: 0.2, cat: 'obst', pc: 150, pcn: 'Stk' },
  brokkoli:     { n: 'Brokkoli',                   k: 34,  p: 2.8,  c: 7,    f: 0.4, cat: 'obst' },
  paprika:      { n: 'Paprika',                    k: 31,  p: 1,    c: 6,    f: 0.3, cat: 'obst', pc: 150, pcn: 'Stk' },
  tomate:       { n: 'Tomaten',                    k: 18,  p: 0.9,  c: 3.9,  f: 0.2, cat: 'obst' },
  gurke:        { n: 'Gurke',                      k: 15,  p: 0.7,  c: 3.6,  f: 0.1, cat: 'obst', pc: 400, pcn: 'Stk' },
  zucchini:     { n: 'Zucchini',                   k: 17,  p: 1.2,  c: 3.1,  f: 0.3, cat: 'obst', pc: 250, pcn: 'Stk' },
  spinat:       { n: 'Blattspinat (frisch/TK)',    k: 23,  p: 2.9,  c: 3.6,  f: 0.4, cat: 'obst' },
  salat:        { n: 'Blattsalat',                 k: 15,  p: 1.4,  c: 2.9,  f: 0.2, cat: 'obst' },
  zwiebel:      { n: 'Zwiebeln',                   k: 40,  p: 1.1,  c: 9,    f: 0.1, cat: 'obst', pc: 80, pcn: 'Stk' },
  karotte:      { n: 'Karotten',                   k: 41,  p: 0.9,  c: 10,   f: 0.2, cat: 'obst' },
  champignon:   { n: 'Champignons',                k: 22,  p: 3.1,  c: 3.3,  f: 0.3, cat: 'obst' },

  oel:          { n: 'Olivenöl',                   k: 884, p: 0,    c: 0,    f: 100, cat: 'sonst', u: 'ml' },
  walnuss:      { n: 'Walnüsse',                   k: 654, p: 15,   c: 14,   f: 65,  cat: 'sonst' },
  chia:         { n: 'Chiasamen',                  k: 486, p: 17,   c: 42,   f: 31,  cat: 'sonst' },
  erdnussmus:   { n: 'Erdnussmus (100 %)',         k: 600, p: 25,   c: 15,   f: 50,  cat: 'sonst' },
  honig:        { n: 'Honig',                      k: 304, p: 0.3,  c: 82,   f: 0,   cat: 'sonst' },
};

// Ballaststoffe in g pro 100 g (Richtwerte)
const FIBER = {
  hafer: 10, vkbrot: 7, reis: 1.4, vknudeln: 8, quinoa: 7, wrap: 6, reiswaffel: 3, kartoffel: 2, suesskart: 3,
  tofu: 2, linsen: 11, kichererbsen: 5, kidney: 6, passiert: 1.5, kokosmilch: 0.5,
  banane: 2, beeren: 5, apfel: 2.4, brokkoli: 3, paprika: 2, tomate: 1.2, gurke: 0.5, zucchini: 1, spinat: 2.2,
  salat: 1.3, zwiebel: 1.7, karotte: 2.8, champignon: 2, walnuss: 6.5, chia: 34, erdnussmus: 6,
};
// Lebensmittelgruppen für die „ausgewogene Woche“ (DGE-Empfehlungen 2024)
const GROUP = {
  haehnchen: 'fleisch', pute: 'fleisch', rinderhack: 'fleisch',
  lachs: 'fisch', seelachs: 'fisch', thunfisch: 'fisch',
  linsen: 'huelsen', kichererbsen: 'huelsen', kidney: 'huelsen', tofu: 'huelsen',
};
// Zählt zu „Gemüse & Obst“ (Kartoffeln nicht, passierte Tomaten schon)
const VEGFRUIT = ['banane', 'beeren', 'apfel', 'brokkoli', 'paprika', 'tomate', 'gurke', 'zucchini', 'spinat',
  'salat', 'zwiebel', 'karotte', 'champignon', 'passiert'];

/*
 * Rezepte – bewusst einfach: 2–5 Hauptzutaten (plus Gewürze), trotzdem ausgewogen
 * (Eiweißquelle + Gemüse/Obst + sättigende Kohlenhydrate oder gesunde Fette).
 * Mengen für 1 Portion (Basis) – die App skaliert automatisch auf dein Kalorienziel.
 * t = Mahlzeit: fruehstueck | mittag | abend | snack · img = Foto in /images
 */
const RECIPES = [
  // ---------- Frühstück ----------
  { id: 'f1', t: 'fruehstueck', n: 'Overnight Oats mit Beeren', veg: true, min: 5,
    ing: [['hafer', 60], ['milch', 150], ['skyr', 100], ['beeren', 100]],
    steps: ['Haferflocken, Milch und Skyr in einem Glas verrühren.', 'Über Nacht in den Kühlschrank stellen.', 'Morgens die Beeren darübergeben.'] },
  { id: 'f2', t: 'fruehstueck', n: 'Rührei auf Vollkornbrot', veg: true, min: 10,
    ing: [['ei', 120], ['vkbrot', 80], ['tomate', 100], ['oel', 5]],
    steps: ['Eier verquirlen, salzen und pfeffern.', 'In wenig Öl bei mittlerer Hitze cremig stocken lassen.', 'Auf dem Brot anrichten, Tomaten dazu.'] },
  { id: 'f3', t: 'fruehstueck', n: 'Quark mit Apfel & Walnüssen', veg: true, min: 5,
    ing: [['magerquark', 250], ['apfel', 150], ['hafer', 20], ['walnuss', 15]],
    steps: ['Quark mit einem Schluck Wasser oder Milch cremig rühren.', 'Apfel würfeln, mit Haferflocken und gehackten Walnüssen darübergeben.', 'Mit Zimt bestreuen.'] },
  { id: 'f4', t: 'fruehstueck', n: 'Hüttenkäse-Brot mit Gurke', veg: true, min: 5,
    ing: [['vkbrot', 100], ['huettenk', 150], ['gurke', 100]],
    steps: ['Brot mit Hüttenkäse bestreichen.', 'Mit Gurkenscheiben belegen, mit Salz, Pfeffer und Schnittlauch würzen.'] },
  { id: 'f5', t: 'fruehstueck', n: 'Skyr-Bowl mit Banane', veg: true, min: 3,
    ing: [['skyr', 250], ['banane', 100], ['hafer', 25], ['erdnussmus', 10]],
    steps: ['Skyr in eine Schüssel geben.', 'Banane in Scheiben schneiden und mit den Haferflocken darauf verteilen.', 'Mit Erdnussmus beträufeln.'] },
  { id: 'f6', t: 'fruehstueck', n: 'Apfel-Zimt-Porridge', veg: true, min: 8,
    ing: [['hafer', 60], ['milch', 250], ['apfel', 100], ['walnuss', 10]],
    steps: ['Haferflocken mit Milch aufkochen und 3–4 Min. unter Rühren quellen lassen.', 'Apfel reiben oder würfeln und unterrühren.', 'Mit Zimt und gehackten Walnüssen servieren.'] },
  { id: 'f7', t: 'fruehstueck', n: 'Putenbrot mit Paprika', veg: false, min: 5,
    ing: [['vkbrot', 100], ['frischk', 30], ['pute', 60], ['paprika', 100]],
    steps: ['Brot dünn mit Frischkäse bestreichen.', 'Mit Putenbrust belegen, Paprika in Streifen dazu essen.'] },

  // ---------- Mittagessen ----------
  { id: 'm1', t: 'mittag', n: 'Hähnchen mit Reis & Brokkoli', veg: false, min: 25,
    ing: [['haehnchen', 150], ['reis', 70], ['brokkoli', 200], ['oel', 5]],
    steps: ['Reis nach Packungsanweisung kochen.', 'Hähnchen in Streifen schneiden, würzen (Paprika, Salz, Pfeffer) und in Öl goldbraun braten.', 'Brokkoli 5 Min. dämpfen oder kochen. Ideal für Meal-Prep.'] },
  { id: 'm2', t: 'mittag', n: 'Rotes Linsen-Dal', veg: true, min: 25,
    ing: [['linsen', 80], ['kokosmilch', 100], ['passiert', 150], ['spinat', 100], ['reis', 40]],
    steps: ['Linsen mit passierten Tomaten, Kokosmilch, 200 ml Wasser und 1 TL Currypulver 15 Min. köcheln.', 'Spinat unterrühren und zusammenfallen lassen.', 'Mit Reis servieren.'] },
  { id: 'm3', t: 'mittag', n: 'Vollkornnudeln Bolognese', veg: false, min: 25,
    ing: [['vknudeln', 80], ['rinderhack', 125], ['passiert', 200], ['zwiebel', 50]],
    steps: ['Zwiebel würfeln, mit dem Hack krümelig anbraten.', 'Passierte Tomaten dazu, mit Oregano, Salz und Pfeffer 15 Min. köcheln.', 'Nudeln al dente kochen und mit der Sauce servieren.'] },
  { id: 'm4', t: 'mittag', n: 'Thunfisch-Kichererbsen-Salat', veg: false, min: 10,
    ing: [['thunfisch', 130], ['kichererbsen', 150], ['gurke', 150], ['tomate', 150], ['oel', 10]],
    steps: ['Kichererbsen abspülen, Gurke und Tomaten würfeln.', 'Mit dem Thunfisch mischen.', 'Mit Öl, Zitronensaft, Salz und Pfeffer anmachen.'] },
  { id: 'm5', t: 'mittag', n: 'Chili con Carne', veg: false, min: 30,
    ing: [['rinderhack', 125], ['kidney', 150], ['passiert', 200], ['paprika', 100], ['reis', 50]],
    steps: ['Hack anbraten, gewürfelte Paprika dazugeben.', 'Bohnen und passierte Tomaten dazu, mit Chili, Kreuzkümmel und Salz 20 Min. köcheln.', 'Mit Reis servieren – lässt sich gut einfrieren.'] },
  { id: 'm6', t: 'mittag', n: 'Lachs mit Kartoffeln & Brokkoli', veg: false, min: 25,
    ing: [['lachs', 125], ['kartoffel', 250], ['brokkoli', 200]],
    steps: ['Kartoffeln kochen.', 'Lachs würzen und im Ofen bei 200 °C 12–15 Min. garen (oder ohne Öl in einer beschichteten Pfanne braten).', 'Brokkoli dämpfen, alles mit Zitrone servieren.'] },
  { id: 'm7', t: 'mittag', n: 'Hähnchen-Wrap', veg: false, min: 15,
    ing: [['wrap', 65], ['haehnchen', 120], ['salat', 50], ['tomate', 100], ['griechjog', 50]],
    steps: ['Hähnchen in Streifen braten und würzen.', 'Joghurt mit Salz, Pfeffer und Knoblauch verrühren.', 'Wrap mit Sauce, Salat, Tomaten und Hähnchen füllen und einrollen.'] },
  { id: 'm8', t: 'mittag', n: 'Kichererbsen-Spinat-Curry', veg: true, min: 20,
    ing: [['kichererbsen', 200], ['kokosmilch', 100], ['spinat', 100], ['reis', 50]],
    steps: ['Kichererbsen mit Kokosmilch und 1 TL Currypulver 10 Min. köcheln.', 'Spinat unterheben.', 'Mit Reis servieren.'] },
  { id: 'm9', t: 'mittag', n: 'Pellkartoffeln mit Kräuterquark', veg: true, min: 25,
    ing: [['kartoffel', 400], ['magerquark', 200], ['gurke', 150], ['oel', 5]],
    steps: ['Kartoffeln mit Schale ca. 20 Min. kochen.', 'Quark mit Öl, Salz, Pfeffer und Kräutern (z. B. TK-Kräuter) glatt rühren.', 'Gurke als Salat oder in Scheiben dazu.'] },
  { id: 'm10', t: 'mittag', n: 'Vollkornnudeln mit Spinat & Feta', veg: true, min: 15,
    ing: [['vknudeln', 80], ['spinat', 200], ['tomate', 150], ['feta', 40]],
    steps: ['Nudeln kochen.', 'Spinat mit Knoblauch in einer Pfanne zusammenfallen lassen, Tomaten halbieren und kurz mitbraten.', 'Nudeln untermischen, Feta darüberbröseln.'] },

  // ---------- Abendessen ----------
  { id: 'a1', t: 'abend', n: 'Hähnchen-Zucchini-Pfanne', veg: false, min: 20,
    ing: [['haehnchen', 150], ['zucchini', 250], ['feta', 30], ['oel', 10]],
    steps: ['Hähnchen würfeln und in Öl anbraten.', 'Zucchini in Halbmonde schneiden, dazugeben und mit Kräutern der Provence würzen.', 'Feta darüberbröseln.'] },
  { id: 'a2', t: 'abend', n: 'Fisch mit Süßkartoffel & Spinat', veg: false, min: 30,
    ing: [['seelachs', 180], ['suesskart', 250], ['spinat', 100], ['oel', 5]],
    steps: ['Süßkartoffel in Spalten schneiden, mit Öl und Salz bei 200 °C 25 Min. backen.', 'Fisch würzen und die letzten 12 Min. mit aufs Blech legen.', 'Spinat in der Pfanne zusammenfallen lassen.'] },
  { id: 'a3', t: 'abend', n: 'Salat mit Thunfisch & Ei', veg: false, min: 15,
    ing: [['thunfisch', 130], ['ei', 60], ['salat', 100], ['tomate', 150], ['oel', 10]],
    steps: ['Ei 10 Min. hart kochen.', 'Salat und Tomaten schneiden, mit Essig-Öl-Dressing anmachen.', 'Thunfisch und geviertelte Eier darauf verteilen.'] },
  { id: 'a4', t: 'abend', n: 'Hack-Gemüse-Pfanne mit Reis', veg: false, min: 20,
    ing: [['rinderhack', 125], ['zucchini', 200], ['paprika', 150], ['passiert', 100], ['reis', 40]],
    steps: ['Reis kochen. Hack krümelig anbraten.', 'Gewürfelte Zucchini und Paprika dazugeben, 5 Min. braten.', 'Passierte Tomaten dazu, mit Paprikapulver, Salz und Pfeffer würzen und mit dem Reis servieren.'] },
  { id: 'a5', t: 'abend', n: 'Gemüse-Omelett', veg: true, min: 15,
    ing: [['ei', 180], ['champignon', 150], ['paprika', 100], ['kaese', 20]],
    steps: ['Pilze und Paprika in einer beschichteten Pfanne anbraten.', 'Verquirlte Eier darübergießen.', 'Käse darüberstreuen, Deckel drauf und stocken lassen.'] },
  { id: 'a6', t: 'abend', n: 'Linsensuppe', veg: true, min: 30,
    ing: [['linsen', 70], ['karotte', 150], ['kartoffel', 150], ['bruehe', 400]],
    steps: ['Karotten und Kartoffeln würfeln.', 'Mit Linsen und Brühe 20 Min. köcheln.', 'Mit einem Schuss Essig, Majoran, Salz und Pfeffer abschmecken. Doppelte Menge = Mittagessen für morgen.'] },
  { id: 'a7', t: 'abend', n: 'Lachs mit Ofengemüse', veg: false, min: 25,
    ing: [['lachs', 125], ['zucchini', 200], ['paprika', 150], ['oel', 5]],
    steps: ['Gemüse in Stücke schneiden, mit Öl und Gewürzen bei 200 °C 10 Min. backen.', 'Lachs dazulegen und weitere 12–15 Min. garen.', 'Mit Zitrone servieren.'] },
  { id: 'a8', t: 'abend', n: 'Hähnchen-Brokkoli-Auflauf', veg: false, min: 30,
    ing: [['haehnchen', 150], ['brokkoli', 250], ['mozzarella', 60]],
    steps: ['Brokkoli 3 Min. kochen, Hähnchen würfeln und anbraten.', 'Beides würzen und in eine Auflaufform geben.', 'Mit Mozzarella belegen und 15 Min. bei 200 °C überbacken.'] },
  { id: 'a9', t: 'abend', n: 'Tofu-Gemüse-Pfanne', veg: true, min: 20,
    ing: [['tofu', 200], ['brokkoli', 150], ['paprika', 150], ['oel', 10]],
    steps: ['Tofu trocken tupfen, würfeln und in Öl knusprig braten.', 'Brokkoli und Paprika dazugeben und bissfest braten.', 'Mit Sojasauce und etwas Ingwer abschmecken.'] },

  // ---------- Neu: vegetarisch & eiweißreich ----------
  { id: 'm11', t: 'mittag', n: 'Linsen-Bolognese mit Vollkornnudeln', veg: true, min: 25,
    ing: [['vknudeln', 70], ['linsen', 50], ['passiert', 250], ['zwiebel', 50], ['kaese', 15]],
    steps: ['Zwiebel würfeln und anschwitzen, Linsen und passierte Tomaten mit 150 ml Wasser dazugeben.', 'Mit Oregano, Salz und Pfeffer 15 Min. köcheln, bis die Linsen weich sind.', 'Nudeln kochen, mit der Sauce und etwas geriebenem Käse servieren.'] },
  { id: 'm12', t: 'mittag', n: 'Ofen-Feta mit Kichererbsen & Tomaten', veg: true, min: 25,
    ing: [['kichererbsen', 200], ['tomate', 250], ['feta', 50], ['vkbrot', 50]],
    steps: ['Kichererbsen abspülen, mit halbierten Tomaten in eine Auflaufform geben, mit Oregano und Salz würzen.', 'Feta in die Mitte legen und 20 Min. bei 200 °C backen.', 'Alles verrühren und mit Brot servieren.'] },
  { id: 'a10', t: 'abend', n: 'Shakshuka (Eier in Tomatensauce)', veg: true, min: 20,
    ing: [['ei', 180], ['passiert', 250], ['paprika', 100], ['vkbrot', 50]],
    steps: ['Paprika würfeln und anbraten, passierte Tomaten dazu, mit Kreuzkümmel, Paprikapulver und Salz 5 Min. köcheln.', 'Mulden in die Sauce drücken, Eier hineinschlagen.', 'Deckel drauf und ca. 8 Min. stocken lassen. Mit Brot servieren.'] },
  { id: 'a11', t: 'abend', n: 'Quark-Gemüse-Bowl mit Kartoffeln', veg: true, min: 25,
    ing: [['kartoffel', 250], ['magerquark', 200], ['brokkoli', 200], ['oel', 5]],
    steps: ['Kartoffeln kochen, Brokkoli die letzten 5 Min. mitgaren.', 'Quark mit Öl, Salz, Pfeffer, Knoblauch und Kräutern verrühren.', 'Alles zusammen in einer Schüssel anrichten.'] },

  // ---------- Snacks ----------
  { id: 's1', t: 'snack', n: 'Apfel mit Erdnussmus', veg: true, min: 2,
    ing: [['apfel', 150], ['erdnussmus', 15]], steps: ['Apfel in Spalten schneiden und mit Erdnussmus dippen.'] },
  { id: 's2', t: 'snack', n: 'Skyr mit Beeren', veg: true, min: 2,
    ing: [['skyr', 150], ['beeren', 100]], steps: ['Beeren unter den Skyr rühren.'] },
  { id: 's3', t: 'snack', n: 'Gemüsesticks mit Hüttenkäse', veg: true, min: 5,
    ing: [['karotte', 100], ['gurke', 100], ['huettenk', 100]], steps: ['Gemüse in Sticks schneiden, Hüttenkäse mit Kräutern als Dip.'] },
  { id: 's4', t: 'snack', n: 'Handvoll Walnüsse', veg: true, min: 0,
    ing: [['walnuss', 25]], steps: ['Abwiegen hilft – Nüsse sind sehr energiedicht.'] },
  { id: 's5', t: 'snack', n: 'Reiswaffeln mit Putenbrust', veg: false, min: 2,
    ing: [['reiswaffel', 20], ['pute', 50], ['gurke', 50]], steps: ['Reiswaffeln mit Pute und Gurkenscheiben belegen.'] },
  { id: 's6', t: 'snack', n: '2 hartgekochte Eier', veg: true, min: 10,
    ing: [['ei', 120]], steps: ['Eier 10 Min. kochen – gut vorzubereiten, halten 5 Tage im Kühlschrank.'] },
];

/*
 * Trainingsarten. met = metabolisches Äquivalent (für Kalorienschätzung).
 * min = Startdauer [Einsteiger, Fortgeschritten] in Minuten.
 */
const WORKOUTS = {
  gehen:     { n: 'Zügiges Gehen',          icon: '🚶', met: 4.3, min: [30, 45],
               desc: 'Flottes Tempo: Du kannst noch sprechen, aber nicht mehr singen. Gelenkschonend und perfekt für den Einstieg.' },
  intervall: { n: 'Intervall-Gehen',        icon: '⚡', met: 5.0, min: [25, 35],
               desc: 'Abwechselnd 3 Min. zügig und 2 Min. sehr schnell oder bergauf gehen. 5 Min. locker ein- und auslaufen.' },
  rad:       { n: 'Radfahren / Ergometer',  icon: '🚴', met: 6.0, min: [30, 45],
               desc: 'Moderates Tempo, gleichmäßig treten. Sehr gelenkschonend – ideal bei höherem Körpergewicht.' },
  schwimmen: { n: 'Schwimmen / Aqua-Fitness', icon: '🏊', met: 5.8, min: [25, 35],
               desc: 'Das Wasser trägt dein Gewicht – schont Knie und Rücken. Ruhiges, gleichmäßiges Tempo.' },
  kraft:     { n: 'Ganzkörper-Kraft (zu Hause)', icon: '💪', met: 4.5, min: [25, 35],
               desc: 'Muskeln erhalten beim Abnehmen und den Grundumsatz stabilisieren. Saubere Technik vor Tempo, 60–90 Sek. Pause zwischen den Sätzen.' },
  mobil:     { n: 'Mobilität & Dehnen',     icon: '🧘', met: 2.5, min: [15, 20],
               desc: 'Lockere Mobilisation für Hüfte, Schultern und Rücken. Ideal an Ruhetagen.' },
  ruhe:      { n: 'Ruhetag',                icon: '😌', met: 0,   min: [0, 0],
               desc: 'Erholung ist Teil des Trainings. Trotzdem in Bewegung bleiben: Ziel 6.000–8.000 Schritte.' },
};

// Kraftübungen: [Einsteiger-Variante, Fortgeschrittenen-Variante, Wdh. Einsteiger, Wdh. Fortgeschritten,
//   { a: [Animation Einsteiger, Animation Fortgeschritten], hold: Halteübung?, cues: Technik-Tipps, q: Video-Suchbegriff }]
const EXERCISES = [
  ['Kniebeuge auf einen Stuhl (hinsetzen & aufstehen)', 'Kniebeugen frei', '10–12', '12–15',
    { a: ['squatChair', 'squat'], cues: ['Füße hüftbreit, Gewicht auf den Fersen', 'Po nach hinten schieben, als ob du dich setzt', 'Knie zeigen in Richtung Zehen'], q: 'Kniebeuge Stuhl Anfänger' }],
  ['Liegestütz an der Wand/Tischkante', 'Liegestütz auf den Knien', '8–10', '10–12',
    { a: ['pushWall', 'pushKnee'], cues: ['Hände etwas breiter als die Schultern', 'Körper bleibt gerade wie ein Brett', 'Langsam runter, kräftig wegdrücken'], q: 'Wandliegestütz Anfänger' }],
  ['Glute Bridge (Becken heben, Rückenlage)', 'Glute Bridge mit 2 Sek. halten', '12–15', '15',
    { a: ['bridge', 'bridge'], cues: ['Füße nah am Po aufstellen', 'Becken anheben, bis Knie–Hüfte–Schulter eine Linie bilden', 'Oben den Po anspannen'], q: 'Glute Bridge Anleitung' }],
  ['Rudern mit Wasserflaschen oder Band', 'Rudern mit Rucksack/Kurzhanteln', '12', '12–15',
    { a: ['row', 'row'], cues: ['Oberkörper nach vorn neigen, Rücken gerade', 'Ellbogen eng am Körper nach hinten ziehen', 'Schulterblätter zusammenführen'], q: 'Rudern Wasserflaschen vorgebeugt' }],
  ['Ausfallschritt mit Stuhl als Halt', 'Ausfallschritte im Wechsel', '6–8 je Seite', '10 je Seite',
    { a: ['lungeChair', 'lunge'], cues: ['Großer Schritt, Oberkörper aufrecht', 'Hinteres Knie Richtung Boden senken', 'Vorderes Knie bleibt über dem Fuß'], q: 'Ausfallschritt Anfänger Stuhl' }],
  ['Unterarmstütz auf den Knien', 'Unterarmstütz (Plank)', '20 Sek.', '40 Sek.',
    { a: ['plankKnee', 'plank'], hold: true, cues: ['Ellbogen unter den Schultern', 'Bauch und Po anspannen, kein Hohlkreuz', 'Ruhig weiteratmen'], q: 'Unterarmstütz Knie Anfänger' }],
  ['Bird-Dog (Vierfüßlerstand)', 'Bird-Dog mit 3 Sek. halten', '8 je Seite', '10 je Seite',
    { a: ['birddog', 'birddog'], cues: ['Hände unter den Schultern, Knie unter der Hüfte', 'Gegenüberliegenden Arm und Bein lang strecken', 'Rücken bleibt flach wie ein Tisch'], q: 'Bird Dog Übung' }],
];

// Aufwärmen & Abschluss beim geführten Krafttraining [Name, Sekunden, Animation, Tipp]
const WARMUP = [
  ['Marschieren auf der Stelle', 150, 'march', 'Knie locker anheben, Arme mitschwingen'],
  ['Armkreisen', 60, 'arms', 'Große Kreise, erst vorwärts, dann rückwärts'],
  ['Leichte Kniebeugen', 60, 'squat', 'Nur halbe Tiefe, ganz locker'],
];
const COOLDOWN = [
  ['Lockeres Gehen & Ausschütteln', 60, 'march', 'Puls kommt langsam runter'],
  ['Dehnen: Oberschenkel & Brust', 90, 'arms', 'Jede Dehnung ca. 20 Sek. halten, ruhig atmen'],
];
