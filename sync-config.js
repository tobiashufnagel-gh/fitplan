'use strict';
// Firebase-Konfiguration für den Haushalts-Sync (Projekt „fitplan-64ffc“).
// Diese Werte sind keine Geheimnisse (sie stehen in jeder Firebase-Web-App öffentlich im Code) –
// geschützt werden die Daten durch die Datenbank-Regeln und den geheimen Haushalts-Code.
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDFRPt5theetC86-SdCqX7NMtw3qSYfR7c',
  authDomain: 'fitplan-64ffc.firebaseapp.com',
  databaseURL: 'https://fitplan-64ffc-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'fitplan-64ffc',
  storageBucket: 'fitplan-64ffc.firebasestorage.app',
  messagingSenderId: '28791202322',
  appId: '1:28791202322:web:9b89ccb7a16c2e1bfeeecb',
};
// App Check (optional, schützt die Datenbank vor fremden Apps): reCAPTCHA-v3-Websiteschlüssel hier eintragen.
// Anleitung: siehe VERBESSERUNGEN.md, Punkt „App Check einrichten“. Leer lassen = aus.
const FIREBASE_APPCHECK_KEY = '';
