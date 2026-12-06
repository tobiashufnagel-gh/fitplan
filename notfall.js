'use strict';
/*
 * Notfall & Erste Hilfe – funktioniert komplett offline.
 * Inhalte in eigenen Worten nach den Empfehlungen von BBK (Bundesamt für Bevölkerungsschutz und Katastrophenhilfe),
 * Deutschem Rat für Wiederbelebung / ERC-Leitlinien und gängigen Erste-Hilfe-Kursen (DRK, Johanniter).
 * Ersetzt keinen Erste-Hilfe-Kurs.
 *
 * S.ice  = Notfallpass (persönlich)          S.prep = Vorsorge-Checkliste (Haushalt) { Schlüssel: true, _days, _persons }
 */

/* ---------- Notrufnummern ---------- */
const NUMS = [
  ['🚑', 'Notruf Feuerwehr & Rettungsdienst', '112', 'Lebensgefahr, Bewusstlosigkeit, Brand, schwerer Unfall'],
  ['🚓', 'Polizei', '110', 'Unfall mit Verletzten, Gewalt, Einbruch'],
  ['🩺', 'Ärztlicher Bereitschaftsdienst', '116117', 'Nachts & am Wochenende, wenn es nicht lebensbedrohlich ist'],
  ['☠️', 'Giftnotruf', '', 'Regional: Vorwahl + 19240 (z. B. München 089 19240, Berlin 030 19240) – im Notfallpass eintragen'],
  ['💬', 'Telefonseelsorge (rund um die Uhr, kostenlos)', '08001110111', 'auch 0800 111 0 222 oder 116 123'],
  ['🧒', 'Nummer gegen Kummer – Kinder & Jugendliche', '116111', 'Elterntelefon: 0800 111 0 550'],
  ['🏛️', 'Behördennummer', '115', 'Fragen an Ämter, z. B. in einer Krise'],
];

/* ---------- Erste-Hilfe-Anleitungen ----------
   [Schlüssel, Symbol, Titel, Gruppe, Erkennen (Zeichen), Schritte, Achtung / Wann 112, Figur] */
