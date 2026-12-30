# AGENTS.md – FlexButton

**Stand:** 29.12.2026 — konsolidierte Produktspezifikation und Entwicklungsstand; geprüfter PR #30 Head `46c76b61f7d50698dc7aaf9ebaac8cc2c9e98551`. Die ursprünglichen 34 Entscheidungen bleiben erhalten; jüngste ausdrückliche Nutzerentscheidungen haben Vorrang. Aktuelle Abnahme und Fehler siehe abschließenden Statusabschnitt.

**Priorität:** Die jeweils jüngste ausdrückliche Nutzerentscheidung hat Vorrang. Die 34 ursprünglichen Entscheidungen bleiben nachvollziehbar; die nachfolgenden, konsolidierten Abschnitte präzisieren oder ersetzen ältere Bedienkonzepte. Keine widersprüchlichen Altanforderungen erneut implementieren. Insbesondere gelten die am 29.12. freigegebenen modernen Layouts (siehe spätere Abschnitte), kompakte Größen, ein gemeinsamer visueller Editor und der vollständige Standard-Reset gemäß Abschnitt 3. Historische Layoutanzahlen und PR-Stände sind keine aktuellen Sollvorgaben.

Vor Entwicklungsbeginn die `AGENTS.md` und den tatsächlichen aktuellen Stand des Referenz-Repositories `albummi/roompilot-card` lesen. Diese Spezifikation ersetzt den ursprünglichen MiniView-Entwurf. FlexButton ist inspiriert von `custom:button-card` (RomRider) und RoomPilot (albummi); beide in README und Code-Kopf nennen. Keine fremden Implementierungen ohne Beachtung ihrer Lizenz übernehmen. RoomPilot nicht verändern. Neue technische Detailentscheidungen dokumentieren.

## 1. Ziel und Abgrenzung

FlexButton ist eine eigenständige Lovelace-Custom-Card (`custom:flexbutton-card`, Editor `flexbutton-card-editor`) mit frei konfigurierbaren Hauptbuttons ohne feste Anzahlgrenze. Sie kann Räume, Geräte, Anlagen, Hausmodi und Sicherheit darstellen; eine Area ist optional. Sie ersetzt insbesondere das bisherige `raum_button_template` des Nutzers, ist aber nicht darauf beschränkt.

Eigenständiges öffentliches Open-Source-Repository `albummi/flexbutton-card`, eigene Versionsnummern, Releases und HACS-Installation mit `flexbutton-card.js` und eigenem `hacs.json`. Keine Laufzeitabhängigkeit von RoomPilot, button-card, browser_mod oder Honeycomb. RoomPilot bleibt ein unabhängiges, unverändertes Projekt. Geeignete RoomPilot-Funktionen unter Wahrung der Lizenz in FlexButton intern modular wiederverwenden. README und Code-Kopf nennen beide Inspirationen.

## 2. Bestätigte Produktentscheidungen

| Nr. | Auswahl | Verbindliches Ergebnis |
|---|---|---|
| 1 | C | Inneres Raster standardmäßig 10 × 10; einstellbar bis 20 × 20, globaler Standard und individuelle Überschreibung pro Button. |
| 2 | B | Feste Koordinaten und automatische Platzierung. |
| 3 | C | Überlappungen zulässig; sichtbare Belegung, Warnungen und Ebenenreihenfolge. |
| 4 | C | Main-Icon standardmäßig groß und mittig im Hintergrund, optional frei positionierbar. |
| 5 | B | Rechteckiges Koordinatenraster auch bei Kreis/Hexagon; Warnung für Elemente außerhalb der sichtbaren Form. |
| 6 | C | Äußeres Kartenraster mit frei platzierbaren Buttons und individuellen Zellspannen; erweitert um kompaktes Layout und frei positionierbare Hauptbuttons gemäß 3.1. |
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
| 17 | C | Grafischer Drag-and-drop-Editor und numerische Positionsfelder, gegenseitig synchronisiert; Position und Größe ausschließlich an der gemeinsamen Vorschau. |
| 18 | B | Vergrößerte Live-Vorschau des bearbeiteten Buttons mit einblendbarem Raster, zusätzlich zur HA-Kartenvorschau. |
| 19 | C | Buttons duplizieren sowie einzelne Button-Konfigurationen importieren/exportieren. |
| 20 | B | Leerer Button und Vorlagen (Raum, Licht, Heizung, Sicherheit, Energie, Mediaplayer); zusätzlich optionaler Vorschlag aus einem Bereich. |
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

### 3.1 Äußeres Layout: Hauptbuttons

- Mindestens ein Hauptbutton, keine feste Obergrenze. Eine Hauptbutton-Fläche enthält Main-Icon und alle ihre Elemente; Zusatz-Elemente dürfen nicht als eigene Hauptbuttons untereinander erscheinen.
- **Eine einzige Layout-Auswahl:** Raster, Wabe (Honeycomb), Wabe mit großer Mitte (Honeycomb Big Center), Mosaik, freie Platzierung. Die früheren Vorlagen 2 Spalten, 3 Spalten, nebeneinander und untereinander bleiben in bestehendem YAML lesbar. In der GUI werden sie durch Raster mit „Buttons nebeneinander“ ersetzt (2, 3, Anzahl der Buttons bzw. 1). Keine zweite Auswahl „Kartenlayout“ neben „Layout-Vorlage“.
- Raster und normale Wabe haben unabhängig gespeicherte Spalten-/Reihenanzahlen: automatisch oder eine frei wählbare positive Anzahl Buttons nebeneinander. Eine feste Anzahl bleibt verbindlich, auch bei schmaler Karte oder zu großen Buttons. Bei Platzmangel proportional skalieren statt unbemerkt umbrechen; einheitlicher Maßstab für die Reihen. Responsive automatische Einstellung ist alternativ, kein Überschreiben des expliziten Wunsches.
- **Größe und Layout sind unabhängig:** Standardbreite und Standardhöhe als positive Werte in px, %, oder leer = automatisch. Prozentwerte beziehen sich bei beiden Dimensionen auf die Kartenbreite; individuelle Größen sind vererbbar/überschreibbar. Keine zusätzliche Ausrichtungsleiste für Hauptbuttons. Legacy-Rasterkoordinaten und Zellspannen bleiben lesbar und werden erst bei einer ausdrücklichen Bearbeitung migriert; alte Rasteroptionen nur bei Bedarf bzw. eingeklappt anzeigen.
- Kompakte Packung: nach einer Größenänderung keine künstlich reservierten großen Leerflächen; gleicher definierter Abstand zwischen benachbarten Buttons. Standardabstand 2 px; explizite alte oder neue Werte erhalten. Kartenhintergrund standardmäßig transparent.
- Mosaik muss auch bei expliziter Standardgröße unterschiedliche große Kacheln behalten. Freie Platzierung erlaubt Zwischenpositionen, halbe Höhen und beabsichtigte leichte Überlappungen; keine Beschränkung auf ganzzahlige Außenrasterpositionen im freien Modus.
- Hauptbuttons grafisch ziehen, Größe am Griff ändern, leere und belegte Positionen kenntlich machen. Optionale Fangfunktion mit sichtbaren magnetischen Kanten-/Mittelachsen und Raster; bei deaktivierter Fangfunktion frei verschieben. Wabenplätze einrasten lassen, belegte Zielplätze nur bei kollisionsfreiem Tausch verwenden. Tastaturalternative. Position allein zurücksetzen darf individuelle Größe/Form nicht verändern.
- Ausgeblendete Buttons behalten standardmäßig ihren Platz; Nachrücken optional. Feste Positionen, Bedingungen und explizite freie Zellen bleiben respektiert. Responsive Darstellung verliert keine Buttons und ändert kein gespeichertes YAML.
- Buttons hinzufügen, löschen, duplizieren, importieren/exportieren und über Ziehgriff sortieren; stabile IDs und Alarmreferenzen. Reihenfolge wirkt auf automatische Platzierung, nicht auf feste Koordinaten.

### 3.1.1 Wabe, Big Center und halbe Waben

- Regelmäßige flach liegende Sechsecke mit echtem Versatz, keine rechteckige Rasteranordnung. Bei gleich großen Waben exakte einheitliche Geometrie und senkrechter Abstand zwischen benachbarten Kanten, auch diagonal, in allen Reihen, in Vorschau und Dashboard und bei verschiedenen Bildschirmbreiten. Abgerundete Ecken erzeugen naturgemäß lokal größere Öffnungen; das ist kein ungleichmäßiger Seitenabstand.
- Gleich große Standardwaben müssen sich dicht und ohne künstliche Zwischenräume packen. Individuell abweichende Größen/Formen nur als bewusste Überschreibung; für unterschiedlich große Waben tatsächliche Kontur-Kollisionsprüfung. Bei gleicher Standardgröße einheitliche Skalierung und entsprechend neu berechneter Versatz/Pitch, auch bei Legacy-YAML.
- Honeycomb Big Center: auswählbare große Mittelwabe, kleinere äußere Waben in Ringen (zunächst sechs, dann zwölf); Abstände an tatsächlichen Sechseckkanten berechnen, nicht mit großzügigem Kreisradius. Freie Positionen weiterhin möglich.
- Magnetisch eingerastete regelmäßige Waben speichern logische Gitterplätze (`honeycomb_snap_slot`), nicht von der Vorschaufensterbreite abhängige Bruchkoordinaten. Frei verschobene Positionen bleiben möglich (`honeycomb_free_position` usw.). Keine Geisterwaben über bereits belegten oder kollidierenden Waben anzeigen. Editor und Runtime nutzen dieselbe Geometrie.
- Halbe Waben **oben und unten** als echte Randzellen, sofern in einem regelmäßigen Wabenlayout Platz ist. Aus tatsächlicher Belegung ableiten, auch bei unvollständiger letzter Reihe. Nutzer kann volle oder halbe Wabe ausdrücklich auswählen/wechseln, ohne Inhalte zu verlieren. Keine ungefragte Umwandlung. Halbe Waben sind normale Hauptbuttons ohne gesonderte Anzahlgrenze, verwenden die normale Element-/Alarm-/Aktionslogik und haben denselben Kantenabstand. Bei nicht unterstützter Geometrie keine Überlappung erzwingen; gespeicherte Auswahl erhalten und Situation verständlich anzeigen.

### 3.1.2 Verbindlicher Standard-Reset — jüngste Entscheidung (28.12.2026)

