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
  lasagne:      { n: 'Lasagneplatten (Vollkorn)',  k: 350, p: 13,   c: 66,   f: 2,   cat: 'getreide' },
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
  { id: 'f1', t: 'fruehstueck', n: 'Overnight Oats mit Beeren', veg: true, min: 5, nocook: true,
    ing: [['hafer', 60], ['milch', 150], ['skyr', 100], ['beeren', 100]],
    steps: ['Haferflocken, Milch und Skyr in einem Glas verrühren.', 'Über Nacht in den Kühlschrank stellen.', 'Morgens die Beeren darübergeben.'] },
  { id: 'f2', t: 'fruehstueck', n: 'Rührei auf Vollkornbrot', veg: true, min: 10,
    ing: [['ei', 120], ['vkbrot', 80], ['tomate', 100], ['oel', 5]],
    steps: ['Eier verquirlen, salzen und pfeffern.', 'In wenig Öl bei mittlerer Hitze cremig stocken lassen.', 'Auf dem Brot anrichten, Tomaten dazu.'] },
  { id: 'f3', t: 'fruehstueck', n: 'Quark mit Apfel & Walnüssen', veg: true, min: 5, nocook: true,
    ing: [['magerquark', 250], ['apfel', 150], ['hafer', 20], ['walnuss', 15]],
    steps: ['Quark mit einem Schluck Wasser oder Milch cremig rühren.', 'Apfel würfeln, mit Haferflocken und gehackten Walnüssen darübergeben.', 'Mit Zimt bestreuen.'] },
  { id: 'f4', t: 'fruehstueck', n: 'Hüttenkäse-Brot mit Gurke', veg: true, min: 5, nocook: true,
    ing: [['vkbrot', 100], ['huettenk', 150], ['gurke', 100]],
    steps: ['Brot mit Hüttenkäse bestreichen.', 'Mit Gurkenscheiben belegen, mit Salz, Pfeffer und Schnittlauch würzen.'] },
  { id: 'f5', t: 'fruehstueck', n: 'Skyr-Bowl mit Banane', veg: true, min: 3, nocook: true,
    ing: [['skyr', 250], ['banane', 100], ['hafer', 25], ['erdnussmus', 10]],
    steps: ['Skyr in eine Schüssel geben.', 'Banane in Scheiben schneiden und mit den Haferflocken darauf verteilen.', 'Mit Erdnussmus beträufeln.'] },
  { id: 'f6', t: 'fruehstueck', n: 'Apfel-Zimt-Porridge', veg: true, min: 8,
    ing: [['hafer', 60], ['milch', 250], ['apfel', 100], ['walnuss', 10]],
    steps: ['Haferflocken mit Milch aufkochen und 3–4 Min. unter Rühren quellen lassen.', 'Apfel reiben oder würfeln und unterrühren.', 'Mit Zimt und gehackten Walnüssen servieren.'] },
  { id: 'f8', t: 'fruehstueck', n: 'Müsli mit Nüssen, Apfel & Banane', veg: true, min: 5, nocook: true,
    ing: [['hafer', 50], ['milch', 120], ['skyr', 170], ['apfel', 80], ['banane', 60], ['walnuss', 10]],
    steps: ['Haferflocken mit Milch und Skyr in eine Schüssel geben.', 'Apfel klein schneiden, Banane in Scheiben – darüber verteilen.', 'Walnüsse grob hacken und darüberstreuen. Tipp: Haferflocken am Vorabend einweichen = Overnight-Variante.'] },
  { id: 'f7', t: 'fruehstueck', n: 'Putenbrot mit Paprika', veg: false, min: 5, nocook: true,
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
  { id: 'm4', t: 'mittag', n: 'Thunfisch-Kichererbsen-Salat', veg: false, min: 10, nocook: true,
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

  { id: 'm13', t: 'mittag', n: 'Lasagne (leichter, mit Quark statt Béchamel)', veg: false, min: 60,
    ing: [['lasagne', 60], ['rinderhack', 100], ['passiert', 200], ['zwiebel', 40], ['karotte', 50], ['magerquark', 100], ['mozzarella', 30]],
    steps: ['Zwiebel und Karotte fein würfeln, mit dem Hack anbraten, passierte Tomaten dazu und 10 Min. köcheln, würzen.', 'Quark mit etwas Milch, Salz, Pfeffer und Muskat glatt rühren.', 'Abwechselnd Sauce, Platten und Quark in eine Form schichten, mit Mozzarella abschließen.', '35 Min. bei 190 °C backen. Gut für Meal-Prep – hält 3 Tage.'] },

  // ---------- Neu: schnell & ohne Kochen ----------
  { id: 'm14', t: 'mittag', n: 'Griechischer Kichererbsen-Salat', veg: true, min: 10, nocook: true,
    ing: [['kichererbsen', 200], ['gurke', 150], ['tomate', 150], ['feta', 50], ['oel', 10]],
    steps: ['Kichererbsen abspülen, Gurke und Tomaten würfeln.', 'Feta darüberbröseln.', 'Mit Öl, Zitrone, Oregano, Salz und Pfeffer anmachen – fertig.'] },
  { id: 'a12', t: 'abend', n: 'Thunfisch-Wrap', veg: false, min: 5, nocook: true,
    ing: [['wrap', 65], ['thunfisch', 130], ['salat', 50], ['tomate', 100], ['griechjog', 50]],
    steps: ['Joghurt mit Salz, Pfeffer und etwas Zitrone verrühren und auf den Wrap streichen.', 'Thunfisch, Salat und Tomatenscheiben darauf verteilen.', 'Einrollen und halbieren.'] },
  { id: 'a13', t: 'abend', n: 'Caprese mit Vollkornbrot', veg: true, min: 5, nocook: true,
    ing: [['mozzarella', 125], ['tomate', 250], ['vkbrot', 60], ['oel', 5]],
    steps: ['Tomaten und Mozzarella in Scheiben schneiden und abwechselnd anrichten.', 'Mit Öl beträufeln, salzen, pfeffern, Basilikum darüber.', 'Mit Brot servieren.'] },

  // ---------- Gesunde Kuchen (1 Stück = 1/12 Kuchen; ing = pro Stück) ----------
  { id: 'k1', t: 'snack', cake: true, batch: 12, n: 'Apfel-Haferflocken-Kuchen', veg: true, min: 60,
    ing: [['hafer', 20], ['magerquark', 20], ['ei', 15], ['apfel', 40], ['honig', 5], ['milch', 8], ['walnuss', 4]],
    steps: ['Haferflocken mit 1 Pck. Backpulver und Zimt mischen, Quark, Eier, Milch und Honig unterrühren.', 'Äpfel würfeln und mit den gehackten Walnüssen unterheben.', 'In eine Springform (26 cm) füllen, 40 Min. bei 180 °C backen.'] },
  { id: 'k2', t: 'snack', cake: true, batch: 12, n: 'Bananenbrot ohne Zucker', veg: true, min: 60,
    ing: [['banane', 30], ['hafer', 17], ['ei', 10], ['skyr', 12], ['walnuss', 3]],
    steps: ['Sehr reife Bananen zerdrücken, mit Eiern und Skyr verrühren.', 'Haferflocken (fein gemahlen), 1 TL Backpulver, Zimt und gehackte Walnüsse unterrühren.', 'In eine Kastenform füllen, 50 Min. bei 175 °C backen (Stäbchenprobe).'] },
  { id: 'k3', t: 'snack', cake: true, batch: 12, n: 'Leichter Käsekuchen ohne Boden', veg: true, min: 75,
    ing: [['magerquark', 62], ['ei', 15], ['honig', 6], ['hafer', 3]],
    steps: ['Quark, Eier, Honig, fein gemahlene Haferflocken, Zitronenabrieb und 1 Pck. Vanillepuddingpulver glatt rühren.', 'In eine gefettete Springform (24 cm) füllen.', '50 Min. bei 170 °C backen, im ausgeschalteten Ofen 15 Min. ruhen lassen, dann auskühlen.'] },

  // ---------- Snacks ----------
  { id: 's1', t: 'snack', n: 'Apfel mit Erdnussmus', veg: true, min: 2, nocook: true,
    ing: [['apfel', 150], ['erdnussmus', 15]], steps: ['Apfel in Spalten schneiden und mit Erdnussmus dippen.'] },
  { id: 's2', t: 'snack', n: 'Skyr mit Beeren', veg: true, min: 2, nocook: true,
    ing: [['skyr', 150], ['beeren', 100]], steps: ['Beeren unter den Skyr rühren.'] },
  { id: 's3', t: 'snack', n: 'Gemüsesticks mit Hüttenkäse', veg: true, min: 5, nocook: true,
    ing: [['karotte', 100], ['gurke', 100], ['huettenk', 100]], steps: ['Gemüse in Sticks schneiden, Hüttenkäse mit Kräutern als Dip.'] },
  { id: 's4', t: 'snack', n: 'Handvoll Walnüsse', veg: true, min: 0, nocook: true,
    ing: [['walnuss', 25]], steps: ['Abwiegen hilft – Nüsse sind sehr energiedicht.'] },
  { id: 's5', t: 'snack', n: 'Reiswaffeln mit Putenbrust', veg: false, min: 2, nocook: true,
    ing: [['reiswaffel', 20], ['pute', 50], ['gurke', 50]], steps: ['Reiswaffeln mit Pute und Gurkenscheiben belegen.'] },
  { id: 's6', t: 'snack', n: '2 hartgekochte Eier', veg: true, min: 10,
    ing: [['ei', 120]], steps: ['Eier 10 Min. kochen – gut vorzubereiten, halten 5 Tage im Kühlschrank.'] },
];

/*
 * Thermomix-TM6-Zubereitung (wird angezeigt, wenn „Thermomix“ in den Einstellungen an ist).
 * Zeiten sind Richtwerte – je nach Stückgröße etwas anpassen. Mengen wie im Rezept (× Personen).
 */
// Verknüpfte Cookidoo-Rezepte (Guided Cooking für Mitglieder). mine = aus deinen eigenen Cookidoo-Listen.
// r = Rezept-ID, q = Suchbegriff (wenn kein konkretes Rezept verknüpft ist)
const COOKIDOO = {
  f6: { r: 'r376937', n: 'Apfel-Porridge' },
  m1: { r: 'r453314', n: 'Hähnchen mit Gemüsereis' },
  m2: { r: 'r762574', n: 'Rotes Linsen-Dal' },
  m3: { r: 'r364443', n: 'Lasagne – davon nur die Bolognese', mine: true },
  m5: { r: 'r54090', n: 'Chili con Carne', mine: true },
  m6: { r: 'r31606', n: 'Lachsfilet mit Brokkoli, Kartoffeln und Dillsauce', mine: true },
  m8: { r: 'r769005', n: 'Cremiger Kichererbsen-Spinat-Topf' },
  m9: { q: 'Pellkartoffeln Quark' },
  m11: { r: 'r937196', n: 'Linsenbolognese' },
  m13: { r: 'r364443', n: 'Lasagne', mine: true },
  a2: { r: 'r686868', n: 'Lachs mit Tomatenkruste und Süßkartoffelpüree (ähnlich)', mine: true },
  a6: { r: 'r144361', n: 'Rote-Linsen-Gemüse-Suppe' },
  a10: { r: 'r646588', n: 'Shakshuka' },
  a11: { q: 'Kartoffeln Brokkoli Quark' },
  k1: { r: 'r917363', n: 'Apfelkuchen mit Haferflocken' },
  k2: { r: 'r918870', n: 'Zuckerfreies Bananenbrot' },
  k3: { r: 'r102574', n: 'Basic-Käsekuchen (mit Magerquark & weniger Zucker backen)' },
};
// Cookidoo-Kollektionen für leichte, eiweißreiche Küche
const COOKIDOO_COLLECTIONS = [
  ['Leichte Küche', 'VrkCollection-de-000001229124'],
  ['Leicht & lecker', 'VrkChipCollection-de-000001149080'],
  ['Leichter Jahresstart', 'col502203'],
  ['Protein Power Bowls', 'col418748'],
  ['Protein-packed Breakfast & Snacks', 'col502135'],
];
const TM_STEPS = {
  m13: ['Zwiebel und Karotte in Stücken in den Mixtopf geben, 5 Sek./Stufe 5 zerkleinern.',
    'Hack zugeben, 5 Min./120 °C/Linkslauf/Stufe 1 anbraten.',
    'Passierte Tomaten, Salz, Pfeffer und Oregano zugeben, 12 Min./100 °C/Linkslauf/Stufe 1 garen und umfüllen.',
    'Quark mit 3 EL Milch, Salz, Pfeffer und Muskat 15 Sek./Stufe 3 verrühren.',
    'Abwechselnd Sauce, Platten und Quark in eine Form schichten, mit Mozzarella abschließen und 35 Min. bei 190 °C backen.'],
  k1: ['Walnüsse 3 Sek./Stufe 5 hacken, umfüllen. Äpfel geviertelt 3 Sek./Stufe 4 zerkleinern, umfüllen.',
    'Haferflocken, Backpulver und Zimt 10 Sek./Stufe 10 fein mahlen.',
    'Quark, Eier, Milch und Honig zugeben, 20 Sek./Stufe 4 verrühren.',
    'Äpfel und Walnüsse 15 Sek./Linkslauf/Stufe 2 unterheben, in die Form füllen und 40 Min. bei 180 °C backen.'],
  k2: ['Walnüsse 3 Sek./Stufe 5 hacken, umfüllen.',
    'Haferflocken 10 Sek./Stufe 10 fein mahlen, umfüllen.',
    'Bananen in Stücken, Eier und Skyr 15 Sek./Stufe 4 verrühren.',
    'Hafermehl, Backpulver, Zimt und Walnüsse zugeben, 15 Sek./Linkslauf/Stufe 3 verrühren und 50 Min. bei 175 °C in der Kastenform backen.'],
  k3: ['Haferflocken 10 Sek./Stufe 10 fein mahlen.',
    'Quark, Eier, Honig, Puddingpulver und Zitronenabrieb zugeben, 30 Sek./Stufe 4 verrühren.',
    'In die Springform füllen, 50 Min. bei 170 °C backen und im ausgeschalteten Ofen 15 Min. ruhen lassen.'],
  f6: ['Walnüsse in den Mixtopf geben, 3 Sek./Stufe 5 hacken und umfüllen.',
    'Apfel geviertelt (ohne Kerngehäuse) in den Mixtopf geben, 3 Sek./Stufe 4 zerkleinern.',
    'Haferflocken, Milch und 1 Prise Zimt zugeben, 6 Min./90 °C/Linkslauf/Stufe 1 garen.',
    'In eine Schale füllen und mit den Walnüssen bestreuen.'],
  m1: ['1000 g Wasser und 1 TL Salz in den Mixtopf geben, Garkorb einhängen und den Reis einwiegen.',
    'Hähnchen in Streifen schneiden, würzen und in den Varoma-Behälter legen. Brokkoli-Röschen auf den Varoma-Einlegeboden geben.',
    'Varoma aufsetzen und 22 Min./Varoma/Stufe 1 garen – das Hähnchen muss innen durchgegart sein.',
    'Reis mit dem Spatel aus dem Garkorb holen, alles mit dem Öl beträufeln und servieren.'],
  m2: ['Zuerst den Reis garen: 1000 g Wasser und Salz in den Mixtopf, Reis in den Garkorb, 20 Min./100 °C/Stufe 4, dann warm stellen. Mixtopf leeren.',
    'Linsen, passierte Tomaten, Kokosmilch, 200 g Wasser, 1 TL Currypulver und Salz in den Mixtopf geben, 15 Min./100 °C/Linkslauf/Stufe 1 garen.',
    'Spinat zugeben, 2 Min./100 °C/Linkslauf/Stufe 1 garen und mit dem Reis servieren.'],
  m3: ['Zwiebel halbiert in den Mixtopf geben, 5 Sek./Stufe 5 zerkleinern.',
    'Hack zugeben, 5 Min./120 °C/Linkslauf/Stufe 1 anbraten (ohne Messbecher).',
    'Passierte Tomaten, Oregano, Salz und Pfeffer zugeben, 15 Min./100 °C/Linkslauf/Stufe 1 garen (Garkorb als Spritzschutz auf den Deckel).',
    'Währenddessen die Nudeln im Topf kochen.'],
  m5: ['Zuerst den Reis garen: 1000 g Wasser und Salz in den Mixtopf, Reis in den Garkorb, 20 Min./100 °C/Stufe 4, dann warm stellen. Mixtopf leeren.',
    'Paprika in Stücken in den Mixtopf geben, 3 Sek./Stufe 4 zerkleinern.',
    'Hack zugeben, 5 Min./120 °C/Linkslauf/Stufe 1 anbraten.',
    'Passierte Tomaten, abgespülte Bohnen, Chili, Kreuzkümmel und Salz zugeben, 18 Min./100 °C/Linkslauf/Stufe 1 garen. Mit Reis servieren.'],
  m6: ['750 g Wasser in den Mixtopf geben, Garkorb einhängen und die Kartoffeln in Stücken (ca. 3 cm) einwiegen.',
    'Brokkoli-Röschen in den Varoma-Behälter geben. Lachs würzen und auf einem Stück Backpapier auf den Einlegeboden legen.',
    'Varoma aufsetzen und 25 Min./Varoma/Stufe 1 garen.',
    'Mit Zitrone und Dill servieren.'],
  m8: ['Zuerst den Reis garen: 1000 g Wasser und Salz in den Mixtopf, Reis in den Garkorb, 20 Min./100 °C/Stufe 4, dann warm stellen. Mixtopf leeren.',
    'Abgespülte Kichererbsen, Kokosmilch, 1 TL Currypulver und Salz in den Mixtopf geben, 10 Min./100 °C/Linkslauf/Stufe 1 garen.',
    'Spinat zugeben, 2 Min./100 °C/Linkslauf/Stufe 1 garen und mit dem Reis servieren.'],
  m9: ['Kräuterquark zuerst: Kräuter in den Mixtopf, 3 Sek./Stufe 8 zerkleinern. Quark, Öl, Salz und Pfeffer zugeben, 20 Sek./Stufe 3 verrühren, umfüllen und kühl stellen.',
    'Mixtopf ausspülen, 750 g Wasser einfüllen. Kartoffeln mit Schale in den Varoma-Behälter legen.',
    'Varoma aufsetzen und 30 Min./Varoma/Stufe 1 garen (größere Kartoffeln etwas länger).',
    'Mit dem Quark und der Gurke servieren.'],
  m11: ['Zwiebel halbiert in den Mixtopf geben, 5 Sek./Stufe 5 zerkleinern. Mit 2 EL Wasser 3 Min./120 °C/Stufe 1 andünsten.',
    'Linsen, passierte Tomaten, 150 g Wasser, Oregano, Salz und Pfeffer zugeben, 15 Min./100 °C/Linkslauf/Stufe 1 garen.',
    'Währenddessen die Nudeln im Topf kochen, mit Sauce und geriebenem Käse servieren.'],
  a2: ['750 g Wasser in den Mixtopf geben. Süßkartoffel in 2-cm-Würfel schneiden und in den Varoma-Behälter geben.',
    'Fisch würzen und auf Backpapier auf den Einlegeboden legen. Varoma aufsetzen, 20 Min./Varoma/Stufe 1 garen.',
    'Spinat für die letzten 5 Min. auf die Süßkartoffeln geben.',
    'Alles mit dem Öl beträufeln und mit Salz und Pfeffer abschmecken.'],
  a6: ['Karotten und Kartoffeln in Stücken in den Mixtopf geben, 4 Sek./Stufe 4 zerkleinern.',
    'Linsen und Brühe zugeben, 20 Min./100 °C/Linkslauf/Stufe 1 garen.',
    'Mit Essig, Majoran, Salz und Pfeffer abschmecken. Wer es cremiger mag: 5 Sek./Stufe 5 teilweise pürieren.'],
  a10: ['Paprika in Stücken in den Mixtopf geben, 4 Sek./Stufe 4 zerkleinern.',
    'Passierte Tomaten, Kreuzkümmel, Paprikapulver und Salz zugeben, 10 Min./100 °C/Stufe 1 einkochen.',
    'Sauce in eine Pfanne geben, Mulden formen, Eier hineinschlagen und zugedeckt ca. 8 Min. stocken lassen. Mit Brot servieren.'],
  a11: ['Kräuterquark zuerst: Quark, Öl, Knoblauch, Kräuter, Salz und Pfeffer in den Mixtopf, 20 Sek./Stufe 4 verrühren, umfüllen.',
    'Mixtopf ausspülen, 750 g Wasser einfüllen. Kartoffeln in Stücken in den Varoma-Behälter, Brokkoli auf den Einlegeboden.',
    'Varoma aufsetzen, 25 Min./Varoma/Stufe 1 garen und mit dem Quark anrichten.'],
};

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
               desc: 'Ganzkörper-Kraft im Wechsel A/B/C (Beine & Drücken · Hüfte & Ziehen · Einbeinig & Arme) – so kommen nie zweimal hintereinander dieselben Übungen. Saubere Technik vor Tempo.' },
  leo:       { n: 'Leo-Workout ohne Geräte', icon: '🐆', met: 5.0, min: [25, 30],
               desc: 'Nur mit Körpergewicht, Stuhl, Tür und Handtuch – Themen im Wechsel (Po & Beine · Oberkörper · Bauch & Rumpf · Zirkel · Challenge). Jede Übung mit Anleitung, 3 Stufen.' },
  cardio:    { n: 'Cardio (Crosstrainer, Laufband, Joggen)', icon: '🏃', met: 7.0, min: [25, 35],
               desc: 'Gleichmäßiges Ausdauertraining in mittlerer Intensität (Puls ca. 60–75 % vom Maximum). Crosstrainer schont die Gelenke am meisten.' },
  hiit:      { n: 'HIIT (kurz & intensiv)', icon: '🔥', met: 8.0, min: [15, 20],
               desc: 'Kurz und intensiv mit dynamischen Ganzkörper-Übungen (Hampelmann, Bergsteiger, Boxen, Burpees …). Format wechselt wöchentlich: Zirkel, Tabata, Pyramide. Nicht an zwei Tagen hintereinander.' },
  pilates:   { n: 'Pilates / Core',         icon: '🤸', met: 3.0, min: [20, 30],
               desc: 'Klassisches Matten-Pilates in 3 wechselnden Abfolgen (Grundlagen · Rücken & Haltung · Core-Power). Langsam, kontrolliert, bewusst atmen.' },
  volleyball:{ n: 'Hallenvolleyball (Training)', icon: '🏐', met: 6.0, min: [90, 90], sport: true,
               desc: 'Vereins- oder Hobbytraining in der Halle. Vorher gut aufwärmen (Schultern, Knie, Sprunggelenke), viel trinken.' },
  beach:     { n: 'Beachvolleyball',        icon: '🏖️', met: 8.0, min: [90, 90], sport: true,
               desc: 'Laufen und Springen im Sand ist besonders anstrengend – an Sonnenschutz und ausreichend Wasser denken.' },
  athletik:  { n: 'Athletik & Prävention (Volleyball)', icon: '🦘', met: 5.0, min: [25, 30],
               desc: 'Sprungkraft, sicheres Landen, seitliche Beinarbeit sowie Knie- und Schulterschutz – die perfekte Ergänzung zum Volleyball. Nicht am Tag direkt vor einem Spiel.' },
  mobil:     { n: 'Mobilität & Yoga',       icon: '🧘', met: 2.5, min: [15, 20],
               desc: 'Geführte, ruhige Abfolge für Hüfte, Rücken und Schultern – aktive Erholung an einem Ruhetag oder nach dem Volleyball.' },
  ruhe:      { n: 'Ruhetag',                icon: '😌', met: 0,   min: [0, 0],
               desc: 'Erholung ist Teil des Trainings. Trotzdem in Bewegung bleiben: Ziel 6.000–8.000 Schritte.' },
};

