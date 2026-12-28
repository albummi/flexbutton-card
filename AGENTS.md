# AGENTS.md – FlexButton

**Status:** Produktentscheidungen 1–34 bestätigt; Entwicklung und Tests noch ausstehend.

Vor Entwicklungsbeginn die `AGENTS.md` und den tatsächlichen aktuellen Stand des Referenz-Repositories `albummi/roompilot-card` lesen. Diese Spezifikation ersetzt den ursprünglichen MiniView-Entwurf. FlexButton ist inspiriert von `custom:button-card` (RomRider) und RoomPilot (albummi); beide in README und Code-Kopf nennen. Keine fremden Implementierungen ohne Beachtung ihrer Lizenz übernehmen. RoomPilot nicht verändern. Neue technische Detailentscheidungen dokumentieren.

## 1. Ziel und Abgrenzung

FlexButton ist eine eigenständige Lovelace-Custom-Card (`custom:flexbutton-card`, Editor `flexbutton-card-editor`) mit maximal 20 frei konfigurierbaren Buttons. Sie kann Räume, Geräte, Anlagen, Hausmodi und Sicherheit darstellen; eine Area ist optional. Sie ersetzt insbesondere das bisherige `raum_button_template` des Nutzers, ist aber nicht darauf beschränkt.

Eigenständiges öffentliches Open-Source-Repository `albummi/flexbutton-card`, eigene Versionsnummern, Releases und HACS-Installation mit `flexbutton-card.js` und eigenem `hacs.json`. Keine Laufzeitabhängigkeit von RoomPilot, button-card, browser_mod oder Honeycomb. RoomPilot bleibt ein unabhängiges, unverändertes Projekt. Geeignete RoomPilot-Funktionen unter Wahrung der Lizenz in FlexButton intern modular wiederverwenden. README und Code-Kopf nennen beide Inspirationen.

## 2. Bestätigte Produktentscheidungen

| Nr. | Auswahl | Verbindliches Ergebnis |
|---|---|---|
| 1 | C | Inneres Raster standardmäßig 10 × 10; einstellbar bis 20 × 20, globaler Standard und individuelle Überschreibung pro Button. |
| 2 | B | Feste Koordinaten und automatische Platzierung. |
| 3 | C | Überlappungen zulässig; sichtbare Belegung, Warnungen und Ebenenreihenfolge. |
| 4 | C | Main-Icon standardmäßig groß und mittig im Hintergrund, optional frei positionierbar. |
| 5 | B | Rechteckiges Koordinatenraster auch bei Kreis/Hexagon; Warnung für Elemente außerhalb der sichtbaren Form. |
| 6 | C | Äußeres Kartenraster mit frei platzierbaren Buttons und individuellen Zellspannen. |
| 7 | C | Feste Spaltenzahl und responsive automatische Anpassung auswählbar. |
| 8 | C | Gesamtkartenhintergrund wählbar, standardmäßig transparent. |
| 9 | C | Maximal 50 Zusatz-Elemente pro Button. |
| 10 | B | Jeder Elementtyp mehrfach und unabhängig konfigurierbar. |
| 11 | Alle acht | Freier Text, Button-Name, Trennlinie, Fortschrittsbalken, Kreis-Prozentanzeige, Bild/Hintergrundbild, beliebiger Sensorwert mit Einheit, Abstandshalter. |
| 12 | C | Main-Icon und Button-Hintergrund unabhängig konfigurierbar, mit eigenen Entitäten, Farben und Deckkraft. |
| 13 | C | Button-Sichtbarkeit immer, aktiv, verborgen oder über frei definierbare Bedingungen wie bei Alarmen. |
| 14 | C + Text | Alarmziel: Zusatz-Element, Main-Icon, Button oder gesamte Karte; alle Alarmdarstellungen inklusive Text wie in RoomPilot. |
| 15 | B | Maximal 10 Alarme pro Button. |
| 16 | C | Einstellbare Alarmpriorität; höchste Priorität entscheidet bei widersprüchlichen Darstellungen. |
| 17 | C | Grafischer Drag-and-drop-Editor und numerische Positionsfelder, gegenseitig synchronisiert. |
| 18 | B | Vergrößerte Live-Vorschau des bearbeiteten Buttons mit einblendbarem Raster, zusätzlich zur HA-Kartenvorschau. |
| 19 | C | Buttons duplizieren sowie einzelne Button-Konfigurationen importieren/exportieren. |
| 20 | B | Leerer Button und Vorlagen (Raum, Licht, Heizung, Sicherheit, Energie, Mediaplayer). |
| 21 | B | Bestehende RoomPilot-Konfiguration importieren und in einen FlexButton-Button umwandeln. |
| 22 | C | Helligkeits- und Farbregler als frei platzierbare Bedienelemente im Button-Raster und zusätzlich im FlexButton-Untermenü (nach RoomPilot-Vorbild). |
| 23 | Bestätigt | Lichtabhängige visuelle Helligkeit standardmäßig aktiviert; im Editor unabhängig von der Lichtfarbe abschaltbar. |
| 24 | Bestätigt | Main-Icon zeigt standardmäßig die tatsächliche Lichtfarbe; im Editor unabhängig von der Helligkeit abschaltbar. |