- **„Standard verwenden“ muss tatsächlich alle Hauptbuttons auf die globalen Layoutstandards bringen**, auch wenn individuelle Werte ursprünglich aus YAML, einem einzelnen Button oder einer verknüpften Vorlage stammen. Die im einzelnen Button erreichbare Aktion „Standard verwenden“ hat gemäß jüngstem Auftrag dieselbe kartweite Wirkung wie der globale Standard-Reset. Davon getrennt darf der Layouteditor einen ausdrücklich als „ausgewählten Button zurücksetzen“ bezeichneten Einzelreset anbieten.
- Vollständiger Reset entfernt sämtliche individuellen äußeren Layout-/Form-/Größenwerte: klassische Rasterkoordinaten und Spannen, Size-Mode/Width/Height/Wabengröße, freie Koordinaten, Wabenpositionen und Snap-Slots, individuelle Form, Radius, Rahmen und Skalierung sowie individuelle Voll-/Halbwaben-Zuordnung. Er muss auch vererbte Vorlagenwerte maskieren bzw. deren alte Layoutwerte im Template-Backup bereinigen, damit diese nicht später wieder auftauchen. Nicht aus alten lokalen YAML-Spannen vermeintliche globale Standardgrößen ableiten.
- **Erhalten:** globale Karteneinstellungen (Layout, Standardgröße, Standardform, Spalten, Abstand, etc.), IDs, Reihenfolge, Entitäten, Name, Icon-/Hintergrundinhalt, inneres Raster und seine Elemente, Bild-/Zustandsregeln, Bedingungen, Alarme, Aktionen. In einer normalen Wabe müssen danach alle Hauptbuttons wieder gleich groß, regelmäßig angeordnet und gleich weit voneinander entfernt sein.
- Frühere Aussagen, wonach ein Vollreset individuelle Halbzellen oder Snap-Positionen beibehält, sind ersetzt. Eine Form-only-Vererbung oder ein Positions-only-Reset ist nicht „Standard verwenden“; deutlich anders beschriften. Globaler Reset im Layouteditor bleibt Teil des Vorschau-/Anwenden-Vorgangs. Die direkt im Hauptbutton aufrufbare Aktion löst den dokumentierten vollständigen Reset aus.
- Regression: unterschiedliche lokale Größe/Form/Position/Abstände, verknüpfte Vorlage und Backup, halbe Waben und manuell gesnappte Plätze; nach Reset gleichmäßige Geometrie, korrekte serialisierte YAML, unveränderte Inhalte. Mindestens 12 Waben / fünf Spalten, mehrere schmale/breite Viewports, Chromium und WebKit, zusätzlich echte HA-/iPhone-Kontrolle.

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

Neun Formen: Quadrat, abgerundetes Quadrat, Rechteck, abgerundetes Rechteck, Hexagon, abgerundetes Hexagon, Wabe (regelmäßiges Sechseck, feste Proportion), Kreis und Oval. Das Oval lässt sich über Breite/Höhe visuell beliebig horizontal oder vertikal strecken; kein separater Hochoval-Typ. Kreis und Quadrat behalten ihre Proportionen. Globale Standardform und ausdrücklich bezeichnete lokale Formüberschreibung; normales Layout und Form unabhängig. Im Wabenlayout nur passende Sechseckformen anbieten, eigene Waben-Standardform hat Vorrang vor alter globaler Rasterform; explizite kompatible Button-Form hat Vorrang vor dem Wabenstandard. Gespeicherte andere Formen beim Wechsel nicht verlieren. Radius nur anzeigen, wo er wirkt. Alte MiniView-Proportionen sind für bestehende YAML relevant, kein Zwang für neue kompakte Buttons. Host, Kartenfläche und abgeschnittene Ecken standardmäßig vollständig transparent (kein rechteckiger grauer Hintergrund oder Schatten); ausdrücklich konfigurierter Kartenhintergrund bleibt möglich. Externe HA-Dialog-/Dashboard-Wrapper getrennt prüfen.

Auch für Kreis und Hexagon bleibt das Koordinatenraster rechteckig. Die Editor-Vorschau markiert Zellen bzw. Elemente außerhalb der sichtbaren Kontur; keine automatische Änderung der Koordinaten. Sichtbarer Inhalt darf nicht unbeabsichtigt außerhalb des Buttons erscheinen.

Main-Icon: groß und mittig im Hintergrund als Standard, optional frei im Raster positioniert und skaliert. Icon, Farbe, Deckkraft und Helligkeit einstellbar. Hintergrund unabhängig von Main-Icon mit eigener statischer oder entitätsabhängiger Darstellung. Button-Name optional als frei positionierbares Element.

Icons und Texte skalieren standardmäßig proportional zur Button-Größe; alternativ feste Pixelgrößen. Für Zustände und numerische Wertebereiche eigene Icon-, Text-, Vordergrund- und Hintergrundfarben definieren (30B). Regelreihenfolge und Konfliktauflösung technisch deterministisch festlegen; Alarme behalten Vorrang bei Konflikten. Zustandsanimationen optional (Pulsieren, Blinken, Drehen, sanfte Übergänge); reduzierte Bewegung beachten und keine Layout-Animationen erzwingen.

### 4.1 Dynamische Lichtdarstellung (Produktentscheidungen 23–24)

- **Helligkeit des Lichts übernehmen**: standardmäßig eingeschaltet. Das Main-Icon bzw. die dafür gewählte Button-Fläche wird entsprechend der Helligkeit der zugeordneten Licht-Entität(en) heller oder dunkler. Die Funktion ist pro Button im visuellen Editor unabhängig abschaltbar; ausgeschaltet gilt die konfigurierte statische Darstellung. Nur die vorgesehene Ebene dimmen, nicht die gesamte Karte mit Texten, Zusatz-Icons, Alarmen und Bedienelementen.
- **Lichtfarbe übernehmen**: standardmäßig eingeschaltet. Das Main-Icon übernimmt die tatsächliche Lichtfarbe über die übernommene RoomPilot-Farblogik (`lightRGB`, `cssColor`, RGB/HS/Farbtemperatur). Im Editor unabhängig von der Helligkeitsfunktion abschaltbar; dann gilt die konfigurierte Icon-Farbe. Der Button-Hintergrund bleibt unabhängig konfigurierbar.
- Beide Optionen müssen in jeder Kombination funktionieren, auch mit rein dimmbaren Lichtern. Bei ausgeschaltetem Licht gedämpfte Darstellung, soweit die dynamische Helligkeit aktiv ist. Ohne geeignete Licht-Entität bzw. bei fehlenden Attributen die statische Darstellung bzw. den vorgesehenen Fallback verwenden; unbekannte/nicht verfügbare Zustände nicht als tatsächliche Lichtwerte interpretieren.
- Entitätsauswahl und Mehrfachentitäten-Auswertung nach der aktuellen RoomPilot-Logik; Durchschnitt und gemischte Lichtfarbe als Standard, alternativ eine ausgewählte Lichtentität (26C); Alarme bleiben sichtbar und behalten ihre konfigurierten Farben und Effekte. Technische Empfehlung: sanfter Übergang und konfigurierbare Mindestdeckkraft für Lesbarkeit, standardmäßig Main-Icon als Ziel der Helligkeitsdarstellung, optional Hintergrund oder beide; dies sind noch keine ausdrücklich bestätigten Detailentscheidungen.


### 4.2 Standardplätze für Elemente — alle neun Formen

- 20 sinnvolle, kollisionsfreie Startplätze bei 10 × 10, über die gesamte nutzbare Fläche einschließlich Mitte und konturangepasster Ränder. Rechteckige Formen fünf Reihen mit vier Plätzen; gekrümmte/hexagonale Formen sechs Reihen 2–4–4–4–4–2. Keine künstliche freie Mittelzone für Main-Icon. Unterschiedliche Slotbreiten je nach Kontur sind zulässig; keine abgeschnittenen Elemente oder Leerstreifen innerhalb der nutzbaren Reihen.
- Standardplätze in der Vorschau einblendbar. Beim Hinzufügen zunächst nächster freier Standardplatz, dann verbleibende passende freie Zellen; bei Platzmangel verständliche Warnung und kein unsichtbares Element. Auf kleineren benutzerdefinierten Rastern gegebenenfalls weniger als 20 konfliktfreie Plätze; Nutzer kann Raster vergrößern. Die 20 Plätze sind Vorschläge, **keine Beschränkung**: freie Zwischenräume nutzen, verschieben, skalieren, überlagern und bis zu 50 Zusatz-Elemente anlegen. Bestehende manuelle Positionen niemals durch neue Startplatzlogik überschreiben.

## 5. Elemente

Alle Elementtypen der aktuellen Hauptkarte wiederverwenden: Licht, Temperatur, Luftfeuchte, CO₂, Fenster/Türen, Schlösser, Schalter, Rollos, Batterien, Offline-Geräte, Mediaplayer inkl. passender Now-Playing-Darstellung, Personen/Präsenz, Klima/Heizung, Saugroboter, Ein/Aus, freie Benutzer-Buttons und Alarme. Falls Fenster und Türen getrennt dargestellt werden, passende Filter auf die jeweiligen Geräteklassen nutzen. Bis zu 50 Zusatz-Elemente pro Button; Main-Icon ist gesondert. Derselbe Typ darf mehrfach vorkommen, etwa Innen-/Außentemperatur oder mehrere Lichtgruppen.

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

### 5.1 Migration vorhandener Personen-/button-card-Layouts

Bestehende YAML wie Martins Lydia-Karte muss ohne zusätzlichen Template-Sensor und ohne frei ausführbaren JavaScript-Template-Code abbildbar sein. Native deklarative Regeln für Bildquelle, Deckkraft, Icon und Text je Entitätszustand/Attribut (z. B. person.home/away, iPhone-Fokus, Aktivität). Entitäts-Icon optional direkt übernehmen; Text-/Attribut-Platzhalter und Zeit seit Zeitstempel in Minuten/Stunden, numerische Gradienten und Zeitstempel-Altersbedingungen. Abhängigkeiten für alle referenzierten Entitäten berücksichtigen; Zeit-Updates nur für Karten mit Zeitfeldern, Timer aufräumen. Mindest-Viewportbreite, Seitenverhältnis und sichere Custom-Event-Daten als deklarative Optionen, wo für bestehende Migrationen benötigt. Kein neuer Pflichtsensor, keine JS-Ausführung aus importierter Konfiguration. Vollständige YAML-Beispiele und entsprechende Editorfelder; bestehende Entitäten und Aktionen erhalten. Fehlende unterstützte Abbildung als Lücke melden statt zusätzliche Sensoren zu verlangen.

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

### 7.1 Gemeinsame visuelle Alarmbearbeitung

Lokale Alarm-Icons und Alarmtexte direkt in derselben Live-Vorschau wie normale Elemente per Ziehen/Größenänderung positionieren, auch wenn ihre Bedingung momentan nicht aktiv ist. Separate Editor-Schalter für normale Elemente, Alarme, versteckte Elemente, Raster und ausgewähltes Element; sie ändern weder die echten Bedingungen noch die YAML-Sichtbarkeit. Alarm standardmäßig oberste Ebene (z=101), Ebene individuell änderbar und getrennt von der Konfliktpriorität. Text auf seinen zugewiesenen Bereich begrenzen. Globale Kartenalarme weiterhin korrekt mit äußeren Koordinaten und responsiver Umrechnung; vollständige visuelle Kartenalarm-Bearbeitung ist separat zu prüfen und nicht als bereits vollständig abgenommen ausgeben. Bei überlappenden bedingten Hauptbuttons im äußeren Editor alle, aktuell sichtbare oder ausgewählte Buttons anzeigen; Auswahl ohne Veränderung ihrer Bedingungen. Automatische Erkennung sich gegenseitig ausschließender Bedingungen ist keine nachgewiesene Funktion.