/*
 * Krafttraining: 3 abwechselnde Ganzkörper-Einheiten (A/B/C) nach Bewegungsmustern –
 * A: Kniebeuge + Drücken · B: Hüftbeuge + Ziehen/Schultern · C: einbeinig + Arme/Rumpf.
 * So wird jede Muskelgruppe 2–3× pro Woche trainiert, aber nie mit denselben Übungen hintereinander.
 * Übung: [Einsteiger-Variante, Fortgeschritten, Wdh. Einsteiger, Wdh. Fortgeschritten,
 *   { a: [Animation E, Animation F], hold: Halteübung, hs: [Sek. E, Sek. F], cues: Technik-Tipps, q: Video-Suchbegriff }]
 */
const KRAFT = [
  { n: 'Kraft A · Beine & Drücken', d: 'Kniebeuge, Drücken, Rudern, Rumpf', ex: [
    ['Kniebeuge auf einen Stuhl', 'Kniebeugen frei (3 Sek. runter)', '10–12', '12–15',
      { a: ['squatChair', 'squat'], cues: ['Füße hüftbreit, Gewicht auf den Fersen', 'Po nach hinten schieben, als ob du dich setzt', 'Knie zeigen in Richtung Zehen'], q: 'Kniebeuge richtig ausführen' }],
    ['Liegestütz an der Wand/Tischkante', 'Liegestütz auf den Knien', '8–10', '10–12',
      { a: ['pushWall', 'pushKnee'], cues: ['Hände etwas breiter als die Schultern', 'Körper bleibt gerade wie ein Brett', 'Langsam runter, kräftig wegdrücken'], q: 'Liegestütz Anfänger Knie' }],
    ['Rudern vorgebeugt mit Wasserflaschen', 'Rudern vorgebeugt mit Kurzhanteln/Rucksack', '12', '12–15',
      { a: ['row', 'row'], cues: ['Oberkörper nach vorn neigen, Rücken gerade', 'Ellbogen eng am Körper nach hinten ziehen', 'Schulterblätter zusammenführen'], q: 'Rudern vorgebeugt Kurzhantel' }],
    ['Glute Bridge (Becken heben)', 'Glute Bridge mit 2 Sek. halten', '12–15', '15',
      { a: ['bridge', 'bridge'], cues: ['Füße nah am Po aufstellen', 'Becken heben, bis Knie–Hüfte–Schulter eine Linie bilden', 'Oben den Po fest anspannen'], q: 'Glute Bridge Anleitung' }],
    ['Wadenheben beidbeinig', 'Wadenheben einbeinig (an der Wand halten)', '15', '12 je Seite',
      { a: ['calf', 'calf'], cues: ['Langsam ganz hoch auf die Zehenballen', 'Oben 1 Sek. halten', 'Kontrolliert absenken'], q: 'Wadenheben richtig' }],
    ['Dead Bug (Beine angewinkelt)', 'Dead Bug (Bein lang strecken)', '6 je Seite', '10 je Seite',
      { a: ['deadbug', 'deadbug'], cues: ['Unterer Rücken bleibt am Boden', 'Gegenüberliegenden Arm und Bein langsam strecken', 'Ausatmen beim Strecken'], q: 'Dead Bug Übung' }],
    ['Unterarmstütz auf den Knien', 'Unterarmstütz (Plank)', '20 Sek.', '40 Sek.',
      { a: ['plankKnee', 'plank'], hold: true, hs: [20, 40], cues: ['Ellbogen unter den Schultern', 'Bauch und Po anspannen, kein Hohlkreuz', 'Ruhig weiteratmen'], q: 'Unterarmstütz Plank richtig' }],
  ] },
  { n: 'Kraft B · Hüfte & Ziehen', d: 'Hüftbeuge, Ausfallschritt, Schultern, Rückenstrecker', ex: [
    ['Hüftbeuge mit Wasserflaschen', 'Rumänisches Kreuzheben (Kurzhanteln)', '10–12', '10–12',
      { a: ['hinge', 'hinge'], cues: ['Knie leicht gebeugt, Rücken bleibt lang', 'Po weit nach hinten schieben, Gewichte nah an den Beinen', 'Oben Po anspannen, nicht ins Hohlkreuz'], q: 'Rumänisches Kreuzheben Kurzhantel' }],
    ['Ausfallschritt rückwärts mit Stuhl als Halt', 'Ausfallschritt rückwärts im Wechsel', '6–8 je Seite', '10 je Seite',
      { a: ['lungeChair', 'lunge'], cues: ['Großer Schritt nach hinten, Oberkörper aufrecht', 'Hinteres Knie Richtung Boden senken', 'Über die vordere Ferse hochdrücken'], q: 'Ausfallschritt rückwärts' }],
    ['Schulterdrücken mit Wasserflaschen', 'Schulterdrücken stehend (Kurzhanteln)', '10', '10–12',
      { a: ['press', 'press'], cues: ['Bauch fest, kein Hohlkreuz', 'Gewichte auf Schulterhöhe starten', 'Gerade nach oben drücken, langsam ablassen'], q: 'Schulterdrücken Kurzhantel stehend' }],
    ['Trizeps-Kickback vorgebeugt', 'Trizeps-Dips am Stuhl', '10–12', '8–12',
      { a: ['kickback', 'dip'], cues: ['Oberarm bleibt ruhig', 'Nur der Unterarm bewegt sich', 'Oben kurz den Trizeps anspannen'], q: 'Trizeps Dips Stuhl' }],
    ['Superman (Arme & Beine im Wechsel)', 'Superman beidseitig mit 2 Sek. halten', '8', '10',
      { a: ['superman', 'superman'], cues: ['Blick zum Boden, Nacken lang', 'Arme und Beine nur leicht anheben', 'Po anspannen'], q: 'Superman Übung Rücken' }],
    ['Seitstütz auf den Knien', 'Seitstütz (Side Plank)', '15 Sek. je Seite', '30 Sek. je Seite',
      { a: ['sideplank', 'sideplank'], hold: true, hs: [30, 60], cues: ['Ellbogen unter der Schulter', 'Hüfte hoch – Körper eine Linie', 'Nach der Hälfte die Seite wechseln'], q: 'Seitstütz Anfänger' }],
  ] },
  { n: 'Kraft C · Einbeinig & Arme', d: 'Step-ups, einbeinige Brücke, Wandsitzen, Arme, Bauch', ex: [
    ['Step-ups auf eine Stufe (mit Halt)', 'Step-ups mit Gewicht', '8 je Seite', '10 je Seite',
      { a: ['stepup', 'stepup'], cues: ['Ganzen Fuß auf die Stufe setzen', 'Über das vordere Bein hochdrücken, nicht abstoßen', 'Langsam wieder runter'], q: 'Step ups Übung' }],
    ['Glute Bridge (beidbeinig)', 'Einbeinige Glute Bridge', '12', '8–10 je Seite',
      { a: ['bridge', 'bridge1'], cues: ['Becken bleibt waagerecht', 'Über die Ferse hochdrücken', 'Oben 1 Sek. halten'], q: 'einbeinige Glute Bridge' }],
    ['Wandsitzen (Oberschenkel schräg)', 'Wandsitzen (Knie 90°)', '20 Sek.', '45 Sek.',
      { a: ['wallsit', 'wallsit'], hold: true, hs: [20, 45], cues: ['Rücken flach an der Wand', 'Knie über den Fersen', 'Ruhig weiteratmen'], q: 'Wandsitzen richtig' }],
    ['Bizeps-Curls mit Wasserflaschen', 'Bizeps-Curls mit Kurzhanteln', '12', '12–15',
      { a: ['curl', 'curl'], cues: ['Ellbogen bleiben am Körper', 'Nicht mit Schwung arbeiten', 'Langsam ablassen'], q: 'Bizeps Curls Kurzhantel' }],
    ['Frontheben mit leichten Flaschen', 'Frontheben mit Kurzhanteln', '10', '12',
      { a: ['raise', 'raise'], cues: ['Arme fast gestreckt bis Schulterhöhe', 'Schultern unten lassen', 'Kontrolliert senken'], q: 'Frontheben Kurzhantel' }],
    ['Bird-Dog (Vierfüßlerstand)', 'Bird-Dog mit 3 Sek. halten', '8 je Seite', '10 je Seite',
      { a: ['birddog', 'birddog'], cues: ['Hände unter den Schultern, Knie unter der Hüfte', 'Gegenüberliegenden Arm und Bein lang strecken', 'Rücken flach wie ein Tisch'], q: 'Bird Dog Übung' }],
    ['Crunch (kleine Bewegung)', 'Crunch mit 2 Sek. oben halten', '10–12', '15',
      { a: ['crunch', 'crunch'], cues: ['Hände locker am Hinterkopf, nicht ziehen', 'Schulterblätter nur leicht abheben', 'Ausatmen beim Hochkommen'], q: 'Crunch richtig' }],
  ] },
];
const EXERCISES = KRAFT[0].ex; // ältere Verweise

