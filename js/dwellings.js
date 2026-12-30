if ('serviceWorker' in navigator) navigator.serviceWorker.register('./service-worker.js');

const byId = id => document.getElementById(id);
const form = byId('editor');
const list = byId('entries');
const language = byId('language');
language.value = localStorage.getItem('preferredLanguage') === 'ru' ? 'ru' : 'en';
const msg = (ru, en) => language.value === 'ru' ? ru : en;
const types = ['17', '20'];
let source = { RMG: { objectGeneration: {} } };
let records = [];
let current = 0;
let filename = 'dwellings.json';

function field(key, label, value, kind = 'text', min = 0, max = 2147483647) {
    const row = document.createElement('label');
    row.textContent = label;
    const input = document.createElement(kind === 'textarea' ? 'textarea' : 'input');
    input.name = key;
    if (kind === 'number') {
        input.type = kind;
        input.min = min;
        input.max = max;
    } else {
        row.className = 'wide';
    }
    input.value = value ?? '';
    row.append(input);
    form.append(row);
    return input;
}

function render() {
    document.documentElement.lang = language.value;
    byId('title').textContent = msg('Жилища существ', 'Creature dwellings');
    byId('back').textContent = msg('← Банки существ', '← Creature banks');
    byId('open').textContent = msg('Открыть JSON', 'Open JSON');
    byId('remove').textContent = msg('Удалить', 'Remove');
    byId('add').textContent = msg('+ Жилище', '+ Dwelling');
    byId('save').textContent = msg('Скачать JSON', 'Download JSON');
    const { type, subtype, data } = records[current];
    form.replaceChildren();
    const label = document.createElement('label');
    label.textContent = msg('Тип', 'Type');
    const select = document.createElement('select');
    select.name = 'type';
    select.add(new Option(msg('17 · Одно существо', '17 · One creature'), '17'));
    select.add(new Option(msg('20 · Четыре существа', '20 · Four creatures'), '20'));
    select.value = type;
    label.append(select);
    form.append(label);
    field('subtype', msg('Подтип', 'Subtype'), subtype, 'number', 0, 32767).required = true;
    field('name', msg('Название', 'Name'), data.name);
    const hint = document.createElement('small');
    hint.textContent = msg('ID 0 допустим. −1 отключает слот. Пустое поле сохраняет игровой слот.',
        'ID 0 is valid. −1 disables a slot. Leave blank to inherit the game slot.');
    form.append(hint);
    for (let i = 0; i < (type === '17' ? 1 : 4); i++) {
        field('slot' + i, msg('ID существа ', 'Creature ID ') + (i + 1), data.creatures?.[i], 'number', -1);
    }
    field('frame', msg('Кадр в блоке типа', 'Frame within type'), data.frame, 'number', 0, 32767);
    field('imageFrame', msg('Кадр отдельного DEF', 'Separate DEF frame'), data.imageFrame, 'number', 0, 65535);
    field('image', msg('Портрет (PCX или DEF)', 'Portrait (PCX or DEF)'), data.image);
    field('description', msg('Описание', 'Description'), data.description, 'textarea');
    for (const key of ['value', 'density', 'map', 'zone']) field(key, key, data[key], 'number', -1);
    field('properties', msg('Прототипы (одна строка на DEF)', 'Properties (one line per DEF)'),
        data.properties?.join('\n'), 'textarea');
    for (const id of types) {
        field('frames' + id, msg('Кадров в исходном DEF · ', 'Source DEF frames · ') + id,
            source.RMG.settings?.dwellings?.frames?.[id], 'number', 1, 32768);
    }
    const details = document.createElement('details');
    details.className = 'wide';
    const summary = document.createElement('summary');
    summary.textContent = msg('Тексты объекта', 'Object messages');
    details.append(summary);
    form.append(details);
    for (const key of ['info', 'hint', 'visit', 'visited', 'cannotVisit', 'victory', 'plundered', 'level']) {
        const input = field('text.' + key, key, data.text?.[key], 'textarea');
        details.append(input.parentElement);
    }
    preview();
}

