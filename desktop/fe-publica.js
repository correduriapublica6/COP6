(() => {
  const desktop = window.ControlAvaluosDesktop;
  if (!desktop) return;
  const root = document.getElementById('fe-publicaView');
  if (!root) return;
  const instruments = ['Póliza', 'Acta'];
  const actTypes = ['Constitución de sociedad', 'Modificación de sociedad', 'Acta de asamblea', 'Notificación', 'Interpelación', 'Certificación', 'Fe de Hechos', 'Cotejo', 'Ratificación de firmas', 'Contrato', 'Convenio', 'Dictamen'];
  let records = [];
  let editingId = '';
  let importRows = [];
  let consecutiveRequest = 0;
  const $ = (selector) => document.querySelector(selector);
  const esc = (value) => String(value ?? '').replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
  const plain = (value) => String(value || '').trim();
  const formatDate = (iso) => { if (!iso) return ''; const date = new Date(`${iso}T12:00:00`); return Number.isNaN(date.getTime()) ? iso : new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date); };
  const today = () => new Date().toISOString().slice(0, 10);
  const nextConsecutive = async () => { const result = await desktop.apiRequest('/fe-publica/next-consecutivo'); if (!result?.consecutivo) throw new Error('El servidor no devolvió un consecutivo disponible.'); return String(result.consecutivo); };
  const units = ['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince','dieciséis','diecisiete','dieciocho','diecinueve','veinte','veintiuno','veintidós','veintitrés','veinticuatro','veinticinco','veintiséis','veintisiete','veintiocho','veintinueve'];
  const tens = ['','','veinte','treinta','cuarenta','cincuenta','sesenta','setenta','ochenta','noventa'];
  const numberWords = (value) => { const n = Number(String(value || '').replace(/\D/g, '')); if (!Number.isFinite(n)) return ''; if (n < 30) return units[n]; if (n < 100) return n % 10 ? `${tens[Math.floor(n / 10)]} y ${units[n % 10]}` : tens[Math.floor(n / 10)]; if (n < 1000) { const hundreds = ['','ciento','doscientos','trescientos','cuatrocientos','quinientos','seiscientos','setecientos','ochocientos','novecientos']; return n === 100 ? 'cien' : `${hundreds[Math.floor(n / 100)]}${n % 100 ? ` ${numberWords(n % 100)}` : ''}`; } if (n < 1000000) { const thousands = Math.floor(n / 1000); return `${thousands === 1 ? 'mil' : `${numberWords(thousands)} mil`}${n % 1000 ? ` ${numberWords(n % 1000)}` : ''}`; } return String(value); };
  const dateNarrative = (iso) => { if (!iso) return '[fecha]'; const date = new Date(`${iso}T12:00:00`); if (Number.isNaN(date.getTime())) return iso; const month = new Intl.DateTimeFormat('es-MX', { month: 'long' }).format(date); return `a los ${numberWords(date.getDate())} días del mes de ${month.charAt(0).toUpperCase() + month.slice(1)} del año ${numberWords(date.getFullYear())}`; };
  const narrative = (data) => { const number = data.consecutivoLetra || numberWords(data.consecutivo) || '[consecutivo]'; const date = dateNarrative(data.fecha); const company = data.empresa || '[empresa]'; if (data.instrumento === 'Acta') return `Acta número ${number}, ${date}, se hizo constar la ${data.tipoActo || '[tipo de acto]'} respecto a los hechos relacionados con motivo de la empresa ${company}, a solicitud de ${data.solicitante || '[solicitante]'} en representación de la empresa. Doy Fe.`; const parties = data.partesInteresadas || '[partes interesadas]'; return `Póliza número ${number}, ${date}, se hizo constar la ${data.tipoActo || '[tipo de acto]'} de ${company}, que otorgan los señores ${parties}. Doy Fe.`; };
  const editor = () => document.getElementById('fePublicaEditor');
  function buildEditor() { if (editor()) return; const el = document.createElement('section'); el.id = 'fePublicaEditor'; el.className = 'fe-publica-editor'; el.innerHTML = `<div class="fe-editor-heading"><div><span class="fe-publica-kicker">CAPTURA DE INSTRUMENTO</span><h2 id="fePublicaDialogTitle">Nueva póliza o acta</h2><p>Captura los datos y revisa la narrativa antes de guardar.</p></div><div class="fe-editor-actions"><button class="secondary-button" id="fePublicaCancelButton" type="button">Volver a registros</button><button class="primary-button btn-copu-primary" id="fePublicaSaveButton" form="fePublicaForm" type="submit">Guardar registro</button></div></div><form id="fePublicaForm"><input type="hidden" id="fePublicaId"><div class="fe-editor-grid"><div class="fe-editor-card"><h3>Datos del instrumento</h3><div class="fe-publica-form-grid"><label>Consecutivo *<input id="feConsecutivo" maxlength="40" readonly></label><label>Instrumento *<select id="feInstrumento" required>${instruments.map((item) => `<option>${item}</option>`).join('')}</select></label><label>Tipo de acto *<select id="feTipoActo" required>${actTypes.map((item) => `<option>${item}</option>`).join('')}</select></label><label>Fecha *<input id="feFecha" required type="date"></label><label>Solicitante<input id="feSolicitante"></label><label>Compareciente<input id="feCompareciente"></label><label>Empresa<input id="feEmpresa"></label><label>Libro de Registro<input id="feLibroRegistro"></label><label class="full">Partes Interesadas<textarea id="fePartesInteresadas"></textarea></label><label class="full">Asiento Registral<input id="feAsientoRegistral"></label></div></div><div class="fe-editor-card fe-editor-preview"><div class="fe-preview-heading"><h3>Texto Narrativo</h3></div><textarea class="fe-narrative" id="feTextoGenerado"></textarea><p class="fe-preview-help">El texto se genera automáticamente con el formato de póliza o acta y puede editarse antes de guardar.</p></div></div><p class="form-message" id="fePublicaFormMessage" role="alert"></p></form>`; root.prepend(el); const form = el.querySelector('#fePublicaForm'); ['feConsecutivo','feInstrumento','feTipoActo','feFecha','feSolicitante','feCompareciente','feEmpresa','feLibroRegistro','fePartesInteresadas','feAsientoRegistral'].forEach((id) => { const field = el.querySelector(`#${id}`); field.addEventListener('input', updateNarrative); field.addEventListener('change', () => { const narrativeField = el.querySelector('#feTextoGenerado'); narrativeField.dataset.edited = ''; updateNarrative(); }); }); el.querySelector('#feTextoGenerado').addEventListener('input', (event) => { event.currentTarget.dataset.edited = 'true'; }); form.addEventListener('submit', saveRecord); el.querySelector('#fePublicaCancelButton').addEventListener('click', closeEditor); }
  function getFormData() { const consecutive = $('#feConsecutivo').value; return { id: $('#fePublicaId').value, consecutivo: consecutive, consecutivoLetra: numberWords(consecutive), instrumento: $('#feInstrumento').value, tipoActo: $('#feTipoActo').value, fecha: $('#feFecha').value, fechaLetra: dateNarrative($('#feFecha').value), solicitante: $('#feSolicitante').value, compareciente: $('#feCompareciente').value, empresa: $('#feEmpresa').value, libroRegistro: $('#feLibroRegistro').value, partesInteresadas: $('#fePartesInteresadas').value, asientoRegistral: $('#feAsientoRegistral').value, textoGenerado: $('#feTextoGenerado').value }; }
  function updateNarrative() { const field = document.getElementById('feTextoGenerado'); if (field && !field.dataset.edited) field.value = narrative(getFormData()); }
  function closeEditor() { consecutiveRequest += 1; const currentEditor = editor(); currentEditor?.classList.remove('is-visible'); currentEditor?.querySelector('#fePublicaForm')?.reset(); currentEditor?.querySelector('#feTextoGenerado')?.removeAttribute('data-edited'); const saveButton = currentEditor?.querySelector('#fePublicaSaveButton'); if (saveButton) saveButton.disabled = false; root.querySelector('.fe-publica-header')?.removeAttribute('hidden'); root.querySelector('.fe-publica-toolbar')?.removeAttribute('hidden'); root.querySelector('.fe-publica-table-wrap')?.removeAttribute('hidden'); }
  function fillForm(item = {}) {
    buildEditor();
    const date = item.fecha || today();
    const ids = { fePublicaId: item.id || '', feConsecutivo: item.consecutivo || '', feInstrumento: item.instrumento || instruments[0], feTipoActo: item.tipoActo || actTypes[0], feFecha: date, feSolicitante: item.solicitante || '', feCompareciente: item.compareciente || '', feEmpresa: item.empresa || '', feLibroRegistro: item.libroRegistro || '', fePartesInteresadas: item.partesInteresadas || '', feAsientoRegistral: item.asientoRegistral || '', feTextoGenerado: item.textoGenerado || '' };
    Object.entries(ids).forEach(([id, value]) => { const field = document.getElementById(id); if (field) { field.value = value; field.dataset.edited = id === 'feTextoGenerado' && Boolean(item.textoGenerado) ? 'true' : ''; } });
    const consecutiveField = document.getElementById('feConsecutivo');
    const saveButton = document.getElementById('fePublicaSaveButton');
    const message = document.getElementById('fePublicaFormMessage');
    consecutiveField.readOnly = true;
    document.getElementById('fePublicaDialogTitle').textContent = item.id ? 'Editar póliza o acta' : 'Nueva póliza o acta';
    message.textContent = '';
    root.querySelector('.fe-publica-header')?.setAttribute('hidden', '');
    root.querySelector('.fe-publica-toolbar')?.setAttribute('hidden', '');
    root.querySelector('.fe-publica-table-wrap')?.setAttribute('hidden', '');
    editor().classList.add('is-visible');
    if (item.id) { saveButton.disabled = false; updateNarrative(); return; }
    const requestId = ++consecutiveRequest;
    consecutiveField.value = '';
    saveButton.disabled = true;
    message.textContent = 'Consultando consecutivo…';
    updateNarrative();
    nextConsecutive().then((value) => {
      if (requestId !== consecutiveRequest || !editor().classList.contains('is-visible') || $('#fePublicaId').value) return;
      consecutiveField.value = value;
      saveButton.disabled = false;
      message.textContent = '';
      updateNarrative();
    }).catch((error) => {
      if (requestId !== consecutiveRequest || !editor().classList.contains('is-visible')) return;
      message.textContent = error.message || 'No fue posible obtener el consecutivo del servidor.';
      saveButton.disabled = true;
    });
  }
  async function saveRecord(event) { event.preventDefault(); const formMessage = document.getElementById('fePublicaFormMessage'); try { if (!$('#feConsecutivo').value) { formMessage.textContent = 'Generando consecutivo…'; const value = await nextConsecutive(); if (!value) throw new Error('No fue posible obtener el consecutivo automático.'); $('#feConsecutivo').value = value; updateNarrative(); } const data = getFormData(); data.textoGenerado = document.getElementById('feTextoGenerado').value; if (!data.fecha) { formMessage.textContent = 'Selecciona la fecha.'; return; } formMessage.textContent = 'Guardando…'; const endpoint = data.id ? `/fe-publica/${encodeURIComponent(data.id)}` : '/fe-publica'; const saved = await desktop.apiRequest(endpoint, { method: data.id ? 'PUT' : 'POST', body: JSON.stringify(data) }); records = data.id ? records.map((item) => item.id === saved.id ? saved : item) : [saved, ...records]; closeEditor(); await load(); } catch (error) { formMessage.textContent = error.message || 'No fue posible guardar el registro.'; } }
  function render() { const query = plain($('#fePublicaSearchInput')?.value).toLocaleLowerCase('es-MX'); const ordered = [...records].sort((a, b) => { const left = Number(String(a.consecutivo || '').match(/\d+/)?.[0] || Number.MAX_SAFE_INTEGER); const right = Number(String(b.consecutivo || '').match(/\d+/)?.[0] || Number.MAX_SAFE_INTEGER); return left - right || String(a.consecutivo || '').localeCompare(String(b.consecutivo || ''), 'es-MX'); }); const visible = ordered.filter((item) => !query || Object.values(item).some((value) => String(value || '').toLocaleLowerCase('es-MX').includes(query))); const body = $('#fePublicaTableBody'); if (!body) return; body.innerHTML = visible.map((item) => `<tr><td>${esc(item.consecutivo)}</td><td>${esc(item.instrumento)}</td><td>${esc(formatDate(item.fecha))}</td><td>${esc(item.solicitante)}</td><td>${esc(item.compareciente)}</td><td>${esc(item.libroRegistro)}</td><td>${esc(item.tipoActo)}</td><td>${esc(item.partesInteresadas)}</td><td>${esc(item.asientoRegistral)}</td><td><div class="fe-row-actions"><button type="button" data-fe-action="edit" data-fe-id="${esc(item.id)}" title="Editar">Editar</button><button type="button" data-fe-action="delete" data-fe-id="${esc(item.id)}" title="Eliminar">Eliminar</button><button type="button" data-fe-action="report" data-fe-id="${esc(item.id)}" title="Generar reporte">Reporte</button></div></td></tr>`).join(''); $('#fePublicaEmpty').hidden = visible.length > 0; $('#fePublicaCount').textContent = `${visible.length} ${visible.length === 1 ? 'registro' : 'registros'}`; }
  async function deleteRecord(item) { if (!window.confirm(`Advertencia: vas a eliminar el registro ${item.instrumento} número ${item.consecutivo}. Esta acción requiere permiso de Administrador y no se puede deshacer. ¿Deseas continuar?`)) return; try { await desktop.apiRequest(`/fe-publica/${encodeURIComponent(item.id)}`, { method: 'DELETE' }); await load(); } catch (error) { window.alert(error.message || 'No tienes permiso para eliminar este registro.'); } }
  function narrativeForReport(item) {
    const text = String(item.textoGenerado || narrative(item)).trim();
    const instrument = item.instrumento === 'Acta' ? 'Acta' : 'Póliza';
    const number = numberWords(item.consecutivo) || item.consecutivoLetra || '[consecutivo]';
    return text.replace(/^(?:Póliza|Acta)\s+número\s+[^,]+,/i, `${instrument} número ${number},`);
  }
  function reportHtml(items) {
    const list = (Array.isArray(items) ? [...items] : [items]).filter(Boolean);
    return `<article style="font-family:Arial,sans-serif;color:#111827;max-width:760px;margin:auto">${list.map((item) => `<p style="font-size:14px;line-height:1.8;white-space:pre-wrap;margin:0 0 18px">${esc(narrativeForReport(item))}</p>`).join('')}</article>`;
  }
  function reportFileName(items) {
    const list = Array.isArray(items) ? items : [items];
    return list.length === 1
      ? `FePublica_${String(list[0]?.consecutivo || 'registro').replace(/[^\w-]/g, '_')}`
      : 'FePublica_Textos_Narrativos';
  }
  function downloadWord(items) {
    const list = Array.isArray(items) ? items : [items];
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(reportFileName(list))}</title></head><body>${reportHtml(list)}</body></html>`;
    if (!window.htmlDocx?.asBlob) { alert('El exportador Word no está disponible.'); return; }
    const blob = window.htmlDocx.asBlob(html, { orientation: 'portrait', margins: { top: 720, right: 720, bottom: 720, left: 720 } });
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `${reportFileName(list)}.docx`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function printPdf(items) {
    const list = Array.isArray(items) ? items : [items];
    const print = document.createElement('div'); print.id = 'fePublicaPrintSheet'; print.innerHTML = reportHtml(list); document.body.appendChild(print);
    const previous = document.title; document.title = reportFileName(list); window.print(); document.title = previous; print.remove();
  }
  function selectRecord(id) { return records.find((item) => item.id === id); }
  function openReportMenu(itemOrItems) {
    const items = (Array.isArray(itemOrItems) ? [...itemOrItems] : [itemOrItems]).filter(Boolean).sort((a, b) => (Number(a.consecutivo) || 0) - (Number(b.consecutivo) || 0));
    const isIndividual = items.length === 1;
    const subtitle = isIndividual
      ? `${items[0].instrumento} ${items[0].consecutivo} · se exportará únicamente su texto narrativo.`
      : `${items.length} registros · se exportarán únicamente los textos narrativos, en orden de consecutivo.`;
    const el = document.createElement('dialog'); el.className = 'fe-publica-dialog';
    el.innerHTML = `<form method="dialog"><h3>Generar reporte</h3><p class="fe-dialog-subtitle">${esc(subtitle)}</p><div class="fe-dialog-actions"><button class="secondary-button" value="cancel">Cancelar</button><button class="secondary-button" id="feWordExport" type="button">Word (.docx)</button><button class="primary-button btn-copu-primary" id="fePdfExport" type="button">PDF / imprimir</button></div></form>`;
    document.body.appendChild(el);
    el.querySelector('#feWordExport').onclick = () => { downloadWord(items); el.close(); el.remove(); };
    el.querySelector('#fePdfExport').onclick = () => { el.close(); el.remove(); printPdf(items); };
    el.addEventListener('close', () => el.remove(), { once: true }); el.showModal();
  }
  function normalizeHeader(value) { return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-MX').replace(/[^a-z0-9]/g, ''); }
  function mapImportedRow(row) { const mapped = {}; const aliases = { consecutivo:['consecutivo','numero','numerodepolizaoacta'], consecutivoLetra:['consecutivoletra','numeroenletra'], instrumento:['instrumento'], fecha:['fecha'], fechaLetra:['fechaletra'], solicitante:['solicitante'], compareciente:['compareciente'], empresa:['empresa'], libroRegistro:['libroderegistro','libro'], tipoActo:['actojuridico','tipodeacto','tipoacto'], partesInteresadas:['partesinteresadas','partes'], asientoRegistral:['asientoregistral','asiento'] }; Object.entries(row).forEach(([key,value]) => { const normalized = normalizeHeader(key); const target = Object.entries(aliases).find(([,names]) => names.includes(normalized))?.[0]; if (target) mapped[target] = value; }); if (typeof mapped.fecha === 'number' && window.XLSX?.SSF) mapped.fecha = window.XLSX.SSF.format('yyyy-mm-dd', mapped.fecha); if (mapped.fecha instanceof Date) mapped.fecha = mapped.fecha.toISOString().slice(0,10); return mapped; }
  function showImportDialog() { const el = document.createElement('dialog'); el.className = 'fe-publica-dialog'; el.innerHTML = `<form method="dialog" id="feImportForm"><h3>Cargar datos desde Excel</h3><p class="fe-dialog-subtitle">Selecciona un archivo .xlsx, .xls o .csv. Los datos se revisan antes de agregarlos.</p><label class="secondary-button" style="display:inline-flex;cursor:pointer;align-items:center;justify-content:center">Seleccionar archivo<input id="fePublicaImportInput" accept=".xlsx,.xls,.csv,text/csv" type="file"></label><div class="fe-import-preview" id="feImportPreview">Aún no se ha seleccionado un archivo.</div><p class="form-message" id="feImportMessage" role="alert"></p><div class="fe-dialog-actions"><button class="secondary-button" value="cancel">Cancelar</button><button class="primary-button btn-copu-primary" id="feImportConfirm" disabled type="submit">Importar registros</button></div></form>`; document.body.appendChild(el); const input = el.querySelector('#fePublicaImportInput'); input.addEventListener('change', () => readImportFile(input.files?.[0], el)); el.querySelector('#feImportForm').addEventListener('submit', async (event) => { event.preventDefault(); const message = el.querySelector('#feImportMessage'); try { message.textContent = 'Importando…'; const result = await desktop.apiRequest('/fe-publica/import', { method: 'POST', body: JSON.stringify({ records: importRows }) }); records = [...result.records, ...records]; el.close(); el.remove(); render(); } catch (error) { message.textContent = error.message || 'No fue posible importar.'; } }); el.addEventListener('close', () => el.remove(), { once: true }); el.showModal(); }
  function readImportFile(file, el) { if (!file || !window.XLSX) return; const reader = new FileReader(); reader.onload = () => { try { const workbook = window.XLSX.read(reader.result, { type: 'array', cellDates: true }); const sheet = workbook.Sheets[workbook.SheetNames[0]]; const rows = window.XLSX.utils.sheet_to_json(sheet, { defval: '' }).map(mapImportedRow).filter((item) => Object.values(item).some(Boolean)); importRows = rows; const preview = el.querySelector('#feImportPreview'); preview.innerHTML = rows.length ? `<table><thead><tr>${Object.keys(rows[0]).map((key) => `<th>${esc(key)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0,8).map((row) => `<tr>${Object.keys(rows[0]).map((key) => `<td>${esc(row[key])}</td>`).join('')}</tr>`).join('')}</tbody></table><p style="padding:8px;margin:0;color:#64748b">Vista previa de ${rows.length} registro(s).</p>` : 'No se encontraron filas con datos.'; el.querySelector('#feImportConfirm').disabled = !rows.length; } catch (error) { el.querySelector('#feImportMessage').textContent = `No se pudo leer el archivo: ${error.message}`; } }; reader.readAsArrayBuffer(file); }
  async function load() { try { records = await desktop.apiRequest('/fe-publica'); render(); } catch (error) { $('#fePublicaEmpty').textContent = error.message || 'No fue posible cargar Fe Pública.'; } }
  root.addEventListener('click', (event) => { const button = event.target.closest('[data-fe-action]'); if (!button) return; const item = selectRecord(button.dataset.feId); if (!item) return; if (button.dataset.feAction === 'edit') fillForm(item); if (button.dataset.feAction === 'delete') deleteRecord(item); if (button.dataset.feAction === 'report') openReportMenu(item); });
  $('#fePublicaNewButton')?.addEventListener('click', () => fillForm());
  $('#fePublicaImportButton')?.addEventListener('click', showImportDialog);
  $('#fePublicaReportButton')?.addEventListener('click', () => records.length ? openReportMenu(records) : alert('Primero registra una póliza o acta.'));
  $('#fePublicaSearchInput')?.addEventListener('input', render);
  window.addEventListener('control-avaluos:view', (event) => { if (event.detail === 'fe-publica') load(); });
  window.addEventListener('pageshow', () => { if (!root.hidden) load(); });
  window.setTimeout(() => { if (!root.hidden) load(); }, 0);
  buildEditor();
})();