| 25 | B | Eigenständiges Repository, HACS-Paket und Versionierung. |
| 26 | C | Durchschnittliche Helligkeit und gemischte Lichtfarbe als Standard; alternativ einzelne gewählte Lichtentität. |
| 27 | C | Proportionale Skalierung von Icons und Texten als Standard; feste Pixelgrößen alternativ. |
| 28 | C | Ausgeblendete Buttons: Platz erhalten oder nachrücken, standardmäßig feste Positionen erhalten. |
| 29 | B | Gesamte Button-Fläche anklickbar; Zusatz-Elemente dürfen eigene Aktionen besitzen. |
| 30 | B | Zustands- und Wertebereichsregeln für individuelle Icons, Farben, Texte und Hintergründe. |
| 31 | C | Verknüpfte, wiederverwendbare Vorlagen innerhalb der Karte; Import und Export für andere Dashboards. |
| 32 | Individuell | Vollständige RoomPilot-On/Off-Funktion pro Button individuell wählbar, einschließlich Bestätigung für die Gruppen-Schaltung. Keine pauschale Bestätigungspflicht für andere Aktionen beschlossen. |
| 33 | B | Konfigurierbare Zustandsanimationen zusätzlich zu Alarmanimationen: Pulsieren, Blinken, Drehen, sanfte Übergänge. |
| 34 | B | Rasteränderungen rechnen Positionen und Größen proportional um. |

## 3. Doppeltes Raster

### 3.1 Äußeres Raster: Buttons auf der FlexButton-Karte

- 1 bis 20 Buttons, individuell positionierbar und skalierbar über Spalte, Zeile, Breite und Höhe in Rasterzellen.
- Feste oder responsive Spaltenzahl, konfigurierbare Abstände, Ausrichtung, Gesamthintergrund (transparent als Standard).
- Ausgeblendete Buttons können ihren Platz behalten oder nachrücken (einstellbar); feste Positionen bleiben standardmäßig erhalten. Auto-Positionen können freie Bereiche nutzen. Äußere Button-Kollisionen im Editor erkennen; unbeabsichtigtes Überdecken von Buttons vermeiden.
- Responsive Darstellung darf keine Buttons verlieren. Umbruchstrategie für feste Positionen bei kleinerer Spaltenzahl technisch deterministisch festlegen.
- Buttons hinzufügen, löschen, duplizieren und sortieren. Stabile interne IDs, damit Alarme und Positionsverweise beim Sortieren nicht auf andere Elemente zeigen.

### 3.2 Inneres Raster: Elemente im Button

- Vollständiges zweidimensionales Raster über die Button-Fläche; die ursprünglich vorgeschlagenen fünf festen Zonen entfallen. Obere und untere Zeile reichen über die gesamte Rasterbreite.
- Standard 10 Spalten × 10 Zeilen; beide unabhängig von 1 bis 20 einstellbar. Globaler Standard, individuell pro Button überschreibbar.
- Position je Element: X (Spalte), Y (Zeile), Breite und Höhe in Zellen, jeweils 1-basiert im Editor. Ausrichtung innerhalb der belegten Fläche und Ebenenreihenfolge einstellbar.
- Fest platzierte Elemente behalten ihre Koordinaten unabhängig von Sichtbarkeit und Zustandsänderungen. Freie Zellen müssen frei bleiben dürfen.
- Automatische Platzierung nutzt freie Zellen nach konfigurierter Reihenfolge. Fest platzierte Elemente haben Vorrang. Abstandshalter reservieren ihre Fläche dauerhaft. Bei nicht ausreichendem Platz Warnung anzeigen, nicht stillschweigend Elemente entfernen.
- Überlappung ist erlaubt, insbesondere mit dem Main-Icon im Hintergrund; sie ist aber im Editor sichtbar zu machen. Ebenen müssen definiert und sortierbar sein; beabsichtigte Überlagerungen dürfen nicht als Fehler behandelt werden.
- Beim Ändern innerer oder äußerer Rastergrößen Positionen und Zellspannen proportional umrechnen (34B). Rundung, Mindestspanne von einer Zelle und Begrenzung auf das neue Raster deterministisch behandeln. Neu entstandene Kollisionen und Konturverletzungen anzeigen; keine Elemente löschen. Responsive Laufzeit-Anpassung verändert nicht die gespeicherte Konfiguration.

### 3.3 Sichtbare Rasterbelegung (verbindliche Ergänzung)

Im Editor muss bereits vor dem Platzieren erkennbar sein, welche Zellen frei, belegt, mehrfach belegt oder außerhalb der Button-Kontur liegen. Dies gilt für das innere Raster und sinngemäß für das äußere Raster.

Vorgeschlagene Bedienungsdetails für die Implementierung:

- Frei: neutrale Rasterzelle; belegt: farbig hinterlegte Fläche mit Element-Icon/Name; ausgewählt: hervorgehobene Kontur; Überlappung: deutlich unterscheidbare Markierung; außerhalb der Form: schraffierte Fläche mit Warnung.
- Markierungen nicht ausschließlich über Farbe unterscheiden. Tooltips oder Auswahl zeigen die Namen der belegenden Elemente.
- Belegung auch für konfigurierte, aktuell ausgeblendete Elemente anzeigen, jedoch sichtbar von aktiven Elementen unterscheiden. Zwischen konfigurierter Belegung und Live-Zustand unterscheiden; fest reservierte und automatisch genutzte Positionen kenntlich machen.
- Beim Ziehen und Ändern der Größe die Zielzellen und mögliche Kollisionen sofort anzeigen. Numerische Eingaben und Grafik bleiben synchron.
- Main-Icon in der Standard-Hintergrundebene zählt nicht als blockierende Belegung; ansonsten wäre das gesamte Raster scheinbar belegt. Bei absichtlich übereinander liegenden Elementen weiterhin beide auswählbar machen.
- Raster, Hilfsmarkierungen und Editor-Handles nur im Bearbeitungsmodus anzeigen, nicht im normalen Dashboard.