/*
 * Athletik für Volleyball: Sprungkraft, sicheres Landen, Knie- und Schulter-Prävention
 * (angelehnt an Verletzungsprophylaxe-Programme wie FIFA 11+ / VolleyVeilig).
 */
const ATHLETIK = [
  { n: 'Athletik A · Sprungkraft & Landen', d: 'Landen, Sprünge, seitliche Beinarbeit, Balance', ex: [
    ['Landen üben: aus dem Zehenstand in die Hocke', 'Niedersprung von kleiner Stufe, weich landen', '6', '8',
      { a: ['landing', 'landing'], cues: ['Leise landen – über die Fußballen abrollen', 'Knie zeigen nach vorn, nicht nach innen', 'Landeposition 2 Sek. halten'], q: 'Landing Technik Volleyball' }],
    ['Kniebeuge mit Fersenheben', 'Gegenbewegungssprünge (Counter Movement Jump)', '8', '6–8',
      { a: ['squat', 'jumpsquat'], cues: ['Schnell ausholen, Arme schwingen mit', 'Explosiv strecken', 'Weich landen, sofort stabil'], q: 'Counter Movement Jump' }],
    ['Seitwärts-Schritte tief (Shuffle)', 'Skater-Sprünge seitlich', '10 je Seite', '8 je Seite',
      { a: ['skater', 'skater'], cues: ['Tief bleiben wie in der Abwehr', 'Knie stabil über dem Fuß', 'Kurz halten nach jeder Landung'], q: 'Skater Jumps' }],
    ['Einbeinstand mit Vorbeugen (Halt an der Wand)', 'Einbeiniges Kreuzheben', '6 je Seite', '8 je Seite',
      { a: ['sldl', 'sldl'], cues: ['Hüfte bleibt waagerecht', 'Rücken und hinteres Bein eine Linie', 'Langsam, Balance halten'], q: 'Einbeiniges Kreuzheben' }],
    ['Wadenheben beidbeinig', 'Wadenheben einbeinig, langsam', '15', '12 je Seite',
      { a: ['calf', 'calf'], cues: ['Ganz hoch auf die Zehenballen', 'Langsam absenken – stärkt Achillessehne & Sprunggelenk'], q: 'Wadenheben einbeinig' }],
    ['Schulter-Außenrotation in Seitlage (ohne Gewicht)', 'Schulter-Außenrotation in Seitlage (0,5–1 kg)', '12 je Seite', '15 je Seite',
      { a: ['extrot', 'extrot'], cues: ['Ellbogen bleibt an der Hüfte', 'Unterarm langsam nach oben drehen', 'Schützt die Schulter beim Angriff und Aufschlag'], q: 'Außenrotation Seitlage Schulter' }],
    ['Seitstütz auf den Knien', 'Seitstütz mit Beinheben', '15 Sek. je Seite', '25 Sek. je Seite',
      { a: ['sideplank', 'sideplank'], hold: true, hs: [30, 50], cues: ['Hüfte hoch', 'Nach der Hälfte Seite wechseln'], q: 'Copenhagen Seitstütz' }],
  ] },
  { n: 'Athletik B · Knie & Schulter schützen', d: 'Oberschenkel-Rückseite, Schulterblatt, Kniekontrolle', ex: [
    ['Ausfallschritt rückwärts, langsam', 'Ausfallschritt mit Knieheben (Absprung-Vorbereitung)', '6 je Seite', '8 je Seite',
      { a: ['lunge', 'lunge'], cues: ['Vorderes Knie bleibt über dem Fuß', 'Oberkörper aufrecht'], q: 'Ausfallschritt Knie hoch' }],
    ['Nordic Hamstring – nur leicht nach vorn', 'Nordic Hamstring – langsam absenken, mit Händen abfangen', '4', '5–6',
      { a: ['nordic', 'nordic'], cues: ['Füße fixieren (Sofa oder Partner)', 'Hüfte gestreckt lassen', 'So langsam wie möglich nach vorn'], q: 'Nordic Hamstring Curl Anfänger' }],
    ['Y-Heben in Bauchlage', 'Y-Heben mit 2 Sek. halten', '10', '12',
      { a: ['ytw', 'ytw'], cues: ['Daumen zeigen nach oben', 'Schulterblätter nach hinten-unten ziehen', 'Nacken lang'], q: 'Y Raise Bauchlage' }],
    ['Step-down langsam (kleine Stufe)', 'Step-down von höherer Stufe', '6 je Seite', '8 je Seite',
      { a: ['stepup', 'stepup'], cues: ['Langsam runter – 3 Sek.', 'Knie nicht nach innen fallen lassen'], q: 'Step down Übung Knie' }],
    ['Blocksprung-Imitation (Arme hoch, ohne Sprung)', 'Blocksprünge mit Armen hoch', '8', '8',
      { a: ['landing', 'jumpsquat'], cues: ['Arme gehen gerade nach oben', 'Weich und beidbeinig landen'], q: 'Volleyball Blocksprung Technik' }],
    ['Dead Bug (Beine angewinkelt)', 'Dead Bug (Bein lang strecken)', '6 je Seite', '10 je Seite',
      { a: ['deadbug', 'deadbug'], cues: ['Unterer Rücken bleibt am Boden', 'Langsam und kontrolliert'], q: 'Dead Bug Übung' }],
  ] },
];
const ATH_WARMUP = [
  ['Lockeres Skipping auf der Stelle', 90, 'march', 'Knie locker anheben, Arme mitschwingen'],
  ['Hampelmann ohne Sprung', 60, 'jack', 'Arme über den Kopf, Fuß seitlich tippen'],
  ['Seitliche Schritte', 60, 'skater', 'Locker hin und her, Knie leicht gebeugt'],
  ['Armkreisen groß', 45, 'arms', 'Vorwärts und rückwärts – Schultern warm machen'],
];

