// Versionen von ClassHub – neueste zuoberst.
// Bei jedem Update hier einen neuen Eintrag oben anfügen und die Nummer erhöhen.
export interface Patch {
  version: string
  date: string // YYYY-MM-DD
  title: string
  changes: string[]
}

export const CHANGELOG: Patch[] = [
  {
    version: '1.16', date: '2026-12-13', title: 'Pinnwand, Lernziele & erledigte Gruppen',
    changes: ['Neue Pinnwand: Beiträge statt nur Termine – öffentlich oder privat.', 'Lernziele zu einer Prüfung teilen; sie erscheinen direkt bei der Prüfung.', 'Der Admin kann Beiträge oben anpinnen und wieder loslösen; Angepinntes steht auch auf dem Dashboard.', 'Gruppen können ihre Gruppenarbeit als «Erledigt» abschliessen.'],
  },
  {
    version: '1.15', date: '2026-12-13', title: 'Gruppen & Klassenchef',
    changes: ['Neue Seite «Gruppen»: Gruppenarbeiten mit Einteilung, Thema und Datum. Deine Gruppe ist hervorgehoben.', 'Der Admin kann Gruppen von Hand oder zufällig einteilen.', 'Das Dashboard zeigt den Klassenchef und deine nächsten Gruppenarbeiten.'],
  },
  {
    version: '1.14', date: '2026-12-13', title: 'Versionen & Neuigkeiten',
    changes: ['Neuer Knopf mit der Versionsnummer: zeigt alle Updates von ClassHub.', 'Ein roter Punkt erscheint, sobald es etwas Neues gibt.'],
  },
  {
    version: '1.13', date: '2026-12-13', title: '«Diese Woche» aufgeräumt',
    changes: ['Einträge verdecken die Anzahl Lektionen nicht mehr – sie stehen jetzt darunter.', 'Lange Titel werden nicht mehr abgeschnitten.'],
  },
  {
    version: '1.12', date: '2026-12-13', title: 'SOL zählt nicht als Lektion',
    changes: ['Die Anzahl Lektionen auf dem Dashboard zählt SOL nicht mehr mit (z. B. «4 Lektionen + SOL»).', 'Die Datenbank wird automatisch wach gehalten, auch in den Ferien.'],
  },
  {
    version: '1.11', date: '2026-12-13', title: 'Neues Logo & rote Farben',
    changes: ['Neues ClassHub-Logo: rot im hellen Modus, anthrazit im Dark Mode.', 'Die ganze Website in den Logo-Farben.', 'Begrüssung mit Ausrufezeichen: «Guten Abend, Besar!».'],
  },
  {
    version: '1.10', date: '2026-12-13', title: 'Persönliche Begrüssung',
    changes: ['Das Dashboard begrüsst dich mit deinem Vornamen.'],
  },
  {
    version: '1.9', date: '2026-12-13', title: 'Fach TE',
    changes: ['TE · Trainingseinheiten im Notenrechner.'],
  },
  {
    version: '1.8', date: '2026-12-13', title: 'BF-Teilbereiche',
    changes: ['Bei BF wählst du Rechnungswesen, Verträge oder Sonstiges.', 'Die BF-Karte zeigt den Schnitt pro Teilbereich.'],
  },
  {
    version: '1.7', date: '2026-12-13', title: 'KF im WPB',
    changes: ['Französisch zählt zum Wahlpflichtbereich (WPB) statt zu einem HKB.'],
  },
  {
    version: '1.6', date: '2026-12-13', title: 'Noten nach HKB und Fach',
    changes: ['Jede Note hat Fach und HKB.', 'Umschalter «Nach HKB» / «Nach Fach» mit eigenen Durchschnitten, Diagramm und Zielrechner.'],
  },
  {
    version: '1.5', date: '2026-12-13', title: 'Pausen & Live-Uhr',
    changes: ['Pausen und Mittagspause (Di/Mi) werden aus dem Stundenplan berechnet.', 'Live-Uhr auf dem Dashboard mit «Jetzt läuft» und Fortschrittsbalken.'],
  },
  {
    version: '1.4', date: '2026-12-13', title: 'Coaching privat',
    changes: ['Coaching-Termine sieht nur noch die betroffene Person.', 'Admins können Termine für einzelne Personen erstellen.'],
  },
  {
    version: '1.3', date: '2026-12-13', title: 'Öffentliche Einträge',
    changes: ['Einträge privat oder öffentlich für die ganze Klasse speichern.', 'Lange Beschreibungen mit «mehr» aufklappen.', 'Fehler behoben: Umschalter im Formular haben zu früh gespeichert.'],
  },
  {
    version: '1.2', date: '2026-12-13', title: 'Logo & Handy',
    changes: ['Erstes ClassHub-Logo und App-Symbol für den Home-Bildschirm.', 'Auf dem Handy lässt sich die Seite nicht mehr seitlich verschieben.'],
  },
  {
    version: '1.1', date: '2026-12-13', title: 'Handy & Admin-Ansicht',
    changes: ['Navigationsleiste unten auf dem Handy.', 'Admin kann zwischen Admin- und normaler Ansicht wechseln.'],
  },
  {
    version: '1.0', date: '2026-12-13', title: 'Start von ClassHub',
    changes: ['Eigene Logins für alle 20 Personen.', 'Dashboard, Kalender, Stundenplan, Prüfungen, Absenzen, Notenrechner und Ferien.', 'Prüfungsplan, Ferien, Sport, Coaching und Stundenplan eingetragen.'],
  },
]

export const CURRENT_VERSION = CHANGELOG[0].version