## 4. Button-Aussehen

Sieben Formen: Quadrat, abgerundetes Quadrat, Hexagon, abgerundetes Hexagon, Kreis, Rechteck, abgerundetes Rechteck. Die Form ist global vorgebbar und pro Button überschreibbar. Standard aus der ursprünglichen MiniView: abgerundetes Rechteck mit Seitenverhältnis ungefähr 3:1,7. Kreis und Quadrat bleiben quadratisch; Rechtecke können individuelle Seitenverhältnisse verwenden. Eckenradius, Größe, Rahmen, Hintergrund und Abstände konfigurierbar.

Auch für Kreis und Hexagon bleibt das Koordinatenraster rechteckig. Die Editor-Vorschau markiert Zellen bzw. Elemente außerhalb der sichtbaren Kontur; keine automatische Änderung der Koordinaten. Sichtbarer Inhalt darf nicht unbeabsichtigt außerhalb des Buttons erscheinen.

Main-Icon: groß und mittig im Hintergrund als Standard, optional frei im Raster positioniert und skaliert. Icon, Farbe, Deckkraft und Helligkeit einstellbar. Hintergrund unabhängig von Main-Icon mit eigener statischer oder entitätsabhängiger Darstellung. Button-Name optional als frei positionierbares Element.

Icons und Texte skalieren standardmäßig proportional zur Button-Größe; alternativ feste Pixelgrößen. Für Zustände und numerische Wertebereiche eigene Icon-, Text-, Vordergrund- und Hintergrundfarben definieren (30B). Regelreihenfolge und Konfliktauflösung technisch deterministisch festlegen; Alarme behalten Vorrang bei Konflikten. Zustandsanimationen optional (Pulsieren, Blinken, Drehen, sanfte Übergänge); reduzierte Bewegung beachten und keine Layout-Animationen erzwingen.

### 4.1 Dynamische Lichtdarstellung (Produktentscheidungen 23–24)

- **Helligkeit des Lichts übernehmen**: standardmäßig eingeschaltet. Das Main-Icon bzw. die dafür gewählte Button-Fläche wird entsprechend der Helligkeit der zugeordneten Licht-Entität(en) heller oder dunkler. Die Funktion ist pro Button im visuellen Editor unabhängig abschaltbar; ausgeschaltet gilt die konfigurierte statische Darstellung. Nur die vorgesehene Ebene dimmen, nicht die gesamte Karte mit Texten, Zusatz-Icons, Alarmen und Bedienelementen.
- **Lichtfarbe übernehmen**: standardmäßig eingeschaltet. Das Main-Icon übernimmt die tatsächliche Lichtfarbe über die übernommene RoomPilot-Farblogik (`lightRGB`, `cssColor`, RGB/HS/Farbtemperatur). Im Editor unabhängig von der Helligkeitsfunktion abschaltbar; dann gilt die konfigurierte Icon-Farbe. Der Button-Hintergrund bleibt unabhängig konfigurierbar.
- Beide Optionen müssen in jeder Kombination funktionieren, auch mit rein dimmbaren Lichtern. Bei ausgeschaltetem Licht gedämpfte Darstellung, soweit die dynamische Helligkeit aktiv ist. Ohne geeignete Licht-Entität bzw. bei fehlenden Attributen die statische Darstellung bzw. den vorgesehenen Fallback verwenden; unbekannte/nicht verfügbare Zustände nicht als tatsächliche Lichtwerte interpretieren.
- Entitätsauswahl und Mehrfachentitäten-Auswertung nach der aktuellen RoomPilot-Logik; Durchschnitt und gemischte Lichtfarbe als Standard, alternativ eine ausgewählte Lichtentität (26C); Alarme bleiben sichtbar und behalten ihre konfigurierten Farben und Effekte. Technische Empfehlung: sanfter Übergang und konfigurierbare Mindestdeckkraft für Lesbarkeit, standardmäßig Main-Icon als Ziel der Helligkeitsdarstellung, optional Hintergrund oder beide; dies sind noch keine ausdrücklich bestätigten Detailentscheidungen.


## 5. Elemente

Alle Elementtypen der aktuellen Hauptkarte wiederverwenden: Licht, Temperatur, Luftfeuchte, CO₂, Fenster/Türen, Schlösser, Schalter, Rollos, Batterien, Offline-Geräte, Mediaplayer inkl. passender Now-Playing-Darstellung, Personen/Präsenz, Ein/Aus, freie Benutzer-Buttons und Alarme. Falls Fenster und Türen getrennt dargestellt werden, passende Filter auf die jeweiligen Geräteklassen nutzen. Bis zu 50 Zusatz-Elemente pro Button; Main-Icon ist gesondert. Derselbe Typ darf mehrfach vorkommen, etwa Innen-/Außentemperatur oder mehrere Lichtgruppen.

Für alle zutreffenden Elemente die Funktionalität des aktuellen RoomPilot übernehmen: automatische Area-Erkennung, manuelle Auswahl, Include/Exclude, Zustände, Anzahl, Werte, Durchschnitt (wo sinnvoll, nicht für binäre Zustände), Auswahl einzelner Entitäten, Textmodi, Icon-/Textdarstellung mit/ohne Hintergrund, Farben, Sichtbarkeit, Untermenüs, Aktionen. Keine Funktionsreduktion in FlexButton. Nicht an feste Grenzwerte binden; Alarme und konfigurierbare Bedingungen verwenden.

