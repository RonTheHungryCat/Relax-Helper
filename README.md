# Relax-Helper (PWA)

Eine ruhige, augenschonende **Offline-First Web-App (PWA)** auf Deutsch für Entspannung, besseren Schlaf, strukturierte Routinen und eine feste Abend-Reflexion.

- **100 % lokal & offline:** Alle Einträge liegen ausschließlich in `localStorage`. Kein Backend, kein Login, keine Tracker.
- **Bewusst kein To-Do-Tool:** Aufgaben, Prioritäten und Wochenplanung bleiben separat (z. B. Google-Notizen & Whiteboard am Sonntag).
- **Ohne Build-Schritt:** Schlanke ES-Module, reines HTML/CSS/JS, sofort startbar und extrem schnell.

## Enthalten

- **Heute / Ablauf-Übersicht:** Zeigt ruhig, welche Routine gerade ansteht (Morgen, Pause, Abend-Schlafhygiene, Abend-Reflexion, optional Sonntags-Impuls) + Schnellzugriffe.
- **Abend-Reflexion:** Immer dieselben 4 festen Fragen, nach Datum gespeichert (heute bearbeitbar) + schlichtes Archiv.
- **Geführte Atemübungen:** 4-7-8 (Einschlafen), Box-Breathing 4-4-4-4 (Ruhe/Fokus) und Kohärenz 5-5 (Ausgleich) mit ruhiger Kreis-Animation & wählbarer Rundenzahl.
- **Meditation:** Timer (3 / 5 / 10 / 15 Min) mit per Web Audio API synthetisiertem Gong (stumm schaltbar) und optionalen kurzen Text-Anleitungen.
- **Schlafhygiene-Checklisten:** Vorgefüllt für Morgen & Abend, täglicher automatischer Reset, in den Einstellungen vollständig anpassbar.
- **Gedanken-Parkplatz:** Minimalistisches Ablagefeld ohne Prioritäten/Fristen – einzeln loslassen oder gesammelt leeren.
- **Zeitplan & Kalender-Export (`.ics`):** Konfigurierbare Zeiten + wiederkehrende `VEVENT`/`VALARM`-Erinnerungen für iOS-, Android- und Desktop-Kalender.
- **JSON-Backup:** Export & Import aller lokalen Daten in den Einstellungen.

## Lokal starten

Da die App als reine statische PWA ohne `node_modules` gebaut ist, reicht ein beliebiger lokaler Webserver im Projektordner:

```powershell
# Mit Python (falls installiert):
python -m http.server 8080
```

Alternativ mit der VS-Code-Erweiterung **Live Server** (`index.html` öffnen → *Go Live*).

> Hinweis: Service Worker und PWA-Installation funktionieren über `http://localhost` oder `https://` (z. B. GitHub Pages, Netlify, Cloudflare Pages).

## Auf dem Smartphone als PWA installieren

- **iOS (Safari):** Seite öffnen → **Teilen** → **Zum Home-Bildschirm** → **Hinzufügen**.
- **Android (Chrome):** Seite öffnen → Menü (**⋮**) → **App installieren** bzw. **Zum Startbildschirm hinzufügen**.