const FA = [
  ['ablauf', '🧭', 'So gehst du bei jedem Notfall vor', 'basis', 'Du kommst zu einem Notfall und weißt nicht, wo du anfangen sollst.',
    ['Sehen: Was ist passiert? Wie viele Betroffene? Welche Gefahren gibt es?', 'Schützen: Eigenschutz zuerst – Unfallstelle absichern, Warnweste, Einmalhandschuhe, bei Strom Sicherung aus.', 'Retten: Die Person aus der Gefahrenzone bringen, wenn das ohne Gefahr für dich geht.', 'Prüfen: Laut ansprechen und an den Schultern rütteln. Reagiert sie nicht: Kopf überstrecken und 10 Sekunden auf normale Atmung achten.', 'Notruf 112 und die 5 W beantworten: Wo ist es passiert? Was ist passiert? Wie viele Verletzte? Welche Verletzungen? Warten auf Rückfragen – nicht selbst auflegen.', 'Helfen: Die passende Maßnahme aus dieser Liste anwenden.', 'Immer: Zustand regelmäßig prüfen, warm halten (Rettungsdecke), beruhigen und nicht allein lassen.'],
    'Telefon auf Lautsprecher stellen – dann hast du die Hände frei und die Leitstelle kann dich anleiten.', 'march'],
  ['wiederbelebung', '❤️', 'Keine normale Atmung – Wiederbelebung', 'basis', 'Die Person reagiert nicht und atmet nicht oder nur schnappend.',
    ['Sofort 112 rufen (Lautsprecher) und jemanden einen Defibrillator (AED) holen lassen.', 'Person auf den Rücken auf harten Untergrund legen, Oberkörper frei machen.', 'Handballen auf die Mitte der Brust (unteres Drittel des Brustbeins), zweite Hand darauf, Arme gestreckt.', 'Kräftig drücken: 5 bis 6 Zentimeter tief, 100 bis 120 Mal pro Minute – den Brustkorb danach ganz entlasten.', 'Wenn du es gelernt hast: nach 30 Mal Drücken 2 Mal beatmen. Sonst einfach ohne Pause weiterdrücken.', 'Sobald der Defibrillator da ist: einschalten und genau den Ansagen folgen.', 'Nicht aufhören, bis der Rettungsdienst übernimmt oder die Person wieder normal atmet. Wenn möglich alle 2 Minuten abwechseln.'],
    'Du kannst nichts falsch machen – falsch ist nur, nichts zu tun. Unten gibt es den Takt zum Mitdrücken.', 'pushKnee'],
  ['seitenlage', '🛌', 'Bewusstlos, atmet normal – stabile Seitenlage', 'basis', 'Die Person reagiert nicht, atmet aber normal.',
    ['Neben die Person knien, ihre Beine strecken.', 'Den Arm auf deiner Seite angewinkelt nach oben legen, Handfläche zeigt nach oben.', 'Den anderen Arm über die Brust legen und den Handrücken an ihre Wange halten.', 'Das entfernte Bein am Knie beugen und die Person an Knie und Schulter zu dir herüberdrehen.', 'Kopf leicht nach hinten neigen und den Mund öffnen – der Mund ist der tiefste Punkt.', 'Zudecken, 112 rufen und die Atmung jede Minute prüfen.'],
    'Hört die Atmung auf: zurück auf den Rücken drehen und sofort mit der Wiederbelebung beginnen.', 'sidelift'],
  ['ohnmacht', '😵', 'Ohnmacht / Kreislaufkollaps („Blackout“)', 'basis', 'Schwindel, „Schwarz vor Augen“, Blässe, kalter Schweiß, kurzes Wegsacken.',
    ['Bei ersten Anzeichen sofort hinsetzen oder hinlegen – so wird ein Sturz verhindert.', 'Liegend die Beine anheben (z. B. auf einen Stuhl) – das bringt Blut zurück zum Kopf.', 'Enge Kleidung öffnen, für frische Luft sorgen.', 'Wird die Person nach kurzer Zeit nicht wach: wie bei Bewusstlosigkeit vorgehen und 112 rufen.', 'Wieder wach: liegen lassen, langsam aufsetzen, etwas trinken lassen, nicht allein lassen.'],
    'Immer ärztlich abklären lassen bei: Ohnmacht beim oder nach dem Sport, Brustschmerz, Herzrasen, Atemnot, Verletzung durch den Sturz, Schwangerschaft, Diabetes oder wenn es zum ersten Mal passiert.', 'legraise'],
  ['schlaganfall', '🧠', 'Schlaganfall – BE-FAST', 'basis', 'Plötzlich auftretende Ausfälle. Merke BE-FAST: Balance (Gleichgewicht), Eyes (Sehstörung), Face (hängender Mundwinkel beim Lächeln), Arms (ein Arm sinkt ab, wenn beide gehoben werden), Speech (verwaschene Sprache), Time.',
    ['Sofort 112 rufen – jede Minute zählt. Die Uhrzeit merken, wann es angefangen hat.', 'Oberkörper leicht erhöht lagern, beengende Kleidung öffnen.', 'Nichts essen oder trinken lassen – Gefahr des Verschluckens.', 'Beruhigen und bei der Person bleiben.', 'Wird sie bewusstlos: stabile Seitenlage, Atmung prüfen.'],
    'Auch wenn die Zeichen nach wenigen Minuten verschwinden: trotzdem 112 – das kann ein Vorbote sein.', null],
  ['herzinfarkt', '💔', 'Herzinfarkt', 'basis', 'Starker Druck, Enge oder Brennen in der Brust, länger als 5 Minuten, oft ausstrahlend in Arm, Hals, Kiefer, Rücken oder Oberbauch. Dazu Atemnot, Übelkeit, kalter Schweiß, Angst. Frauen, ältere Menschen und Diabetiker haben oft untypische Zeichen: Atemnot, Übelkeit, Erbrechen, Schmerzen im Oberbauch oder Rücken, große Müdigkeit.',
    ['Sofort 112 rufen – auch nachts und auch bei Unsicherheit.', 'Oberkörper hoch lagern, enge Kleidung öffnen.', 'Beruhigen, nicht allein lassen, nicht herumlaufen lassen.', 'Nur eigene, ärztlich verordnete Notfallmedikamente geben.', 'Hört die Atmung auf: sofort Wiederbelebung und Defibrillator.'],
    'Lieber einmal zu viel 112 rufen – bei einem Herzinfarkt zählt jede Minute.', null],
  ['blutung', '🩸', 'Starke Blutung – Druckverband', 'basis', 'Blut spritzt oder läuft stark aus einer Wunde.',
    ['Einmalhandschuhe anziehen, die Person hinsetzen oder hinlegen.', 'Verletzten Arm oder Bein hochhalten und direkt auf die Wunde drücken.', 'Druckverband: Eine Kompresse auf die Wunde legen und zwei- bis dreimal mit einer Mullbinde umwickeln.', 'Ein Druckpolster (z. B. ein ungeöffnetes Verbandpäckchen) genau auf die Wunde legen.', 'Das Polster mit der Binde fest umwickeln und das Ende befestigen.', 'Blutet es durch: ein zweites Polster darüber wickeln. 112 rufen und auf Schockzeichen achten.'],
    'Quelle: Druckverband in 4 Schritten nach BBK-Ratgeber „Vorsorgen für Krisen und Katastrophen“.', null],
  ['schock', '🥶', 'Schock', 'basis', 'Blasse, kalte, feuchte Haut, schneller schwacher Puls, Unruhe, Frieren – z. B. nach starkem Blutverlust oder Unfall.',
    ['112 rufen, Ursache (z. B. Blutung) versorgen.', 'Hinlegen und die Beine leicht anheben – nicht bei Atemnot oder Verletzungen an Kopf, Brust oder Bauch.', 'Zudecken (Rettungsdecke), beruhigen, nichts zu trinken geben.', 'Bewusstsein und Atmung immer wieder prüfen.'],
    '', null],
  ['unterzucker', '🍬', 'Unterzuckerung', 'basis', 'Zittern, Schwitzen, Heißhunger, Blässe, Verwirrtheit, ungewohnt gereizt – oft bei Menschen mit Diabetes.',
    ['Ist die Person wach und kann schlucken: 2 bis 4 Traubenzucker oder ein Glas Saft oder Cola (keine Light-Getränke).', 'Nach 15 Minuten wird es meist besser – sonst noch einmal Zucker geben.', 'Danach etwas Richtiges essen, z. B. ein Brot.', 'Ist die Person nicht ansprechbar: nichts einflößen! Stabile Seitenlage und 112.'],
    '', null],
  ['allergie', '🐝', 'Allergischer Schock', 'basis', 'Nach Stich, Nahrung oder Medikament: Quaddeln, Schwellung von Gesicht oder Zunge, Heiserkeit, Atemnot, Schwindel.',
    ['Sofort 112 rufen.', 'Hat die Person ein Notfallset: Adrenalin-Pen in die Außenseite des Oberschenkels drücken (geht durch die Hose), dann das Notfallset nach Plan.', 'Bei Atemnot hinsetzen, bei Kreislaufproblemen hinlegen und Beine hoch.', 'Bei Insektenstich im Mund: Eis lutschen lassen und den Hals von außen kühlen.', 'Atmung beobachten – hört sie auf, sofort wiederbeleben.'],
    '', null],
  ['verschlucken', '🫁', 'Verschlucken / Ersticken (Erwachsene & Kinder ab 1 Jahr)', 'basis', 'Plötzlicher Hustenreiz, Würgen, die Person greift sich an den Hals, kann nicht sprechen oder atmen.',
    ['Kräftig husten lassen – solange die Person hustet, nur ermutigen.', 'Reicht Husten nicht: Oberkörper nach vorn beugen und bis zu 5 kräftige Schläge mit der flachen Hand zwischen die Schulterblätter.', 'Hilft das nicht: hinter die Person stellen, Faust unter den Rippenbogen in die Magengrube, andere Hand darauf, bis zu 5 Mal kräftig nach innen-oben ziehen (Heimlich-Griff).', 'Rückenschläge und Heimlich-Griff abwechseln und 112 rufen.', 'Wird die Person bewusstlos: hinlegen und mit der Wiederbelebung beginnen.'],
    'Nach einem Heimlich-Griff immer ärztlich untersuchen lassen. Bei Säuglingen kein Heimlich-Griff – siehe „Kinder“.', null],
  ['krampfanfall', '⚡', 'Krampfanfall', 'basis', 'Die Person stürzt, der Körper verkrampft und zuckt, manchmal Schaum vor dem Mund.',
    ['Ruhe bewahren und die Uhrzeit merken.', 'Gefährliche Gegenstände wegräumen, den Kopf polstern.', 'Nicht festhalten und nichts in den Mund stecken.', 'Nach dem Anfall: Atmung prüfen, stabile Seitenlage, zudecken, bei der Person bleiben.'],
    '112 rufen, wenn es der erste Anfall ist, er länger als 5 Minuten dauert, mehrere aufeinander folgen, die Person sich verletzt hat, im Wasser war oder schwanger ist.', null],
  ['verbrennung', '🔥', 'Verbrennung / Verbrühung', 'basis', 'Rötung, Blasen, Schmerz nach Hitze, heißer Flüssigkeit oder Feuer.',
    ['Brennende Kleidung löschen (Decke, Wasser oder auf dem Boden wälzen).', 'Kleine Verbrennungen einige Minuten unter handwarmem fließendem Wasser kühlen (nicht eiskalt).', 'Große Flächen nicht kühlen – Gefahr der Unterkühlung. Stattdessen keimfrei abdecken (Verbandtuch) und zudecken.', 'Keine Hausmittel wie Mehl, Öl oder Zahnpasta, Blasen nicht öffnen, festgeklebte Kleidung nicht abziehen.', '112 bei großen Flächen, Verbrennungen an Gesicht, Händen oder Genitalien und bei Kindern.'],
    'Brennendes Fett in der Pfanne nie mit Wasser löschen – Deckel drauf, Herd aus.', null],
  ['vergiftung', '☠️', 'Vergiftung', 'basis', 'Verdacht, dass jemand Giftiges geschluckt oder eingeatmet hat (Reiniger, Medikamente, Pflanzen, Pilze, Alkohol).',
    ['Giftnotruf anrufen (Vorwahl + 19240) – bei Bewusstlosigkeit oder Atemnot sofort 112.', 'Nicht zum Erbrechen bringen.', 'Nur nach Rücksprache mit dem Giftnotruf etwas zu trinken geben.', 'Verpackung, Pflanzenreste oder Erbrochenes aufbewahren und mitnehmen.', 'Bei Gasen: Frische Luft – aber nur ohne eigene Gefahr.'],
    '', null],
  ['asthma', '🌬️', 'Asthma-Anfall / Atemnot', 'basis', 'Pfeifende Atmung, Atemnot, Angst.',
    ['Aufrecht hinsetzen lassen, Arme auf den Knien oder einem Tisch abstützen (Kutschersitz).', 'Lippenbremse: durch die Nase ein- und langsam durch fast geschlossene Lippen ausatmen.', 'Eigenes Notfallspray nach Plan geben lassen.', 'Wird es nicht schnell besser oder die Lippen werden bläulich: 112.'],
    '', null],
  ['nasenbluten', '👃', 'Nasenbluten', 'basis', 'Blut läuft aus der Nase.',
    ['Kopf nach vorn beugen (nicht in den Nacken legen).', 'Die Nasenflügel 5 bis 10 Minuten fest zusammendrücken.', 'Nacken und Stirn kühlen.', 'Hört es nach 20 Minuten nicht auf oder nach einem Schlag auf die Nase: ärztlich abklären.'],
    '', null],
  ['hitze', '☀️', 'Sonnenstich & Hitzschlag', 'basis', 'Sonnenstich: Kopfschmerz, roter heißer Kopf, Übelkeit. Hitzschlag: heiße, trockene Haut, Verwirrtheit, Bewusstseinsstörung.',
    ['In den Schatten oder einen kühlen Raum bringen, Oberkörper leicht erhöht.', 'Mit feuchten Tüchern kühlen, Luft zufächeln.', 'Wenn wach: schluckweise kühle Getränke.', 'Bei Hitzschlag, Verwirrtheit oder Bewusstlosigkeit: 112, stabile Seitenlage.'],
    '', null],
  ['kaelte', '🧊', 'Unterkühlung', 'basis', 'Zittern, Blässe, kalte Haut, später Müdigkeit und Verwirrtheit – auch nach zu langem Eisbad oder kaltem Wasser.',
    ['In einen warmen Raum bringen, nasse Kleidung ausziehen.', 'In Decken oder Rettungsdecke einpacken, Kopf mit bedecken.', 'Wenn wach: warme, gezuckerte Getränke (kein Alkohol).', 'Nicht abreiben und nicht aktiv herumlaufen lassen.', 'Bei Verwirrtheit oder Bewusstseinsstörung: 112, sehr vorsichtig bewegen.'],
    '', null],
  // Unfälle
  ['verkehr', '🚗', 'Verkehrsunfall – Unfallstelle absichern', 'unfall', 'Du kommst als Erste/r an einen Unfall oder bist selbst beteiligt.',
    ['Warnblinker an, mit Abstand zum Unfall anhalten, Motor aus.', 'Warnweste anziehen, bevor du aussteigst – möglichst auf der Beifahrerseite aussteigen.', 'Mitfahrer hinter die Leitplanke bzw. weg von der Fahrbahn schicken.', 'Warndreieck aufstellen und dabei am Fahrbahnrand gegen die Fahrtrichtung gehen: in der Stadt ca. 50 m, auf der Landstraße ca. 100 m, auf der Autobahn mindestens 200 m vor der Unfallstelle – vor Kurven und Kuppen früher.', 'Notruf 112 mit den 5 W, bei Verletzten immer auch die Polizei.', 'Verletzte ansprechen. Aus dem Auto retten nur bei Gefahr (Feuer, Rauch, Verkehr) – sonst im Fahrzeug betreuen.', 'Erste Hilfe leisten, zudecken, beruhigen, nicht allein lassen.', 'Bewusstloser Motorradfahrer: Helm vorsichtig zu zweit abnehmen – nur so kannst du die Atmung prüfen und helfen.'],
    'Erste Hilfe ist Pflicht – und niemand wird bestraft, weil er etwas „falsch“ gemacht hat. Strafbar ist nur, nicht zu helfen.', null],
  ['blechschaden', '🚙', 'Unfall ohne Verletzte (Blechschaden)', 'unfall', 'Kleiner Zusammenstoß, niemand ist verletzt.',
    ['Warnblinker an, Warnweste anziehen, Unfallstelle mit dem Warndreieck absichern.', 'Fotos machen: Unfallstelle, Fahrzeugpositionen, Schäden, Kennzeichen.', 'Daten austauschen: Name, Adresse, Kennzeichen, Versicherung – am besten mit dem Europäischen Unfallbericht.', 'Zeugen nach Namen und Telefonnummer fragen.', 'Bei Streit, Verdacht auf Alkohol, Mietwagen oder Auslandskennzeichen die Polizei rufen (110).', 'Wenn alles festgehalten ist: Fahrbahn räumen, damit kein Folgeunfall passiert.', 'Den Unfall innerhalb einer Woche der eigenen Versicherung melden.'],
    'Nie einfach wegfahren – auch nicht bei kleinen Kratzern an einem geparkten Auto. Warten oder die Polizei informieren, sonst ist es Unfallflucht.', null],
  ['rettungsgasse', '🛣️', 'Stau & Rettungsgasse', 'unfall', 'Stau auf der Autobahn oder einer mehrspurigen Straße.',
    ['Sobald der Verkehr stockt, sofort eine Rettungsgasse bilden – nicht erst, wenn Blaulicht kommt.', 'Ganz linke Spur fährt nach links, alle anderen Spuren nach rechts.', 'Nicht auf den Standstreifen ausweichen, Abstand zum Vordermann lassen.', 'Im Stau Warnblinker an, um den Hinterleuten das Stauende anzuzeigen.', 'Nicht aussteigen – außer du kannst helfen und es ist sicher.'],
    '', null],
  ['fahrrad', '🚲', 'Fahrradunfall / Sturz', 'unfall', 'Sturz mit dem Rad, E-Bike oder Scooter.',
    ['Unfallstelle absichern, gestürzte Person ansprechen.', 'Den Helm bei Bewusstlosigkeit vorsichtig abnehmen, damit du die Atmung prüfen kannst.', 'Auf Kopfverletzung achten: Erinnerungslücke, Übelkeit, Benommenheit – dann ärztlich abklären lassen.', 'Schürfwunden reinigen und abdecken, bei Verdacht auf Bruch ruhigstellen.', '112 bei Bewusstlosigkeit, starken Schmerzen im Rücken oder Nacken oder wenn Arme oder Beine kribbeln oder taub sind.'],
    '', null],
  ['sturz', '🪜', 'Sturz im Haushalt (Leiter, Treppe)', 'unfall', 'Jemand ist gestürzt und liegt am Boden.',
    ['Ansprechen und fragen, wo es weh tut.', 'Bei Schmerzen im Rücken oder Nacken, Kribbeln oder Taubheit in Armen oder Beinen: nicht bewegen und 112 rufen.', 'Sonst langsam aufsetzen lassen, Verletzungen versorgen, Schwellungen kühlen.', 'Nach einem Sturz auf den Kopf 24 Stunden beobachten.', 'Ältere Menschen nach einem Sturz ärztlich abklären lassen – auch wenn sie sagen, es geht schon.'],
    '', null],
  ['bruch', '🦴', 'Knochenbruch', 'unfall', 'Starke Schmerzen, Schwellung, Fehlstellung, das Körperteil kann nicht bewegt werden.',
    ['Den Bruch so ruhigstellen, wie er vorgefunden wurde – z. B. mit Decken, Kissen oder Kleidung abpolstern.', 'Nicht einrenken und nicht unnötig bewegen.', 'Offene Brüche keimfrei abdecken, nichts hineindrücken.', 'Kühlen (nicht direkt auf die Haut), auf Schockzeichen achten.', '112 bei Brüchen am Oberschenkel, Becken oder bei offenen Brüchen; sonst zum Arzt bzw. in die Notaufnahme.'],
    '', null],
  ['strom', '⚡', 'Stromunfall', 'unfall', 'Jemand hat einen Stromschlag bekommen oder hängt noch am Strom.',
    ['Eigenschutz: Die Person nicht berühren, solange Strom fließen kann.', 'Strom abschalten: Sicherung raus, Stecker ziehen.', 'Bei Hochspannung (Bahn, Freileitung) mindestens 5 m Abstand halten und nur 112 rufen.', 'Danach Bewusstsein und Atmung prüfen, ggf. Wiederbelebung.', 'Auch wenn es der Person gut geht: immer ärztlich untersuchen lassen – Herzrhythmusstörungen können später auftreten.'],
    '', null],
  ['schnitt', '🔪', 'Schnittverletzung', 'unfall', 'Schnitt in Finger oder Hand, z. B. beim Kochen.',
    ['Hand hochhalten und mit einer sauberen Kompresse auf die Wunde drücken.', 'Kleine Schnitte: säubern, desinfizieren, Pflaster.', 'Stark blutend oder tief: Druckverband anlegen.', 'Zum Arzt, wenn die Wunde klafft, tief ist, stark verschmutzt ist oder Finger taub werden.', 'Tetanus-Impfschutz prüfen (alle 10 Jahre) – im Impfpass bzw. unter „Arzttermine & Impfungen“.'],
    '', null],
  ['auge', '👁️', 'Fremdkörper oder Chemikalie im Auge', 'unfall', 'Etwas ist ins Auge gekommen: Staub, Splitter, Reiniger, Kalk.',
    ['Nicht reiben.', 'Bei Chemikalien sofort mindestens 10 bis 15 Minuten mit viel Wasser spülen – vom inneren zum äußeren Augenwinkel, das gesunde Auge schützen.', 'Kontaktlinsen herausnehmen, wenn das leicht geht.', 'Steckende Fremdkörper nicht entfernen, beide Augen locker abdecken.', 'Danach zum Augenarzt oder in die Augenklinik, Verpackung der Chemikalie mitnehmen.'],
    '', null],
  ['wasser', '🏊', 'Badeunfall / Ertrinken', 'unfall', 'Jemand treibt reglos im Wasser oder geht unter – oft lautlos.',
    ['Eigenschutz: Nur ins Wasser, wenn du sicher schwimmen kannst. Besser etwas zum Festhalten zuwerfen (Ring, Ball, Brett).', 'Hilfe rufen und 112 alarmieren lassen.', 'Die Person an Land bringen, Bewusstsein und Atmung prüfen.', 'Keine normale Atmung: zuerst 5 Mal beatmen, dann wie bei der Wiederbelebung 30 zu 2.', 'Auch nach scheinbar harmlosen Badeunfällen mit Wasser in der Lunge ärztlich untersuchen lassen.'],
    'Ertrinkende schreien und winken oft nicht – sie gehen lautlos unter. Kinder am Wasser nie aus den Augen lassen.', null],
  ['biss', '🐕', 'Tierbiss', 'unfall', 'Biss von Hund, Katze oder einem Wildtier.',
    ['Wunde gründlich mit Wasser und Seife ausspülen, dann desinfizieren und keimfrei abdecken.', 'Auch kleine Bisse ärztlich ansehen lassen – besonders Katzenbisse entzünden sich leicht.', 'Tetanus-Schutz prüfen.', 'Bei Wildtieren oder unbekannten Tieren im Ausland: wegen Tollwut sofort zum Arzt.', 'Halterdaten des Tieres notieren.'],
    '', null],
  ['rauch', '💨', 'Rauch, Gas, Kohlenmonoxid', 'unfall', 'Kopfschmerzen, Schwindel, Übelkeit bei mehreren Personen im selben Raum, Gasgeruch oder Alarm des CO-Melders.',
    ['Sofort raus aus dem Raum oder Gebäude, andere mitnehmen.', 'Bei Gasgeruch: keine Lichtschalter, Klingeln oder Handys im Gebäude benutzen, kein Feuer.', 'Wenn gefahrlos möglich: Fenster und Türen öffnen.', 'Draußen 112 rufen, bei Gas auch den Gasversorger.', 'Betroffene an die frische Luft, bei Bewusstlosigkeit stabile Seitenlage bzw. Wiederbelebung.'],
    'Kohlenmonoxid riecht man nicht. Ein CO-Melder in Räumen mit Gastherme, Kamin oder Ofen kann Leben retten.', null],
  ['eis', '🧊', 'Jemand ist ins Eis eingebrochen', 'unfall', 'Eine Person ist auf einem See, Teich oder Fluss durchs Eis gebrochen.',
    ['Sofort 112 rufen und laut um Hilfe rufen.', 'Nicht aufrecht aufs Eis laufen – sonst brichst du selbst ein.', 'Vom Ufer aus etwas zum Festhalten reichen: Ast, Leiter, Seil, Schal, Gürtel, Rettungsring.', 'Musst du aufs Eis: flach auf den Bauch legen und das Gewicht verteilen, am besten auf einer Leiter oder einem Brett. Mehrere Helfer bilden eine liegende Menschenkette.', 'Die Person flach über das Eis zum Ufer ziehen, nicht aufstehen lassen.', 'An Land: vorsichtig bewegen, nasse Kleidung aus, in Decken oder Rettungsdecke wickeln, nichts abreiben.', 'Atmet die Person nicht normal: sofort mit 5 Beatmungen beginnen, dann Wiederbelebung 30 zu 2. Auch wenn es ihr gut zu gehen scheint: immer ins Krankenhaus.'],
    'Starke Unterkühlung ist tückisch: Bewegungen können den Kreislauf gefährden – deshalb nur vorsichtig und liegend transportieren.', null],
  ['eisselbst', '🆘', 'Du selbst bist ins Eis eingebrochen', 'unfall', 'Du bist durchs Eis gebrochen.',
    ['Ruhig bleiben und den ersten Kälteschock mit ruhigem Atmen überstehen – das dauert etwa eine Minute.', 'Laut um Hilfe rufen.', 'Zu der Seite drehen, von der du gekommen bist – dort hat das Eis dich getragen.', 'Arme weit auf dem Eis ausbreiten, Beine nach hinten waagerecht hochtreiben lassen und mit Schwimmbewegungen nachschieben.', 'Flach auf den Bauch robben, nicht aufstehen – liegend oder rollend zum Ufer.', 'An Land sofort ins Warme, nasse Kleidung aus und ärztlich untersuchen lassen.'],
    'Vorbeugen: Eisflächen nur betreten, wenn sie offiziell freigegeben sind.', null],
  ['amputation', '✂️', 'Abgetrennter Finger / Körperteil', 'unfall', 'Ein Finger oder Körperteil wurde abgetrennt (z. B. Säge, Häcksler).',
    ['Starke Blutung stoppen: Wunde hochhalten, abdrücken, Druckverband.', '112 rufen.', 'Das abgetrennte Teil nicht reinigen, nicht direkt ins Eis oder Wasser legen.', 'Trocken in eine saubere Kompresse oder ein Tuch wickeln, in eine Plastiktüte geben und diese in eine zweite Tüte mit Eiswasser legen.', 'Tüte beschriften und mit der verletzten Person ins Krankenhaus geben.'],
    '', null],
  ['fremdkoerper', '📌', 'Gegenstand steckt in der Wunde', 'unfall', 'Messer, Glasscherbe, Ast oder Metallteil steckt in der Haut.',
    ['Den Gegenstand nicht herausziehen – er verschließt die Wunde oft selbst.', 'Rundherum mit Verbandmaterial polstern, damit er sich nicht bewegt.', 'Locker verbinden, ohne auf den Gegenstand zu drücken.', 'Person ruhig lagern und 112 rufen.'],
    '', null],
  ['veraetzung', '🧪', 'Verätzung der Haut', 'unfall', 'Reiniger, Säure, Lauge oder ätzende Chemikalie auf der Haut.',
    ['Handschuhe anziehen (Eigenschutz).', 'Getränkte Kleidung, Schmuck und Uhr sofort entfernen.', 'Mindestens 10 bis 20 Minuten mit viel fließendem Wasser spülen – so, dass das Wasser nicht über gesunde Haut läuft.', 'Keimfrei abdecken, Giftnotruf oder 112, Verpackung mitnehmen.'],
    '', null],
  ['erfrierung', '🥶', 'Erfrierung (Finger, Zehen, Ohren)', 'unfall', 'Haut weiß-gräulich, hart und gefühllos nach Kälte.',
    ['In einen warmen Raum bringen.', 'Langsam erwärmen – z. B. mit Körperwärme (Hände in die Achselhöhlen) oder lauwarmem Wasser.', 'Nicht reiben, nicht massieren, nicht mit Schnee abreiben, keine Wärmflasche oder heißes Wasser.', 'Blasen nicht öffnen, keimfrei abdecken, ärztlich behandeln lassen.'],
    '', null],
  ['blitz', '🌩️', 'Blitzschlag', 'unfall', 'Jemand wurde vom Blitz getroffen.',
    ['Eigenschutz: Bei andauerndem Gewitter selbst in die Hocke gehen und die Person möglichst geschützt erreichen – sie selbst ist nicht „geladen“, du kannst sie gefahrlos berühren.', '112 rufen.', 'Atmung prüfen: keine normale Atmung → sofort Wiederbelebung.', 'Verbrennungen keimfrei abdecken, auf Schock achten.', 'Bei mehreren Betroffenen zuerst denen helfen, die leblos wirken – sie haben durch Wiederbelebung gute Chancen.'],
    '', null],
  ['zahn', '🦷', 'Zahn ausgeschlagen', 'unfall', 'Ein Zahn wurde z. B. beim Sport oder Sturz ausgeschlagen.',
    ['Den Zahn nur an der Krone anfassen, nicht an der Wurzel.', 'Nicht reinigen und nicht abtrocknen.', 'Am besten in eine Zahnrettungsbox (Apotheke) legen, sonst in kalte H-Milch oder Frischhaltefolie – nicht in Wasser.', 'Innerhalb von 1 bis 2 Stunden zum Zahnarzt oder in die Zahnklinik – dann kann er oft wieder eingesetzt werden.'],
    '', null],
  ['schlange', '🐍', 'Schlangenbiss (z. B. Kreuzotter, Urlaub)', 'unfall', 'Zwei kleine Bisswunden, Schmerz, Schwellung.',
    ['Ruhe bewahren, Person hinlegen, möglichst wenig bewegen.', 'Gebissenen Arm oder Bein ruhigstellen, Schmuck und enge Kleidung entfernen.', 'Nicht aussaugen, nicht ausschneiden, nicht abbinden, nicht kühlen.', '112 rufen, das Aussehen der Schlange merken oder aus sicherer Entfernung fotografieren.'],
    '', null],
  ['panik', '😮‍💨', 'Hyperventilation / Panikattacke', 'unfall', 'Sehr schnelles Atmen, Kribbeln in Händen und um den Mund, Herzrasen, Angst.',
    ['Ruhig und bestimmt ansprechen, beruhigen, aus der hektischen Umgebung bringen.', 'Gemeinsam langsam atmen: 4 Sekunden ein, 6 Sekunden aus – ausatmen länger als einatmen.', 'Keine Plastiktüte vor den Mund halten.', 'Bei Brustschmerz, Atemnot ohne Besserung oder wenn es zum ersten Mal passiert: ärztlich abklären bzw. 112.'],
    '', null],
  // Reise & Ausland
  ['ausland', '🌍', 'Notfall im Ausland – erste Schritte', 'reise', 'Unfall, Krankheit oder Notlage im Urlaub.',
    ['In ganz Europa gilt 112 – auch ohne Landessprache, oft mit Englisch. Weitere Ländernummern stehen oben.', 'Standort durchgeben: Adresse, Campingplatz mit Stellplatznummer oder GPS-Koordinaten (Karten-App → eigenen Standort antippen).', 'Bei Krankheit oder Unfall die Notrufnummer deiner Auslandskrankenversicherung bzw. den ADAC Ambulanz-Service anrufen – möglichst vor größeren Behandlungen, sie klären Kostenübernahme, Arzt mit Deutschkenntnissen und Rücktransport.', 'Belege, Arztberichte und Rechnungen aufbewahren und fotografieren.', 'Bei Verlust von Pass oder Ausweis: Anzeige bei der Polizei, dann zur deutschen Botschaft oder zum Konsulat (Notreiseausweis).'],
    'Vor der Reise: Kopien aller Dokumente digital speichern und dich in die Krisenvorsorgeliste „Elefand“ des Auswärtigen Amts eintragen.', null],
  ['autoausland', '🚘', 'Unfall oder Panne mit dem Auto im Ausland', 'reise', 'Unfall oder Panne auf der Reise.',
    ['Warnblinker an, Warnweste anziehen (in vielen Ländern Pflicht für alle Insassen), Warndreieck aufstellen, alle hinter die Leitplanke.', 'Bei Verletzten 112. Im Ausland bei Unfällen am besten immer auch die Polizei rufen – in manchen Ländern ist das Pflicht.', 'Fotos von Unfallstelle, Schäden, Kennzeichen und Dokumenten des Unfallgegners.', 'Europäischen Unfallbericht ausfüllen – nichts unterschreiben, was du nicht verstehst. Lieber eigene Notiz dazuschreiben.', 'Panne: ADAC Pannenhilfe anrufen und Mitgliedsnummer bereithalten.', 'Gegnerische Versicherung unklar: Zentralruf der Autoversicherer anrufen.'],
    'Grüne Versicherungskarte, Fahrzeugschein und Führerschein immer im Auto mitführen.', null],
  ['gespann', '🚐', 'Wohnwagen-Gespann schlingert', 'reise', 'Der Wohnwagen fängt bei höherem Tempo an zu pendeln.',
    ['Ruhe bewahren, Fuß vom Gas.', 'Lenkrad gerade und fest halten – nicht gegenlenken.', 'Wird das Pendeln stärker: entschlossen bremsen, solange das Gespann noch gerade läuft.', 'Langsam weiterfahren, nächsten Parkplatz anfahren, Beladung prüfen (schwere Teile nach unten und über die Achse, Stützlast beachten).'],
    'Vorbeugen: Tempolimit für Gespanne einhalten, korrekt beladen, Reifendruck prüfen, bei Seitenwind langsamer fahren.', null],
  ['gas', '🔥', 'Gasgeruch oder Brand im Wohnwagen / Wohnmobil', 'reise', 'Es riecht nach Gas, der Gaswarner piept oder es brennt.',
    ['Gasflasche zudrehen – wenn das gefahrlos geht.', 'Alle sofort raus, Türen und Fenster öffnen, keine Schalter betätigen, kein Feuer, kein Handy im Fahrzeug.', 'Brand: nur kleine Entstehungsbrände löschen (Feuerlöscher). Sonst Abstand halten – Gasflaschen können explodieren.', '112 rufen und Platzwart bzw. Nachbarn warnen.', 'Erst wieder hinein, wenn die Anlage geprüft wurde.'],
    'In jedes Wohnmobil gehören Feuerlöscher, Rauch- und Kohlenmonoxid-Melder sowie ein Gaswarner.', null],
  ['camping', '⛺', 'Unwetter auf dem Campingplatz', 'reise', 'Gewitter, Sturm oder Starkregen ist angekündigt.',
    ['Warn-App und lokale Warnungen verfolgen, Platzwart fragen.', 'Markise einfahren, Vorzelt sichern, lose Gegenstände verstauen.', 'Bei Gewitter: ins Auto (schützt wie ein Faradayscher Käfig) oder in ein festes Gebäude – nicht unter Bäume, nicht ins Zelt.', 'Platz nahe Fluss oder in einer Senke: bei Starkregen rechtzeitig auf höher gelegenes Gelände fahren.', 'Fluchtweg und Sammelplatz des Campingplatzes kennen.'],
    '', null],
  ['hitzeauto', '🌡️', 'Hitze im Auto', 'reise', 'Kind oder Tier im geparkten Auto bei Sonne.',
    ['Kinder und Tiere nie allein im Auto lassen – auch nicht kurz. Das Innere heizt sich in Minuten auf über 50 °C auf.', 'Siehst du ein Kind oder Tier in Not in einem Auto: 112 bzw. Polizei rufen.', 'Ist es in akuter Lebensgefahr: Scheibe einschlagen (möglichst weit vom Kind entfernt), Zeugen hinzuziehen.', 'Danach: in den Schatten, kühlen, schluckweise trinken lassen, auf Hitzschlag achten.'],
    '', null],
  ['verloren', '💳', 'Geld, Karten oder Pass verloren', 'reise', 'Portemonnaie, Bankkarte, Handy oder Ausweis weg.',
    ['Bank- und Kreditkarten sofort sperren: Sperr-Notruf +49 116 116.', 'Handy über die Ortungs-App des Herstellers orten bzw. sperren, SIM-Karte beim Anbieter sperren.', 'Anzeige bei der örtlichen Polizei – die Bescheinigung brauchst du für Versicherung und Botschaft.', 'Pass weg: deutsche Botschaft oder Konsulat stellen einen Reiseausweis als Passersatz aus.', 'Bargeld im Notfall: Familie kann über Geldtransferdienste oder die Botschaft helfen.'],
    'Tipp: Geld und Karten auf zwei Stellen verteilen, Kopien der Dokumente digital speichern.', null],
  // Kinder
  ['kind_reanimation', '👶', 'Wiederbelebung bei Kindern & Säuglingen', 'kind', 'Das Kind reagiert nicht und atmet nicht normal.',
    ['112 rufen (Lautsprecher). Bist du allein ohne Telefon: erst 1 Minute wiederbeleben, dann Hilfe holen.', 'Atemwege frei machen: beim Säugling den Kopf gerade lassen, beim Kind leicht überstrecken.', 'Zuerst 5 Mal beatmen – beim Säugling Mund und Nase gleichzeitig umschließen.', 'Dann 30 Mal drücken, etwa ein Drittel der Brustkorbtiefe: Säugling mit 2 Fingern, Kind mit einer Hand, 100 bis 120 Mal pro Minute.', 'Danach immer 2 Mal beatmen und 30 Mal drücken – bis Hilfe da ist oder das Kind wieder normal atmet.', 'Defibrillator (AED) einschalten und den Ansagen folgen – er ist auch für Kinder geeignet.'],
    'Bei Kindern ist die Ursache meist Sauerstoffmangel – deshalb sind die Atemspenden hier besonders wichtig.', null],
  ['kind_verschlucken', '🍼', 'Verschlucken beim Säugling (unter 1 Jahr)', 'kind', 'Der Säugling hustet nicht mehr wirksam, würgt, läuft blau an.',
    ['Säugling bäuchlings auf deinen Unterarm legen, Kopf tiefer als der Körper, Kiefer mit der Hand stützen.', 'Bis zu 5 kräftige Schläge mit der flachen Hand zwischen die Schulterblätter.', 'Hilft das nicht: auf den Rücken drehen, Kopf tiefer, mit 2 Fingern bis zu 5 Mal kräftig auf die Mitte der Brust drücken.', 'Abwechseln und 112 rufen. Wird das Baby bewusstlos: Wiederbelebung für Säuglinge.'],
    'Bei Säuglingen niemals den Heimlich-Griff anwenden. Kinder ab 1 Jahr: wie bei Erwachsenen.', null],
  ['fieberkrampf', '🤒', 'Fieberkrampf', 'kind', 'Bei Fieber krampft das Kind am ganzen Körper – mal steif, mal zuckend. Meist zwischen 6 Monaten und 5 Jahren und meist harmlos.',
    ['Ruhe bewahren, Uhrzeit merken.', 'Kind vor Verletzungen schützen, nicht festhalten, nichts in den Mund.', 'Nach dem Krampf: Atmung prüfen, stabile Seitenlage, Kleidung lockern, nicht zu warm zudecken.', '112 beim ersten Fieberkrampf, wenn er länger als 5 Minuten dauert oder das Kind danach nicht richtig wach wird.'],
    '', null],
  ['kind_verbruehung', '♨️', 'Verbrühung bei Kindern', 'kind', 'Heißes Wasser, Tee oder Suppe über Haut oder Kleidung.',
    ['Nasse, heiße Kleidung sofort ausziehen – festklebende Stellen nicht abziehen.', 'Kleine Stellen (z. B. Finger) etwa 2 Minuten unter handwarmem Wasser kühlen.', 'Größere Flächen nicht kühlen – Kinder kühlen schnell aus. Keimfrei abdecken und warm halten.', '112 bei größeren Flächen, Gesicht, Händen oder wenn du unsicher bist.'],
    'Vorbeugen: Töpfe nach hinten auf den Herd, Wasserkocher außer Reichweite, kein heißes Getränk mit Kind auf dem Schoß.', null],
  ['kind_gift', '🧴', 'Kind hat etwas Giftiges geschluckt', 'kind', 'Reiniger, Medikamente, Zigaretten, Pflanzen, Batterien oder Lampenöl im Mund oder in der Nähe.',
    ['Mund ausräumen, Reste aufbewahren, Verpackung mitnehmen.', 'Giftnotruf anrufen (Vorwahl + 19240), bei Atemnot oder Bewusstlosigkeit sofort 112.', 'Nicht zum Erbrechen bringen, nichts zu trinken geben ohne Rücksprache.', 'Knopfbatterie verschluckt: sofort in die Klinik – das ist gefährlich.'],
    '', null],
  ['kopf', '🤕', 'Sturz auf den Kopf / Gehirnerschütterung', 'kind', 'Kopfschmerzen, Übelkeit, Erbrechen, Schwindel, Erinnerungslücke, ungewohnt müde – bei Kindern und Erwachsenen.',
    ['Hinlegen, Ruhe, Beule mit einem kalten Tuch kühlen.', 'Die nächsten 24 Stunden gut beobachten und nicht allein lassen.', 'Ärztlich abklären lassen, wenn Beschwerden auftreten.', '112 bei Bewusstseinsstörung, wiederholtem Erbrechen, Krampf, ungleich großen Pupillen oder Flüssigkeit aus Nase oder Ohr.'],
    '', null],
  ['zecke', '🕷️', 'Zeckenstich', 'kind', 'Eine Zecke hat sich festgesaugt.',
    ['Mit Zeckenkarte oder spitzer Pinzette ganz nah an der Haut greifen.', 'Langsam und gerade herausziehen – nicht drehen, nicht quetschen, kein Öl oder Kleber.', 'Stelle desinfizieren und mit einem Stift markieren.', 'Die Stelle 4 Wochen beobachten: Breitet sich ein roter Ring aus (Wanderröte) oder kommen Fieber und Gliederschmerzen, zum Arzt.'],
    '', null],
  // Sport
  ['umknicken', '🦶', 'Umknicken, Verstauchung, Prellung – PECH', 'sport', 'Schmerz, Schwellung, Bluterguss nach Umknicken oder Zusammenprall.',
    ['P – Pause: sofort aufhören, nicht „rauslaufen“.', 'E – Eis: kühlen, aber nie direkt auf die Haut – Tuch dazwischen, etwa 20 Minuten.', 'C – Compression: mit einer elastischen Binde leicht wickeln.', 'H – Hochlagern: über Herzhöhe.', 'Ärztlich abklären bei starker Schwellung, Fehlstellung oder wenn du nicht auftreten kannst.'],
    '', 'calf'],
  ['finger', '🏐', 'Finger beim Volleyball verletzt', 'sport', 'Ball auf die Fingerspitze, Schmerz und Schwellung am Gelenk.',
    ['Spielen unterbrechen und kühlen.', 'Den Finger zum Schutz an den Nachbarfinger tapen.', 'Hochhalten, in den nächsten Tagen schonen.', 'Bei Fehlstellung, kann nicht gestreckt werden oder starker Schwellung: zum Arzt (Sehnen- oder Kapselverletzung).'],
    '', null],
  ['sport_kopf', '⚠️', 'Kopftreffer beim Sport', 'sport', 'Ball oder Zusammenprall am Kopf, danach Kopfschmerz, Schwindel, Benommenheit oder „neben sich stehen“.',
    ['Im Zweifel raus: bei Verdacht sofort aufhören – nicht am selben Tag weiterspielen.', 'Mindestens 24 Stunden nicht allein lassen und nicht Auto fahren.', 'Erst wieder Sport, wenn keine Beschwerden mehr da sind – langsam steigern.', '112 bei Bewusstlosigkeit, wiederholtem Erbrechen oder zunehmender Verwirrtheit.'],
    '', null],
  ['krampf', '🦵', 'Muskelkrampf', 'sport', 'Plötzlich hart verkrampfter Muskel, oft in Wade oder Oberschenkel.',
    ['Belastung beenden.', 'Den Muskel sanft dehnen – bei der Wade die Fußspitze zu dir ziehen.', 'Leicht massieren, danach trinken – bei viel Schweiß mit etwas Salz oder Elektrolyten.'],
    'Krämpfe kommen oft bei Müdigkeit, Flüssigkeitsmangel und Hitze – beim Beach genug trinken.', 'calf'],
  ['sport_herz', '🫀', 'Zusammenbruch beim Sport', 'sport', 'Jemand bricht beim Training oder Spiel plötzlich zusammen und reagiert nicht.',
    ['Sofort prüfen: Reagiert die Person? Atmet sie normal?', 'Keine normale Atmung: 112, sofort Herzdruckmassage und den Defibrillator der Halle holen lassen.', 'Defibrillator so schnell wie möglich einsetzen – jede Minute zählt.', 'Tipp: Schau beim nächsten Training nach, wo in eurer Halle der AED hängt.'],
    '', 'pushKnee'],
];
const FA_GROUPS = { basis: '🩹 Erste Hilfe', unfall: '🚑 Unfälle & Rettung', reise: '✈️ Reise & Ausland', kind: '🧒 Kinder', sport: '⚽ Sport' };