| Zusätzlicher Elementtyp | Konfiguration |
|---|---|
| Freier Text | Text, Schriftgröße, Farbe, Gewicht, Ausrichtung |
| Button-Name | Name des Buttons oder eigener Text, typografische Optionen |
| Trennlinie | Horizontal/vertikal, Stärke, Farbe |
| Fortschrittsbalken | Entität/Attribut, Min./Max., Richtung, Farben, optional Wert |
| Kreisförmige Prozentanzeige | Entität/Attribut, Min./Max., Ringstärke, Farbe, optional Wert |
| Bild/Hintergrundbild | Bildquelle, Skalierung, Position, Deckkraft, ggf. Hintergrundebene |
| Beliebiger Sensorwert | Entität/Attribut, Einheit, Nachkommastellen, Durchschnitt geeigneter numerischer Werte |
| Abstandshalter | Unsichtbare reservierte Fläche; keine Aktion erforderlich |
| Licht-Helligkeitsregler | Licht-Entität(en), frei im Raster positionierbar, zusätzlich im Untermenü |
| Licht-Farbregler | Licht-Entität(en), frei im Raster positionierbar, zusätzlich im Untermenü |

Alle visuellen Elemente frei positionierbar, skalierbar und an eine Ebene gebunden. Aktionen, Sichtbarkeit und Alarme dort anbieten, wo sinnvoll. Fehlerhafte, unbekannte oder nicht verfügbare Sensorwerte nicht als valide Nullwerte darstellen. Keine HTML-/JS-Ausführung aus Textfeldern oder importierten Konfigurationen.

## 6. Bedienung und Sichtbarkeit

- Gesamte Button-Fläche, Main-Icon und interaktive Zusatz-Elemente: Tippen, Doppeltippen, Halten. Bestehende RoomPilot-Aktionslogik verwenden: `more-info`, `navigate`, `toggle`, `perform-action`/`call-service`, `url`, `fire-dom-event`, Karten-/Elementdialog, `none`.
- Zusatz-Element ohne eigene Aktion kann die entsprechende Aktion des Main-Buttons erben. Explizites `none` ist von fehlender Aktion zu unterscheiden. Ein ausgelöstes Kinderelement darf nicht zusätzlich eine zweite Elternaktion auslösen.
- Raumvorlage: Raumdialog/Popup per Tippen, Navigation per Halten (wenn Ziel konfiguriert), Licht schalten per Doppeltippen (wenn Entität konfiguriert). Keine erfundenen Standard-Navigationsziele.
- Bestehende RoomPilot-Dialoge inkl. Listen, Steuerung, Sortierung, Timeout und Bestätigung übernehmen. Browser Mod optional; kein Honeycomb-Zwang.
- Sichtbarkeit pro Button: immer, nur aktiv, verborgen, konfigurierbare Zustands-/Attributbedingungen nach Alarmprinzip. Zusatz-Elemente behalten die RoomPilot-Sichtbarkeitsoptionen; Standard in der Raumvorlage zustandsabhängig, dauerhafte Messwerte können immer sichtbar sein. Feste Rasterpositionen bleiben stabil.

### 6.0 Individuelle On/Off-Funktion (32)

Pro Button unabhängig aktivierbar und frei im Raster positionierbar. Funktionsumfang des aktuellen RoomPilot-On/Off-Elements übernehmen: automatische Area-Auswahl oder manuelle Entitätenliste, Include/Exclude, gemeinsam schalten, Zustands-/Anzahlanzeige und Liste einzelner Entitäten mit Schaltzuständen. Optionaler Bestätigungsdialog für Gruppen-Schaltung. Beim On/Off-Element schaltet nur die dafür vorgesehene Bedienfläche; Tippen auf den zugehörigen Text öffnet die Liste entsprechend RoomPilot. Keine zusätzliche Elternaktion. Genaue Gruppen-Schaltsemantik aus dem aktuellen Referenzcode übernehmen.

### 6.1 Lichtsteuerung (Produktentscheidung 22C)

Helligkeit und Lichtfarbe sollen direkt über frei platzierbare Bedienelemente im inneren Raster sowie im FlexButton-Untermenü (nach RoomPilot-Vorbild) steuerbar sein. Die bisherigen Licht-Aktionen und Dialoge bleiben verfügbar; Honeycomb ist weiterhin keine Voraussetzung.

Technische Ausgestaltung für die Implementierung (keine weiteren ausdrücklich bestätigten Produktentscheidungen):

- Möglichst native Home-Assistant-Bedienelemente und bestehende Entitätsauswahl verwenden. Helligkeit und Farbe unabhängig als Elemente konfigurierbar machen; Positions-, Größen- und Sichtbarkeitsoptionen wie bei anderen Elementen.
- Helligkeitsregler mit aktuellem Wert und Sollwert, Farbregler passend zu den unterstützten Farbmodi der Licht-Entität. Bei reinen Dimmern keinen nicht unterstützten Farbmodus anbieten; bei unbekannten oder nicht verfügbaren Zuständen keine scheinbar gültigen Werte vortäuschen.
- Bei mehreren ausgewählten Lichtern den angezeigten Istwert und die Zielentitäten eindeutig behandeln; numerische Durchschnittswerte nur aus gültigen Werten bilden, Farbmodi auf unterstützte Zielentitäten abstimmen. Keine unbeabsichtigten Serviceaufrufe beim Rendern.
- Maus und Touch unterstützen; Reglerinteraktionen dürfen keine Tap-, Double-Tap- oder Hold-Aktion des übergeordneten Buttons auslösen. Serviceaufrufe beim Ziehen begrenzen und den finalen Sollwert zuverlässig übertragen. Externe Zustandsänderungen müssen in der Anzeige nachvollzogen werden.
- Licht-Untermenü als interne FlexButton-Komponente auslegen; RoomPilot nicht verändern. Exakte Reglerformen, Verhalten bei ausgeschaltetem Licht und Mehrfachentitäten vor Implementierung technisch festlegen und dokumentieren.

