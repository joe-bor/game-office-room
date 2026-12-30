const $ = id => document.getElementById(id);

export function layoutManager(library, showLayout, cancelGesture) {
  const dialog = $('manager'), form = $('layout-form'), name = $('name');
  const error = $('layout-error');
  const option = entry => new Option(entry.name, entry.id);
  $('base').replaceChildren(...library.entries().filter(entry => entry.id === entry.baseId).map(option));

  function refresh() {
    const {active, isCustom, warning} = library;
    $('layout').replaceChildren(...library.entries().map(option));
    $('layout').value = active.id;
    $('save-status').textContent = warning || (isCustom ? 'Saved in this browser' :
      'Reference layout · Edits create a saved copy');
    $('save-status').classList.toggle('danger', !!warning);
    $('restore').disabled = !isCustom;
  }

  function load() {
    refresh();
    showLayout();
  }

  $('layout').onchange = () => {
    library.switchTo($('layout').value);
    load();
  };
  function menu() {
    const {active, isCustom, warning} = library;
    error.textContent = '';
    $('manager-title').textContent = 'Manage layouts';
    $('layout-name').textContent = active.name;
    $('layout-description').textContent = isCustom ?
      'Based on '+library.entries().find(entry => entry.id === active.baseId).name :
      'Reference layout · Your first edit creates a copy.';
    $('storage-note').textContent = warning || 'Layouts are saved in this browser. Export a custom layout to back it up or move it to another device.';
    for (const id of ['rename','delete','export']) $(id).disabled = !isCustom;
    form.hidden = true;
    $('management').hidden = false;
  }
  $('manage').onclick = () => {
    cancelGesture();
    menu();
    dialog.showModal();
  };
  $('close-manager').onclick = () => dialog.close();
  $('cancel-layout').onclick = () => {
    menu();
    $('new-layout').focus();
  };

  function prompt(title, label, action, value = '') {
    const removing = action === library.remove;
    error.textContent = '';
    $('management').hidden = true;
    $('manager-title').textContent = title;
    form.hidden = false;
    $('base-field').hidden = action !== library.create;
    $('base').value = library.active.baseId;
    $('name-field').hidden = name.disabled = removing;
    name.value = value;
    $('delete-warning').hidden = !removing;
    $('delete-warning').textContent = 'Delete “'+library.active.name+'” from this browser? This cannot be undone.';
    $('confirm-layout').textContent = label;
    $('confirm-layout').classList.toggle('destructive', removing);
    if (removing) $('cancel-layout').focus();
    else { name.focus(); name.select(); }
    form.onsubmit = event => {
      event.preventDefault();
      try {
        const id = library.active.id;
        action(name.value, $('base').value);
        dialog.close();
        if (library.active.id === id) refresh();
        else load();
      } catch (e) { error.textContent = e.message; }
    };
  }

  $('new-layout').onclick = () => prompt('New layout','Create', library.create);
  $('duplicate').onclick = () => prompt('Duplicate layout','Duplicate', library.duplicate,
    library.active.name.slice(0,55)+' copy');
  $('rename').onclick = () => prompt('Rename layout','Rename', library.rename, library.active.name);
  $('delete').onclick = () => prompt('Delete layout','Delete', library.remove);
  $('export').onclick = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([library.exportJSON()], {type:'application/json'}));
    link.download = library.active.name.replace(/[^\p{L}\p{N}_ -]/gu, '_')+'.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  $('import').onclick = () => $('layout-file').click();
  $('layout-file').onchange = async event => {
    const [file] = event.target.files;
    if (!file) return;
    event.target.value = '';
    try {
      if (file.size > 64 * 1024) throw new Error('Choose a layout file under 64 KB.');
      const text = await file.text();
      if (!dialog.open) return;
      library.importJSON(text);
      dialog.close();
      load();
    } catch (e) { error.textContent = e.message; }
  };

  load();
  return before => {
    if (library.edited(before)) refresh();
  };
}