// HIIT: dynamische Ganzkörper-Übungen (bewusst andere als beim Krafttraining) [Einsteiger, Fortgeschritten, Animation, Tipps]
const HIIT_EX = [
  ['Hampelmann ohne Sprung (Step-Jack)', 'Hampelmann', 'jack', ['Arme ganz über den Kopf', 'Locker und schnell']],
  ['Bergsteiger langsam', 'Mountain Climbers', 'climber', ['Hände unter den Schultern', 'Knie zügig Richtung Brust', 'Po bleibt unten']],
  ['Seitliche Skater-Schritte', 'Skater-Sprünge', 'skater', ['Von einem Bein aufs andere', 'Tief bleiben, Arme schwingen mit']],
  ['Boxen (schnelle Geraden)', 'Boxen mit Ausfallschritt', 'punch', ['Fäuste vor dem Gesicht', 'Schnell schlagen, aus der Hüfte drehen']],
  ['Burpee ohne Sprung (Schritt zurück)', 'Burpee mit Sprung', 'burpee', ['Hände auf den Boden, Beine zurück', 'Rücken gerade im Brett']],
  ['Kniebeuge mit Armschwung', 'Sprung-Kniebeugen', 'jumpsquat', ['Tief gehen, explosiv hoch', 'Weich landen']],
  ['Anfersen', 'Anfersen schnell', 'buttkick', ['Fersen Richtung Po', 'Auf den Fußballen bleiben']],
  ['Skipping (Knie hoch) im Gehtempo', 'Skipping schnell (High Knees)', 'march', ['Knie bis Hüfthöhe', 'Arme aktiv mitnehmen']],
  ['Kniebeuge mit Drücken (Flaschen)', 'Thruster mit Kurzhanteln', 'thruster', ['Aus der Hocke in einer Bewegung nach oben drücken', 'Bauch fest']],
];
// HIIT-Formate wechseln wöchentlich
const HIIT_FMT = [
  { n: 'Zirkel 40/20', d: 'Jede Übung 40 Sek. Vollgas, 20 Sek. Pause (Einsteiger 30/30).' },
  { n: 'Tabata', d: 'Blöcke aus 8 × (20 Sek. Belastung / 10 Sek. Pause) mit 2 Übungen im Wechsel, 1 Min. Pause zwischen den Blöcken (Einsteiger 20/20).' },
  { n: 'Pyramide', d: 'Belastung steigt und fällt: 20 – 30 – 45 – 30 – 20 Sek., Pause jeweils halb so lang.' },
];