## 7. Alarme

Maximal zehn Alarme je Button, mit eigenen Triggern, Priorität und Darstellungsoptionen. RoomPilot-Alarm-Auswertung als interne FlexButton-Logik übernehmen: `below`, `above`, `outside`, `true`, `false` auf Zustand oder Attribut, dieselben Wertkonvertierungen, Text-Platzhalter und Effekte. `unknown`/`unavailable` nicht fälschlich als numerischen Grenzwert behandeln; bestehende Semantik der Hauptkarte prüfen.

Ziel je Alarm: eigenes Alarm-Icon, ein ausgewähltes Zusatz-Element, Main-Icon, gesamter Button oder gesamte FlexButton-Karte. Textdarstellung zusätzlich ausdrücklich als Auswahl, genau wie RoomPilot. Darstellungsmodi der Hauptkarte (Icon, großes Icon, ganze Fläche, Fläche + Icon, Fläche + Text, Fläche + Text + Icon, Text, Text + Icon) sinngemäß für die jeweiligen FlexButton-Ziele anbieten. Alarmtexte sind im inneren Raster frei platzierbar; bei Gesamtkartenalarm muss die Textposition für die Gesamtkartenansicht eindeutig konfigurierbar sein. Statisch oder pulsierend. Texte mit `{value}`, `{limit}`, `{name}`, `{entity.id}` und `{entity.id|attribut}` wie in der Hauptkarte.

Bei gleichzeitig aktiven Alarmen gewinnt die höchste Priorität bei widersprüchlichen Eigenschaften desselben Ziels. Nicht widersprüchliche Darstellungen dürfen parallel erscheinen. Bei gleicher Priorität ist eine deterministische Regel zu definieren (Vorschlag: konfigurierbare Reihenfolge). Für globale Alarme über verschiedene Buttons hinweg gilt dieselbe Prioritätslogik. Alarmziel und Darstellung getrennt konfigurieren, insbesondere Text nicht mit einem Ziel verwechseln. Alarmdarstellung bleibt an die Alarmlogik gebunden und ändert nicht dauerhaft die konfigurierten Positionen oder das Grunddesign.

## 8. GUI-Editor

Vollständig ohne YAML nutzbar. `ha-form`, bedingte Felder und aufklappbare Abschnitte analog RoomPilot. Standardwerte sichtbar vorausfüllen, nicht unnötig in die Konfiguration schreiben. Möglichst bestehende Selektoren und gemeinsame Editor-Helfer nutzen.

Vorgeschlagene Struktur:

1. Allgemein, Layout (äußeres Raster), globales Aussehen.
2. Buttons (bis 20), hinzufügen/löschen/duplizieren/sortieren/importieren/exportieren.
3. Pro Button: Allgemein, Main-Icon, Elemente (bis 50), Aktionen, Alarme (bis 10), Reihenfolge & Position, Aussehen.
4. Pro Element: Typ, Entitäten, Sichtbarkeit, Aktionen, Aussehen und Positionswerte. Untermenü-Konfiguration als aufklappbarer Bereich beim jeweiligen Element, nicht als separater globaler Umweg.
5. Reihenfolge & Position: numerische Felder und vergrößerte grafische Vorschau; Drag-and-drop und Größenänderung am Raster; Ebenenreihenfolge; Belegungsanzeige nach Abschnitt 3.3. Normale HA-Kartenvorschau bleibt zusätzlich erhalten.

Für das Bearbeiten mit Maus und Touch sowie als Alternative über numerische Felder auslegen. Editor-Änderungen müssen zuverlässig `config-changed` auslösen. Keine unnötigen Rebuilds beim Bearbeiten eines Felds; Fokus erhalten.

## 9. Vorlagen, Import und Export

- Leerer Button und Startvorlagen für Raum, Licht, Heizung, Sicherheit, Energie, Mediaplayer. Startvorlagen sind editierbare Startkonfigurationen. Zusätzlich wiederverwendbare, verknüpfte Vorlagen innerhalb einer Karte (31C): Änderungen an einer Vorlage wirken auf alle zugeordneten Buttons. Vorlagen einzeln importieren und exportieren, damit sie in anderen Dashboards genutzt werden können. Technische Details zu lokalen Überschreibungen, Vererbung und Ablösen einer Vorlage dokumentieren; keine stillen Datenverluste.
- Raumvorlage ersetzt das alte `raum_button_template`: großes lichtabhängiges Raum-Icon, typische Temperatur-, Fenster-/Tür-, Präsenz-, CO₂-, Luftfeuchte- und Media-Anzeigen. Als historische Vorlage: Luftfeuchte über 55 % sichtbar, über 70 % pulsierend; CO₂ ab 1000 ppm. Über Alarme/Bedingungen abbilden, keine starren Sonderregeln für alle Buttons.
- Import einer bestehenden RoomPilot-Konfiguration: kompatible Entitäts-, Anzeige-, Alarm-, Untermenü- und Aktionseinstellungen erhalten; neue Rasterkoordinaten sinnvoll vorbelegen und Unterschiede/fehlende Zuordnungen anzeigen. Originalkonfiguration nicht verändern.
- Einzelne Buttons einschließlich Rasterpositionen der Elemente, Ebenen, Aktionen und Alarmen importieren/exportieren. Beim Duplizieren stabile neue IDs und lokale Alarmverweise korrekt remappen. Eingaben validieren; ungültige Werte, Grenzen und nicht unterstützte Felder verständlich melden. Keine stille Teilmigration.

