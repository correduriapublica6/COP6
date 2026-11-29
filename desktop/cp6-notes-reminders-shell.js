(() => {
  const NAV_ID = "cp6NotesRemindersNav";
  const VIEW_ID = "notasView";
  const STYLE_ID = "cp6NotesRemindersStyles";
  function addStylesheet() {
    if (document.getElementById(STYLE_ID)) return;
    const stylesheet = document.createElement("link");
    stylesheet.id = STYLE_ID;
    stylesheet.rel = "stylesheet";
    stylesheet.href = "cp6-notes-reminders.css?v=notes-reminders-20261129-01";
    document.head.append(stylesheet);
  }
  function addNavigation() {
    if (document.getElementById(NAV_ID)) return;
    const nav = document.querySelector(".v2-nav");
    if (!nav) return;
    const button = document.createElement("button");
    button.id = NAV_ID;
    button.type = "button";
    button.dataset.appView = "notas";
    button.setAttribute("aria-label", "Abrir Notas y recordatorios");
    button.className = "cp6-nav-link";
    button.innerHTML = '<span class="cp6-hand-icon" aria-hidden="true"><i class="fa-regular fa-note-sticky"></i></span><span>Notas y recordatorios</span>';
    button.addEventListener("click", (event) => {
      event.preventDefault();
      window.ControlAvaluosDesktop?.switchAppView?.("notas");
    });
    nav.append(button);
  }
  function addView() {
    if (document.getElementById(VIEW_ID)) return;
    const workspace = document.querySelector("#appShell .app-workspace");
    if (!workspace) return;
    const section = document.createElement("section");
    section.id = VIEW_ID;
    section.className = "app-view cp6-notes-reminders-view";
    section.hidden = true;
    section.setAttribute("aria-label", "Notas generales y recordatorios");
    section.innerHTML = `
      <div class="cp6-notes-page-shell">
        <header class="cp6-notes-page-header">
          <div><span class="cp6-notes-kicker">ORGANIZACIÓN DEL EQUIPO</span><h2>Notas y recordatorios</h2><p>Notas generales y seguimiento de recordatorios.</p></div>
        </header>
        <section class="cp6-notes-gate" id="cp6NotesGate" aria-labelledby="cp6NotesGateTitle">
          <div class="cp6-notes-gate-card">
            <span class="cp6-notes-gate-icon" aria-hidden="true"><i class="fa-solid fa-shield-halved"></i></span>
            <div class="cp6-notes-gate-copy"><h3 id="cp6NotesGateTitle">Confirma tu acceso</h3><p>Para proteger las notas y los recordatorios asignados, vuelve a confirmar tu contraseña de CP6. Esta confirmación abre solo este apartado.</p></div>
            <form id="cp6NotesLoginForm" class="cp6-notes-login-form">
              <label>Usuario<input id="cp6NotesLoginUser" name="name" autocomplete="username" readonly></label>
              <label>Contraseña de CP6<input id="cp6NotesLoginPassword" name="password" type="password" autocomplete="current-password" required></label>
              <button type="submit" class="cp6-notes-primary-button"><i class="fa-solid fa-lock-open" aria-hidden="true"></i> Entrar</button>
            </form>
            <p id="cp6NotesAccessFeedback" class="cp6-notes-feedback" role="status" aria-live="polite" hidden></p>
          </div>
        </section>
        <div id="cp6NotesWorkspace" class="cp6-notes-workspace" hidden>
          <div class="cp6-notes-columns">
            <section class="cp6-notes-panel cp6-notes-panel-notes" aria-labelledby="cp6NotesPanelTitle">
              <header class="cp6-notes-panel-header"><div><h3 id="cp6NotesPanelTitle">Notas generales</h3><p>Comparte información útil para el equipo.</p></div><span class="cp6-notes-panel-icon" aria-hidden="true"><i class="fa-regular fa-note-sticky"></i></span></header>
              <form id="cp6SharedNoteForm" class="cp6-notes-form">
                <label for="cp6NoteTitle">Título</label><input id="cp6NoteTitle" name="title" maxlength="160" placeholder="Escribe un título" required>
                <label for="cp6NoteContent">Contenido</label><textarea id="cp6NoteContent" name="content" maxlength="12000" rows="4" placeholder="Escribe el contenido de la nota" required></textarea>
                <div class="cp6-notes-form-actions"><button type="submit" id="cp6SaveNoteButton" class="cp6-notes-primary-button"><i class="fa-regular fa-floppy-disk" aria-hidden="true"></i> Guardar nota</button><button type="button" id="cp6CancelNoteEdit" class="cp6-notes-secondary-button" hidden>Cancelar</button></div>
                <p id="cp6NotesFeedback" class="cp6-notes-feedback" role="status" aria-live="polite" hidden></p>
              </form>
              <div class="cp6-notes-list-toolbar"><h4>Notas</h4><label class="cp6-notes-search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input id="cp6NotesSearch" type="search" placeholder="Buscar nota" aria-label="Buscar nota"></label></div>
              <div class="cp6-shared-notes-list" id="cp6SharedNotesList" aria-live="polite"></div>
            </section>
            <section class="cp6-notes-panel cp6-notes-panel-reminders" aria-labelledby="cp6ReminderPanelTitle">
              <header class="cp6-notes-panel-header"><div><h3 id="cp6ReminderPanelTitle">Nuevo recordatorio</h3><p>Elige cuándo y a quién va dirigido.</p></div><span class="cp6-notes-panel-icon is-reminder" aria-hidden="true"><i class="fa-regular fa-calendar-check"></i></span></header>
              <form id="cp6ReminderForm" class="cp6-notes-form cp6-reminder-form">
                <label for="cp6ReminderTitle">Título</label><input id="cp6ReminderTitle" name="title" maxlength="160" placeholder="Ej. Reunión" required>
                <label for="cp6ReminderSubject">Asunto</label><textarea id="cp6ReminderSubject" name="subject" maxlength="4000" rows="2" placeholder="Describe el motivo del recordatorio" required></textarea>
                <div class="cp6-reminder-datetime-fields"><label for="cp6ReminderDate">Día<input id="cp6ReminderDate" name="day" type="date" required></label><label for="cp6ReminderTime">Hora<input id="cp6ReminderTime" name="time" type="time" required></label></div>
                <label for="cp6ReminderAudience">Dirigido a</label><select id="cp6ReminderAudience" name="audience" required><option value="">Selecciona destinatarios</option><option value="self">Para mí</option><option value="all">Todos los usuarios administrativos</option><option value="selected">Usuarios específicos</option></select>
                <label id="cp6ReminderRecipientsWrap" class="cp6-reminder-recipients-wrap" for="cp6ReminderRecipients" hidden>Selecciona usuarios administrativos<select id="cp6ReminderRecipients" name="recipientIds" multiple size="4"></select><small>Usa Ctrl (Windows) o ⌘ (Mac) para seleccionar más de una persona.</small></label>
                <div class="cp6-notes-form-actions"><button type="submit" id="cp6SaveReminderButton" class="cp6-notes-primary-button"><i class="fa-regular fa-floppy-disk" aria-hidden="true"></i> Guardar recordatorio</button><button type="button" id="cp6CancelReminderEdit" class="cp6-notes-secondary-button" hidden>Cancelar</button></div>
                <p id="cp6ReminderFeedback" class="cp6-notes-feedback" role="status" aria-live="polite" hidden></p>
              </form>
              <section class="cp6-reminder-list-section" aria-labelledby="cp6UpcomingTitle"><header><h4 id="cp6UpcomingTitle">Próximos</h4><span class="cp6-reminder-count" id="cp6UpcomingCount">0</span></header><div id="cp6UpcomingReminders" class="cp6-reminder-list" aria-live="polite"></div></section>
              <section class="cp6-reminder-list-section is-overdue" aria-labelledby="cp6OverdueTitle"><header><h4 id="cp6OverdueTitle">Vencidos</h4><span class="cp6-reminder-count" id="cp6OverdueCount">0</span></header><div id="cp6OverdueReminders" class="cp6-reminder-list" aria-live="polite"></div><p class="cp6-overdue-note">Los recordatorios vencidos permanecen aquí hasta que se modifiquen o eliminen.</p></section>
            </section>
          </div>
          <p class="cp6-notes-footer"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> Las notas son generales para usuarios de CP6. Los recordatorios se muestran según sus destinatarios. Este apartado no envía avisos automáticos.</p>
        </div>
      </div>`;
    workspace.append(section);
  }
  addStylesheet();
  addNavigation();
  addView();
})();