/* ---------- Krise & Vorsorge (nach BBK-Checklisten, eigene Zusammenfassung) ---------- */
const PREP = [
  ['wasser', '💧 Essen & Trinken', ['Trinkwasser (2 l pro Person und Tag)', 'Haltbare Lebensmittel, die ohne Kühlung auskommen', 'Lebensmittel, die man ohne Kochen essen kann', 'Kochgelegenheit ohne Strom (z. B. Campingkocher – nur draußen) + Brennstoff', 'Vorrat für Baby- oder Spezialnahrung', 'Futter für Haustiere']],
  ['licht', '🔦 Licht & Wärme', ['Taschenlampe + Ersatzbatterien', 'Kerzen & Feuerzeug (nie unbeaufsichtigt)', 'Warme Kleidung, Decken, Schlafsäcke', 'Für Innenräume zugelassene Heizmöglichkeit + Brennstoff']],
  ['info', '📻 Information', ['Radio mit Batterie, Solar oder Kurbel', 'Warn-App installiert (z. B. NINA)', 'Powerbank geladen', 'Wichtige Telefonnummern auf Papier', 'Bargeld im Haus']],
  ['apo', '💊 Hausapotheke', ['Persönliche Medikamente für mind. 10 Tage', 'Schmerz- & Fiebermittel, Fieberthermometer', 'Wund- und Hautdesinfektion, Pflaster, Verbandmaterial', 'Verbandtuch für Brandwunden, Einmalhandschuhe', 'Mittel gegen Durchfall, Übelkeit, Erkältung', 'Elektrolyte', 'Kühlkompresse, kühlendes Gel für Sportverletzungen', 'Sonnen- und Insektenschutz, Pinzette, Schere']],
  ['hyg', '🧼 Hygiene', ['Seife, Zahnbürste, Zahnpasta', 'Toilettenpapier, Feuchttücher, Haushaltspapier', 'Stabile Müllbeutel (auch als Notfall-Toilette)', 'Desinfektionsmittel, Haushaltshandschuhe', 'Monatshygiene / Windeln']],
  ['gepaeck', '🎒 Notgepäck (griffbereit)', ['Wetterfeste Kleidung, feste Schuhe, Wechselkleidung', 'Erste-Hilfe-Set & persönliche Medikamente', 'Mappe mit wichtigen Dokumenten (Kopien)', 'Powerbank, Taschenlampe, Radio', 'Trinkflasche & haltbare Snacks', 'Schlafsack oder Decke, Taschenmesser', 'Bargeld, Ersatzbrille']],
  ['doku', '📁 Dokumente', ['Ausweise, Geburts- & Heiratsurkunden', 'Versicherungen, Verträge, Kontoauszüge', 'Impfpass, Befunde, Medikamentenplan', 'Testament, Vollmachten, Patientenverfügung', 'Digitale Kopie (USB-Stick oder Cloud)']],
  ['reise', '🧳 Reise & Wohnwagen', ['Reisepass/Ausweis gültig, Führerschein, Fahrzeugschein, Grüne Versicherungskarte', 'ADAC-Karte, Auslandskrankenversicherung mit Notrufnummer, Krankenkassenkarte (Rückseite = EU-Karte)', 'Digitale Kopien aller Dokumente, Impfpass', 'Warnwesten für alle Insassen, Warndreieck, Verbandkasten (Landesvorschriften prüfen)', 'Vignette bzw. Maut für alle Transitländer (auch Gespann/Wohnmobil-Klasse beachten)', 'Reiseapotheke: eigene Medikamente + Beipackzettel, Durchfall, Elektrolyte, Schmerz, Sonnen- & Insektenschutz', 'Wohnwagen: Feuerlöscher, Gaswarner, Rauch- & CO-Melder, Gasanlage geprüft', 'Notrufnummern des Reiselandes notiert', 'Eintrag in der Krisenvorsorgeliste „Elefand“ des Auswärtigen Amts']],
  ['brand', '🧯 Brandschutz', ['Rauchmelder in Schlaf- und Kinderzimmern & Fluren', 'Feuerlöscher oder Löschspray (auch Brandklasse F für Fett)', 'Kohlenmonoxid-Melder (bei Gas, Kamin, Heizern)', 'Fluchtweg in der Familie besprochen']],
];
const CRISIS = [
  ['strom', '🔌', 'Stromausfall', ['Ruhe bewahren, Taschenlampe statt Kerzen nutzen.', 'Kühlschrank und Gefriertruhe geschlossen lassen – sie halten einige Stunden kalt. Zuerst Frisches verbrauchen.', 'Empfindliche Geräte ausstecken (Spannungsspitzen bei Rückkehr), eine Lampe eingeschaltet lassen.', 'Radio für Informationen nutzen, Handy-Akku sparen.', 'Nachbarn – besonders ältere – fragen, ob sie Hilfe brauchen.', 'Notruf nur bei echten Notfällen. Geht 112 nicht: zur nächsten Feuerwache, Polizei oder Klinik.']],
  ['sirene', '📢', 'Sirene & Warnung', ['1 Minute auf- und abschwellender Heulton: Gefahr – sofort informieren (Radio, Warn-App, Behörden).', '1 Minute Dauerton: Entwarnung.', 'Amtliche Warnungen ernst nehmen und an Nachbarn und Familie weitergeben.', 'Handy nachts empfangsbereit lassen.']],
  ['unwetter', '⛈️', 'Unwetter & Gewitter', ['Drinnen bleiben, Fenster und Türen schließen, lose Gegenstände auf Balkon und Garten sichern.', 'Draußen: weg von Bäumen, Masten und Wasser. Bei Gewitter in die Hocke, Füße zusammen.', 'Mit dem Auto anhalten – aber nicht unter Bäumen oder Brücken.', 'Nach dem Unwetter: Abstand zu herabhängenden Leitungen und beschädigten Bäumen.']],
  ['hochwasser', '🌊', 'Hochwasser & Starkregen', ['In höher gelegene Stockwerke gehen.', 'Keller, Tiefgaragen und Unterführungen meiden – Lebensgefahr durch Wasserdruck und Strom.', 'Strom und Gas abschalten, wenn das gefahrlos geht.', 'Nicht durch überflutete Straßen laufen oder fahren.']],
  ['feuer', '🔥', 'Wenn es brennt', ['Nur löschen, wenn du dich dabei nicht gefährdest.', 'Sonst den Raum verlassen, Fenster schließen und beim Rausgehen die Tür zumachen – das bremst Feuer und Rauch.', 'Alle im Haushalt warnen und mitnehmen.', 'Nie durch verrauchte Flure oder Treppenhäuser fliehen – schon wenige Atemzüge Rauch sind lebensgefährlich. Dann am Fenster bemerkbar machen.', '112 rufen und Nachbarn warnen.', 'Brennendes Fett nie mit Wasser löschen.']],
  ['gefahrstoff', '☣️', 'Gefahrstoffe in der Luft', ['In ein Gebäude gehen, Fenster und Türen schließen und abdichten.', 'Lüftung und Klimaanlage ausschalten.', 'Möglichst in obere Stockwerke – die meisten Gase sind schwerer als Luft.', 'Kein Gebäude in der Nähe: im Auto Schutz suchen, Lüftung aus.', 'Radio und Warn-App verfolgen.']],
  ['schutz', '🛡️', 'Schutz bei Explosionen', ['Weg von Fenstern und Glas.', 'Fensterlose Keller oder innenliegende Räume (Flur, Bad, Treppenhaus) aufsuchen.', 'Regel der 2 Wände: zwischen dir und draußen sollten zwei Wände liegen.', 'Dachgeschoss meiden, keine Aufzüge benutzen.']],
  ['psyche', '💬', 'Ängste & Sorgen', ['Kontakt halten und sich austauschen – mit Familie, Freunden, Nachbarn.', 'Tagesroutinen beibehalten, bewegen, wenn möglich raus an die frische Luft.', 'Nachrichten bewusst dosieren – feste Zeiten statt Dauer-Scrollen.', 'Informationen prüfen: Quelle seriös? Bestätigen andere Medien das? Erst prüfen, dann teilen.', 'Mit Kindern offen, ruhig und altersgerecht sprechen: „Wir passen auf dich auf.“', 'Rund um die Uhr Hilfe: Telefonseelsorge 0800 111 0 111.']],
];