## 10. Technische Umsetzung

- Registrierung in `src/flexbutton-card.src.js` und `window.customCards`, passende `getConfigElement`, `getStubConfig`, HA-Layout-Methoden.
- Intern modulare, wiederverwendbare Logik auf Grundlage der RoomPilot-Referenz: `lightRGB`, `cssColor`, `bindGestures`, `areaIds`, Entitäten-Erkennung, `_collect`, Alarme, Dialoge, `t()` und `setLang()` bzw. deren aktuellen Entsprechungen. Keine Änderungen am RoomPilot-Repository und keine Laufzeitkopplung zwischen den Karten.
- Konfiguration als strukturierte Arrays für Buttons, Elemente und Alarme, mit stabilen IDs. Bestehende RoomPilot-Schlüssel für gemeinsame Eigenschaften übernehmen, wo kompatibel. Konkrete YAML-Schlüssel, Schema-Version und Migrationsdetails bei der Implementierung festlegen und dokumentieren; keine bloß flachen `btn1...btn20`-Kopien für verschachtelte Elemente.
- Nur relevante Entitäten beobachten (einschließlich Text, Attributen, Bildern, Alarmen und Sichtbarkeitsbedingungen). Entitäten-Discovery teilen, DOM-Änderungen differenziell durchführen, Layout nur bei Bedarf. ResizeObserver statt erzwungener Layout-Lesezugriffe. Alarmanimationen nur über `opacity`/`transform`; reduzierte Bewegung berücksichtigen. Keine 100 Rasterzellen pro Button als unnötige interaktive Editor-DOM-Knoten im normalen Dashboard.
- Alle sichtbaren Texte über `translations/{en,de,es,it}.json`, identische Schlüssel. Englisch als Fallback. Native HA-UI verwenden; Vanilla-JS/Shadow-DOM, keine neue Pflichtabhängigkeit.
- `python tools/build.py`, `node --check flexbutton-card.js`, vollständiges `python tools/test.py`, neue Szenen in `tools/harness.html`, Screenshots mit `tools/run.py`. Eigene CI einschließlich HACS-Validierung und Dokumentations-Builds einrichten. Gebaute JS-Datei einchecken; nie manuell nur die gebaute Datei ändern.

## 11. Abnahmekriterien

- FlexButton eigenständig installierbar und auswählbar; RoomPilot kann unverändert parallel installiert bleiben.
- 20 Buttons mit unabhängigen Rastergrößen, Formen und Einstellungen; 50 Zusatz-Elemente und 10 Alarme pro Button als Grenzfälle testen.
- Feste/automatische Platzierung, Zellspannen, freie Zellen, ausgeblendete Elemente, Abstandshalter und Überlappung/Ebenen korrekt; grafische und numerische Editorwerte synchron. Belegte Zellen sofort erkennbar. Kreis/Hexagon mit Konturwarnungen und ohne unbeabsichtigtes Abschneiden in gültigen Positionen.
- Responsives Verhalten, feste Spaltenzahl, kleine Touch-Displays, helle/dunkle Themes und unterschiedliche Button-Größen prüfen. Keine unbedienbaren Zielbereiche ohne sichtbare Warnung.
- Alle Elementtypen einschließlich wiederholter Typen, Entitätsquellen, Durchschnitt, Anzeigeoptionen, Dialoge und Gesten testen; keine doppelten Aktionen durch Ereignisweiterleitung.
- Dynamische Lichtdarstellung mit beiden unabhängig abschaltbaren Optionen in allen vier Kombinationen testen, einschließlich Licht aus, niedriger/hoher Helligkeit, RGB/HS/Farbtemperatur, reinem Dimmer, fehlender Licht-Entität, statischen Fallbacks und gleichzeitigem Alarm.
- Helligkeits- und Farbregler im Raster sowie im Untermenü testen: Zustandsanzeige, unterstützte Farbmodi, nicht verfügbare Entitäten, Mehrfachauswahl, Maus/Touch und keine unbeabsichtigte Elternaktion.
- Alarme mit allen Triggern, Textmodi, Zielen, Prioritäten und gleichzeitiger Aktivierung testen. Karten-Alarm über mehrere Buttons prüfen.
- Import, Export, Duplizieren, Löschen, Sortieren und Migration mit stabilen IDs testen; unbekannte oder ungültige Eingaben nachvollziehbar behandeln. Verknüpfte Vorlagen, Weitergabe von Änderungen und Vorlagenimport/-export testen.
- 25–34 zusätzlich prüfen: eigenständige Installation, Durchschnitt/Einzellicht, beide Skalierungs- und Sichtbarkeitsmodi, gesamte Button-Fläche, Zustandsregeln, On/Off-Gruppensteuerung einschließlich Bestätigung und getrennten Kindaktionen, Zustandsanimationen und proportionale Rasteränderungen.
- Vier Sprachen, Syntax, reproduzierbarer Build, komplette eigene CI sowie Performance bei vielen Entitäten prüfen. Mock-Tests und tatsächlich im Home Assistant validierte Tests getrennt ausweisen.

## 12. Technische Detailfragen und Entwicklungsfreigabe

