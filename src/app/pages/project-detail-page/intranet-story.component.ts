import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../core/services/language.service';
import type { PortfolioProject } from '../../core/models/projects.models';


/** Markierungen beziehen sich auf die Originalbilder im Format 1920 × 911. */
const scenes = [
  {
    file: 'intranet-import-inbox', x: 54, y: 24,
    de: ['Import prüfen', 'Was darf die neue Datei ändern?', 'Wenn eine aktualisierte XLSX-Datei eintrifft, kann die Produktion bereits am Auftrag arbeiten. Ein automatisches Überschreiben würde Änderungen aus der laufenden Arbeit gefährden.', 'Ich lasse Abweichungen beim Reimport als Konflikte anzeigen. Das kostet einen Prüfschritt, macht aber sichtbar, wo Datei und Auftrag voneinander abweichen.'],
    en: ['Review import', 'What can the new file change?', 'By the time a revised spreadsheet arrives, production may already be working on the order. Replacing records automatically could erase changes made on the floor.', 'I surface discrepancies as conflicts during reimport. This adds a review step and shows exactly where the file and the current order disagree.']
  },
  {
    file: 'intranet-order-status', x: 13, y: 34,
    de: ['Teilmengen', 'Wann ist ein Auftrag fertig?', 'Ein Teil der Auflage ist fertig, der Rest noch in Arbeit. Ein einzelner Haken würde diesen Unterschied verschlucken.', 'Ich habe Teilmengen und Bearbeitungszeiten dem Auftrag zugeordnet. So lässt sich der Fortschritt in der Liste ablesen. Wer eine Änderung nachvollziehen will, öffnet die Historie direkt am Auftrag.'],
    en: ['Partial quantities', 'When is an order complete?', 'Part of a print run is finished while the rest is still in progress. A single checkbox would hide that distinction.', 'I linked partial quantities and processing times to the order. The list shows progress at a glance, with the change history available on the order itself.']
  },
  {
    file: 'projects-board', x: 66, y: 38,
    de: ['Aufgabenboard', 'Wer übernimmt den nächsten Schritt?', 'Die Produktion verfolgt Mengen und Bearbeitungsstände. Das Team plant mit Aufgaben und Zuständigkeiten. Beides in einer Tabelle abzubilden hätte jede Ansicht komplizierter gemacht.', 'Ich verknüpfe Aufträge und Aufgaben über feste Zuordnungen. Das Board bleibt eigenständig. Dafür muss die Synchronisierung auch bei späteren Änderungen den Bezug zum richtigen Auftrag erhalten.'],
    en: ['Task board', 'Who takes the next step?', 'Production tracks quantities and progress. The team plans tasks and ownership. Combining both in one table would have complicated each view.', 'I link tasks to their source orders. The board stays independent, at the cost of keeping those links intact as records change during synchronisation.']
  },
  {
    file: 'intranet-user-rights-modal', x: 48, y: 40,
    de: ['Rechtekern', 'Wer darf den Auftrag sehen?', 'Eine Person kann auf dem Board eine Aufgabe bearbeiten, ohne dadurch die Produktionsplanung verwalten zu dürfen. Eine Rolle für das gesamte Intranet wäre dafür zu grob.', 'Ich habe Anmeldung, App-Freigabe und einzelne Aktionen getrennt. Die Navigation zeigt verfügbare Apps. Die API prüft beim Zugriff zusätzlich die konkrete Berechtigung und den Objektbezug.'],
    en: ['Permissions', 'Who can see the order?', 'Someone may edit a board task without permission to manage production. A single platform-wide role would be too broad.', 'I separated sign-in, app access and actions. Navigation exposes available apps. The API checks the requested action and the object it applies to.']
  },
  {
    file: 'document-share', x: 42, y: 41,
    de: ['Document Share', 'Was darf die Suche verraten?', 'Schon ein Dateiname kann Informationen preisgeben. Deshalb muss die Suche dieselben Zugriffsgrenzen respektieren wie der Weg über die Kategorien.', 'In Document Share greifen die zentralen Freigaben und die Rechte für einzelne Kategorien ineinander. Die Vorschau entsteht separat im Hintergrund. Damit muss der Upload nicht auf die Aufbereitung warten.'],
    en: ['Document Share', 'What can search reveal?', 'Even a filename can reveal sensitive information. Search needs to respect the same boundaries as category navigation.', 'Document Share combines central access with category permissions. Previews are generated separately in the background so uploads can finish before processing does.']
  },
  {
    file: 'intranet-db-health', x: 36, y: 32,
    de: ['System Health', 'Was passiert, wenn eine Vorschau ausbleibt?', 'Der Upload kann erfolgreich sein, während ein Hintergrundjob noch aussteht. Für die Fehlersuche reicht der Blick auf die Oberfläche dann nicht aus.', 'Im geschützten Betriebsbereich kann ich Datenbank, Redis, Worker und Dienstprotokolle prüfen. Diese zusätzliche Betriebssicht ist der Preis dafür, dass zeitintensive Aufgaben außerhalb der direkten Anfrage laufen.'],
    en: ['System Health', 'What if a preview never arrives?', 'An upload can succeed while its background job remains pending. The interface alone cannot explain the delay.', 'The protected operations area lets me inspect the database, Redis, workers and service logs. Moving slow work outside the request requires this extra visibility.']
  }
];