## 8. GUI-Editor

Vollständig ohne YAML nutzbar. `ha-form`, bedingte Felder und aufklappbare Abschnitte analog RoomPilot. Standardwerte sichtbar vorausfüllen, nicht unnötig in die Konfiguration schreiben. Möglichst bestehende Selektoren und gemeinsame Editor-Helfer nutzen.

Verbindliche aktuelle Struktur (ersetzt frühere Tabs und doppelte Positionierungs-Menüs):

1. **Kartenebene:** Hauptbutton-Liste, Layout mit genau einer Vorlagenauswahl und **einer** interaktiven Gesamtvorschau (Layout und Hauptbutton-Positionierung zusammen), globale Karteneinstellungen, Vorlagen/Import/Export, globale Alarme. Vorlagen-/Größen-/Form-/Abstandsänderungen live im temporären Entwurf anzeigen; erst „Anwenden“ schreibt Konfiguration, „Abbrechen“ verwirft. Kein `config-changed` allein durch Auswahl/Vorschau. Gewählte Vorlage (z. B. Mosaik) bleibt über Neu-Rendern und Wiederöffnen gespeichert; alte YAML erkennen, ohne sie beim Öffnen stillschweigend umzuschreiben. Undo/Redo.
2. **Hauptbutton-Ebene:** eigene Bearbeitung, klare Rücknavigation. Nur Live-Vorschau beim Eintritt aufgeklappt. Alle übrigen Bereiche standardmäßig zu, Nutzerzustand bei Feldänderung beibehalten; Auswahl eines Elements darf dessen Liste öffnen. Keine separaten Tabs „Elemente“, „Position“ und „Aussehen“ mehr. Name, Bereich, Entität und Hauptaktionen in Allgemein; Elemente, danach aufklappbares Aussehen, Alarme und relevante Vorlagenoptionen. Standard-Reset gemäß 3.1.2. Große lesbare Vorschau oberhalb der Einstellungen.
3. **Vorschau:** echtes Button-Raster über der Darstellung; mit Finger/Maus direkt verschieben und skalieren. X/Y/Breite/Höhe als Alternative direkt bei Auswahl an der Vorschau; Rastergröße, Auto/Fest, Ebene, Zentrierung von Zusatz-Elementen und Main-Icon-Position ausschließlich dort. Keine Ausrichtungsbuttons für Hauptbuttons. Belegte, freie, überlappende, ausgeblendete und außerhalb der Kontur liegende Zellen kennzeichnen. Standardplätze einblendbar. Main-Icon bleibt nicht blockierende Hintergrundebene. Beim Ziehen eines Auto-Elements erst durch ausdrückliche Änderung auf feste Koordinaten wechseln.
4. **Elementliste:** Ziehgriff zur Reihenfolge, X zum Löschen, Pfeil zum Auf-/Zuklappen der individuellen Einstellungen direkt in der Listenzeile; keine nutzlosen Hoch/Runter-Buttons. Gleiche Typen unterscheidbar. Feste Positionen ändern sich nicht durch Sortieren. Durchsuchbare Elementtypen nach Kategorien. „Element hinzufügen“ fügt innerhalb des bearbeiteten Buttons ein, „Button hinzufügen“ ausschließlich auf Kartenebene. Keine unlesbaren zusammengeschrumpften Auswahlfelder; volle Breite und passende Touch-Ziele.
5. **Element-Einstellungen:** Allgemein mit relevanten Entitäts-/Anzeige-/Sichtbarkeitsfeldern; optionale Gruppen Aussehen, Aktionen, Untermenü, Zustandsregeln, erweiterte Einstellungen nur nach Bedarf und elementtypspezifisch. Keine Positions-/Größenfelder an weiteren Stellen. Keine Bildfelder bei Text, keine Sensorformatierung bei Icon-only oder unpassenden Textmodi. Vollständige übersetzte Beschriftungen statt Variablennamen.
6. **Präzedenz und Redundanzen:** Bereich einmal im Hauptbutton. Automatisch erbt ihn; nur „Automatisch (anderer Bereich)“ zeigt explizite Bereichsüberschreibung, manuell zeigt eine gemeinsame Entitätenliste. Kein zweiter Bereich unter Erweitert oder neben Bereichsvorschlag. Je Zweck eine Entitätenliste statt Einzel-/Mehrfachfeldern; bestehende Laufzeitpriorität von altem YAML bewahren. Lichtzuordnung, Aktionsentität, Main-Icon und Hintergrund haben unterschiedliche Wirkung und bleiben bewusst unabhängig. Automatische Power-Auswahl berücksichtigt die Hauptbutton-Lichtvorgabe; für andere Ziele manuell wählen. Include/Exclude sinnvoll anbieten. Default- und individuelle Form/Skalierung klar als Vererbung kennzeichnen; Timeout nur als ausdrückliche lokale Überschreibung. Unwirksame Optionen abhängig von Layout, Quelle, Gerätetyp oder Modus ausblenden. Siehe auch `docs/editor-settings-audit.md`; bei jeder Änderung auf neue Doppelungen prüfen.

Native HA-Komponenten bevorzugen; grafische und numerische Werte synchronisieren. Änderungen zuverlässig auslösen, Fokus/Scrollzustand/aufgeklappte Bereiche möglichst bewahren. Vorschau vollständig inert gegenüber Geräteaktionen (auch bei Drag, Slider, Klick, Dialog oder Alarmvorschau). Tastaturbedienung und echte mobile Touch-Gesten testen.


## 9. Vorlagen, Import und Export

- Leerer Button ist der Standardstart; ohne ausdrückliche Vorlage oder Bereichsvorschlag keine automatisch eingefügten Zusatz-Elemente. Startvorlagen für Raum, Licht, Heizung, Sicherheit, Energie, Mediaplayer. Startvorlagen sind editierbare Startkonfigurationen. Zusätzlich wiederverwendbare, verknüpfte Vorlagen innerhalb einer Karte (31C): Änderungen an einer Vorlage wirken auf alle zugeordneten Buttons. Vorlagen einzeln importieren und exportieren, damit sie in anderen Dashboards genutzt werden können. Technische Details zu lokalen Überschreibungen, Vererbung und Ablösen einer Vorlage dokumentieren; keine stillen Datenverluste.
- **Optionaler „Vorschlag aus Bereich“**: nur tatsächlich vorhandene Gerätearten anhand aktueller RoomPilot-Discovery ergänzen, nicht überschreiben oder duplizieren. Reihenfolge des Referenzcodes (Name, Ein/Aus, Now Playing, Licht, Temperatur, Klima/Heizung, Luftfeuchte, CO₂, Fenster/Türen, Schlösser, Schalter, Rollos, Batterie, Offline, Saugroboter, Media, Präsenz). Automatische Quellwahl, vorhandene Gruppen und Excludes respektieren; Klima nach Temperatur ist die bestätigte Erweiterung. Nur passende freie Standardplätze nutzen, ausgelassene Typen bei Platzmangel nennen. Keine Geräteaktion beim Erstellen. Ohne Klick leer bleiben.
- Raumvorlage ersetzt das alte `raum_button_template`: großes lichtabhängiges Raum-Icon, typische Temperatur-, Fenster-/Tür-, Präsenz-, CO₂-, Luftfeuchte- und Media-Anzeigen. Als historische Vorlage: Luftfeuchte über 55 % sichtbar, über 70 % pulsierend; CO₂ ab 1000 ppm. Über Alarme/Bedingungen abbilden, keine starren Sonderregeln für alle Buttons.
- Import einer bestehenden RoomPilot-Konfiguration: kompatible Entitäts-, Anzeige-, Alarm-, Untermenü- und Aktionseinstellungen erhalten; neue Rasterkoordinaten sinnvoll vorbelegen und Unterschiede/fehlende Zuordnungen anzeigen. Originalkonfiguration nicht verändern.
- Einzelne Buttons einschließlich Rasterpositionen der Elemente, Ebenen, Aktionen und Alarmen importieren/exportieren. Beim Duplizieren stabile neue IDs und lokale Alarmverweise korrekt remappen. Eingaben validieren; ungültige Werte, Grenzen und nicht unterstützte Felder verständlich melden. Keine stille Teilmigration.

## 10. Technische Umsetzung

- Registrierung in `src/register.js` und `window.customCards`, passende `getConfigElement`, `getStubConfig`, HA-Layout-Methoden. Seit PR #9 33 zweckbezogene JS-Quelldateien unter `src/core/`, `src/runtime/`, `src/editor/`, `src/shared/`, `src/styles/` (plus Registrierung); `src/manifest.json` definiert vollständige, deterministische Build-Reihenfolge. Kein veraltetes `src/core.js`, `src/card.js` oder `src/flexbutton-card.src.js` neu anlegen. Eine einzige fertige `flexbutton-card.js` bleibt HACS-Ressource und manuelle Installation. Tests müssen die Module und das tatsächlich gebaute Bundle prüfen.
- Intern modulare, wiederverwendbare Logik auf Grundlage der RoomPilot-Referenz: `lightRGB`, `cssColor`, `bindGestures`, `areaIds`, Entitäten-Erkennung, `_collect`, Alarme, Dialoge, `t()` und `setLang()` bzw. deren aktuellen Entsprechungen. Keine Änderungen am RoomPilot-Repository und keine Laufzeitkopplung zwischen den Karten.
- Konfiguration als strukturierte Arrays für Buttons, Elemente und Alarme, mit stabilen IDs. Bestehende RoomPilot-Schlüssel für gemeinsame Eigenschaften übernehmen, wo kompatibel. Konkrete YAML-Schlüssel, Schema-Version und Migrationsdetails bei der Implementierung festlegen und dokumentieren; keine bloß flachen `btn1...btn20`-Kopien für verschachtelte Elemente.
- **Performanceziel: spürbar schneller als custom:button-card** bei Martins umfangreichem Dashboard. Nur relevante Entitäten beobachten (einschließlich Text, Attributen, Bildern, Alarmen und Sichtbarkeitsbedingungen). Entitäten-Discovery teilen, DOM-Änderungen differenziell durchführen, Layout nur bei Bedarf. ResizeObserver statt erzwungener Layout-Lesezugriffe. Alarmanimationen nur über `opacity`/`transform`; reduzierte Bewegung berücksichtigen. Keine 100 Rasterzellen pro Button als unnötige interaktive Editor-DOM-Knoten im normalen Dashboard.
- Alle sichtbaren Texte über `translations/{en,de,es,it}.json`, identische Schlüssel. Englisch als Fallback. Native HA-UI verwenden; Vanilla-JS/Shadow-DOM, keine neue Pflichtabhängigkeit.
- `python tools/build.py`, `node --check flexbutton-card.js`, vollständiges `python tools/test.py`, neue Szenen in `tools/harness.html`, Screenshots mit `tools/run.py`. Eigene CI einschließlich HACS-Validierung und Dokumentations-Builds einrichten. Gebaute JS-Datei einchecken; nie manuell nur die gebaute Datei ändern.