Alle 34 Produktentscheidungen sind getroffen, FlexButton ist als Name festgelegt. Keine weiteren grundsätzlichen Produktfragen vor Entwicklungsbeginn. Die folgenden technischen Details eigenständig sinnvoll lösen, dokumentieren und testen; bei wesentlichen Abweichungen von bestätigten Entscheidungen Rücksprache halten.

- Lichtbedienung: Raster- und Untermenü-Regler sind mit 22C bestätigt. Konkrete Reglerformen (z. B. Slider oder XY-Pad), Verhalten bei ausgeschaltetem Licht und Mehrfachentitäten sind technische Detailfragen gemäß Abschnitt 6.1.
- Konkrete responsive Umbruchregeln für feste äußere Rasterpositionen, Gleichstand bei Alarmprioritäten, Verhalten bei Kollisionen im äußeren Raster und genaue Belegungsfarben sind technische Vorschläge, keine explizit bestätigten Detailentscheidungen.
- Exakte Konfigurationsschlüssel und Format des Imports/Exports erst nach Prüfung des aktuellen Codes festlegen.

Diese Datei ist eine Produktspezifikation, keine Aussage über bereits implementierte Funktionen.

## 13. Entwicklungsreihenfolge (technischer Vorschlag)

1. Eigenständiges Repo, Build, vier Übersetzungen, Konfigurationsschema und CI.
2. Äußeres und inneres Raster, Formen, Main-Icon, dynamische Lichtdarstellung.
3. RoomPilot-Elementfunktionen, On/Off, Aktionen, Dialoge, Alarme und neue Elementtypen.
4. GUI-Editor mit Belegung, Drag-and-drop, Größenänderung, numerischen Feldern und Vorschau.
5. Vorlagen, Import/Export, Zustandsregeln, Animationen, Regressionstests und Performance.
6. Fertige gebaute JS-Datei für echten Home-Assistant-Test; README, CHANGELOG, HACS-Metadaten und nachvollziehbare Testnachweise. Keine fertige Veröffentlichung behaupten, bevor die Abnahmekriterien erfüllt sind.

## 14. Bestätigter Editor und Veröffentlichungspaket

Der Nutzer hat den zuletzt vorgestellten Editor bestätigt: Haupteditor (Allgemein, Buttons, äußeres Raster, Vorlagen, Aussehen, globale Alarme, Import/Export), eigene Button-Bearbeitungsebene mit Live-Vorschau und den Bereichen Elemente, Position und Design; durchsuchbare Element-Auswahl in Kategorien; Untermenü-Konfiguration direkt im Element. Beide Raster nutzen eine gemeinsame grafische und numerische Bearbeitung, Belegungsanzeige, Drag-and-drop, Größenänderung, Ebenen, Zentrieren und Undo/Redo. Native HA-Komponenten bevorzugen; auf schmalen Editoren Vorschau oberhalb der Einstellungen. 

Verbindliches Veröffentlichungspaket analog RoomPilot: englische README mit Installation, Feature-Übersicht, YAML-Beispielen und Screenshots; vollständiges Feature-Manual (HTML/GitHub Pages), automatisch überprüfter Dokumentations-Build; reproduzierbare Screenshots aus dem Harness in hell/dunkel, Editor und Dialoge, klare Kennzeichnung als Mock; später echte HA-Screenshots; Marketing-Grafiken und Facebook-Posts DE/EN (keine unimplementierten Features bewerben); Spenden-Button im Editor, README, Manual und `.github/FUNDING.yml` mit dem bestehenden PayPal-Link `https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4`; CHANGELOG, Lizenz, HACS-Metadaten, Release-Workflow, Status und bekannte Einschränkungen. Vor Veröffentlichung vollständige Abnahme gemäß Abschnitt 11, keine ungetestete Fertigmeldung. RoomPilot nicht verändern.

## Approved extension: visual main layouts and area suggestions

- Add oval (any horizontal or vertical aspect through visual sizing); circle remains round. Main layouts: grid, honeycomb, horizontal, vertical, two columns, three columns, mosaic, free. Applying a template sets editable outer coordinates and supports undo. Honeycomb uses equal-size slots.
- Provide 20 non-overlapping default element slots per shape on the default 10x10 inner grid, inside the contour. New elements occupy free slots and can be moved/resized visually. Custom smaller grids may require enlargement. Preserve existing positions and explicit manual configurations.
- Start empty without choosing a proposal. Optional Suggest from area adds only detected device types, preserving existing elements. Follow RoomPilot header (name/power) and FLOW order; climate devices are additionally shown after temperature. No device actions during configuration.

- Approved follow-up: regular honeycomb cell is a separate shape, with fixed regular hexagonal aspect ratio. All nine shapes use the entire practical surface, including center and contour-adjacent positions. Curved shapes use six continuous bands of 2–4–4–4–4–2 slots, rectangular shapes five bands of four. The main icon is an independent background; no area is reserved for it. Twenty standard positions are suggestions, not a restriction; keep manual free placement and the 50-element limit. Existing manual coordinates remain unchanged.

## Approved editor simplification

- Split implementation into purpose-based source modules, retaining a reproducible single-file HACS bundle. Preserve YAML and public custom elements.
- Selecting a main layout template previews it without emitting a config change. Apply commits, Cancel discards, and the selected applied template survives render/reopen. One layout selector only. Clearly distinguish default shape from per-button override; honeycomb-compatible shape selection only while in honeycomb mode.
- One main area selector; an element can explicitly choose a different area as an automatic source, otherwise inherits. Consolidate single/multiple entity inputs using existing runtime precedence; retain distinct main icon/background/action semantics. One main-icon position control next to preview. Replace up/down list buttons with touch/pointer reorder handle, keyboard alternative, element delete X and inline expandable settings. Ordering affects auto placement, not fixed geometry.