/** Verbindet die redaktionellen Schritte mit der bestehenden Projektgalerie. */
@Component({
  selector: 'bp-intranet-story',
  imports: [RouterLink],
  templateUrl: './intranet-story.component.html',
  styleUrl: './intranet-story.component.scss'
})
export class IntranetStoryComponent {
  readonly project = input.required<PortfolioProject>();
  readonly zoom = output<number>();
  readonly language = inject(LanguageService).language;
  readonly de = computed(() => this.language() === 'de');
  readonly current = signal(0);
  readonly selected = signal('production');
  /** Die Verwaltung ergänzt das fachliche App-Verzeichnis. */
  readonly apps = computed(() => [
    ...(this.project().appModules ?? []),
    {
      id: 'admin', icon: 'admin_panel_settings',
      title: this.de() ? 'Verwaltung' : 'Administration',
      text: this.de() ? 'Hier werden Konten freigegeben und App-Zugriffe zugeordnet. Die Fachanwendungen prüfen anschließend, welche Aktionen für diese Person erlaubt sind.' : 'Accounts are approved and app access is assigned here. Each application checks which actions the user can perform.'
    }
  ]);
  readonly selectedApp = computed(() => this.apps().find(app => app.id === this.selected())!);
  readonly steps = computed(() => scenes.map(scene => {
    const gallery = this.project().gallery;
    const index = gallery.findIndex(item => item.image?.endsWith('/' + scene.file + '.webp'));
    return { ...scene, index, image: gallery[index], copy: scene[this.language()] };
  }));
  /** Nur belegte Ansichten zuordnen. Weitere Apps erhalten fachliche Skizzen. */
  readonly preview = computed(() => {
    const files: Record<string, string> = {
      production: 'intranet-order-status', projects: 'projects-board', health: 'intranet-db-health',
      'document-share': 'document-share', admin: 'intranet-user-rights-modal'
    };
    const gallery = this.project().gallery;
    const index = gallery.findIndex(item => item.image?.endsWith('/' + files[this.selected()] + '.webp'));
    return index < 0 ? null : { item: gallery[index], index };
  });
  /** Der Beispielfall ändert nur den Prüfstatus, der Auftrag bleibt abgeschlossen. */
  readonly complaintOpen = signal(false);
  readonly layer = signal(0);
  readonly layers = computed(() => this.de() ? [
    ['Anmeldung', 'Eine Sitzung für alle Apps', 'Der gemeinsame Login liefert den Sitzungskontext. Eine App kann ich damit öffnen, wenn sie für mein Konto freigegeben ist. Ob ich dort einen Auftrag ändern darf, prüft die API separat.'],
    ['Daten', 'Ein Auftrag, mehrere Zustände', 'Die Produktionsplanung führt den Auftrag. Projects hält die Verbindung über Sync-Links und verarbeitet Änderungen über eine Outbox. Eine Aufgabe kann damit ihren eigenen Verlauf behalten.'],
    ['Ereignisse', 'Wer muss von Änderungen erfahren?', 'Django Channels und Redis melden Änderungen an die betroffenen Oberflächen. Für wiederkehrende Aufgaben und Dokumentvorschauen nutze ich Celery. Dadurch laufen zeitintensive Jobs unabhängig von der offenen Browserseite.']
  ] : [
    ['Sign-in', 'One session across apps', 'The shared login establishes a session. I can open apps enabled for my account. The API separately checks whether I may change an order.'],
    ['Data', 'One order, multiple states', 'Production owns the order. Projects uses sync links and an outbox to process changes. Tasks can retain their own history.'],
    ['Events', 'Who needs to know?', 'Django Channels and Redis notify the relevant interfaces. Celery handles recurring tasks and document previews independently of the open browser page.']
  ]);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroy = inject(DestroyRef);

  /** Die mittlere Lesezone steuert den Bildschirm auch beim Zurückscrollen. */
  constructor() {
    afterNextRender(() => {
      const blocks = this.host.nativeElement.querySelectorAll<HTMLElement>('.step');
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) this.current.set(Number((entry.target as HTMLElement).dataset['index']));
        }
      }, { rootMargin: '-40% 0px -40% 0px' });
      blocks.forEach(block => observer.observe(block));
      this.destroy.onDestroy(() => observer.disconnect());
    });
  }
}