/* ---------- Was sage ich am Telefon? (Reihenfolge je Situation) ----------
   {N} = Name, {A} = Adresse aus dem Notfallpass */
const CALLS = [
  ['herz', '❤️', 'Person bewusstlos / atmet nicht', '112', ['„Hier ist {N}.“', '„Ich bin in {A}.“ – bei Mehrfamilienhaus: Stockwerk, Klingelname, Hinterhaus.', '„Eine Person ist bewusstlos und atmet nicht normal.“', '„Ich beginne jetzt mit der Herzdruckmassage.“', 'Telefon auf Lautsprecher legen und weiterdrücken – die Leitstelle zählt mit und leitet dich an.', 'Nicht auflegen. Wenn möglich jemanden zur Haustür schicken, der den Rettungsdienst einweist.']],
  ['unfall', '🚗', 'Verkehrsunfall', '112', ['„Hier ist {N}, ich melde einen Verkehrsunfall.“', 'Wo: Straße bzw. Autobahn mit Fahrtrichtung, Kilometerschild, letzte Ausfahrt oder markante Orte.', 'Was: z. B. „Zwei Autos sind zusammengestoßen, ein Auto liegt auf dem Dach.“', 'Wie viele Verletzte – und ob jemand eingeklemmt ist, brennt oder Kraftstoff ausläuft.', 'Welche Verletzungen: bewusstlos? blutet stark? ansprechbar?', 'Warten auf Rückfragen – die Leitstelle beendet das Gespräch.']],
  ['brand', '🔥', 'Feuer / Rauch', '112', ['„Hier ist {N}, es brennt.“', 'Wo: „{A}“ – welches Stockwerk, welche Wohnung.', 'Was brennt: z. B. Küche, Keller, Auto, Dachstuhl – sieht man Flammen oder nur Rauch?', 'Sind noch Menschen oder Tiere im Gebäude? Ist jemand verletzt?', 'Wo bist du gerade – draußen in Sicherheit?', 'Warten auf Rückfragen.']],
  ['notfall', '🚑', 'Medizinischer Notfall (Herzinfarkt, Schlaganfall, Unfall im Haushalt)', '112', ['„Hier ist {N}.“', '„Ich bin in {A}.“', 'Was ist passiert: z. B. „Mein Mann hat seit 10 Minuten starke Schmerzen in der Brust.“ oder „Verdacht auf Schlaganfall, seit 14:20 Uhr.“', 'Alter der Person und ob sie wach ist und normal atmet.', 'Wichtige Vorerkrankungen oder Medikamente (siehe Notfallpass).', 'Warten auf Rückfragen – Haustür öffnen, Licht an, Hund wegsperren.']],
  ['kindgift', '🧴', 'Kind hat etwas geschluckt (Giftnotruf)', 'gift', ['„Hier ist {N}, mein Kind hat etwas geschluckt.“', 'Alter und ungefähres Gewicht des Kindes.', 'Was genau: Produktname von der Verpackung vorlesen, Pflanze oder Medikament.', 'Wie viel ungefähr und wann.', 'Welche Beschwerden: z. B. Husten, Erbrechen, Schläfrigkeit – oder keine.', 'Bei Atemnot, Krampf oder Bewusstlosigkeit nicht den Giftnotruf, sondern sofort 112.']],
  ['polizei', '🚓', 'Einbruch, Gewalt, Bedrohung', '110', ['Zuerst in Sicherheit bringen – Tür abschließen, Abstand halten.', '„Hier ist {N}.“', 'Wo: „{A}“ bzw. dein genauer Standort.', 'Was passiert gerade: z. B. „Jemand versucht, bei mir einzubrechen.“', 'Wer: Anzahl, Aussehen, Kleidung, Fahrzeug mit Kennzeichen, Fluchtrichtung.', 'Ist jemand verletzt oder bewaffnet? Am Telefon bleiben und den Anweisungen folgen.']],
  ['bereitschaft', '🩺', 'Bereitschaftsarzt (nicht lebensbedrohlich)', '116117', ['Versichertenkarte bereithalten.', '„Hier ist {N}, geboren am …“', 'Deine Beschwerden: seit wann, wie stark, Fieber gemessen?', 'Vorerkrankungen und Medikamente.', 'Rückrufnummer und Adresse für einen Hausbesuch: „{A}“.', 'Wird es schlimmer – z. B. Atemnot, Brustschmerz, Bewusstseinsstörung: sofort 112.']],
];
CALLS.push(['ausland', '🌍', 'Notruf im Ausland (Englisch)', '112', ['„Hello, my name is {N}. I need an ambulance.“ – bzw. „…the police / the fire brigade.“', 'Wo: „We are at …“ – Adresse, Campingplatz und Stellplatz oder GPS-Koordinaten. Langsam und deutlich buchstabieren.', 'Was: „A person is unconscious / not breathing / badly injured / had a car accident.“', 'Wie viele: „One person / two people are injured.“', '„I speak German and a little English.“ – nach jemandem fragen, der Deutsch spricht.', 'Nicht auflegen. Danach die Auslandskrankenversicherung bzw. den ADAC Ambulanz-Service informieren.']]);
// Reise-Nummern (deutsche Hilfsdienste, aus dem Ausland erreichbar) und Notrufnummern wichtiger Reiseländer
const TRAVEL_NUMS = [
  ['🚗', 'ADAC Pannenhilfe (aus dem Ausland)', '+4989222222', 'Panne, Unfall, Abschleppen – Mitgliedsnummer bereithalten'],
  ['🚑', 'ADAC Ambulanz-Service', '+4989767676', 'Krankheit/Unfall im Ausland, Arztsuche, Rücktransport (je nach Mitgliedschaft)'],
  ['🧾', 'Zentralruf der Autoversicherer', '+4940300330300', 'Gegnerische Versicherung nach einem Unfall herausfinden'],
  ['💳', 'Sperr-Notruf für Karten', '+49116116', 'Bank-, Kredit- und Ausweis-Funktion sperren'],
  ['🏛️', 'Auswärtiges Amt (Bürgerservice)', '+493018170', 'Krisen im Ausland, Kontakt zu Botschaften'],
];
const COUNTRY_NUMS = [['🇪🇺', 'EU, Schweiz, Norwegen, Island, Türkei', '112'], ['🇬🇧', 'Großbritannien', '999 oder 112'], ['🇺🇸', 'USA & Kanada', '911'], ['🇦🇺', 'Australien', '000'], ['🇳🇿', 'Neuseeland', '111']];
function nfReiseTop() {
  const p = iceS();
  return `${nfLocCard()}<div class="card"><h2>✈️ Hilfe auf Reisen</h2>
    <a class="btn primary" href="${ADAC_APP}" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none;margin-bottom:8px">📱 ADAC Pannenhilfe-App öffnen</a>
    <p class="small muted" style="margin-top:0">Öffnet die App im Store – ist sie installiert, tippst du dort auf „Öffnen“. In der App kannst du Panne oder Unfall direkt mit Standort melden.</p>
    ${p.adac || p.reisekv ? `<div class="icesum">${p.adac ? `<div>🚗 <b>ADAC-Mitgliedsnr.:</b> ${nfEsc(p.adac)}</div>` : ''}${p.reisekv ? `<div>🏥 <b>Auslandskrankenversicherung:</b> ${nfEsc(p.reisekv)}</div>` : ''}${p.reisekvTel ? `<a class="btn primary" style="margin-top:6px" href="${telHref(p.reisekvTel)}">📞 Versicherung anrufen</a>` : ''}</div>` : '<p class="small info">💡 Im Notfallpass ADAC-Mitgliedsnummer und Auslandskrankenversicherung eintragen – dann stehen sie hier griffbereit.</p>'}
    ${TRAVEL_NUMS.map(([i, n, tel, d]) => `<div class="nfnum"><a class="btn" href="${telHref(tel)}">${i} Anrufen</a><span><b>${n}</b><span class="small muted">${tel.replace(/^\+49(\d{2,3})(\d+)$/, '+49 $1 $2')} · ${d}</span></span></div>`).join('')}
    <h3>Notrufnummern im Ausland</h3>
    <div class="ctry">${COUNTRY_NUMS.map(([f, n, t]) => `<div><span>${f}</span><b>${t}</b><span class="small muted">${n}</span></div>`).join('')}</div>
    <h3>🛣️ Maut & Vignette</h3>
    <p class="small" style="margin-top:0">Vignetten und Maut für Österreich, Schweiz, Slowenien, Tschechien & Co. bequem vorab kaufen – Achtung vor überteuerten Fake-Shops, nur offizielle Stellen nutzen.</p>
    <div class="row"><a class="btn primary" href="https://www.adac.de/fahrzeugwelt/maut-vignette/" target="_blank" rel="noopener" style="text-decoration:none">🛣️ ADAC Mautportal – Vignette kaufen</a><a class="btn" href="https://www.adac.de/reise-freizeit/maut-vignette/" target="_blank" rel="noopener" style="text-decoration:none">ℹ️ Maut-Regeln je Land</a></div>
    <p class="small muted" style="margin-bottom:0">Nummern zuletzt geprüft: Dezember 2026 – bitte vor der Reise mit deiner ADAC-Karte und der Versicherungspolice abgleichen. App-Tipp: „Sicher Reisen“ des Auswärtigen Amts.</p></div>`;
}
/* ---------- Mein Standort (für Notruf, Pannenhilfe, Ausland) ---------- */
let nfLoc = null, nfLocBusy = false, nfLocErr = '';
const dms = (v, pos, neg) => { const a = Math.abs(v), d = Math.floor(a), m = Math.floor((a - d) * 60), s = ((a - d) * 60 - m) * 60; return `${d}° ${m}′ ${s.toFixed(1)}″ ${v >= 0 ? pos : neg}`; };
function nfLocate() {
  if (!('geolocation' in navigator)) { nfLocErr = 'Dieses Gerät kann den Standort nicht bestimmen.'; keepRender(); return; }
  nfLocBusy = true; nfLocErr = ''; keepRender();
  navigator.geolocation.getCurrentPosition(async pos => {
    const { latitude: lat, longitude: lon, accuracy } = pos.coords;
    nfLoc = { lat, lon, acc: Math.round(accuracy), t: new Date(), addr: '' }; nfLocBusy = false; keepRender();
    try { // Adresse dazu (OpenStreetMap) – nur wenn Internet da ist
      const j = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=18&accept-language=de`).then(r => r.json());
      const a = j.address || {}; nfLoc.addr = [[a.road || a.pedestrian || a.path, a.house_number].filter(Boolean).join(' '), [a.postcode, a.city || a.town || a.village || a.municipality].filter(Boolean).join(' '), a.country].filter(Boolean).join(', ') || j.display_name || '';
      keepRender();
    } catch (e) { /* offline: Koordinaten reichen der Leitstelle */ }
  }, err => { nfLocBusy = false; nfLocErr = err.code === 1 ? 'Standortzugriff nicht erlaubt – in den Browser-/App-Einstellungen für Leo erlauben.' : 'Standort konnte nicht bestimmt werden – draußen bzw. am Fenster nochmal versuchen.'; keepRender(); },
  { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 });
}
const nfLocText = () => nfLoc ? `Mein Standort: ${nfLoc.addr ? nfLoc.addr + ' – ' : ''}${nfLoc.lat.toFixed(5)}, ${nfLoc.lon.toFixed(5)} (±${nfLoc.acc} m) https://maps.google.com/?q=${nfLoc.lat.toFixed(5)},${nfLoc.lon.toFixed(5)}` : '';
function nfLocCard() {
  return `<div class="card nfloc"><div class="row spread"><h2 style="margin:0">📍 Mein Standort</h2>
      <button class="btn ${nfLoc ? '' : 'primary'}" data-nf="loc">${nfLocBusy ? '⏳ Suche …' : nfLoc ? '🔄 Aktualisieren' : '📍 Anzeigen'}</button></div>
    ${nfLocErr ? `<p class="small warnbox" style="margin:8px 0 0">${nfLocErr}</p>` : ''}
    ${nfLoc ? `<div class="locbig">${nfLoc.addr ? `<div class="locaddr">${nfEsc(nfLoc.addr)}</div>` : ''}
        <div class="loccoord">${nfLoc.lat.toFixed(5)}, ${nfLoc.lon.toFixed(5)}</div>
        <div class="small muted">${dms(nfLoc.lat, 'N', 'S')} · ${dms(nfLoc.lon, 'O', 'W')} · Genauigkeit ±${nfLoc.acc} m · ${nfLoc.t.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr</div></div>
      <div class="row" style="margin-top:8px"><button class="btn" data-nf="locshare">📤 Teilen</button><button class="btn" data-nf="loccopy">📋 Kopieren</button><a class="btn" href="https://maps.google.com/?q=${nfLoc.lat.toFixed(5)},${nfLoc.lon.toFixed(5)}" target="_blank" rel="noopener" style="text-decoration:none">🗺️ Karte</a></div>
      <p class="small muted" style="margin-bottom:0">Am Telefon vorlesen: erst die Adresse, sonst die Zahlen „Breite … Länge …“. Die Adresse wird über OpenStreetMap ermittelt, die Koordinaten kommen direkt vom Handy – auch ohne Internet.</p>`
      : '<p class="small muted" style="margin-bottom:0">Zeigt Adresse und GPS-Koordinaten groß zum Vorlesen beim Notruf, bei der Pannenhilfe oder im Ausland – und zum Teilen per WhatsApp.</p>'}</div>`;
}
// ADAC-App: Store-Seite öffnet sich – ist die App installiert, steht dort „Öffnen“
const ADAC_APP = /iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'https://apps.apple.com/de/app/id406968474' : 'https://play.google.com/store/search?q=ADAC%20Pannenhilfe&c=apps';

let nfCall = null;
function nfCallsCard() {
  const p = iceS(), N = p.name || '[dein Name]', A = p.addr || '[deine Adresse – im Notfallpass eintragen]';
  const fill = s => nfEsc(s).replace('{N}', `<b>${nfEsc(N)}</b>`).replace('{A}', `<b>${nfEsc(A)}</b>`);
  const telOf = n => n === 'gift' ? (p.giftnotruf || '') : n;
  return `<div class="card"><h2>🗣️ Was sage ich am Telefon?</h2>
    <p class="small muted" style="margin-top:0">Situation antippen – Leo zeigt die Sätze in der richtigen Reihenfolge. Name und Adresse kommen aus deinem Notfallpass.</p>
    <div class="callgrid">${CALLS.map(([k, i, t]) => `<button class="lifebtn ${nfCall === k ? 'on' : ''}" data-nf="call" data-k="${k}"><span>${i}</span>${t.split(' (')[0]}</button>`).join('')}</div>
    ${nfCall ? (() => { const [, i, t, num, lines] = CALLS.find(c => c[0] === nfCall), tel = telOf(num); return `<div class="callscript"><h3>${i} ${t}</h3>${nfLoc ? `<p class="small info" style="margin-top:0">📍 ${nfEsc(nfLoc.addr || '')} ${nfLoc.lat.toFixed(5)}, ${nfLoc.lon.toFixed(5)}</p>` : '<button class="btn" data-nf="loc" style="margin-bottom:6px">📍 Meinen Standort einblenden</button>'}<ol class="nfsteps">${lines.map(l => `<li>${fill(l)}</li>`).join('')}</ol>
      ${tel ? `<a class="btn ${num === '112' ? 'nf112' : 'primary'}" href="${telHref(tel)}" style="display:block;text-align:center;text-decoration:none">📞 ${nfEsc(tel)} anrufen</a>` : '<p class="small">☠️ Giftnotruf deiner Region im Notfallpass eintragen (Vorwahl + 19240).</p>'}</div>`; })() : ''}
    ${!p.addr ? '<p class="small info" style="margin-bottom:0">💡 Trag im Notfallpass deine Adresse ein – in der Aufregung vergisst man sie leicht.</p>' : ''}</div>`;
}

let nfTab = 'notruf', nfOpen = null, cprOn = false, cprTimer = null, cprCount = 0;
const iceS = () => (S.ice = S.ice || { contacts: [] });
const nfEsc = s => String(s == null ? '' : s).replace(/[<>"&]/g, c => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', '&': '&amp;' }[c]));
const telHref = n => 'tel:' + String(n).replace(/[^\d+]/g, '');

function vNotfall() {
  const tabs = [['notruf', '🆘 Notruf'], ['pass', '🪪 Notfallpass'], ['basis', '🩹 Erste Hilfe'], ['unfall', '🚑 Unfälle & Rettung'], ['reise', '✈️ Reise'], ['kind', '🧒 Kinder'], ['sport', '⚽ Sport'], ['krise', '🏠 Krise & Vorsorge']];
  nfGiftUpdate(); setTimeout(() => loadNotfallVoice(), 600);
  return `<h1>🆘 Notfall & Erste Hilfe</h1>
  <div class="nfcall">
    <a class="btn nf112" href="tel:112"><span class="nfci">🚑</span><b>112</b><small>Notruf</small></a>
    <a class="btn" href="tel:110"><span class="nfci">🚓</span><b>110</b><small>Polizei</small></a>
    <a class="btn" href="tel:116117"><span class="nfci">🩺</span><b>116117</b><small>Bereitschaftsarzt</small></a></div>
  <div class="seg nfseg">${tabs.map(([k, n]) => `<button class="btn ${nfTab === k ? 'on' : ''}" data-nf="tab" data-k="${k}">${n}</button>`).join('')}</div>
  ${nfTab === 'notruf' ? nfNotruf() : nfTab === 'pass' ? nfPass() : nfTab === 'krise' ? nfKrise() : (nfTab === 'reise' ? nfReiseTop() : '') + nfGuides(nfTab)}
  <p class="small muted">Alle Inhalte funktionieren offline. Sie ersetzen keinen Erste-Hilfe-Kurs – frische deine Kenntnisse alle 2–3 Jahre auf (z. B. beim DRK, den Johannitern oder Maltesern). Grundlage: Empfehlungen des BBK und der Leitlinien zur Wiederbelebung, in eigenen Worten.</p>`;
}
function nfNotruf() {
  const ice = iceS();
  return `${nfLocCard()}<div class="card"><h2>📞 Wichtige Nummern</h2>
    ${NUMS.map(([i, n, tel, d]) => `<div class="nfnum">${tel ? `<a class="btn" href="${telHref(tel)}">${i} ${tel.replace(/^0800(\d{3})(\d)(\d{3})$/, '0800 $1 $2 $3')}</a>` : `<span class="btn" aria-disabled="true">${i} Vorwahl + 19240</span>`}<span><b>${n}</b><span class="small muted">${d}</span></span></div>`).join('')}
    ${(ice.contacts || []).filter(c => c.tel).map(c => `<div class="nfnum"><a class="btn primary" href="${telHref(c.tel)}">📞 ${nfEsc(c.tel)}</a><span><b>${nfEsc(c.n)}</b><span class="small muted">${nfEsc(c.r || 'Notfallkontakt')}</span></span></div>`).join('')}
    <p class="small muted" style="margin-bottom:0">Notruf ohne Sprechen (z. B. bei Atemnot oder Hörbehinderung): App „nora“. Wenn 112 im Krisenfall nicht funktioniert: zur nächsten Feuerwache, Polizei oder Klinik gehen.</p></div>
  ${nfCallsCard()}
  <div class="card"><h2>🧭 Die 5 W beim Notruf</h2><ol><li><b>Wo</b> ist es passiert? (Adresse, Stockwerk)</li><li><b>Was</b> ist passiert?</li><li><b>Wie viele</b> Verletzte oder Erkrankte?</li><li><b>Welche</b> Verletzungen oder Beschwerden?</li><li><b>Warten</b> auf Rückfragen – die Leitstelle beendet das Gespräch.</li></ol>
    <button class="btn" data-nf="open" data-k="ablauf">Ablauf bei jedem Notfall ›</button></div>
  ${nfGuide(FA.find(x => x[0] === 'wiederbelebung'), true)}`;
}
function nfGuide(g, open) {
  const [k, i, t, , sign, steps, warn, anim] = g, isOpen = open || nfOpen === k;
  return `<details class="card nfguide" ${isOpen ? 'open' : ''} data-k="${k}"><summary><span class="nfi">${i}</span><b>${t}</b></summary>
    ${anim && ANIM[anim] ? animSvg(anim) : ''}
    <p class="nfsign"><b>Erkennen:</b> ${sign}</p>
    <ol class="nfsteps">${steps.map(s => `<li>${s}</li>`).join('')}</ol>
    ${warn ? `<p class="small info">⚠️ ${warn}</p>` : ''}
    <div class="row"><button class="btn" data-nf="say" data-k="${k}">🔊 Vorlesen</button>${/112/.test(steps.join(' ') + warn) ? '<a class="btn primary" href="tel:112">📞 112</a>' : ''}</div>
    ${k === 'wiederbelebung' || k === 'kind_reanimation' || k === 'sport_herz' ? cprBox() : ''}</details>`;
}
function cprBox() {
  return `<div class="cprbox"><div class="cprbeat ${cprOn ? 'on' : ''}"><b class="cprn">${cprOn ? cprCount % 30 || 30 : '110'}</b><span>${cprOn ? 'drücken!' : 'pro Minute'}</span></div>
    <button class="btn ${cprOn ? '' : 'primary'}" data-nf="cpr">${cprOn ? '⏹ Takt stoppen' : '▶ Takt zum Mitdrücken starten'}</button>
    <p class="small muted">Piept 110 Mal pro Minute. Nach 30 Mal sagt Leo „2 Mal beatmen“ – wer nicht beatmen möchte, drückt einfach weiter.</p></div>`;
}
function cprToggle() {
  cprOn = !cprOn; cprCount = 0; clearInterval(cprTimer);
  if (cprOn) {
    try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) { /* ohne Ton */ }
    if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(w => { cprToggle.wl = w; }).catch(() => {});
    cprTimer = setInterval(() => {
      cprCount++;
      try { const o = audioCtx.createOscillator(), g2 = audioCtx.createGain(); o.frequency.value = cprCount % 30 === 1 ? 1100 : 880; o.connect(g2); g2.connect(audioCtx.destination); g2.gain.setValueAtTime(0.3, audioCtx.currentTime); g2.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08); o.start(); o.stop(audioCtx.currentTime + 0.08); } catch (e) { /* egal */ }
      const el = document.querySelectorAll('.cprn'); el.forEach(x => { x.textContent = cprCount % 30 || 30; });
      document.querySelectorAll('.cprbeat').forEach(x => { x.classList.remove('pulse'); void x.offsetWidth; x.classList.add('pulse'); });
      if (cprCount % 30 === 0) speak('2 Mal beatmen – oder weiterdrücken.');
    }, 60000 / 110);
  } else if (cprToggle.wl) { cprToggle.wl.release().catch(() => {}); cprToggle.wl = null; }
  keepRender();
}
function nfGuides(grp) {
  return FA.filter(g => g[3] === grp).map(g => nfGuide(g, false)).join('');
}
function nfPass() {
  const p = iceS(), c = p.contacts || [];
  const f = (k, l, ph, type = 'text') => `<label class="f">${l}<input name="${k}" type="${type}" value="${nfEsc(p[k] || '')}" placeholder="${ph}" maxlength="120"></label>`;
  return `<div class="card icecard" id="icecard">
    <div class="row spread"><h2 style="margin:0">🪪 Notfallpass</h2><span class="small muted">nur auf deinen Geräten</span></div>
    ${p.name ? `<div class="icesum"><b>${nfEsc(p.name)}</b>${p.birth ? ` · geb. ${nfEsc(p.birth)}` : ''}${p.blood ? ` · Blutgruppe <b>${nfEsc(p.blood)}</b>` : ''}
      ${p.allergies ? `<div>⚠️ <b>Allergien:</b> ${nfEsc(p.allergies)}</div>` : ''}${p.cond ? `<div>🩺 <b>Erkrankungen:</b> ${nfEsc(p.cond)}</div>` : ''}${p.meds ? `<div>💊 <b>Medikamente:</b> ${nfEsc(p.meds)}</div>` : ''}
      ${c.filter(x => x.n).map(x => `<div>📞 ${nfEsc(x.n)}${x.r ? ' (' + nfEsc(x.r) + ')' : ''}: <a href="${telHref(x.tel)}">${nfEsc(x.tel)}</a></div>`).join('')}
      ${p.doctor ? `<div>🏥 <b>Hausarzt:</b> ${nfEsc(p.doctor)}</div>` : ''}${p.organ ? `<div>💚 Organspendeausweis: ${nfEsc(p.organ)}</div>` : ''}</div>` : ''}
    <form id="iceform"><div class="form-grid">
      ${f('name', 'Name', 'Vor- und Nachname')}${f('birth', 'Geburtsdatum', 'TT.MM.JJJJ')}
      ${f('addr', 'Wohnadresse (für den Notruf)', 'Straße Nr., PLZ Ort, Stockwerk')}
      ${f('adac', 'ADAC-Mitgliedsnummer', 'steht auf der ADAC-Karte')}${f('reisekv', 'Auslandskrankenversicherung', 'Name & Versicherungsnummer')}${f('reisekvTel', 'Notrufnummer der Auslandskrankenversicherung', '+49 …', 'tel')}
      <label class="f">Blutgruppe<select name="blood">${['', '0+', '0−', 'A+', 'A−', 'B+', 'B−', 'AB+', 'AB−', 'unbekannt'].map(b => `<option ${p.blood === b ? 'selected' : ''}>${b}</option>`).join('')}</select></label>
      ${f('allergies', 'Allergien & Unverträglichkeiten', 'z. B. Penicillin, Wespen, Nüsse')}${f('cond', 'Vorerkrankungen', 'z. B. Diabetes, Asthma, Herzschrittmacher')}
      ${f('meds', 'Dauermedikamente', 'z. B. Blutverdünner, Insulin')}${f('doctor', 'Hausarzt (Name & Telefon)', 'Dr. … 089 …')}${f('insurance', 'Krankenkasse', 'Name der Kasse')}
      ${f('giftnotruf', 'Giftnotruf deiner Region', 'z. B. 089 19240', 'tel')}
      <label class="f">Organspende<select name="organ">${['', 'Ausweis vorhanden – Ja', 'Ausweis vorhanden – Nein', 'Im Organspende-Register eingetragen'].map(o => `<option ${p.organ === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
      ${f('notes', 'Weitere Hinweise', 'z. B. Patientenverfügung liegt im Schreibtisch')}
    </div>
    <h3>Notfallkontakte</h3>
    ${[0, 1, 2].map(i => `<div class="form-grid" style="grid-template-columns:1.2fr 1fr 1.2fr;margin-top:6px"><input name="cn${i}" placeholder="Name" value="${nfEsc((c[i] || {}).n || '')}" maxlength="40"><input name="cr${i}" placeholder="Beziehung" value="${nfEsc((c[i] || {}).r || '')}" maxlength="30"><input name="ct${i}" type="tel" placeholder="Telefon" value="${nfEsc((c[i] || {}).tel || '')}" maxlength="30"></div>`).join('')}
    <div class="row" style="margin-top:10px"><button class="btn primary">💾 Speichern</button><button type="button" class="btn" data-nf="iceimg">🖼️ Als Bild (Sperrbildschirm)</button><button type="button" class="btn" data-act="print">🖨️ Drucken</button></div></form>
    <p class="small muted" style="margin-bottom:0"><b>Tipp:</b> Rettungskräfte schauen zuerst in den Notfallinfos des Handys. Android: Einstellungen → Sicherheit & Notfall → Notfallinformationen. iPhone: Health-App → Notfallpass. Das Bild aus Leo kannst du zusätzlich als Sperrbildschirm einstellen oder ausgedruckt ins Portemonnaie legen.</p></div>`;
}
function iceImage() {
  const p = iceS(), c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const x = c.getContext('2d'); x.fillStyle = '#0e1013'; x.fillRect(0, 0, 1080, 1920);
  x.fillStyle = '#d7263d'; x.fillRect(0, 0, 1080, 260); x.fillStyle = '#fff'; x.font = 'bold 84px sans-serif'; x.fillText('✚ NOTFALL-INFO', 70, 160);
  let y = 380; const line = (lbl, val, big) => { if (!val) return; x.fillStyle = '#a8ee0c'; x.font = 'bold 40px sans-serif'; x.fillText(lbl, 70, y); y += 62; x.fillStyle = '#fff'; x.font = (big ? 'bold 64px' : '52px') + ' sans-serif';
    for (const part of String(val).match(/.{1,30}(\s|$)|.{1,30}/g) || []) { x.fillText(part.trim(), 70, y); y += big ? 76 : 64; } y += 30; };
  line('NAME', [p.name, p.birth && 'geb. ' + p.birth].filter(Boolean).join(' · '), true); line('BLUTGRUPPE', p.blood, true);
  line('ALLERGIEN', p.allergies); line('ERKRANKUNGEN', p.cond); line('MEDIKAMENTE', p.meds);
  (p.contacts || []).filter(k => k.n).forEach(k => line('NOTFALLKONTAKT' + (k.r ? ' – ' + k.r.toUpperCase() : ''), `${k.n}: ${k.tel}`));
  line('HAUSARZT', p.doctor);
  c.toBlob(async b => {
    const file = new File([b], 'notfall-info.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) { try { await navigator.share({ files: [file], title: 'Notfall-Info' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'notfall-info.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    toast('🖼️ Bild gespeichert – in der Galerie als Sperrbildschirm festlegen.');
  }, 'image/png');
}
function nfKrise() {
  const P = (S.prep = S.prep || {}), days = P._days || 10, pers = P._persons || (typeof persons === 'function' ? persons() : 1);
  const total = PREP.reduce((a, [, , l]) => a + l.length, 0), done = PREP.reduce((a, [k, , l]) => a + l.filter((_, i) => P[k + i]).length, 0);
  return `<div class="card"><h2>🏠 Vorsorge-Check</h2>
    <p class="small muted" style="margin-top:0">Empfehlung des BBK: Jeder Haushalt sollte sich möglichst 10 Tage selbst versorgen können – schon 3 Tage helfen sehr. Die Liste gilt für euren ganzen Haushalt.</p>
    <div class="row"><b>${done} von ${total}</b> erledigt</div>${bar(done, total)}
    <div class="form-grid" style="margin-top:10px"><label class="f">Vorrat für<select data-nf="days">${[3, 5, 7, 10].map(d => `<option value="${d}" ${d === days ? 'selected' : ''}>${d} Tage</option>`).join('')}</select></label>
      <label class="f">Personen<select data-nf="persons">${[1, 2, 3, 4, 5, 6].map(n => `<option ${n === pers ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <p class="info small">💧 <b>${pers * 2 * days} Liter Wasser</b> (2 l pro Person und Tag) · 🥫 Essen für ${pers * days} Personentage · Mengen & Beispiele: Vorratskalkulator auf ernaehrungsvorsorge.de</p></div>
  ${PREP.map(([k, t, list]) => `<details class="card prepcard"><summary><b>${t}</b><span class="small muted"> ${list.filter((_, i) => P[k + i]).length}/${list.length}</span></summary>
    ${list.map((it, i) => `<label class="preprow"><input type="checkbox" class="check" data-nf="prep" data-k="${k + i}" ${P[k + i] ? 'checked' : ''}> ${it}</label>`).join('')}</details>`).join('')}
  <h2 style="margin-top:18px">Richtig handeln</h2>
  ${CRISIS.map(([k, i, t, steps]) => `<details class="card nfguide" data-k="${k}"><summary><span class="nfi">${i}</span><b>${t}</b></summary><ol class="nfsteps">${steps.map(s => `<li>${s}</li>`).join('')}</ol>
    <div class="row"><button class="btn" data-nf="say" data-k="${k}">🔊 Vorlesen</button></div></details>`).join('')}
  <div class="card"><h2>📲 Warn-Apps</h2><p class="small" style="margin:0">Installiere die Warn-App <b>NINA</b> des Bundes – sie warnt vor Unwetter, Hochwasser, Gefahrstoffen und mehr. Bei Strom- oder Netzausfall funktionieren Apps nicht: dann Radio (Batterie, Kurbel oder Auto).</p></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-nf]'); if (!b || b.tagName === 'SELECT') return;
  const a = b.dataset.nf;
  if (a === 'tab') { nfTab = b.dataset.k; nfOpen = null; keepRender(); window.scrollTo(0, 0); }
  else if (a === 'open') { const g = FA.find(x => x[0] === b.dataset.k); nfTab = g[3]; nfOpen = g[0]; keepRender(); }
  else if (a === 'say') {
    const g = FA.find(x => x[0] === b.dataset.k), c = CRISIS.find(x => x[0] === b.dataset.k);
    loadNotfallVoice().then(() => speak(g ? [g[2] + '.'].concat(g[5]) : [c[2] + '.'].concat(c[3])));
  }
  else if (a === 'cpr') cprToggle();
  else if (a === 'loc') nfLocate();
  else if (a === 'locshare') { const txt = nfLocText(); if (navigator.share) navigator.share({ text: txt }).catch(() => {}); else navigator.clipboard.writeText(txt).then(() => toast('📋 Standort kopiert.')); }
  else if (a === 'loccopy') navigator.clipboard.writeText(nfLocText()).then(() => toast('📋 Standort kopiert.')).catch(() => prompt('Zum Kopieren:', nfLocText()));
  else if (a === 'call') { nfCall = nfCall === b.dataset.k ? null : b.dataset.k; keepRender(); }
  else if (a === 'iceimg') iceImage();
  else if (a === 'prep') { S.prep = S.prep || {}; if (b.checked) S.prep[b.dataset.k] = true; else delete S.prep[b.dataset.k]; save(); const y = window.scrollY; render(); window.scrollTo(0, y); }
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset) return;
  if (t.dataset.nf === 'days' || t.dataset.nf === 'persons') { S.prep = S.prep || {}; S.prep[t.dataset.nf === 'days' ? '_days' : '_persons'] = Number(t.value); save(); keepRender(); }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'iceform') return; e.preventDefault();
  const fd = new FormData(e.target), clean = v => String(v || '').replace(/[<>"&]/g, '').trim().slice(0, 120);
  const ice = { contacts: [0, 1, 2].map(i => ({ n: clean(fd.get('cn' + i)), r: clean(fd.get('cr' + i)), tel: clean(fd.get('ct' + i)) })).filter(c => c.n || c.tel) };
  for (const k of ['name', 'addr', 'adac', 'reisekv', 'reisekvTel', 'birth', 'blood', 'allergies', 'cond', 'meds', 'doctor', 'insurance', 'giftnotruf', 'organ', 'notes']) ice[k] = clean(fd.get(k));
  S.ice = ice; save(); keepRender(); toast('🪪 Notfallpass gespeichert.');
});
// Gift-Notruf aus dem Pass in die Nummernliste übernehmen
const _nfNumOrig = NUMS[3];
function nfGiftUpdate() { const g = S.ice && S.ice.giftnotruf; NUMS[3] = g ? ['☠️', 'Giftnotruf (deine Region)', g, 'Vergiftungen bei Kindern und Erwachsenen'] : _nfNumOrig; }

/* ---------- Ingrid-Stimme für Notfall-Anleitungen ---------- */
const LEO_NOTFALL_VOICE = 'voice/ingrid-notfall-4.json';
let nfVoiceLoading = null, nfVoiceLoaded = false;
function loadNotfallVoice() {
  if (nfVoiceLoaded) return Promise.resolve();
  if (!nfVoiceLoading) nfVoiceLoading = (loadVoice() || Promise.resolve()).then(() => fetch(LEO_NOTFALL_VOICE)).then(r => { if (!r.ok) throw new Error('offline'); return r.json(); })
    .then(j => { voiceClips = Object.assign(voiceClips || {}, j); nfVoiceLoaded = true; }).catch(() => {}).finally(() => { nfVoiceLoading = null; });
  return nfVoiceLoading;
}

/* ======================= Medikamentenplan ======================= */
// S.meds = [{ id, n, dose, times: ['08:00'], take: 1, stock }]   S.medLog = { 'JJJJ-MM-TT': { 'id@08:00': 1 } }
const medsList = () => S.meds || [];
const medDaysLeft = m => m.stock == null || !m.times.length ? null : Math.floor(m.stock / (m.times.length * (m.take || 1)));
function medsTodayCard() {
  const list = medsList(); if (!list.length) return '';
  const d = iso(today()), log = (S.medLog || {})[d] || {};
  const doses = list.flatMap(m => m.times.map(t => ({ m, t, k: m.id + '@' + t }))).sort((a, b) => a.t.localeCompare(b.t));
  const open = doses.filter(x => !log[x.k]).length;
  return `<div class="card"><div class="row spread"><h2 style="margin:0">💊 Medikamente heute</h2><span class="small muted">${open ? open + ' offen' : 'alles genommen ✓'}</span></div>
    ${doses.map(x => `<label class="medrow"><input type="checkbox" class="check" data-med="take" data-k="${x.k}" ${log[x.k] ? 'checked' : ''}><span class="mt">${x.t}</span><span><b>${nfEsc(x.m.n)}</b> <span class="small muted">${nfEsc(x.m.dose || '')}</span></span></label>`).join('')}
    ${list.filter(m => medDaysLeft(m) != null && medDaysLeft(m) <= 7).map(m => `<p class="small warnbox" style="margin:6px 0 0">⚠️ ${nfEsc(m.n)}: Vorrat reicht noch ${medDaysLeft(m)} ${medDaysLeft(m) === 1 ? 'Tag' : 'Tage'} – Rezept bzw. Nachschub besorgen.</p>`).join('')}</div>`;
}
function medsCard() {
  const list = medsList();
  return `<div class="card"><h2>💊 Medikamentenplan</h2>
    ${list.map(m => `<div class="liferow"><span class="lic">💊</span><span class="ltx"><b>${nfEsc(m.n)}</b><span class="small muted">${nfEsc(m.dose || '')} · ${m.times.join(', ')} Uhr${m.stock != null ? ` · Vorrat ${m.stock} (≈ ${medDaysLeft(m)} Tage)` : ''}</span></span>
      ${m.stock != null ? `<button class="btn icon" data-med="refill" data-id="${m.id}" title="Nachschub eintragen">＋</button>` : ''}<button class="btn icon" data-med="del" data-id="${m.id}" aria-label="Löschen">✕</button></div>`).join('') || emptyBox('Noch keine Medikamente', 'Trag Dauermedikamente ein – Leo erinnert auf „Heute“ ans Abhaken und warnt, wenn der Vorrat zur Neige geht.', '💊')}
    <form id="medform" class="form-grid" style="margin-top:10px">
      <label class="f">Medikament<input name="n" required maxlength="40" placeholder="z. B. L-Thyroxin"></label>
      <label class="f">Dosis<input name="dose" maxlength="30" placeholder="z. B. 50 µg, 1 Tablette"></label>
      <label class="f">Uhrzeiten<input name="times" value="08:00" placeholder="08:00, 20:00" maxlength="40"></label>
      <label class="f">Vorrat (Stück, optional)<input name="stock" type="number" min="0" max="2000" inputmode="numeric"></label>
      <div class="row" style="grid-column:1/-1"><button class="btn primary">＋ Hinzufügen</button>${list.length ? '<button type="button" class="btn" data-med="ics">📅 Erinnerungen in Kalender</button>' : ''}</div></form>
    <p class="small muted" style="margin-bottom:0">Ändere Dosierungen nur nach ärztlicher Absprache. Die Kalender-Erinnerung klingelt täglich zur eingetragenen Uhrzeit.</p></div>`;
}
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset || t.dataset.med !== 'take') return;
  const d = iso(today()), log = ((S.medLog = S.medLog || {})[d] = S.medLog[d] || {}), [id] = t.dataset.k.split('@'), m = medsList().find(x => x.id === id);
  if (t.checked) { log[t.dataset.k] = 1; if (m && m.stock != null) m.stock = Math.max(0, m.stock - (m.take || 1)); }
  else { delete log[t.dataset.k]; if (m && m.stock != null) m.stock += (m.take || 1); }
  const lim = iso(addDays(today(), -120)); for (const k of Object.keys(S.medLog)) if (k < lim) delete S.medLog[k];
  save(); keepRender();
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-med]'); if (!b || b.tagName === 'INPUT') return;
  if (b.dataset.med === 'del') { const i = medsList().findIndex(m => m.id === b.dataset.id); const [gone] = S.meds.splice(i, 1); save(); undoToast(`💊 ${gone.n} entfernt.`, () => { S.meds.splice(i, 0, gone); save(); keepRender(); }); keepRender(); }
  if (b.dataset.med === 'refill') { const m = medsList().find(x => x.id === b.dataset.id); const n = parseInt(prompt(`Wie viele Stück ${m.n} sind dazugekommen?`, '30'), 10); if (n > 0) { m.stock += n; save(); keepRender(); toast(`💊 Vorrat: ${m.stock} Stück.`); } }
  if (b.dataset.med === 'ics') {
    const ev = medsList().flatMap(m => m.times.map(t => icsEvent({ uid: `med-${m.id}-${t.replace(':', '')}`, d: iso(today()), t, dur: 5, sum: `💊 ${m.n}${m.dose ? ' ' + m.dose : ''}`, rrule: 'FREQ=DAILY', alarms: [['PT0M', `Jetzt einnehmen: ${m.n}`]] })));
    const file = new File([icsCalendar(ev, 'Leo – Medikamente')], 'leo-medikamente.ics', { type: 'text/calendar' });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) { try { await navigator.share({ files: [file] }); return; } catch (err) { if (err.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); toast('📅 Kalenderdatei erstellt – öffnen, um die täglichen Erinnerungen zu übernehmen.');
  }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'medform') return; e.preventDefault();
  const fd = new FormData(e.target), clean = v => String(v || '').replace(/[<>"&]/g, '').trim();
  const times = clean(fd.get('times')).split(/[,;\s]+/).map(x => x.replace('.', ':')).filter(x => /^\d{1,2}:\d{2}$/.test(x)).map(x => x.padStart(5, '0')).slice(0, 6);
  const stock = fd.get('stock') === '' ? null : Math.max(0, +fd.get('stock'));
  S.meds = medsList().concat({ id: 'm' + Date.now().toString(36), n: clean(fd.get('n')).slice(0, 40), dose: clean(fd.get('dose')).slice(0, 30), times: times.length ? times : ['08:00'], take: 1, stock });
  save(); keepRender(); toast('💊 Gespeichert – erscheint ab jetzt auf „Heute“.');
});

/* ======================= Symptom-Tagebuch ======================= */
const SYMS = [['kopf', '🤕', 'Kopfschmerz'], ['migraene', '⚡', 'Migräne'], ['ruecken', '🦴', 'Rücken'], ['gelenke', '🦵', 'Gelenke'], ['bauch', '🫄', 'Bauch & Verdauung'], ['uebel', '🤢', 'Übelkeit'],
  ['allergie', '🤧', 'Allergie'], ['muede', '😴', 'Erschöpfung'], ['schlaf', '🌙', 'Schlafprobleme'], ['stimmung', '🌧️', 'Stimmungstief'], ['sonst', '📝', 'Sonstiges']];
let symPick = null;
const symOf = k => SYMS.find(x => x[0] === k);
function symptomCard() {
  const list = (S.symp || []).slice().sort((a, b) => b.d.localeCompare(a.d)), from = iso(addDays(today(), -30)), month = list.filter(x => x.d >= from);
  const byType = Object.entries(month.reduce((o, x) => ((o[x.k] = o[x.k] || []).push(x), o), {}));
  return `<div class="card"><h2>📓 Symptom-Tagebuch</h2>
    <div class="lifegrid">${SYMS.map(([k, i, n]) => `<button class="lifebtn ${symPick === k ? 'on' : ''}" data-sym="pick" data-k="${k}"><span>${i}</span>${n}</button>`).join('')}</div>
    ${symPick ? `<form id="symform" class="form-grid" style="margin-top:10px"><label class="f">Stärke <b id="symv">5</b>/10<input type="range" name="s" min="1" max="10" value="5" oninput="document.getElementById('symv').textContent=this.value"></label>
      <label class="f">Datum<input type="date" name="d" value="${iso(today())}" max="${iso(today())}"></label>
      <label class="f" style="grid-column:1/-1">Notiz / möglicher Auslöser<input name="n" maxlength="80" placeholder="z. B. nach wenig Schlaf, nach Rotwein, Wetterwechsel"></label>
      <div class="row" style="grid-column:1/-1"><button class="btn primary">${symOf(symPick)[1]} Eintragen</button></div></form>` : ''}
    ${byType.length ? `<h3>Letzte 30 Tage</h3>${byType.map(([k, xs]) => { const avg = xs.reduce((a, x) => a + x.s, 0) / xs.length; return `<div class="symrow"><span>${symOf(k)[1]} <b>${symOf(k)[2]}</b></span><span class="small">${xs.length}× · Ø Stärke ${num(avg, 1)}</span></div>`; }).join('')}
      ${symInsights(month)}
      <details style="margin-top:8px"><summary class="small">Alle Einträge</summary>${list.slice(0, 40).map(x => `<div class="liferow"><span class="lic">${symOf(x.k)[1]}</span><span class="ltx"><b>${symOf(x.k)[2]} · ${x.s}/10</b><span class="small muted">${DAYS[wd(parse(x.d))]} ${dm(parse(x.d))}${x.n ? ' · ' + nfEsc(x.n) : ''}</span></span><button class="btn icon" data-sym="del" data-id="${x.id}" aria-label="Löschen">✕</button></div>`).join('')}</details>
      <div class="row" style="margin-top:8px"><button class="btn" data-sym="copy">📋 Übersicht für den Arzt kopieren</button></div>` : '<p class="small muted" style="margin-bottom:0">Beschwerden antippen und Stärke eintragen – Leo zeigt Muster und mögliche Zusammenhänge mit Schlaf, Alkohol und Zyklus.</p>'}</div>`;
}
// Einfache Zusammenhänge: Schlaf & Alkohol am Vortag, Zyklusphase
function symInsights(month) {
  if (month.length < 3) return '';
  const h = hS(), out = [], days = new Set(month.map(x => x.d));
  const sleepOn = d => { const prev = iso(addDays(parse(d), -1)); return (h.sleep[d] || h.sleep[prev] || {}).h; };
  const all = Object.keys(h.sleep || {}).filter(d => d >= iso(addDays(today(), -60)) && h.sleep[d].h != null);
  if (all.length >= 7) {
    const sAll = all.reduce((a, d) => a + h.sleep[d].h, 0) / all.length, sSym = [...days].map(sleepOn).filter(v => v != null);
    if (sSym.length >= 3) { const avg = sSym.reduce((a, b) => a + b, 0) / sSym.length; if (avg < sAll - 0.4) out.push(`🌙 An Beschwerde-Tagen hast du im Schnitt <b>${num(sAll - avg, 1)} Std. weniger geschlafen</b> (${num(avg, 1)} statt ${num(sAll, 1)} Std.).`); }
  }
  const alcDays = [...days].filter(d => (h.alc[iso(addDays(parse(d), -1))] || 0) + (h.alc[d] || 0) > 0).length;
  if (alcDays >= 2 && alcDays / days.size >= 0.4) out.push(`🍷 Bei ${alcDays} von ${days.size} Beschwerde-Tagen gab es am Tag davor oder am selben Tag Alkohol.`);
  if (typeof isWoman === 'function' && isWoman() && typeof cycPhaseOn === 'function') {
    const ph = [...days].map(d => cycPhaseOn(parse(d))).filter(Boolean), cnt = ph.reduce((o, p) => (o[p] = (o[p] || 0) + 1, o), {}), top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] >= 3 && top[1] / ph.length >= 0.5) out.push(`🌸 Die meisten Beschwerden lagen in der Phase <b>${top[0]}</b>.`);
  }
  return out.length ? `<div class="info small" style="margin-top:8px"><b>Mögliche Zusammenhänge</b> (keine Diagnose):<br>${out.join('<br>')}</div>` : '';
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-sym]'); if (!b) return;
  if (b.dataset.sym === 'pick') { symPick = symPick === b.dataset.k ? null : b.dataset.k; keepRender(); }
  if (b.dataset.sym === 'del') { const i = (S.symp || []).findIndex(x => x.id === b.dataset.id); const [gone] = S.symp.splice(i, 1); save(); undoToast('Eintrag entfernt.', () => { S.symp.splice(i, 0, gone); save(); keepRender(); }); keepRender(); }
  if (b.dataset.sym === 'copy') {
    const list = (S.symp || []).filter(x => x.d >= iso(addDays(today(), -90))).sort((a, b2) => a.d.localeCompare(b2.d));
    const txt = `Symptom-Tagebuch (letzte 90 Tage)\n` + list.map(x => `${x.d}  ${symOf(x.k)[2]}  Stärke ${x.s}/10${x.n ? '  – ' + x.n : ''}`).join('\n')
      + (medsList().length ? `\n\nMedikamente: ${medsList().map(m => `${m.n} ${m.dose || ''} (${m.times.join(', ')})`).join('; ')}` : '');
    try { await navigator.clipboard.writeText(txt); toast('📋 Übersicht kopiert – z. B. in eine Mail oder Notiz einfügen.'); } catch (err) { prompt('Zum Kopieren:', txt); }
  }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'symform') return; e.preventDefault();
  const fd = new FormData(e.target);
  S.symp = (S.symp || []).concat({ id: 'y' + Date.now().toString(36), d: String(fd.get('d') || iso(today())), k: symPick, s: Math.max(1, Math.min(10, +fd.get('s') || 5)), n: String(fd.get('n') || '').replace(/[<>"&]/g, '').slice(0, 80) });
  const lim = iso(addDays(today(), -730)); S.symp = S.symp.filter(x => x.d >= lim);
  symPick = null; save(); keepRender(); toast('📓 Eingetragen. Gute Besserung!');
});

/* ======================= Befunde & Arztbriefe (nur auf dem Gerät) ======================= */
function befundeCard() {
  setTimeout(renderBefunde, 0);
  return `<div class="card"><h2>📄 Befunde & Arztbriefe</h2>
    <div class="form-grid"><label class="f">Titel / Arzt<input id="befT" maxlength="50" placeholder="z. B. Blutbild Hausarzt"></label>
      <label class="btn" style="align-self:end">📷 Foto / Bild hinzufügen<input type="file" accept="image/*" capture="environment" id="befIn" hidden></label></div>
    <div id="befbox" class="befgrid"></div>
    <p class="small muted" style="margin-bottom:0">Nur auf diesem Gerät gespeichert (nicht im Haushalt geteilt) und im Backup enthalten.</p></div>`;
}
async function renderBefunde() {
  const box = document.getElementById('befbox'); if (!box) return;
  let ps = []; try { ps = (await photoAll()).filter(p => p.kind === 'befund').sort((a, b) => b.d.localeCompare(a.d)); } catch (e) { box.innerHTML = '<p class="small muted">In diesem Browser nicht möglich.</p>'; return; }
  box.innerHTML = ps.length ? ps.map(p => `<figure class="befitem"><img src="${p.img}" alt="" data-bef="view" data-id="${p.id}"><figcaption><b>${nfEsc(p.t || 'Befund')}</b><span class="small muted">${dm(parse(p.d))}${parse(p.d).getFullYear()}</span><button class="btn icon" data-bef="del" data-id="${p.id}" aria-label="Löschen">✕</button></figcaption></figure>`).join('')
    : emptyBox('Noch keine Befunde', 'Fotografiere Arztbriefe, Laborwerte oder Röntgenbefunde – so hast du sie beim nächsten Termin dabei.', '📄');
}
document.addEventListener('change', async e => {
  if (e.target.id !== 'befIn' || !e.target.files[0]) return;
  try {
    const img = await shrinkImage(e.target.files[0], 1400);
    await photoPut({ id: 'b' + Date.now().toString(36), kind: 'befund', d: iso(today()), t: String((document.getElementById('befT') || {}).value || '').replace(/[<>"&]/g, '').slice(0, 50), img });
    toast('📄 Befund gespeichert.'); renderBefunde();
  } catch (err) { toast('Das Bild konnte nicht gespeichert werden.'); }
  e.target.value = '';
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-bef]'); if (!b) return;
  if (b.dataset.bef === 'del') { if (!confirm('Befund-Foto löschen?')) return; await photoDel(b.dataset.id); renderBefunde(); }
  if (b.dataset.bef === 'view') { const m = document.getElementById('modal'); m.innerHTML = `<div class="box" role="dialog" aria-modal="true"><div class="row spread"><b>📄 Befund</b><button class="btn icon" data-act="close" aria-label="Schließen">✕</button></div><img src="${b.src}" alt="" style="width:100%;border-radius:10px;margin-top:8px"></div>`; m.classList.remove('hidden'); document.body.classList.add('noscroll'); }
});

// Zyklusphase für das Symptom-Tagebuch
function cycPhaseOn(d) { try { const i = typeof cycInfo === 'function' ? cycInfo(iso(d)) : null; return i && PHASES[i.ph] ? PHASES[i.ph].n : null; } catch (e) { return null; } }


// Schritte während des Notfalls antippen = abhaken (nur auf dem Bildschirm, wird nicht gespeichert)
document.addEventListener('click', e => { const li = e.target.closest('.nfsteps li'); if (li) li.classList.toggle('done'); });