function preview() {
    list.replaceChildren(...records.map(({ type, subtype, data }, i) =>
        new Option([type, subtype, data.name].filter(Boolean).join(' · '), i)));
    list.selectedIndex = current;
    byId('remove').disabled = records.length === 1;
    const identities = new Set(records.map(item => item.type + '/' + item.subtype));
    const duplicate = identities.size !== records.length;
    const extraSlots = records.some(({ type, data }) => type === '17' &&
        Object.keys(data.creatures ?? {}).some(key => Number(key) > 0));
    const valid = form.checkValidity() && !duplicate && !extraSlots;
    byId('error').textContent = duplicate ? msg('Подтип уже занят', 'Duplicate subtype') :
        extraSlots ? msg('Для типа 17 очистите слоты 2–4 в режиме 20', 'Clear slots 2–4 in type 20 before switching to 17') :
        valid ? '' : msg('Проверьте числовые поля', 'Check numeric fields');
    byId('save').disabled = !valid;
    byId('add').disabled = !valid;
    list.disabled = !valid;
    const generation = { ...source.RMG.objectGeneration };
    for (const type of types) delete generation[type];
    for (const { type, subtype, data } of records) {
        (generation[type] ??= {})[subtype] = data;
    }
    const result = { ...source, RMG: { ...source.RMG, objectGeneration: generation } };
    byId('preview').textContent = valid ? JSON.stringify(result, null, 2) : '';
}

form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', ({ target }) => {
    const item = records[current];
    const key = target.name;
    const value = target.value.trim();
    if (key === 'type') {
        item.type = value;
        render();
        return;
    }
    if (key === 'subtype') {
        item.subtype = value === '' ? '' : String(Number(value));
    } else if (key.startsWith('text.')) {
        const name = key.slice(5);
        if (value) (item.data.text ??= {})[name] = target.value;
        else {
            delete item.data.text?.[name];
            if (!Object.keys(item.data.text ?? {}).length) delete item.data.text;
        }
    } else if (key.startsWith('slot')) {
        const slots = item.data.creatures ??= {};
        const index = Number(key.slice(4));
        if (value) slots[index] = Number(value);
        else {
            if (Array.isArray(slots)) item.data.creatures = { ...slots };
            delete item.data.creatures[index];
            if (!Object.keys(item.data.creatures).length) delete item.data.creatures;
        }
    } else if (key.startsWith('frames')) {
        const type = key.slice(6);
        if (value) {
            const settings = source.RMG.settings ??= {};
            const dwellings = settings.dwellings ??= {};
            (dwellings.frames ??= {})[type] = Number(value);
        } else {
            delete source.RMG.settings?.dwellings?.frames?.[type];
        }
    } else if (!value) {
        delete item.data[key];
    } else if (key === 'properties') {
        item.data.properties = value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    } else {
        item.data[key] = target.type === 'number' ? Number(value) : value;
    }
    preview();
});

function add() {
    const type = records[current]?.type ?? '17';
    const used = new Set(records.filter(item => item.type === type).map(item => item.subtype));
    let subtype = 0;
    while (used.has(String(subtype))) subtype++;
    current = records.length;
    records.push({ type, subtype: String(subtype), data: {} });
    render();
}

byId('add').onclick = add;
byId('remove').onclick = () => {
    records.splice(current, 1);
    current = Math.min(current, records.length - 1);
    render();
};
list.onchange = () => {
    current = list.selectedIndex;
    render();
};
language.onchange = () => {
    localStorage.setItem('preferredLanguage', language.value);
    render();
};
byId('file').onchange = async ({ target }) => {
    const file = target.files[0];
    if (!file) return;
    target.value = '';
    try {
        const json = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
        const generation = json.RMG.objectGeneration;
        const loaded = [];
        for (const type of types) {
            for (const [subtype, data] of Object.entries(generation[type] ?? {})) {
                if (data === null && Array.isArray(generation[type])) continue;
                if (!/^(0|[1-9]\d*)$/.test(subtype) || Number(subtype) > 32767 ||
                    !data || typeof data !== 'object' || Array.isArray(data) ||
                    (data.properties != null && !Array.isArray(data.properties)) ||
                    (data.creatures != null && typeof data.creatures !== 'object') ||
                    (data.text != null && typeof data.text !== 'object')) throw new Error();
                loaded.push({ type, subtype, data });
            }
        }
        if (!loaded.length) throw new Error();
        source = json;
        records = loaded;
        filename = file.name;
        current = 0;
        render();
    } catch {
        byId('error').textContent = msg('Нужен JSON с жилищами 17 или 20', 'Expected JSON with dwellings 17 or 20');
    }
};
byId('save').onclick = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([byId('preview').textContent], { type: 'application/json' }));
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
document.body.dataset.theme = localStorage.getItem('theme') || 'dark';
add();