- Zustandsupdates auf betroffenen Button und betroffenes Element begrenzen, unveränderte DOM-Knoten erhalten; keine Reflows bei bloßem Zustandswechsel ohne Layoutauswirkung, keine unnötigen globalen Alarmarbeiten; Cache für Bereichs-/Konturerkennung, korrekte Invalidierung bei Registry/Viewport/Abhängigkeiten. Editor keine verborgenen Panels unnötig aufbauen. Vergleich mit aktueller upstream custom:button-card im gleichen Browser-/Daten-/Workload-Setup, 10 Buttons und großes wiederholtes 50-Button-Dashboard (über mehrere Karten; die frühere Produktgrenze 20 pro Karte ist aufgehoben), 500 Zustände, Initialisierung, relevante/irrelevante Updates, Median/P95, gleiche Funktionen und keine abgeschwächten Schwellen. Mock-Benchmark nicht als reale iPhone-/HA-Messung bezeichnen.

## 11. Abnahmekriterien

- FlexButton eigenständig installierbar und auswählbar; RoomPilot kann unverändert parallel installiert bleiben.
- 20, 50, 100 und 200 Hauptbuttons innerhalb einer einzigen Karte mit unabhängigen Rastergrößen, Formen und Einstellungen; 50 Zusatz-Elemente und 10 Alarme pro Button als Grenzfälle testen.
- Feste/automatische Platzierung, Zellspannen, freie Zellen, ausgeblendete Elemente, Abstandshalter und Überlappung/Ebenen korrekt; grafische und numerische Editorwerte synchron. Belegte Zellen sofort erkennbar. Alle neun Formen einschließlich Kreis/Hexagon/Wabe/Oval mit 20 Standardplätzen, Mitte, Rand, Konturwarnungen und ohne unbeabsichtigtes Abschneiden in gültigen Positionen.
- Responsives Verhalten, feste Spaltenzahl, kleine Touch-Displays, helle/dunkle Themes und unterschiedliche Button-Größen prüfen. Keine unbedienbaren Zielbereiche ohne sichtbare Warnung.
- Alle Elementtypen einschließlich wiederholter Typen, Entitätsquellen, Durchschnitt, Anzeigeoptionen, Dialoge und Gesten testen; keine doppelten Aktionen durch Ereignisweiterleitung.
- Dynamische Lichtdarstellung mit beiden unabhängig abschaltbaren Optionen in allen vier Kombinationen testen, einschließlich Licht aus, niedriger/hoher Helligkeit, RGB/HS/Farbtemperatur, reinem Dimmer, fehlender Licht-Entität, statischen Fallbacks und gleichzeitigem Alarm.
- Helligkeits- und Farbregler im Raster sowie im Untermenü testen: Zustandsanzeige, unterstützte Farbmodi, nicht verfügbare Entitäten, Mehrfachauswahl, Maus/Touch und keine unbeabsichtigte Elternaktion.
- Alarme mit allen Triggern, Textmodi, Zielen, Prioritäten und gleichzeitiger Aktivierung testen. Karten-Alarm über mehrere Buttons prüfen.
- Import, Export, Duplizieren, Löschen, Sortieren und Migration mit stabilen IDs testen; unbekannte oder ungültige Eingaben nachvollziehbar behandeln. Verknüpfte Vorlagen, Weitergabe von Änderungen und Vorlagenimport/-export testen.
- 25–34 zusätzlich prüfen: eigenständige Installation, Durchschnitt/Einzellicht, beide Skalierungs- und Sichtbarkeitsmodi, gesamte Button-Fläche, Zustandsregeln, On/Off-Gruppensteuerung einschließlich Bestätigung und getrennten Kindaktionen, Zustandsanimationen und proportionale Rasteränderungen.
- Zusätzlich verbindlich: Vorschau/Anwenden/Abbrechen ohne unbeabsichtigtes YAML; persistente fünf Layouttypen; kompakte px/%/Auto-Größen und feste Spalten; echte Wabenversatz-/Abstandsgeometrie über mehrere Viewports, Big Center, obere/untere Halbzellen und Standard-Reset inklusive Template-Backup; separate Element-/Alarmvorschau und Bedingungen; vollständige Lydia-Migration ohne Template-Sensor; sortierbare Listen und relevante Felder; keine unbeabsichtigten Serviceaufrufe. Tests mit Chromium und WebKit einschließlich tatsächlicher Pointer-/Touch-Interaktion und visueller Nachweise. Vier Sprachen, Syntax, reproduzierbarer Build, komplette eigene CI sowie Performance bei vielen Entitäten prüfen. Mock-Tests und tatsächlich im Home Assistant validierte Tests getrennt ausweisen.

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

Die aktuelle bestätigte GUI-Struktur ist in Abschnitt 8 verbindlich konsolidiert. Ältere Screenshots und Beschreibungen mit separaten Position-/Design-Tabs, doppelten Auswahlfeldern oder Prototyp-Editor sind nur historische Entwicklungsstände und keine Vorgabe.

Verbindliches Veröffentlichungspaket analog RoomPilot: englische README mit Installation, Feature-Übersicht, YAML-Beispielen und Screenshots; vollständiges Feature-Manual (HTML/GitHub Pages), automatisch überprüfter Dokumentations-Build; reproduzierbare Screenshots aus dem Harness in hell/dunkel, Editor und Dialoge, klare Kennzeichnung als Mock; später echte HA-Screenshots; Marketing-Grafiken und Facebook-Posts DE/EN (keine unimplementierten Features bewerben); Spenden-Button im Editor, README, Manual und `.github/FUNDING.yml` mit dem bestehenden PayPal-Link `https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4`; CHANGELOG, Lizenz, HACS-Metadaten, Release-Workflow, Status und bekannte Einschränkungen. Vor Veröffentlichung vollständige Abnahme gemäß Abschnitt 11, keine ungetestete Fertigmeldung. RoomPilot nicht verändern.


## 15. Aufgaben- und Lösungshistorie (nachvollziehbar, keine erneute Implementierung alter Konzepte)

Die folgenden PRs dokumentieren die tatsächlich im Repository bearbeiteten Lösungsansätze. „Gemergt“ bedeutet Code in main, nicht vollständige Produktabnahme; frühere Prototypen/PRs sind keine Release-Freigabe. Die aktuelle Soll-Spezifikation steht in Abschnitten 1–14; STATUS.md enthält technische Detailhistorie und ACCEPTANCE.md die entscheidungsweise Abnahmematrix.