## Approved shape, size and performance follow-up

- Layout and shape are independent in rectangular layouts. Standard form in the transactional layout editor, individual form under button Design. Honeycomb shape has its own global and local setting, so changing the honeycomb default is visible even with old rectangular shape values. No resetting explicit local overrides without an explicit action.
- Default rectangular button span and individual override/reset; direct visual resize writes a custom span. Preserve legacy nonstandard sizes; reject layouts exceeding 20 rows. Honeycomb remains a regular cell lattice; individual and default sizes scale 50–100% within the allocated cell without overlap, and column count determines maximum size.
- Measure actual baseline and optimize state updates by button dependencies, including automatic discovery, alarms and viewport/registry invalidation. Do not weaken existing tests or claim real-device measurements from mock browser runs.

## Compact sizing and performance follow-up

- Main size fields accept positive px or %, blank automatic. Percentages use card width for both dimensions to avoid circular height calculation. Main-button sizes are inherited unless overridden; compact packing removes reserved empty cells, supports variable regular honeycomb sizes with non-overlapping side clearance, and retains drag resizing/reorder. Existing fixed grid YAML stays unchanged until the compact layout is explicitly activated; free placement remains supported. Remove main-button centering actions; keep element positioning. Keep only the relevant controls visible; legacy grid controls are collapsed.
- Optimize element-level state updates, preserve unaffected DOM, avoid unnecessary reflow, measure exact-head before/after and compare with upstream custom button-card without weakening tests. Mock measurements are not proof of perceived real-device speed.

- Follow-up: fixed 2/3-column, horizontal and vertical presets take priority over requested physical size; scale oversized rows to fit rather than silently wrapping. Compact Raster and Honeycomb each expose independent buttons-per-row (Auto or 1–20). Honeycomb always retains alternating column offsets and collision-safe side clearance. Keep staged Apply/Cancel and legacy configuration compatibility.

- Approved follow-up: compact honeycomb and free placement support actual drag coordinates, fractional offsets and intentional overlap, with reset to automatic. Add Honeycomb Big Center with a selectable large central button and progressively smaller surrounding rings. Mosaic must retain larger tiles even with explicit standard size. Default gap 2px, preserve explicit gap. Keep relevant Appearance settings; remove separate inner Position tab and put inner grid controls beneath visual preview. Preserve old YAML and staged Apply/Cancel.

- Approved follow-up: Appearance is a collapsible section directly below Elements; remove the remaining inner tabs. Honeycomb Big Center must use true hexagon contact with configured gap rather than circular ring spacing. Restore visible vacant standard honeycomb slots and snapping; free placement supports optional pixel grid, neighbor edge/center alignment and visible guide lines, disable snapping for deliberate overlap. Reset individual positions independently of sizes, retain all-reset and size inheritance. Test both browsers without weakening obsolete navigation assertions; verify exact geometry.

- Screenshot follow-up: provide a single reset to standard for all main-button outer size and position overrides, leaving global defaults, column count, gap and all device/element settings unchanged. Uniform regular honeycomb must have equal sizes and exact stagger; never show a free ghost on an occupied/overlapping hexagon. Preserve explicit mixed sizes when not reset. Only Preview open on entering a button; other sections collapsed, user opening retained during edits. Add core and browser tests and do not weaken behavior checks.

- Owner follow-up: use one visual preview for alarms and standard elements; independent editor-only visibility switches, drag/resize local alarm messages, top alarm layer by default adjustable independently from alarm priority. Provide live/all/selected editing for overlapping conditional buttons; do not modify actual conditions or send actions. Support fixed half honeycomb boundary slots for ordinary button content and alarms. Expose only Raster, Honeycomb, Honeycomb Big Center, Mosaic, Free; preserve legacy column preset YAML and migrate on explicit edit. Verify touch, both browsers and runtime safety before review.

- Lydia person card must be possible with existing entities only. Support conditional image URLs and opacity, declarative entity/attribute and elapsed-time text, timestamp age conditions, dynamic entity icon. No arbitrary JS or extra HA template sensor. Preserve dependency-aware updates and clean up timers. Test YAML and GUI; no release or merge without owner approval.

- Owner follow-up: Standard reset (all or selected) clears individual outer shapes, sizes, coordinates, radius and scaling, including template overrides, but never changes entities, content, conditions, alarms, actions or half-slot identity. Equal-size regular honeycomb must maintain the configured perpendicular side spacing, including uniform legacy scale and half-cell edges. Rounded corners naturally have larger local clearance. Keep staged Apply/Cancel and distinct position-only controls.

- Standard reset must clear all outer placement/shape/size/radius/border/scale overrides including YAML and template backup, preserving inner content. Offer upper and lower half slots from actual occupied geometry and explicit full/half conversion for selected cells. Do not silently convert full content to half cells.

- Standard is an authoritative complete outer-layout reset, whether values originated in YAML, UI or a linked template. Provide the same action within each button and all-button reset in layout preview. Preserve content, inner grid, entity rules, actions, alarms and intentional half-cell identity. Shape-only inheritance must be clearly labeled separately. Test serialized YAML and template backup restoration, legacy preview/runtime agreement, and direct selected reset.

- Snapped equal-sized regular honeycomb positions must use logical cell coordinates and remain aligned across editor/dashboard viewport changes. Reset clears both logical and free offsets. Preserve explicit free positioning and test all rows of a 12-button five-column arrangement at multiple widths.