// Pilates (klassisches Matten-Repertoire) [Einsteiger, Sekunden, Animation, Tipps, Fortgeschritten, Animation F]
const PILATES = [
  { n: 'Pilates 1 · Grundlagen', d: 'Atmung, Hundred, Beinarbeit, Schulterbrücke', ex: [
    ['Atmung & Becken-Kippen in Rückenlage', 60, 'bridge', ['Einatmen in die Flanken', 'Ausatmen: Bauchnabel sanft Richtung Wirbelsäule']],
    ['Hundred (Knie angewinkelt)', 50, 'hundred', ['Kopf und Schultern leicht anheben, Arme pumpen', '5 Takte ein-, 5 Takte ausatmen'], 'Hundred (Beine schräg gestreckt)', 'hundredF'],
    ['Single Leg Stretch', 45, 'sls', ['Ein Knie zur Brust, anderes Bein lang', 'Im Wechsel, Rumpf bleibt ruhig']],
    ['Beinkreise', 60, 'legcircle', ['Ein Bein zur Decke, kleine Kreise', 'Becken bleibt ganz ruhig', 'Nach der Hälfte Seite und Richtung wechseln']],
    ['Schulterbrücke Wirbel für Wirbel', 60, 'bridge', ['Becken langsam hochrollen', 'Oben kurz halten, langsam abrollen']],
    ['Swimming (Bauchlage)', 40, 'superman', ['Arme und Beine leicht abheben', 'Im Wechsel kleine schnelle Bewegungen']],
    ['Spine Stretch Forward (Sitz)', 45, 'spinestretch', ['Aufrecht sitzen, Beine lang', 'Wirbel für Wirbel nach vorn rollen']],
    ['Kindhaltung', 45, 'child', ['Po zu den Fersen, Arme lang', 'Ruhig in den Rücken atmen']],
  ] },
  { n: 'Pilates 2 · Rücken & Haltung', d: 'Wirbelsäule mobilisieren, Rückenstrecker, Hüfte seitlich', ex: [
    ['Katze-Kuh', 60, 'catcow', ['Rücken rund und lang im Atemrhythmus', 'Bewegung beginnt im Becken']],
    ['Swan (Oberkörper heben)', 45, 'swan', ['Hände neben den Schultern', 'Brust langsam heben, Blick nach vorn-unten']],
    ['Seitlicher Beinlift (Seitenlage)', 60, 'sidelift', ['Oberes Bein langsam heben und senken', 'Hüften übereinander', 'Nach der Hälfte Seite wechseln']],
    ['Clam (Muschel)', 60, 'clam', ['Fersen zusammen, oberes Knie öffnen', 'Becken nicht nach hinten kippen']],
    ['Offenes Buch (Brustwirbel drehen)', 60, 'openbook', ['Oberen Arm wie eine Buchseite öffnen', 'Blick folgt der Hand', 'Nach der Hälfte Seite wechseln']],
    ['Bird-Dog langsam', 60, 'birddog', ['Arm und gegenüberliegendes Bein lang', 'Rücken ruhig wie ein Tisch']],
    ['Roll-Down (halb, mit Händen an den Knien)', 45, 'rollup', ['Langsam nach hinten abrollen', 'Bauch hält, wieder hochrollen'], 'Roll-Up', 'rollup'],
    ['Kindhaltung', 45, 'child', ['Ruhig atmen, Rücken lang werden lassen']],
  ] },
  { n: 'Pilates 3 · Core-Power', d: 'Roll-Up, Criss-Cross, Teaser, Rolling, Stütz', ex: [
    ['Roll-Down (halb)', 45, 'rollup', ['Wirbel für Wirbel', 'Arme nach vorn'], 'Roll-Up', 'rollup'],
    ['Criss-Cross (langsam)', 45, 'crisscross', ['Ellbogen weit, Schulter Richtung gegenüberliegendes Knie', 'Becken bleibt ruhig']],
    ['Teaser vorbereitend (Füße am Boden)', 40, 'teaser', ['Aus der Rückenlage in den V-Sitz rollen', 'Lang werden, nicht runden'], 'Teaser (Beine gestreckt)', 'teaser'],
    ['Rolling like a Ball', 40, 'rolling', ['Kugelig machen, Füße heben', 'Nach hinten rollen und zurück balancieren']],
    ['Seitstütz auf den Knien', 40, 'sideplank', ['Hüfte hoch', 'Nach der Hälfte Seite wechseln'], 'Seitstütz', 'sideplank'],
    ['Leg Pull Front (Stütz auf Knien)', 40, 'plankKnee', ['Bauch fest, Körper lang'], 'Leg Pull Front (Stütz)', 'plank'],
    ['Single Leg Stretch', 45, 'sls', ['Im Wechsel, Rumpf ruhig']],
    ['Spine Stretch Forward', 45, 'spinestretch', ['Lang nach vorn, ausatmen']],
  ] },
];
const PILATES_EX = PILATES[0].ex.map(e => [e[0], e[1], e[2], e[3]]); // ältere Verweise