| PR / Entwicklungsphase | Nutzeraufgabe und Lösungsweg |
|---|---|
| #3, 0.0.1–0.0.4-dev | Eigenständige FlexButton-Karte, 34 Entscheidungen, Doppelraster, RoomPilot-Funktionsübernahme, Aktionen, Lichtsteuerung, Gruppenbestätigungen, Alarm-/Untermenüfunktionen, Vorlagen, Import und vollständiges Veröffentlichungspaket. |
| [#4](https://github.com/albummi/flexbutton-card/pull/4) | Unbrauchbare mobile Dropdowns und untereinander statt innen angelegte Elemente: getrennte Karten-/Elementverwaltung, breite Auswahlfelder, sichtbare freie Zellen, Transparenz und Kontur-Tests. |
| [#5](https://github.com/albummi/flexbutton-card/pull/5) | Komplizierte Positionierung: direktes Drag/Resize auf innerer Live-Vorschau, schnelle X/Y/W/H-Felder und Auto→Fest, Regression mit zwei gleichen Licht-Elementen und Luftfeuchte. |
| [#6](https://github.com/albummi/flexbutton-card/pull/6) → #7 | Unübersichtliche Elementoptionen: kontextbezogene Gruppen, redundante Geometriefelder entfernen, vier Sprachen; zusätzlich erstes echtes Wabenlayout. Übernommen in #7. |
| [#7](https://github.com/albummi/flexbutton-card/pull/7) → #8 | Layout-Vorlagen, visueller Hauptbutton-Editor, Oval, separate Wabenform, 20 formspezifische Startplätze und Vorschlag aus Bereich in RoomPilot-Reihenfolge. Übernommen in #8. |
| [#8](https://github.com/albummi/flexbutton-card/pull/8) | Mitte und gesamte Kontur nutzen: 20 zusammenhängende Standardplätze für alle neun Formen; Vorlagentransfer erreichbar, Instanzkoordinaten getrennt von Vorlagen, sichere Importplatzierung. |
| [#9](https://github.com/albummi/flexbutton-card/pull/9) | Modulaufteilung (33 Quelldateien, ein HACS-Bundle), direkte Layoutvorschau vor Anwenden, persistente Auswahl, eindeutige Form/Vererbung, Quellen-/Bereichsbereinigung, Ziehgriff/X/Inline-Aufklappen. |
| [#10](https://github.com/albummi/flexbutton-card/pull/10) | Layoutvorschau und äußere Positionierung vereint; button-card-Migration (Viewport, Gradient, Styling, Seitenverhältnis, Event-JSON), Hauptaktionen in Allgemein, Vergleichsbenchmark. |
| [#11](https://github.com/albummi/flexbutton-card/pull/11) | Form unabhängig vom Layout, klare Standard-/individuelle Größen, Waben-Form/Größenvererbung, gezielte Zustandsupdates und Vorschau. |
| [#12](https://github.com/albummi/flexbutton-card/pull/12) | Spürbare Performance und kompakte Abstände, einfache Größenfelder px/%/Auto, keine Hauptbutton-Ausrichtungsbuttons; elementweise Updates und unnötige Reflows vermeiden. |
| [#13](https://github.com/albummi/flexbutton-card/pull/13) | Tatsächliche feste Spalten, separate Raster-/Wabenanzahl und regelmäßiger Versatz, Reihen proportional einpassen, gemischte Wabengrößen kollisionsfrei. |
| [#14](https://github.com/albummi/flexbutton-card/pull/14) | Echte freie Platzierung, Big Center, Mosaik mit Standardgrößen repariert, 2 px Standardabstand, inneres Position-Tab entfernt. |
| [#15](https://github.com/albummi/flexbutton-card/pull/15) | Dichtes Big Center mit Kantenberechnung; Snap/Geisterplätze, Hilfslinien, getrennte Positionsrücksetzung, restliche Tabs entfernt, Aussehen unter Elemente. |
| [#16](https://github.com/albummi/flexbutton-card/pull/16) | Ungleiche Waben/überlappende Ghost-Slots: einheitliche Geometrie, Standard-Reset, sichere Fangplätze, nur Vorschau geöffnet. |
| [#17](https://github.com/albummi/flexbutton-card/pull/17) | Alarm-/Elementvorschau vereint, unabhängige Schalter, oberste Alarmebene, bedingte überlagerte Buttons auswählbar, halbe Waben, fünf Layoutvorlagen; Lydia-Bild-/Zeit-/Icon-Regeln ohne Zusatzsensor. |
| [#18](https://github.com/albummi/flexbutton-card/pull/18) | Reset für YAML/UI/Vorlagen inkl. Radius/Rahmen/Skalierung und Backup; gleiche Kantenabstände inkl. Legacy-Skalierung und Halbzellen; obere/untere Halbplätze aus Belegung ableiten und explizit konvertieren. |
| [#19](https://github.com/albummi/flexbutton-card/pull/19) (offen, Draft) | Stabile logische Waben-Snap-Positionen über Bildschirmgrößen, Alarmtextbegrenzung und 12-Waben-Regression. Snap-Ansatz auch in #20; verbleibenden Diff (insbesondere Alarmtext und Regression) gegen aktuelles main prüfen, nicht ungeprüft mergen. |
| [#20](https://github.com/albummi/flexbutton-card/pull/20) | Jüngster autoritativer Standard-Reset: direkter Button-Reset gilt für alle Hauptbuttons, entfernt sämtliche äußeren Overrides inklusive Halbzuordnung/Snap-Slots; speichert Waben-Snap als logische Position. Keine Inhalte ändern. |

## 16. Entwicklungs- und Abnahmestand

- Letzter vor dieser Dokumentationskonsolidierung geprüfter main-SHA: 08ee824c80a9546435891965c4e5937cfb501a30 (Merge #20). GitHub Actions: [Validate prototype 52289848374](https://github.com/albummi/flexbutton-card/actions/runs/52289848374) und [Build feature manual 52289848357](https://github.com/albummi/flexbutton-card/actions/runs/52289848357) erfolgreich. Screenshot-Artefakt 18048152167 vorhanden, nicht separat visuell inspiziert. Diese Nachweise gelten ausschließlich für diesen SHA; Dokumentationscommit oder spätere Codeänderungen erneut prüfen.
- #3–#5, #8–#18 und #20 sind in main gemergte Entwicklungsstände; #6/#7 wurden über Nachfolger übernommen. #19 war zum Prüfzeitpunkt noch offen. Keine vollständige Release-Abnahme aus CI oder Merge ableiten.
- **Priorität der nächsten Arbeit:** tatsächliche iPhone-/HA-Rückmeldung über gleichmäßige Wabenabstände nach Standard verwenden, insbesondere untere/diagonale Reihen, Halbzellen oben/unten, Vorlagen und unterschiedliche frühere YAML-Overrides. Reale Anzeige mit exakter JS-Version verifizieren; Browser-Mock allein reicht nicht. Keine bereits gelösten Fehler ohne Regression erneut einführen.
- Prüfen, ob #19 nach #20 noch eigenständige Korrekturen enthält (Alarmtextbegrenzung, 12-Waben-/5-Spalten-Regression etc.); vorhandene Arbeit bewahren und nur nachvollziehbar einen Integrationszweig weiterführen. Keine unfreigegebenen Merges oder Releases.
- Weiterhin sämtliche 34 Entscheidungen und alle späteren Erweiterungen mit konkreten Code-/Testnachweisen in ACCEPTANCE.md abnehmen; RoomPilot-Referenz und Issue #2 gegenprüfen. Screenshots aller neun Formen, Layouts, Alarm-/Elementeditor, Dialoge, Touch, HACS, Release/Pages und tatsächliche Performance; offene Punkte ehrlich kennzeichnen. Vollständige GUI, Dokumentation und Marketing DE/EN, Lizenz und Spendenlinks überprüfen. Keine Freigabe nur aufgrund grüner CI.
- Alte reale HA-Fehler, die durch einen PR adressiert wurden, sind erst nach tatsächlichem Nutzertest endgültig bestätigt. Stand der Entscheidungen ist vollständig konsolidiert, der tatsächliche Funktionsumfang und die reale HA-Abnahme bleiben getrennt.

## 17. Verbindlicher Arbeitsprozess für Entwickler und automatische Entwicklungsaufträge

1. Zuerst aktuelle AGENTS.md, STATUS.md, ACCEPTANCE.md, Issue #2, exakten Head-SHA, Diff, CI-Logs und offene Reviews lesen; tatsächlichen RoomPilot-Code prüfen, wenn Parität betroffen ist. Kein Vertrauen in alte SHA-/PR-Nummern aus Chat oder Automation ohne aktuelle Verifikation.
2. Nur auf dem vorhandenen geeigneten Integrationszweig bzw. dessen ausdrücklich nachvollziehbarem Nachfolger arbeiten. Keine konkurrierenden Branch-Writes, künstlichen Zwischen-PRs oder unfreigegebenen Veröffentlichungen; Änderungen anderer Entwickler erhalten. Bei neuem vom Nutzer ausdrücklich beauftragten PR Vorgängerzuordnung dokumentieren. Kein RoomPilot-Write.
3. Reale offene Implementierungsarbeit und Regressionstests leisten, nicht bloß Statusberichte. Tests nicht abschwächen, um CI grün zu machen. YAML-Kompatibilität bewahren, keine unbeabsichtigten Geräteaktionen. Gebaute Datei reproduzierbar aus Quellen erzeugen; keine manuelle Änderung nur im Bundle.
4. Vor Freigabe vollständig gegen diese Datei abnehmen und genaue Nachweise pro Entscheidung/Erweiterung aktualisieren. Pflicht-CI für exakt den finalen SHA, Screenshot-Artefakte tatsächlich prüfen, relevante Review-Befunde beheben. Nur eine vollständige, funktionsfähige Version zur Nutzerabnahme vorlegen, keine Prototypen/Teilimplementierungen/Entwürfe als fertig bezeichnen.
5. Nur nach vollständiger nachweisbarer Abnahme PR review-ready markieren und Martin einmal mit Link, SHA, Installationsweg, Nachweisen und transparent verbleibender realer HA-Abnahme informieren. Keine Zwischenbenachrichtigungen zu Entwürfen oder bloß grüner CI. Nur handlungsbedürftige Blocker melden, die Martin tatsächlich lösen muss. Kein Merge/Release ohne seine Freigabe; nach finaler Benachrichtigung Entwicklungsautomation pausieren, soweit möglich. Keine nicht vorhandene Codex-Session oder Hintergrundarbeit vortäuschen.

## 18. Editor-Scrollposition (Nutzerkorrektur 28.12.2026)

Bei Änderung beliebiger Eingabewerte (insbesondere Breite/Höhe/Abstand) darf der Editor nicht zum Anfang springen. Vor einem notwendigen Neuaufbau die Scrollposition aller relevanten Scrollcontainer inklusive übergeordneter HA-Dialoge über Shadow-DOM-Grenzen hinweg sichern; das gerade bearbeitete sichtbare Feld an derselben Bildschirmposition halten, auch wenn eine Vorschau ihre Höhe ändert. Auf-/Zuklappzustände einschließlich verschachtelter Gruppen, Auswahl und Layoutentwurf beibehalten. Keine neue Konfigurationsänderung allein durch Scrollwiederherstellung; keinen absichtlichen Navigationswechsel oder neue Nutzerscrollbewegung überschreiben. Chromium/WebKit mit tatsächlich gescrolltem HA-ähnlichem Dialog und mehreren aufeinanderfolgenden Feldänderungen prüfen; reale iPhone-Abnahme getrennt.

## 19. Hauptbutton- und Außenraster-Limits (Nutzerentscheidung 29.12.2026)

Keine feste Höchstzahl für Hauptbuttons, äußere Spalten oder Zeilen. Mindestens ein Hauptbutton bleibt erforderlich. Raster, Wabe, Big Center, Mosaik, freie Positionen, halbe Waben, Magnetplätze, Import/Export, Duplizieren und Editor müssen auch jenseits der früheren Grenze funktionieren; keine stillschweigende Kürzung. Innere Raster bleiben auf 20×20, Elemente auf 50 und Alarme auf 10 pro Hauptbutton begrenzt. Die 20 Standardplätze je Form bleiben lediglich Vorschläge. Performance und Speicherbedarf für eine einzelne Karte mit 20/50/100/200 Hauptbuttons dokumentieren; reale Geräte begrenzen die praktisch sinnvolle Anzahl, nicht eine künstliche Produktgrenze. Keine unbeabsichtigten Serviceaufrufe und keine Aufweichung alter Tests. Neue Anforderungen haben Vorrang vor historischen Angaben zur 20er-Grenze.

## Alarmdarstellung – Ergänzung 29.12.2026

Bei allen Alarmen mit Textdarstellung (lokal und global) muss der Editor wahlweise individuellen Text mit Platzhaltern oder den aktuellen Entitäts-/Attributwert direkt darstellen können. Der Grenzwert bleibt davon unabhängig. Automatische Einheit, optionale individuelle Einheit und Nachkommastellen; Schriftgröße pro Alarm in px (8–90, leer = Standard), gleiche Darstellung im Dashboard und der vorhandenen Alarmvorschau. Bestehende Alarmtexte und Konfigurationen bleiben unverändert. Keine HTML-/JS-Ausführung; Text bleibt innerhalb seines Bereichs.

## Editor-Überarbeitung – Nutzerentscheidung 29.12.2026

- Main-Layout: aufklappbares Gesamtlayout oberhalb der interaktiven Vorschau, darunter eindeutig benannte Einstellungen des ausgewählten Buttons und am Ende Bearbeiten zum Öffnen der Sub-Elemente. Doppeltipp auf Hauptbutton öffnet dessen Bearbeitung. Magnetraster und erweiterte/Legacy-Rasteroptionen dem Gesamtlayout zuordnen, lokale Position/Größe/Reset dem ausgewählten Button. Anwenden/Abbrechen beibehalten; ungespeicherte Änderungen niemals still verlieren.
- Scrollen auf Touch darf nicht verschieben. Expliziter Touch-Verschiebemodus bzw. Resize-Griff, Bewegungsgrenze und Abbruch ohne Mutation. Maus bleibt direkt bedienbar.
- Sub-Vorschau umschaltbar Einzelbutton / gesamte Karte in tatsächlicher Layoutgröße, nur ausgewählten Button bearbeiten; übrige Buttons sichtbar, keine Geräteaktionen. Checkboxen links und Text rechts in einer Zeile; Main-Icon platzieren und Standardplätze nebeneinander, maximal zwei Zeilen.
- Überlappungen: erster Listeneintrag höchste Ebene, für Hauptbuttons und Zusatz-Elemente; alte z-Werte bleiben lesbar, bestimmen nicht mehr die Reihenfolge. Ebenen-, Zentrier- und Ausrichtungsaktionen aus Positionierungsoptionen entfernen. Alarmpriorität bleibt getrennte fachliche Konfliktregel.
- Schriftgröße bei proportionaler Skalierung mit tatsächlicher Button-/Elementgröße skalieren, auch beim Ziehen/Resize; feste Skalierung bewusst beibehalten. Alarmdarstellung Icon+Text und alle Textmodi: Inhalt Text oder aktueller Entitätswert unabhängig von Darstellung. Globale Nachkommastellen in Karteneinstellungen für alle Werte und Alarme; bestehende lokale YAML-Werte nur als Fallback, wenn kein globaler Wert gesetzt ist. Wert-Entität übernimmt standardmäßig die allgemeine Entität, individuelle Abweichung bleibt möglich.
- Alle Änderungen in Chromium/WebKit und realem HA/iPhone abnehmen; bestehende Tests an die ausdrücklich geänderten Bedienkonzepte anpassen, nicht abschwächen. Keine Fertigmeldung vor Nachweisen.

## Menübereinigung und Touch-Bedienung (29.12.2026)

Gesamtlayout und visueller Editor eigenständige aufklappbare Bereiche; Gesamtlayout nur initial offen, danach vom Nutzerzustand abhängig. Individuelle Form, Skalierung, Größe und Position unter der Vorschau; globale Magnet-/Legacy-Optionen im Gesamtlayout. Main: Buttons, Karteneinstellungen, globale Alarme, Vorlagen, Import/Export. Sub: Vorschau, Allgemein, Elemente, Design, Aktionen, Zustandsregeln, Alarme, Erweitert. Bereichsvorschlag bei leeren Buttons prominent, sonst hinter Alarmen mit Bestätigung vor Ersetzen der Elemente, Undo möglich; Name, Position, Alarmkonfiguration erhalten. Plus auf freier Wabe erzeugt einen neuen Button, niemals Verschiebung des ausgewählten; halbe Waben ohne alte 20er-Grenze. Touch ohne globalen Modusschalter: unmittelbarer Swipe scrollt, Halten ca. 350 ms aktiviert Verschieben, Resize-Griff direkt, sichtbares Feedback und Abbruch ohne Mutation. Einzeltipp Auswahl, Doppeltipp Bearbeiten. Alarmfelder abhängig von Auslöser/Darstellung, sortierbare Alarmzeilen, Aktionen einklappbar. Support-Bereich als kompakte ansprechende Karte mit bestehenden PayPal- und GitHub-Links, lokalisiert. Vollständige Browser-/Touch-Regression und Prüfung aller Menüs vor Freigabe; insbesondere tatsächliches Halten-und-Ziehen unter iOS WebKit prüfen.

## Nachkorrekturen Editor – 29.12.2026

Magnetraster ohne zusätzliche Klappe unter erweiterten Layout-Einstellungen. Gesamte sichtbare Hauptbutton-Fläche nimmt Single-Tap (Auswahl) und Double-Tap (Bearbeiten) an; keine Griffpflicht. Direkte Touch-Verschiebung im visuellen Sub-Editor, Scrollen außerhalb der visuellen Fläche. Plus-Zellen (voll/halb) erzeugen erst nach Doppeltipp einen neuen Button. Main-Icon-Positionierung aktivieren ohne Größenwechsel, initial ganze verfügbare Fläche. Sub-Menüs: Allgemein (Name, Icon, Bereich), Licht (gemeinsame Lichtentitäten; Helligkeit/Farbe je eine Überschrift, darunter Icon/Hintergrund; Licht-an-Animation), Design (Deckkraft in 0–100 %, Icon 100 %, Hintergrund 5 %, bestehende YAML-Werte 0–1 weiter lesbar). Keine redundanten Main-/Hintergrund-Lichtentitätsfelder; alte explizite Einstellungen bis zur bewussten Neuauswahl erhalten. Element hinzufügen unten, Plus und Typ-Auswahl nebeneinander. Schriftgewicht als Schriftstärke verständlich benennen. Echte Touch- und Browserabnahme erforderlich.

### Schriftstärke vereinfachen

Keine numerische Schriftstärke im Editor. Normal (400) als Standard, Checkbox Fett (700) neben Schriftgröße für Elemente und Alarmtexte. Alte font_weight-Werte ab 600 als fett interpretieren, darunter normal; bei Bearbeitung durch bold ersetzen. Lokalisierung DE/EN/ES/IT.

## Moderne Layouts und Design (29.12.2026)

Nutzerfreigabe: Raster, Wabe, Wabe Big Center, Diamond (dicht), Bento als Nachfolger von Mosaik, Staggered, Hub, Orbit, Arc, freie Platzierung; zusätzlich Capsule und Radial aus ursprünglicher Auswahl. Alte 2/3-Spalten-, Horizontal-/Vertikal- und Mosaik-Presets bleiben lesbar, nicht als separate Auswahl. Alle Layouts responsive, reale Vorschau, freie Positionierung/Größe und sichere Migration. Design global und individuell: Glass/Frosted, Soft Shadow, Gradient, Accent Border, bestehende adaptive Formen/Radien, Themes iOS/Minimal/Neon/Dark/Warm. Keine zusätzlichen Animationen. Ghost Preview und magnetisches Andocken konfigurierbar, keine Geräteaktion im Editor. Tests für schmale/breite Ansichten, viele Buttons, Geometrie, Touch, HACS, DE/EN/ES/IT, vollständiges Manual mit echten Screenshots. Keine Freigabe vor grüner CI und Abnahme.

## Wabenabstände, Scrollposition und Style (29.12.2026)

Bei regulären gleichgroßen Waben den eingestellten Abstand als tatsächlichen senkrechten Abstand gerader Polygonkanten verwenden, auch zwischen halben und ganzen. Halbe Randwaben als geometrisch exakten Ausschnitt virtueller voller Waben berechnen; flache Schnittkante exakt mit äußerer Gesamtkante ausrichten, gleiche Schrägen. Gemeinsame Geometrie in Editor und Runtime; keine Rundung auf ganze CSS-Pixel. Abgerundete Ecken bleiben absichtlich gerundet. Abstände bei verschiedenen Breiten und 0/1/2/8 px testen. Beim Antippen eines Hauptbuttons auch bei geöffnetem Gesamtlayout Scrollposition und offene Abschnitte halten. Icon-Farbe und Deckkraft unter Allgemein, übriges Aussehen in Erweitert > Style. Kollisionsfreie Größenänderung weiterhin garantieren, während bewusst gesetzte Überlappungen zur Laufzeit erlaubt bleiben. Fehler aus PR 25 (core.test.cjs:310) beheben; Node-20-Actions-Warnung separat behandeln. Freigabe erst nach vollständiger CI und Prüfung auf tatsächlichem HA.

## Zusammenführung PR 26 / 27

PR 27 ist der gemeinsame Integrationszweig; PR 26 wird als ersetzt geschlossen. Beide Commit-Historien bleiben erhalten. Alle bisherigen Akzeptanzkriterien gelten gemeinsam; kein Merge in main vor Freigabe und vollständiger Validierung.

## Randbuttons und visuelle Editor-Regressionen

Diamond: optionale halbe Rauten an den Außenkanten, Staggered: optionale halbe Rechtecke links und rechts in versetzten Reihen. Wie Wabe: Doppeltipp auf freie Randzelle erzeugt Button, individuell konfigurierbar, keine Änderung der bestehenden Vollbuttons. Gemeinsame Geometrie, bündige Außenkanten und eingestellter Kantenabstand; bei Größen-/Layoutwechsel keine stillschweigende Datenlöschung. Ghost Preview muss in Main und Sub bei tatsächlicher Ziehgeste klar sichtbar sein und darf nicht vom bewegten Button verdeckt werden. Scrollposition und offene Abschnitte bei allen Änderungen erhalten, auch nach verzögerter HA-Vorschauaktualisierung. Testpflicht: Chromium/WebKit, echte Scroll-Container, Ziehen und Größenänderungen; keine Freigabe vor Abnahme.


## Konsolidierte Abnahmeprioritäten aus den FlexButton-Chats (29.12.2026)

Diese Zusammenfassung ist ein verbindlicher Regressionstest-Katalog, keine Behauptung über den aktuellen Implementierungsstand. Bei Widersprüchen gelten die jüngsten ausdrücklichen Nutzerentscheidungen in dieser Datei. Historische PR- und SHA-Angaben vor jeder Arbeit live verifizieren.

| Schwerpunkt | Verbindliches Abnahmekriterium |
|---|---|
| Layoutauswahl | Raster, Wabe, Big Center, Diamond, Bento, Staggered, Hub, Orbit, Arc, freie Platzierung, Capsule und Radial gemäß obiger Freigabe. Keine redundanten 2-/3-Spalten- oder horizontalen/vertikalen Presets. Mosaik als Legacy-Eingabe weiterhin lesbar. |
| Geometrie | Dichtes Diamond; halbe Rauten an geeigneten Randplätzen; halbe Rechtecke links/rechts in Staggered; halbe Waben oben/unten. Gleiche echte Kantenabstände, keine künstlichen Zwischenräume. |
| Standard verwenden | Kartweiter vollständiger Reset sämtlicher äußerer individueller Overrides unabhängig von YAML, Editor und Vorlagen; Inhalt, IDs, inneres Raster, Regeln und Aktionen erhalten. |
| Editor | Eine eindeutige Layoutauswahl; Vorschau sofort, Anwenden/Abbrechen ausdrücklich; kein Zurückspringen auf Raster; keine Scrollsprünge bei Auswahl, Eingabe oder verzögertem Update; offene Menüs und Fokus erhalten. |
| Drag/Resize | Sichtbare Ghost Preview im Main- und Sub-Editor, magnetische Zielpositionen mit Feedback, konsistente Geometrie in Editor und Dashboard, Touch ohne unbeabsichtigtes Verschieben beim Scrollen außerhalb der visuellen Fläche. |
| Gestaltung | Alle freigegebenen modernen Designfunktionen umsetzen; keine neuen Layoutanimationen. Bestehende Zustands-/Alarmanimationen bleiben erhalten. |
| Bedienbarkeit | Keine doppelten oder wirkungslosen Einstellungen, keine unbeschrifteten Dropdown-Pfeile; typspezifische Menüs, Ziehgriff zur Sortierung, X zum Löschen, Aufklappen zur Bearbeitung. |
| Kapazität | Keine künstliche 20er-Grenze für Hauptbuttons oder äußeres Raster; Fehler „buttons: 1–20“ darf bei gültiger Konfiguration nicht auftreten. Innere Grenzen bleiben wie spezifiziert. |

### Reale YAML-Anwendungsfälle als zusätzliche Regressionen

- Personenbuttons Martin/Lydia: transparente Main-Ebene, frei positionierte Bilder, zustandsabhängiger Bildwechsel (z. B. home/away/Focus), weitere Entitätswerte und Aktionen direkt in FlexButton. Keine zusätzlichen Template-Sensoren als Voraussetzung. Bestehende Bildregeln, Prioritäten und Opazität erhalten.
- Einen bereits vorhandenen vollen WLAN-Button auf den Platz einer halben Wabe verschieben bzw. in eine halbe Wabe umwandeln können, ohne dessen Inhalt, ID und Aktionen zu verlieren. Keine zweite unbeabsichtigte Kopie und keine unsichtbare Randzelle.
- Andere halbe Wabe als Wetterbutton: `weather.openme`, aktuelle Temperatur und Wetterzustand sichtbar, Tap-Navigation `#wetter`; kein Forecast erforderlich. Beispielkonfiguration des Nutzers: `outer_layout: honeycomb`, `layout_preset: honeycomb`, äußeres Raster 4×4, `gap: 2`, `row_aspect_ratio: 1.7647058823529411`, `responsive: false`, inneres Raster 5×5, `shape: rounded_hexagon`. Diese Werte sind ein Testfall, keine neuen globalen Defaults.
- Nutzer meldete nach Behebung des Validierungsfehlers einen weiterhin unsichtbaren Button. Sichtbarkeit der tatsächlichen Randzelle, Platzzuordnung, Clipping und Rendering prüfen; keine Ursache oder Behebung ohne Nachweis behaupten.
- Bei YAML-Hilfe vollständige direkt einsetzbare Konfiguration im Chat liefern, sofern der Nutzer eine vollständige YAML verlangt; vorhandene Entitäten und Regeln bewahren. Keine erfundenen YAML-Felder: tatsächliches Schema und installierte Version prüfen.

### Verifikation und Übergabe

Offene oder erneut gemeldete Fehler (insbesondere Editor-Scrollsprünge, fehlende Ghost Preview, ungleichmäßige Abstände und unsichtbare Randbuttons) haben Vorrang vor weiteren Ideen. In ACCEPTANCE.md jeweils Soll, reproduzierbaren Test, exakten Commit und Ergebnis festhalten. CI, Screenshots und realer HA-/iPhone-Test getrennt ausweisen; unbekannt ist nicht bestanden. Aktuellen gemeinsamen Integrationszweig anhand der offenen PRs bestimmen; historische Branch-Namen nicht blind neu anlegen. Keine Änderungen an RoomPilot, keine ungefragten Releases oder Merges. Die Veröffentlichung umfasst README, Manual, echte Screenshots, Marketingmaterial, Spendenlink, HACS und reproduzierbares Bundle.


## Konsolidierter Entwicklungsstand – PR #30 (29.12.2026)

### Aktuelles Funktionsinventar / verbindlicher Sollumfang

- Eigenständige HACS-Lovelace-Karte mit modularen Quellen, reproduzierbarem JS-Bundle und visueller Konfiguration ohne zusätzliche Template-Sensoren. Inspiration RoomPilot und button-card; keine Laufzeitabhängigkeit.
- 14 Layoutvorlagen: Raster, Honeycomb, Honeycomb Big Center, Diamond, Bento, Staggered, Hub, Orbit, Arc, Capsule, Radial, Octagon, Chevron, freie Platzierung. Mosaik und alte Spaltenpresets nur als Legacy-Konfiguration. Andere neue Layoutideen abgelehnt. Keine zusätzlichen Layoutanimationen.
- Äußeres Layout ohne künstliche Produktgrenze; inneres Raster bis 20×20, bis 50 Elemente und 10 Alarme je Button. Responsive/feste Spalten, kompakte Größen px/%/Auto, individuelle Overrides, transparente Außenfläche, echte Halbzellen und geometrische Kantenabstände.
- Octagon: große Achtecke und kleine Zwischenrauten als eigenständige belegbare logische Positionen. Auswahl am Hauptbutton, Tausch belegter Positionen, Doppeltipp zum Anlegen auf freier Raute, magnetisches Andocken, stabile IDs und Standard-Reset. Chevron: verschachtelte Pfeilkonturen. Beide sind im PR-Quellcode implementiert, nicht auf main; vollständige Browser-/Geometrieabnahme offen.
- Visueller Editor: ein Layoutmenü, direkte Vorschau, Anwenden/Abbrechen, Drag/Resize, numerische Positionen, Belegungsanzeige, magnetische Hilfen, Ghost als echte gerenderte Kopie, Touch/Double-Tap, sortierbare Listen, kontextabhängige Felder. Keine wirkungslosen Formauswahlen.
- Inhalte: Name, freier Text, Bilder, Icons, Trennlinie, Spacer, Fortschritt/Ring, Entitäts-/Attributwerte, Raum-/Licht-/Heizungs-/Feuchte-/CO₂-/Fenster-/Tür-/Anwesenheits-/Batterie-/Medien-/Staubsaugerdarstellung; Zustands-/Bildregeln, Sichtbarkeit und native Zeitwerte. Lichtgruppen, Farbe/Helligkeit/Farbtemperatur, Power-Aktionen, Dialoge/Untermenüs und Bestätigungen.
- Design: unabhängig konfigurierbare Main-/Hintergrundebene, Lichtfarbe und Helligkeit, Deckkraft, Glass, Shadow, Gradient, Accent, Themes iOS/Minimal/Neon/Dark/Warm, proportional/fest, normale/fette Schrift. Lokale/globale Alarme mit Priorität, Icon/Text/Entitätswert, Platzhaltern, Einheiten, Nachkommastellen und Schriftgröße.
- Wiederverwendung: Vorlagen, Duplikate, Import/Export, RoomPilot-Migration. Vier Sprachdateien DE/EN/IT/ES, universelle zentrale Übersetzungsschlüssel und Fallback; Vollständigkeit weiterhin auditieren. README, MANUAL.md, HTML-Manual, Screenshot-Workflow, Marketing, HACS und Performancevergleich. Update-Erkennung bei abweichendem geladenen Build mit lokalisiertem Reload-Hinweis; keine Garantie bei ausschließlich altem Cache.

### Probleme, Lösungswege und Nachweisstatus

| Problem | Lösung / aktueller Nachweis |
|---|---|
| Elemente außerhalb Hauptbutton, unübersichtliche Menüs | Gemeinsames inneres Raster und kontextbezogene Editorgruppen; alte Prototyp-PRs dokumentiert. |
| Layout springt auf Raster zurück / doppelte Auswahl | Transaktionaler Entwurf, eine Layoutauswahl, Vorschau vor Anwenden. Reale Regression weiter prüfen. |
| Ungleiche Wabenabstände und Drift bei Bildschirmwechsel | Gemeinsame Geometrie, senkrechter Kantenabstand, stabile honeycomb_snap_slot-Koordinaten; PR #19 übernommen und Mehrbreiten-Test angepasst. |
| Standard-Reset unvollständig | Alle äußeren individuellen YAML-/UI-/Template-Overrides und Backups bereinigen; Inhalt erhalten. |
| Halbe Waben fehlen oder sind unsichtbar | Logische Randzellen aus tatsächlicher Belegung, explizite Umwandlung; echte HA-Abnahme offen. |
| Halbe Rauten/versetzte Rechtecke fehlen | Optionale Randzellen in Diamond/Staggered; Tests im Quellcode, reale Anzeige prüfen. |
| Scrollsprünge | Scrollcontainer über Shadow-DOM, Anker/Fokus/offene Menüs sichern; wieder gemeldete Regression noch real prüfen. |
| Ghost zeigt Text/falsche Form | Render-Replik mit kopierten Styles/Shadow-DOM, tatsächlichem Clip-Path; 1:1-Vergleich und Touch-Regression noch offen. |
| Wirkungslose Standardform | Auswahl bei layoutgebundener Kontur ausblenden; erhaltene alte YAML-Werte prüfen. |
| 20er Hauptbutton-Grenze | Produktgrenze entfernt; Kapazitäts-/Performance-Tests weiterführen; moderne Geometrie auf verbleibende Spaltenlimits prüfen. |
| Alte Mosaic-Tests | Bento als neuer Standard, Legacy-Mosaic separat testen. |
| Halbzellenhöhe Test Zeile 521 (33.641 statt 34.641) | Erwartung auf (Vollhöhe minus Gap)/2 korrigiert, bestehende Kanten-/Bündigkeitstests beibehalten; vollständige CI noch nicht nachgewiesen. |
| Neuester CI-Blocker Zeile 450: 14 !== 12 | Historische Layoutanzahl steht im Widerspruch zu den zwei genehmigten neuen Layouts. Test auf exakte Menge aller 14 freigegebenen Presets aktualisieren, anschließend sämtliche weiteren Tests ausführen; kein Erfolg vor grüner CI behaupten. |
| Update ohne sichtbaren Versionswechsel | Build-ID und lokalisierter Reload-Hinweis implementiert; echter HACS-/iOS-Update-Test offen. |
| Alarmtext außerhalb Bereich | Begrenzung/Wrapping, ältere PR-19-Korrektur in aktuellen Code integriert; visuell prüfen. |

### Änderungshistorie seit letzter Konsolidierung

PR #19: stabile Wabenkoordinaten, Alarmtextbegrenzung und Mehrbreiten-Regression; PR #29: Ghost/Layoutsteuerung, Manual und Screenshot-Erzeugung. Beide am 29.12. in PR #30 integriert und geschlossen (Commit c9402f5, beide alten Heads sind Vorfahren des gemeinsamen Branches). PR #30 enthält außerdem Reload-Erkennung, Lokalisierung, README/Manual und neue Layouts:
- f842421: Octagon-/Chevron-Geometrie, Rendering, Halbzellen-Test.
- d385991: Editor-Auswahl, Sprachlabels, Manual/Screenshot-Workflow, Ghost-Kontur.
- 792dbfc: explizite Octagon-Rautenpositionen und Slot-Tausch.
- c9402f5: konsolidierte Historie und Waben-Regression, Octagon-Andocken.
- 15c4624: aktualisiertes Bundle und Build-ID.
- 46c76b6: zuletzt geprüfter aktueller PR-Head vor diesem Dokumentationscommit.

### Tatsächliche Abnahme

Einziger offener PR: https://github.com/albummi/flexbutton-card/pull/30, Branch fix/docs-ghost-localization-reload, offen, non-Draft, technisch mergefähig, nicht gemergt. PR-Beschreibung ist teilweise veraltet und muss mit tatsächlichem Umfang abgeglichen werden. main (0290e98) enthält Octagon/Chevron noch nicht. Für Head 46c76b6: HACS erfolgreich, Validate prototype fehlgeschlagen (https://github.com/albummi/flexbutton-card/actions/runs/52591929148), Manual Build erfolgreich (https://github.com/albummi/flexbutton-card/actions/runs/52591929453), Performance-Vergleich erfolgreich (https://github.com/albummi/flexbutton-card/actions/runs/52591929201). Screenshot-Artefakte nicht persönlich visuell abgenommen; kein Nachweis echter HA-/iPhone-Tests. Der Dokumentationscommit ändert den Head, daher CI erneut zuordnen. Kein Merge/Release allein wegen technischer Mergefähigkeit oder non-Draft-Status.

### Nächste Schritte in Reihenfolge

1. Fehler in tests/core.test.cjs:450 mit vollständigem 14-Preset-Vertrag beheben; nachfolgende Fehler einzeln untersuchen.
2. Exakte Geometrie/Abstände, Slot-Auswahl und -Tausch, Ghost-Fidelity, Scrollstabilität, Reset, Migration und Touch in Chromium/WebKit prüfen; alle 14 Layouts und große Karten testen.
3. Vollständiges Übersetzungsaudit, README/Manual mit echten aktuellen Screenshots und funktionierenden Links; RoomPilot-Vorbild beachten.
4. Bundle ausschließlich reproduzierbar aus Quellen bauen, CI für finalen SHA prüfen und reale HACS-/HA-/iPhone-Abnahme getrennt dokumentieren. ACCEPTANCE.md/STATUS.md/CHANGELOG und PR-Beschreibung synchronisieren.
5. Keine neuen parallelen PRs, keine ungefragte Veröffentlichung. Erst nach vollständiger Prüfung als fertig melden.


## Erweiterungsauftrag nach PR #31 – Nutzerfreigabe
Punkte 1–5 und 7 aus der Erweiterungsliste verbindlich: Mehrfachauswahl/Ausrichten/Verteilen/Skalieren/Kontextmenü, responsive gerätespezifische Profile inkl. Orientierung und visueller Vorschau, Drehregler/Vertikalslider/Verlauf/Modus/Timer, dynamische Buttons/Elemente/Filter/Gruppierung/Sortierung/Aggregation/Text, Zustandslayouts, ausklappbare Diagnose ganz unten. Punkt 6 nur erläutert, nicht implementieren ohne Freigabe. Eigener PR unabhängig von #31. Der erste Implementierungsstand nutzt JSON-Editoren für Profile/Regeln, native Bereichsregler (Dial noch nicht kreisförmig bedienbar), Basis-Mehrfachwerkzeuge und Diagnose. Vollständige visuelle Formulare, Kontextmenü, Verteilung, echte Dial-Geste, robuste responsive Vorschau, kontinuierlicher Countdown, Zeitachse/Grenzwerte im Verlauf, Diagnose Renderzeit/Kollisionen, umfassende Tests und Performance-Nachweis noch offen. Keine vollständige Fertigmeldung vor Abnahme.

## Zusätzliche Freigabe: Haptik und Seitenwechsel
Haptisches Feedback in Karteneinstellungen, standardmäßig aus, Intensität und Ereignisse einzeln konfigurierbar; nur unterstützte Browser, kein Feedback bei Vorschau/automatischen Aktionen. Automatischer Seitenwechsel in Hauptbutton-Einstellungen, individuelle Seiten, Intervall, manuelle Navigation, Anzeige, Pause bei Interaktion, Dialog oder verborgenem Dokument; Timer beim Disconnect bereinigen. Beide im PR #32 ergänzen; alle vorher freigegebenen Punkte 1–5 und 7 bleiben Pflicht. Alle übrigen Punkt-6-Vorschläge weiterhin nicht freigegeben. Initialer Code vorhanden; visuelle Seitenbearbeitung, vollständige Haptik für native Regler, zielgerichtete Teilaktualisierung ohne Neubau der gesamten Karte und Browser-/Performance-Abnahme offen.

## Follow-up implementation status — PR #32
Implemented visual profile/query/state/page forms, distribution actions, context actions, circular pointer dial, live countdown, chart timestamp coordinates/thresholds/fill/min-max and diagnostic render time/inner collisions. Fixed invalid trailing commas in FlexButtonCard class methods (previous head failed syntax and all workflows). Remaining validation and implementation gaps must not be hidden: batch operations on non-grid geometry, full variant editor parity, safe targeted page rendering, all native control haptics, real browser/mobile acceptance, screenshot inspection and performance measurements. No automatic merge.


## Corrected owner requirement: animated alarm frame, not marquee
The owner explicitly rejects scrolling alarm text. Remove the mistakenly implemented marquee and settings; preserve normal alarm messages. Use RoomPilot PR #9 at c67c312f as reference: lazy SVG track and animated segment, contour-specific paths, configurable width/color/lap duration/length/glow/static, button/card target, static fallback for low performance and reduced motion. Benchmark baseline 32b4236: 50 buttons desktop 43.7 ms build, 0.8 ms relevant update; 1764fc4: 37.9 ms / 0.8 ms, mobile 29.1 ms / 0.4 ms. Separate CI runners prevent causal claims. New source changes include partial tile replacement, shared constructed stylesheet fallback, domain/state-gated dynamic refresh, batched and cached history, offscreen animation pause, content-visibility, initial geometry reuse. Advanced benchmark and frame screenshots added; exact-head results not yet verified. Editor incremental refresh and broader geometry caching remain follow-up if not actually implemented; do not claim complete acceptance. No automatic merge.

## Geometry and incremental editor follow-up
Cache inner, outer and compact geometry with bounded LRU maps, input-sensitive invalidation and mutation isolation; tests added. Reuse preview tile DOM and preserve selected-element presentation forms, but structural edits intentionally fall back to full editor render to avoid stale event closures. Full incremental form reconciliation remains unproven. Removed aggressive content-visibility optimization after browser failure (vacuum battery assertion at tools/test_browser.py:113); battery/fan formatting excludes extra unit. Exact-head tests pending. Last verified benchmark 52624273411 succeeded at 5b5d080: 50 buttons desktop 19.1 ms build vs 33.6 button-card, .3 vs 1.4 relevant; mobile 20.8 vs 23.2, .35 vs .6. Advanced page switch 2.9/2.95 ms, dynamic relevant 19.5/19.8 ms, editor render 17.1/16.75 ms, 50 alarm frame intervals 16.7 ms. Not equivalent to physical device results.

## Owner feedback after PR #32 merge
Replace detached batch checkbox list with visual multi-selection in main/inner previews; operations must respect geometry, draft Apply and undo. Fix touch context menu release, page labels and layout, reuse standard element editor, expose six advanced element types in actual picker, group state variants and rules without breaking YAML, dispatch native HA haptic event (physical iPhone validation required), remove duplicate nested style presets while preserving content styling. Existing design section browser regression must be addressed. Do not merge before acceptance. Current implementation groups rules in one section but does not yet unify their underlying condition model; page preview uses ordinary element settings but does not yet provide direct drag positioning. Geometric batch alignment and touch acceptance require additional verification.

## Owner decisions after PR #33
Remove multi-selection entirely; it provides no benefit to the owner. Dynamic query editor must explain empty filters, show actual choices and matching entities, separate appearance from filtering, and support double-tap of generated buttons to open their generating rule. Do not silently convert generated buttons to static buttons. Touch context menu stays visible while held, starts a four-second dismissal timer only on release, and has an explicit close cross. No merge without approval. Verify ordinary touch dragging and double-tap remain functional, dynamic overlay geometry matches all layouts, and filters work on iOS. CI and physical iPhone acceptance pending.

## Consolidated correction after PR #35 merge
Main 35ff98e contains source corrections but stale shipped bundle (30760184); rebuild using exact source manifest and translations, verify final resource. Incorporate PR #34 pointer-capture cleanup without losing four-second dismissal and close cross. Owner removed dynamic main and sub-element generation; legacy YAML keys ignored, not overwritten. New/missing min_viewport_width is zero, explicit values preserved across layouts/pages. Direct animation independent of entity state (issue #36), reduced motion honored. Native action picker label deduplicated and own entity default. Inner ghost created only after actual movement, repeated same-cell calculations skipped, safe shadow cloning and shorter scroll restoration. Full incremental editor and physical touch verification remain open. No merge without approval.

## PR #37 physical acceptance and follow-up
Owner reported 29/44 passed: viewport 9/9, direct animations 10/10, dynamic removal and duplicate label accepted, all four CI checks accepted. Remaining: partial action entity defaults, context menu too small and too low on iPhone, close/actions/no accidental tap not accepted; inner ghost absent, lag, scroll jumps, open sections and resize not accepted; docs/screenshots not accepted. Follow-up branch uses common action resolver, centered 44px context controls, lightweight ghost and in-place inner drag commit. Full structural editor reconciliation and physical validation remain outstanding. Preserve accepted behavior. Do not claim completion based on code alone.

## Follow-up after PR #39 (17/30 accepted)
Owner accepted fluid inner move/resize, scroll stability, open sections, undo/redo and numeric position sync; preserve them. Ghost still invisible: move ghost to absolute layer above actual preview, avoid rebuilding editor. Menu position/timing/actions accepted, make slightly smaller while retaining 44px targets. Multi/auto action defaults still incomplete: shared resolver plus update picker on hass changes. Issue #40 generic icon auto discovery: explicit domain/device class filters, seed inference, registry area overrides, include/exclude, no unrestricted area matching. Issue #38 Now Playing overflow-only marquee, not alarm marquee; reduced motion, stable text updates and resize measurement. Open umbrella issue #2 remains until full v0.1 acceptance. Last CI mobile failure tools/test_mobile_editor.py:16 narrow preset width; adjust CSS, do not weaken assertion. Actual screenshots and physical acceptance remain pending. No merge.

## Issue #42 development

### Card Popup (Issue #42)
Use `action: card` on main or element tap/double-tap/hold actions. Example:
```yaml
tap_action:
  action: card
  card:
    type: thermostat
    entity: climate.living_room
  popup:
    size: auto
    show_title: false
    show_close_button: true
    close_on_outside: true
```
The searchable built-in catalog and installed custom-card metadata provide selection. Per-card HA visual editors are used when available, with form/editor compatibility fallbacks and a JSON configuration fallback (JSON is a YAML subset). Preview is noninteractive, updates on config and hass changes. Native full catalog dialog and free-form YAML are not guaranteed. Popup supports size presets, dimensions, limits, title, close controls, backdrop, padding, radius, animation and reduced motion. Cards are created lazily with HA card helpers and receive live hass updates. Only one FlexButton card popup is active at a time. Context menu Edit opens the selected item settings. Main icon uses configured color when no active light color exists; state rules override it. Real HA compatibility and physical acceptance remain required.

Preserve accepted inner editor performance. Now Playing flex text width constrained, ghost visibility explicitly set; physical verification pending. Do not mark the issue complete solely on mock tests. RoomPilot #10 waits for FlexButton acceptance. No automatic merge.