// Mobilität & Yoga – ruhige, geführte Abfolgen (aktive Erholung) [Name, Sekunden, Animation, Tipps]
const MOBIL = [
  { n: 'Mobilität 1 · Hüfte & Rücken', d: 'Ideal nach Volleyball oder Krafttraining', ex: [
    ['Katze-Kuh', 60, 'catcow', ['Im Atemrhythmus rund und lang werden']],
    ['Weltbeste Dehnung', 60, 'worldstretch', ['Ausfallschritt, Hand innen am Boden', 'Anderen Arm zur Decke drehen', 'Nach der Hälfte Seite wechseln']],
    ['Hüftbeuger-Dehnung kniend', 60, 'kneelunge', ['Po anspannen, Hüfte nach vorn schieben', 'Nach der Hälfte Seite wechseln']],
    ['Herabschauender Hund ↔ Brett', 60, 'downdog', ['Fersen Richtung Boden', 'Langsam zwischen Hund und Brett wechseln']],
    ['Offenes Buch', 60, 'openbook', ['Arm öffnen, Blick folgt der Hand', 'Nach der Hälfte Seite wechseln']],
    ['Beinkreise & Oberschenkel-Rückseite', 60, 'legcircle', ['Bein zur Decke, Knie leicht gebeugt', 'Nach der Hälfte Seite wechseln']],
    ['Kindhaltung', 60, 'child', ['Ruhig in den Rücken atmen']],
  ] },
  { n: 'Mobilität 2 · Yoga-Flow', d: 'Fließende Abfolge für Beweglichkeit und Ruhe', ex: [
    ['Vorbeuge & langsam aufrollen', 45, 'fold', ['Knie weich, Kopf hängen lassen', 'Wirbel für Wirbel aufrollen']],
    ['Krieger II', 60, 'warrior', ['Vorderes Knie über dem Fußgelenk', 'Arme lang, Blick über die vordere Hand', 'Nach der Hälfte Seite wechseln']],
    ['Herabschauender Hund ↔ Brett', 60, 'downdog', ['Hände schulterbreit, Po hoch']],
    ['Hüftbeuger-Dehnung kniend, Arme hoch', 60, 'kneelunge', ['Lang werden, Brust offen', 'Nach der Hälfte Seite wechseln']],
    ['Weltbeste Dehnung', 60, 'worldstretch', ['Drehen aus der Brustwirbelsäule']],
    ['Katze-Kuh', 45, 'catcow', ['Langsam im Atemrhythmus']],
    ['Spine Stretch im Sitz', 45, 'spinestretch', ['Lang nach vorn, ausatmen']],
    ['Kindhaltung', 60, 'child', ['Ankommen, ruhig atmen']],
  ] },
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

/*
 * Leo-Workout ohne Geräte – nur Körpergewicht und Haushaltsgegenstände (Stuhl, Tür, Handtuch, stabiler Tisch).
 * Jede Übung gibt es in 3 Stufen: 0 = Einsteiger, 1 = Fortgeschritten, 2 = Profi.
 * n: Namen je Stufe · a: Figur je Stufe · so: So geht's (Schritt für Schritt) · tip: Darauf achten · need: Hilfsmittel
 */
const LEO_LEVELS = ['Einsteiger', 'Fortgeschritten', 'Profi'];
const LEO_EX = {
  kniebeuge: { n: ['Kniebeuge mit Armen nach vorn', 'Kniebeuge mit Händen am Kopf', 'Kniebeuge mit Strecksprung'], a: ['squatZombie', 'squatHands', 'jumpsquat'],
    so: ['Füße etwas mehr als hüftbreit, Zehen leicht nach außen.', 'Po nach hinten-unten schieben, als würdest du dich auf einen Stuhl setzen.', 'So tief, wie du mit geradem Rücken kommst – ideal: Oberschenkel waagerecht.', 'Über die Fersen kräftig zurück in den Stand drücken.'],
    tip: ['Knie zeigen in Richtung Zehen, nicht nach innen', 'Brust bleibt aufrecht, Blick nach vorn', 'Profi: weich auf den Fußballen landen und direkt in die nächste Kniebeuge'], q: 'Kniebeuge richtig ausführen' },
  ausfallR: { n: ['Ausfallschritt rückwärts mit Halt am Stuhl', 'Ausfallschritt rückwärts, Hände am Kopf', 'Ausfallschritt-Wechselsprung'], a: ['lungeChair', 'lungeHands', 'jumplunge'], side: true,
    so: ['Aufrecht stehen, Hände am Stuhl bzw. locker am Hinterkopf.', 'Mit einem Bein einen großen Schritt nach hinten machen.', 'Hinteres Knie bis knapp über den Boden senken – beide Knie etwa im rechten Winkel.', 'Über die vordere Ferse zurück in den Stand drücken, dann Seite wechseln.'],
    tip: ['Vorderes Knie bleibt über dem Fuß', 'Oberkörper aufrecht, Bauch fest', 'Profi: aus der tiefen Position abspringen, in der Luft die Beine wechseln, weich landen'], q: 'Ausfallschritt rückwärts' },
  seitAusfall: { n: ['Seitlicher Ausfallschritt (klein)', 'Seitlicher Ausfallschritt (tief)', 'Seitlicher Ausfallschritt mit 2 Sek. Halten'], a: ['sidelunge', 'sidelunge', 'sidelunge'], side: true,
    so: ['Breiter Stand, Hände vor der Brust.', 'Gewicht auf ein Bein verlagern, Knie beugen, Po nach hinten schieben.', 'Das andere Bein bleibt gestreckt, Fußsohle am Boden.', 'Zurück zur Mitte drücken und zur anderen Seite.'],
    tip: ['Beide Füße zeigen nach vorn', 'Rücken lang – nicht rund machen', 'Spürst du die Innenseite des gestreckten Beins? Genau richtig'], q: 'seitlicher Ausfallschritt' },
  kreuzheben1: { n: ['Einbeiniges Kreuzheben mit Hand an der Wand', 'Einbeiniges Kreuzheben, Arme in T-Position', 'Einbeiniges Kreuzheben mit Drehung'], a: ['sldl', 'sldl', 'sldl'], side: true,
    so: ['Auf einem Bein stehen, Knie leicht gebeugt.', 'Oberkörper nach vorn kippen und das freie Bein gestreckt nach hinten heben – wie eine Waage.', 'So weit, bis Oberkörper und Bein fast waagerecht sind.', 'Mit dem Po wieder aufrichten. Seite wechseln.'],
    tip: ['Hüfte bleibt waagerecht – nicht aufdrehen', 'Rücken und hinteres Bein bilden eine Linie', 'Profi: unten den Oberkörper zum Standbein hin drehen, Arme bleiben in T-Position'], q: 'einbeiniges Kreuzheben ohne Gewicht' },
  bruecke: { n: ['Beckenheben (beidbeinig)', 'Beckenheben einbeinig', 'Beckenheben einbeinig mit 3 Sek. oben halten'], a: ['bridge', 'bridge1', 'bridge1'],
    so: ['Rückenlage, Füße hüftbreit nah am Po aufstellen, Arme neben dem Körper.', 'Über die Fersen das Becken anheben, bis Knie, Hüfte und Schultern eine Linie bilden.', 'Oben den Po fest anspannen.', 'Langsam wieder absenken, Po berührt kurz den Boden.'],
    tip: ['Kein Hohlkreuz – Bauch bleibt fest', 'Einbeinig: Becken nicht zur Seite kippen lassen'], q: 'Glute Bridge einbeinig' },
  tuerziehen: { n: ['Türziehen (fast aufrecht)', 'Türziehen (Füße nah an der Tür)', 'Tischziehen mit gebeugten Beinen'], a: ['doorpull', 'doorpull', 'tablerow'],
    need: 'Tür + Handtuch (Profi: stabiler Tisch)',
    so: ['Handtuch um beide Türklinken einer offenen Tür legen, die Enden festhalten. Die Tür muss fest stehen – Türstopper oder Fuß davor.', 'Füße eng zusammen nahe an der Tür, Körper gestreckt nach hinten lehnen, Arme lang.', 'Brust zur Tür ziehen, Ellbogen eng am Körper, Schulterblätter zusammen.', 'Langsam zurück, bis die Arme wieder gestreckt sind.'],
    soPro: ['Unter einen stabilen Esstisch legen, Brust unter der Tischkante.', 'Tischkante schulterbreit greifen, Knie gebeugt, Füße am Boden.', 'Körper gerade halten und die Brust zur Tischkante ziehen.', 'Langsam ablassen. Vorher prüfen, dass der Tisch nicht kippt!'],
    tip: ['Je weiter du dich nach hinten lehnst, desto schwerer', 'Körper bleibt steif wie ein Brett – Po nicht hängen lassen', 'Erst an einer festen Tür testen, ob Klinke und Handtuch halten'], q: 'Türziehen Handtuch Übung' },
  liegestuetz: { n: ['Liegestütz an der Wand oder Tischkante', 'Liegestütz auf den Knien', 'Liegestütz klassisch'], a: ['pushWall', 'pushKnee', 'push'],
    so: ['Hände etwas breiter als schulterbreit aufsetzen.', 'Körper bildet von Kopf bis Knie bzw. Fuß eine gerade Linie.', 'Langsam die Brust zwischen die Hände senken, Ellbogen schräg nach hinten.', 'Kräftig wegdrücken, bis die Arme gestreckt sind.'],
    tip: ['Po nicht hochstrecken und nicht durchhängen lassen', 'Ellbogen nicht seitlich wegklappen', 'Zu schwer? Hände höher aufstützen'], q: 'Liegestütz richtig Anfänger' },
  schultern: { n: ['Y-Heben in Bauchlage', 'Hecht-Liegestütz, Füße am Boden, Hände auf Stuhl', 'Hecht-Liegestütz am Boden'], a: ['ytw', 'pike', 'pike'],
    so: ['Stufe 1: Bauchlage, Arme schräg nach vorn wie ein Y, Daumen nach oben. Arme langsam anheben und senken.', 'Stufe 2/3: Hände aufsetzen, Po hoch – der Körper bildet ein umgedrehtes V.', 'Ellbogen beugen und den Kopf zwischen den Händen Richtung Boden senken.', 'Kräftig wieder hochdrücken – das trainiert die Schultern.'],
    tip: ['Nacken lang, Blick zum Boden', 'Hecht: Hüfte bleibt oben, nicht in den normalen Liegestütz wechseln'], q: 'Pike Push up Anfänger' },
  handtuchCurl: { n: ['Handtuch-Curl (leichter Widerstand)', 'Handtuch-Curl (kräftiger Widerstand)', 'Handtuch-Curl einarmig'], a: ['towelcurl', 'towelcurl', 'towelcurl'],
    need: 'Handtuch',
    so: ['Auf einem Bein stehen (oder sitzen), den anderen Fuß in die Mitte eines Handtuchs stellen.', 'Handtuch-Enden greifen, Ellbogen am Körper.', 'Arme beugen und mit dem Fuß dagegen drücken – der Fuß bestimmt den Widerstand.', 'Langsam wieder strecken, der Fuß bremst weiter.'],
    tip: ['Ellbogen bleiben an der Seite', 'Langsam und gleichmäßig – 2 Sek. hoch, 2 Sek. runter'], q: 'Handtuch Bizeps Curl' },
  dips: { n: ['Trizeps-Dips am Stuhl, Füße nah', 'Trizeps-Dips am Stuhl, Beine halb gestreckt', 'Trizeps-Dips am Stuhl, Beine gestreckt'], a: ['dip', 'dip', 'dip'],
    need: 'stabiler Stuhl (an die Wand stellen)',
    so: ['Mit dem Rücken vor einen stabilen Stuhl, Hände schulterbreit an die Sitzkante.', 'Po vor den Stuhl schieben, Arme gestreckt.', 'Ellbogen nach hinten beugen und den Po senken, bis die Oberarme etwa waagerecht sind.', 'Über die Handflächen wieder hochdrücken.'],
    tip: ['Ellbogen zeigen nach hinten, nicht zur Seite', 'Schultern weg von den Ohren', 'Je weiter die Füße weg, desto schwerer'], q: 'Trizeps Dips Stuhl' },
  schaukeln: { n: ['Schaukeln im Unterarmstütz auf den Knien', 'Schaukeln im Unterarmstütz', 'Schaukeln im Unterarmstütz mit Arm nach vorn'], a: ['plankrockK', 'plankrock', 'plankrock'],
    so: ['Unterarmstütz: Ellbogen unter den Schultern, Körper gerade.', 'Den ganzen Körper über die Zehen bzw. Knie langsam nach vorn schieben …', '… und wieder nach hinten – wie eine kleine Schaukel.', 'Profi: zwischendurch abwechselnd einen Arm lang nach vorn strecken.'],
    tip: ['Bauch und Po die ganze Zeit fest', 'Hüfte bleibt in Linie – nicht hochschieben', 'Kleine, kontrollierte Bewegung reicht'], q: 'Plank Rocks Übung' },
  beinscheren: { n: ['Unterarmstütz auf den Knien, Bein strecken', 'Unterarmstütz, Bein abwechselnd heben', 'Unterarmstütz, Bein heben und seitlich absetzen'], a: ['plankKnee', 'plankleg', 'plankleg'], side: true,
    so: ['In den Unterarmstütz gehen (Einsteiger: auf den Knien).', 'Ein Bein gestreckt anheben, ohne dass die Hüfte kippt.', 'Profi: das Bein zur Seite führen, kurz absetzen und zurück.', 'Bein ablegen, Seite wechseln.'],
    tip: ['Becken bleibt waagerecht – stell dir ein Glas Wasser auf dem Rücken vor', 'Ruhig weiteratmen'], q: 'Plank Leg Lift' },
  hueftheben: { n: ['Hüftheben im Seitstütz auf den Knien', 'Hüftheben im Seitstütz', 'Hüftheben im Seitstütz mit oberem Bein angehoben'], a: ['sideplank', 'sideplank', 'star'], side: true,
    so: ['Seitlich auf den Unterarm stützen, Ellbogen unter der Schulter.', 'Knie (Einsteiger) bzw. Füße übereinander, Körper in einer Linie.', 'Hüfte langsam Richtung Boden senken …', '… und kräftig nach oben drücken. Nach der Hälfte der Zeit Seite wechseln.'],
    tip: ['Schulter weg vom Ohr – aktiv abstützen', 'Kopf in Verlängerung der Wirbelsäule'], q: 'Side Plank Hip Dips' },
  fallschirm: { n: ['Fallschirmspringer, Arme neben dem Körper', 'Fallschirmspringer, Arme in T-Position', 'Fallschirmspringer, Arme in Y-Position'], a: ['superman', 'ytw', 'ytw'],
    so: ['Bauchlage, Stirn knapp über dem Boden.', 'Arme je nach Stufe neben dem Körper, seitlich (T) oder schräg nach vorn (Y).', 'Brust, Arme und Beine gleichzeitig leicht anheben – wie ein Fallschirmspringer im freien Fall.', 'Kurz halten, langsam ablegen.'],
    tip: ['Blick zum Boden, Nacken lang', 'Nur so hoch, wie es ohne Schmerz im unteren Rücken geht', 'Po fest anspannen'], q: 'Superman Übung Rücken' },
  beinheber: { n: ['Beinheber mit angewinkelten Knien', 'Beinheber mit gestreckten Beinen', 'Beinheber mit Po-Anheben'], a: ['legraise', 'legraise', 'legraise'],
    so: ['Rückenlage, Arme neben dem Körper, Hände unter den Po legen.', 'Beine anheben, bis sie senkrecht stehen.', 'Langsam absenken, bis die Fersen knapp über dem Boden schweben.', 'Profi: oben zusätzlich den Po ein Stück vom Boden heben.'],
    tip: ['Unterer Rücken bleibt am Boden – sonst Beine weniger tief senken', 'Langsam ablassen ist der wichtigste Teil'], q: 'Beinheben liegend Anfänger' },
  twist: { n: ['Russischer Twist, Füße am Boden', 'Russischer Twist, Füße angehoben', 'Russischer Twist mit Wasserflasche'], a: ['twist', 'twist', 'twist'],
    so: ['Sitzen, Knie gebeugt, Oberkörper leicht zurücklehnen.', 'Hände vor der Brust zusammen (Profi: Wasserflasche halten).', 'Oberkörper abwechselnd nach rechts und links drehen, Hände neben die Hüfte.', 'Profi/Fortgeschritten: Füße dabei vom Boden lösen.'],
    tip: ['Rücken lang, nicht rund werden', 'Die Drehung kommt aus dem Oberkörper, nicht nur aus den Armen'], q: 'Russian Twist Anfänger' },
  skorpion: { n: ['Skorpion-Kick aus dem Vierfüßlerstand', 'Skorpion-Kick aus dem Liegestütz', 'Skorpion-Kick quer über den Körper'], a: ['quadhip', 'scorpion', 'scorpion'], side: true,
    so: ['Einsteiger: Vierfüßlerstand. Fortgeschritten/Profi: hoher Liegestütz.', 'Ein Knie beugen und die Ferse kräftig nach hinten-oben Richtung Decke kicken.', 'Profi: das Bein quer über den Körper zur anderen Seite führen.', 'Zurück in die Ausgangsposition, Seite wechseln.'],
    tip: ['Schultern bleiben über den Händen', 'Bauch fest, Hüfte nicht wegdrehen', 'Flüssig, aber kontrolliert'], q: 'Scorpion Kick Übung' },
  seestern: { n: ['Seestern auf den Knien (oberer Arm hoch)', 'Seestern im Seitstütz (Arm hoch)', 'Seestern im Seitstütz (Arm und Bein hoch)'], a: ['sideplank', 'star', 'star'], side: true,
    so: ['Seitstütz auf der Hand oder dem Unterarm, Körper in einer Linie.', 'Den oberen Arm zur Decke strecken – du bildest einen Stern.', 'Profi: zusätzlich das obere Bein anheben.', 'Kurz halten, absenken, nach der Hälfte Seite wechseln.'],
    tip: ['Hüfte bleibt oben', 'Blick folgt der oberen Hand'], q: 'Star Side Plank' },
  ausfallHoch: { n: ['Ausfallschritt mit Armen über dem Kopf', 'Ausfallschritt, Arme hoch, Seitneigung (halb)', 'Ausfallschritt, Arme hoch, volle Seitneigung'], a: ['lungeUp', 'lungeUp', 'lungeUp'], side: true,
    so: ['Arme gestreckt über den Kopf, Hände zusammen.', 'Großer Schritt nach vorn, hinteres Knie Richtung Boden.', 'Fortgeschritten/Profi: unten den Oberkörper zur Seite des vorderen Beins neigen.', 'Aufrichten, zurück in den Stand, Seite wechseln.'],
    tip: ['Arme bleiben neben den Ohren', 'Vorderes Knie nicht über die Zehen schieben'], q: 'Ausfallschritt Arme über Kopf' },
  // Mobilität
  hueftkreis: { n: ['Hüftkreisen im Vierfüßlerstand'], a: ['quadhip'], side: true, mob: true,
    so: ['Vierfüßlerstand: Hände unter den Schultern, Knie unter der Hüfte.', 'Ein Knie zur Seite anheben und große, langsame Kreise mit dem Knie malen.', 'Nach 5 Kreisen Richtung wechseln, dann das andere Bein.'], tip: ['Rücken bleibt ruhig wie ein Tisch'], q: 'Hüftkreisen Vierfüßlerstand' },
  schulterSeite: { n: ['Schulterkreisen in Seitenlage'], a: ['openbook'], side: true, mob: true,
    so: ['Seitenlage, Knie angewinkelt, Arme nach vorn übereinander.', 'Den oberen Arm in einem großen Bogen über den Kopf nach hinten führen.', 'Blick folgt der Hand, dann zurück nach vorn.'], tip: ['Knie bleiben aufeinander liegen', 'Langsam – nicht reißen'], q: 'Schulterkreisen Seitenlage Mobility' },
  hundKnie: { n: ['Vom Hund in den Kniestand'], a: ['dogkneel'], mob: true,
    so: ['Herabschauender Hund: Hände und Füße am Boden, Po hoch.', 'Langsam die Knie ablegen und den Oberkörper aufrichten.', 'Aus dem Kniestand wieder zurück in den Hund.'], tip: ['Fersen ziehen im Hund Richtung Boden', 'Ruhig atmen'], q: 'Downward Dog Anfänger' },
  knieAusfall: { n: ['Kniender Ausfallschritt, Arme über Kopf'], a: ['kneelunge'], side: true, mob: true,
    so: ['Ein Knie am Boden, anderer Fuß vorn aufgestellt.', 'Hüfte nach vorn schieben, Arme über den Kopf strecken.', 'Kurz halten, zurück, nach der Hälfte Seite wechseln.'], tip: ['Po anspannen – dann dehnt die Hüfte vorne'], q: 'Hüftbeuger Dehnung kniend' },
  zDehnung: { n: ['Z-Dehnung (90/90-Sitz)'], a: ['z90'], side: true, mob: true,
    so: ['Sitzen: vorderes Bein im rechten Winkel vor dir, hinteres Bein im rechten Winkel neben dir.', 'Aufrecht sitzen, dann mit langem Rücken über das vordere Bein beugen.', '20 Sek. halten, Seite wechseln.'], tip: ['Nicht federn', 'Beide Sitzbeine möglichst am Boden'], q: '90 90 stretch' },
  graetsche: { n: ['Sitzende Grätsche'], a: ['spinestretch'], mob: true,
    so: ['Mit gegrätschten, gestreckten Beinen aufrecht sitzen.', 'Mit langem Rücken nach vorn, dann zum rechten und linken Bein lehnen.', 'Jede Position 15 Sek. halten.'], tip: ['Knie zeigen zur Decke', 'Lieber gerader Rücken als weit nach unten'], q: 'Grätsche Dehnung sitzend' },
  skorpionDehn: { n: ['Skorpion-Dehnung in Bauchlage'], a: ['scorpstretch'], side: true, mob: true,
    so: ['Bauchlage, Arme seitlich ausgestreckt.', 'Ein Bein beugen und die Ferse über den Rücken Richtung andere Hand führen.', '20 Sek. halten, Seite wechseln.'], tip: ['Schultern bleiben möglichst am Boden', 'Nur so weit, wie es angenehm zieht'], q: 'Scorpion Stretch' },
  // Stuhl-Workout & Klassiker
  stuhlKnie: { n: ['Aufstehen vom Stuhl und hinsetzen', 'Kniebeuge vor dem Stuhl (Po tippt nur an)', 'Kniebeuge vor dem Stuhl mit 3 Sek. Halten'], a: ['squatChair', 'squatChair', 'squatChair'], need: 'Stuhl',
    so: ['Vor einen Stuhl stellen, Füße hüftbreit, Arme nach vorn.', 'Po langsam nach hinten zum Stuhl senken.', 'Einsteiger: kurz hinsetzen. Fortgeschritten: Sitzfläche nur antippen. Profi: knapp darüber 3 Sek. halten.', 'Über die Fersen wieder aufstehen.'],
    tip: ['Ohne Schwung und ohne Hände aufstehen', 'Knie zeigen nach außen in Richtung Zehen'], q: 'Kniebeuge Stuhl Anfänger' },
  stuhlPush: { n: ['Liegestütz an der Wand', 'Liegestütz an der Stuhlkante', 'Liegestütz mit Füßen auf dem Stuhl'], a: ['pushWall', 'pushWall', 'push'], need: 'Stuhl (an die Wand stellen)',
    so: ['Hände schulterbreit an Wand bzw. Sitzkante – der Stuhl steht fest an der Wand.', 'Körper gerade wie ein Brett, Bauch fest.', 'Brust langsam zur Kante senken.', 'Kräftig zurückdrücken. Profi: Hände am Boden, Füße auf dem Stuhl.'],
    tip: ['Je höher die Hände, desto leichter', 'Kein Hohlkreuz'], q: 'Liegestütz Stuhl' },
  stepup: { n: ['Step-ups auf eine Treppenstufe mit Halt', 'Step-ups auf einen stabilen Stuhl', 'Step-ups mit Knieheben'], a: ['stepup', 'stepup', 'stepup'], side: true, need: 'Stufe oder stabiler Stuhl',
    so: ['Vor eine Stufe bzw. einen an die Wand gestellten Stuhl stellen.', 'Ganzen Fuß aufsetzen und über dieses Bein hochsteigen.', 'Profi: oben das andere Knie bis Hüfthöhe ziehen.', 'Kontrolliert wieder runter, Bein wechseln.'],
    tip: ['Nicht mit dem unteren Bein abstoßen', 'Oberkörper aufrecht'], q: 'Step ups Stuhl' },
  sitzKnie: { n: ['Knieheben im Sitzen', 'Knieheben im Sitzen, schnell', 'Knieheben im Sitzen, beide Knie zugleich'], a: ['seatKnee', 'seatKnee', 'seatKnee'], need: 'Stuhl',
    so: ['Aufrecht auf die vordere Stuhlhälfte setzen, Hände seitlich an der Sitzfläche.', 'Bauch anspannen und ein Knie Richtung Brust heben.', 'Absetzen und das andere Knie heben.', 'Profi: leicht zurücklehnen und beide Knie zugleich heben.'],
    tip: ['Rücken bleibt lang', 'Ausatmen beim Hochziehen'], q: 'Knieheben sitzend' },
  sitzStreck: { n: ['Beinstrecken im Sitzen', 'Beinstrecken im Sitzen mit 2 Sek. Halten', 'Beinstrecken im Sitzen, beide Beine'], a: ['seatExt', 'seatExt', 'seatExt'], need: 'Stuhl',
    so: ['Aufrecht sitzen, Hände halten die Sitzfläche.', 'Ein Bein nach vorn strecken, bis es waagerecht ist, Zehen zu dir ziehen.', 'Oben kurz den Oberschenkel anspannen, dann langsam absenken.', 'Abwechselnd – Profi: beide Beine zugleich.'],
    tip: ['Nicht nach hinten fallen lassen', 'Gut für die Knie – langsam ausführen'], q: 'Beinstrecken im Sitzen' },
  bergsteiger: { n: ['Bergsteiger langsam (Hände auf dem Stuhl)', 'Bergsteiger', 'Bergsteiger schnell'], a: ['climber', 'climber', 'climber'],
    so: ['Hoher Liegestütz: Hände unter den Schultern (Einsteiger: auf der Sitzfläche).', 'Ein Knie zur Brust ziehen, wieder zurückstellen.', 'Beine abwechseln – wie Bergsteigen im Liegen.', 'Tempo je nach Stufe steigern.'],
    tip: ['Po bleibt unten auf Schulterhöhe', 'Schultern über den Händen'], q: 'Mountain Climbers Anfänger' },
  crunch: { n: ['Crunch (kleine Bewegung)', 'Crunch', 'Fahrrad-Crunch'], a: ['crunch', 'crunch', 'crisscross'],
    so: ['Rückenlage, Knie aufgestellt, Fingerspitzen locker an den Schläfen.', 'Ausatmen und die Schulterblätter vom Boden heben.', 'Kurz halten, langsam ablegen.', 'Profi: Ellbogen abwechselnd zum gegenüberliegenden Knie, das andere Bein strecken.'],
    tip: ['Nicht am Kopf ziehen', 'Blick schräg zur Decke'], q: 'Crunch richtig' },
  hampelmann: { n: ['Hampelmann ohne Sprung', 'Hampelmann', 'Hampelmann schnell'], a: ['jack', 'jack', 'jack'],
    so: ['Aufrecht stehen, Arme seitlich.', 'Einsteiger: einen Fuß zur Seite tippen und die Arme über den Kopf führen.', 'Fortgeschritten: Beine im Sprung grätschen, Hände über dem Kopf zusammen.', 'Zurück und im Rhythmus wiederholen.'],
    tip: ['Leise auf den Fußballen landen', 'Arme ganz strecken'], q: 'Hampelmann Anfänger' },
  unterarm: { n: ['Unterarmstütz auf den Knien', 'Unterarmstütz', 'Unterarmstütz mit Beinheben'], a: ['plankKnee', 'plank', 'plankleg'], hold: true,
    so: ['Ellbogen unter den Schultern, Unterarme parallel.', 'Knie (Einsteiger) bzw. Zehen aufstellen, Körper bildet eine gerade Linie.', 'Bauch und Po anspannen und halten.', 'Profi: abwechselnd ein Bein kurz anheben.'],
    tip: ['Kein Hohlkreuz, Po nicht hochstrecken', 'Ruhig weiteratmen'], q: 'Unterarmstütz richtig' },
};
/*
 * Workouts nach Themen. fmt 'saetze': jede Übung mehrere Sätze hintereinander (40 Sek. / 20 Sek.),
 * 'zirkel': alle Übungen nacheinander als Runde (45 Sek. / 15 Sek.), 'mob': ruhige Abfolge.
 * Anzahl Sätze bzw. Runden je Stufe: n = [Einsteiger, Fortgeschritten, Profi]
 */
const LEO_WO = [
  { n: 'Po & Beine', icon: '🍑', d: 'Kniebeugen, Ausfallschritte, Kreuzheben und Beckenheben – formt Po und Oberschenkel.', fmt: 'saetze', s: [3, 4, 5], ex: ['kniebeuge', 'ausfallR', 'seitAusfall', 'kreuzheben1', 'bruecke'] },
  { n: 'Oberkörper: Ziehen & Drücken', icon: '💪', d: 'Rücken, Brust, Schultern und Arme – mit Tür, Handtuch und Stuhl.', fmt: 'saetze', s: [3, 4, 5], ex: ['tuerziehen', 'liegestuetz', 'schultern', 'handtuchCurl', 'dips'] },
  { n: 'Bauch & Rumpf', icon: '🧱', d: 'Stütz-Varianten, Rückenstrecker und Bauch – für eine starke Mitte und gute Haltung.', fmt: 'saetze', s: [3, 4, 5], ex: ['schaukeln', 'beinscheren', 'hueftheben', 'fallschirm', 'beinheber', 'twist'] },
  { n: 'Ganzkörper-Zirkel', icon: '🔄', d: 'Alle Muskeln in Runden – bringt den Puls hoch und verbrennt viel.', fmt: 'zirkel', s: [3, 4, 5], ex: ['skorpion', 'kniebeuge', 'tuerziehen', 'seestern', 'ausfallHoch'] },
  { n: 'Klassiker-Challenge (auf Zeit)', icon: '🏆', d: 'Feste Wiederholungen in Runden – stoppe deine Zeit und schlage sie beim nächsten Mal!', fmt: 'reps', s: [2, 3, 3],
    ex: [['liegestuetz', [8, 12, 20]], ['kniebeuge', [15, 25, 30]], ['ausfallR', [10, 16, 20]], ['bergsteiger', [16, 20, 30]], ['crunch', [15, 25, 30]], ['beinheber', [10, 20, 25]], ['hampelmann', [30, 50, 60]], ['unterarm', [30, 60, 90]]] },
  { n: 'Stuhl-Workout (sanft)', icon: '🪑', d: 'Ganzkörper mit einem Stuhl – gelenkschonend, ideal zum Einstieg oder an müden Tagen.', fmt: 'zirkel', s: [2, 3, 3], ex: ['stuhlKnie', 'stuhlPush', 'dips', 'stepup', 'sitzKnie', 'sitzStreck'] },
  { n: 'Beweglichkeit', icon: '🧘', d: 'Ruhige Mobility-Abfolge für Hüfte, Schultern und Rücken – auch morgens oder abends.', fmt: 'mob', s: [1, 1, 2], ex: ['hueftkreis', 'schulterSeite', 'hundKnie', 'knieAusfall', 'zDehnung', 'graetsche', 'skorpionDehn'] },
];
const LEO_WARMUP = [
  ['Marschieren auf der Stelle', 60, 'march', 'Knie locker anheben, Arme mitschwingen'],
  ['Armkreisen', 45, 'arms', 'Große Kreise, vorwärts und rückwärts'],
  ['Hüftkreisen im Vierfüßlerstand', 45, 'quadhip', 'Mit jedem Knie langsam große Kreise'],
  ['Leichte Kniebeugen', 45, 'squat', 'Nur halbe Tiefe, ganz locker'],
  ['Hampelmann ohne Sprung', 45, 'jack', 'Arme über den Kopf, Fuß seitlich tippen'],
];
const LEO_COOLDOWN = [
  ['Kniender Ausfallschritt, Arme über Kopf', 60, 'kneelunge', 'Hüfte nach vorn schieben, nach der Hälfte Seite wechseln'],
  ['Kindhaltung', 60, 'child', 'Po zu den Fersen, ruhig in den Rücken atmen'],
];

