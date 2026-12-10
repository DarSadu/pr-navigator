const $ = selector => document.querySelector(selector);
const locales = ['ru','kk','en'];
const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const data = read('pr-navigator-data', null) || seed();
let locale = read('pr-navigator-locale','ru');
let theme = read('pr-navigator-theme','light');
let page = 'home';
let search = '';
let filter = '';
let globalSearch = '';
let month = new Date();
let selectedDay = '';
let reportFrom = dayKey(new Date(month.getFullYear(), month.getMonth(), 1));
let reportTo = dayKey(new Date(month.getFullYear(), month.getMonth()+1, 0));
let installEvent;
let toastTimer;
const paths = {
  home:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  content:'<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7m-7 4h7"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
  media:'<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  assistant:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',
  kpi:'<path d="M3 3v18h18M8 16v-4m5 4V8m5 8V5"/>',
  crisis:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM12 8v4m0 4h.01"/>',
  contacts:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M6 16c0-3 6-3 6 0m3-6h3m-3 4h3"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>', prev:'<path d="m15 6-6 6 6 6"/>', next:'<path d="m9 6 6 6-6 6"/>',
  moon:'<path d="M20 15A8.5 8.5 0 0 1 9 4a8.5 8.5 0 1 0 11 11z"/>', sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19"/>',
  install:'<path d="M12 3v12m-4-4 4 4 4-4M4 15v5h16v-5"/>', list:'<path d="m3 6 1 1 2-2M9 6h12M3 12l1 1 2-2m3 1h12M3 18l1 1 2-2m3 1h12"/>',
  video:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>', edit:'<path d="m4 16-1 5 5-1L20 8l-4-4zM14 6l4 4"/>',
  delete:'<path d="M3 6h18M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7"/>', menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  print:'<path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zm12-3h.01"/>', copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>'
};
const icon = name => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
const localized = value => Array.isArray(value) ? value[locales.indexOf(locale)] : value ?? '';
const tri = value => localized(value.split('|'));
const t = key => copy[key] ? tri(copy[key]) : key;
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const show = value => esc(localized(value));
const fmt = (date, options) => new Intl.DateTimeFormat(locale, options).format(typeof date === 'string' ? new Date(date+'T12:00:00') : date);
const shortDate = day => day ? fmt(day,{day:'numeric',month:'short'}) : '';
const attrs = (action, values = {}) => 'data-action="'+action+'" '+Object.entries(values).map(([key,value]) => 'data-'+key+'="'+esc(value)+'"').join(' ');
function button(label, action, {symbol, style = '', square = false, values} = {}) {
  return '<button type="button" class="btn '+style+(square?' square':'')+'" '+attrs(action,values)+(square?' aria-label="'+esc(t(label))+'" title="'+esc(t(label))+'"':'')+'>'+(symbol?icon(symbol):'')+(square?'':esc(t(label)))+'</button>';
}
const pill = value => '<span class="pill '+esc(value)+'">'+esc(t(value))+'</span>';
const blank = key => '<p class="empty">'+t(key)+'</p>';
function notice(key) {
  $('#toast').textContent = t(key);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 4500);
}
function persist() { localStorage.setItem('pr-navigator-data', JSON.stringify(data)); }
function navigate(to) {
  search = filter = globalSearch = selectedDay = '';
  page = to;
  draw();
}
function draw() {
  document.documentElement.lang = locale;
  document.documentElement.dataset.theme = theme;
  $('#sidebar').classList.remove('open');
  $('#brand-sub').textContent = t('workspace');
  $('#nav-label').textContent = t('navigation');
  $('#nav').innerHTML = modules.map(key => '<button type="button" class="nav-item" '+attrs('navigate',{page:key})+(page===key?' aria-current="page"':'')+'>'+icon(key)+esc(t(key))+'</button>').join('');
  $('#sidebar-bottom').innerHTML = '<button type="button" class="nav-item" data-action="install">'+icon('install')+t('install')+'</button><small>'+t('local')+'</small>';
  $('#topbar').innerHTML = button('navigation','menu',{symbol:'menu',square:true,style:'menu-button'})+
    '<form class="top-search" id="global-form" role="search">'+icon('search')+'<input id="global-search" type="search" aria-label="'+t('search')+'" placeholder="'+t('search')+'" value="'+esc(globalSearch)+'"></form>'+
    '<select class="lang" id="lang" aria-label="Қазақша / Русский / English">'+locales.map((key,i) => '<option value="'+key+'" '+(key===locale?'selected':'')+'>'+['RU','ҚАЗ','EN'][i]+'</option>').join('')+'</select>'+
    button('theme','theme',{symbol:theme==='dark'?'sun':'moon',square:true})+
    '<button type="button" class="btn primary" data-action="new" aria-label="'+t('add')+'">'+icon('plus')+'<span class="create-label">'+t('add')+'</span></button>';
  render();
}
function head(title, description, right = '') {
  return '<div class="pagehead"><div><h1>'+t(title)+'</h1>'+(description?'<p>'+t(description)+'</p>':'')+'</div>'+right+'</div>';
}
function panel(title, body, right = '') {
  return '<section class="panel"><div class="panel-head"><h2>'+t(title)+'</h2>'+right+'</div>'+body+'</section>';
}
function count(from, to) {
  const inRange = row => row.date >= from && row.date <= to;
  const published = data.content.filter(row => row.status === 'published' && inRange(row));
  return {publications:published.length, videos:published.filter(row => row.type==='video').length, mentions:data.media.filter(inRange).length};
}
function metric(key, value, goal, symbol) {
  const percent = goal ? Math.round(value / goal * 100) : 0;
  return '<div class="card"><div class="metric-top"><span class="metric-icon">'+icon(symbol)+'</span>'+t(key)+'</div><strong class="metric-value">'+value+'</strong>'+
    (goal ? '<div class="metric-foot"><span>'+t('goal')+' '+goal+'</span><strong>'+percent+'%</strong></div><div class="progress" role="progressbar" aria-label="'+t(key)+'" aria-valuemin="0" aria-valuemax="'+Math.max(goal,value)+'" aria-valuenow="'+value+'"><i style="width:'+Math.min(100,percent)+'%"></i></div>' : '<p class="metric-foot">'+t('active')+' / '+t('planned')+'</p>')+'</div>';
}
function metricCards(values) {
  return metrics.map((key,i) => metric(key,values[key],data.goals[key],['content','video','media'][i])).join('');
}
function rowButtons(module,row) {
  return '<div class="button-row">'+button('edit','edit',{symbol:'edit',square:true,values:{module,id:row.id}})+button('remove','delete',{symbol:'delete',square:true,values:{module,id:row.id}})+'</div>';
}
function eventList(rows) {
  return rows.length ? '<ul class="row-list">'+rows.map(row => '<li><span class="date-box"><strong>'+fmt(row.date,{day:'numeric'})+'</strong><small>'+fmt(row.date,{month:'short'})+'</small></span><div class="row-text"><strong>'+show(row.name)+'</strong><small>'+t(row.type)+'</small></div>'+rowButtons('calendar',row)+'</li>').join('')+'</ul>' : blank('empty');
}
function chart() {
  const today = new Date();
  const days = Array.from({length:7},(_,i) => shifted(today, i-6));
  const values = days.map(day => count(dayKey(day),dayKey(day)).publications);
  const ceiling = Math.max(1,...values);
  return '<div class="chart" aria-label="'+t('activity')+'">'+days.map((day,i) => '<div><div class="bar"><i style="height:'+Math.round(values[i]/ceiling*86)+'%"><b>'+values[i]+'</b></i></div><small>'+fmt(day,{weekday:'short'})+'</small></div>').join('')+'</div>';
}
const heroArt = '<svg class="hero-graphic" viewBox="0 0 440 224" aria-hidden="true"><defs><pattern id="mesh" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M27 0H0v27" fill="none" stroke="#b3c7ff" opacity=".28"/></pattern><linearGradient id="area" x2="0" y2="1"><stop stop-color="#89a8ff" stop-opacity=".5"/><stop offset="1" stop-color="#89a8ff" stop-opacity="0"/></linearGradient></defs><path fill="url(#mesh)" d="M0 0h440v224H0z"/><circle cx="300" cy="112" r="102" fill="none" stroke="#a4bafa" opacity=".25"/><circle cx="300" cy="112" r="73" fill="none" stroke="#a4bafa" opacity=".25"/><path d="M10 172 83 142 137 153 200 101 245 119 309 72 361 84 423 40V224H10z" fill="url(#area)"/><path d="M10 172 83 142 137 153 200 101 245 119 309 72 361 84 423 40" fill="none" stroke="#a8c1ff" stroke-width="3"/><g fill="#e7efff"><circle cx="83" cy="142" r="4"/><circle cx="200" cy="101" r="4"/><circle cx="309" cy="72" r="5"/><circle cx="423" cy="40" r="5"/></g></svg>';
function dashboard() {
  const today = new Date();
  const current = count(dayKey(new Date(today.getFullYear(),today.getMonth(),1)),dayKey(new Date(today.getFullYear(),today.getMonth()+1,0)));
  const pending = data.tasks.filter(row => row.status!=='done');
  const rows = [...data.tasks].sort((a,b) => Number(a.status==='done')-Number(b.status==='done') || a.date.localeCompare(b.date));
  const tasks = rows.length ? '<ul class="row-list">'+rows.map(row => '<li><div class="row-text"><strong>'+show(row.name)+'</strong><small>'+t('deadline')+' · '+shortDate(row.date)+' · '+show(row.owner)+'</small></div>'+pill(row.status)+rowButtons('tasks',row)+'</li>').join('')+'</ul>' : blank('empty');
  const events = [...data.calendar].filter(row => row.date>=dayKey()).sort((a,b) => a.date.localeCompare(b.date)).slice(0,4);
  return head('overview','intro','<span class="date-label">'+fmt(today,{weekday:'long',day:'numeric',month:'long'})+'</span>')+
    '<section class="hero"><div class="hero-copy"><h2>'+t('focus')+'</h2><p>'+t('focusCopy')+'</p>'+button('openPlan','navigate',{values:{page:'content'},symbol:'arrow'})+'</div>'+heroArt+'</section>'+
    '<div class="cards">'+metricCards(current)+metric('tasks',pending.length,0,'list')+'</div>'+
    '<div class="columns">'+panel('activity',chart(),'<small>'+t('lastDays')+'</small>')+panel('upcoming',eventList(events),button('viewCalendar','navigate',{values:{page:'calendar'}}))+'</div>'+
    panel('tasks',tasks,button('add','add',{symbol:'plus',values:{module:'tasks'}}));
}
function matches(module,row,query) {
  return settings[module].some(([key, type]) => {
    const value = localized(row[key]);
    return String(Array.isArray(type)?t(value):value).toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale));
  });
}
function filtered(module) {
  const field = {content:'status',calendar:'type',media:'tone',contacts:'beat'}[module];
  return data[module].filter(row => matches(module,row,search) && (!filter || row[field]===filter));
}
function table(module, rows) {
  const fields = settings[module].filter(([key]) => key!=='note');
  function cell(row,key,type) {
    const value = localized(row[key]);
    if (!value) return '·';
    if (Array.isArray(type)) return pill(value);
    if (type==='date') return shortDate(value);
    if (type==='url' && /^https?:\/\//i.test(value)) return '<a href="'+esc(value)+'" target="_blank" rel="noopener noreferrer">'+t('url')+'</a>';
    if (type==='email') return '<a href="mailto:'+esc(value)+'">'+esc(value)+'</a>';
    return esc(value);
  }
  return rows.length ? '<div class="table-area"><table><thead><tr>'+fields.map(([key]) => '<th scope="col">'+t(key)+'</th>').join('')+'<th scope="col">'+t('actions')+'</th></tr></thead><tbody>'+
    rows.map(row => '<tr>'+fields.map(([key,type]) => '<td>'+cell(row,key,type)+'</td>').join('')+'<td>'+rowButtons(module,row)+'</td></tr>').join('')+'</tbody></table></div>' : blank(search||filter?'noResults':'empty');
}
function controls(module) {
  const values = {content:['planned','draft','published'],calendar:['event','occasion','professional','state'],media:['positive','neutral','negative'],contacts:[...new Set(data.contacts.map(row => row.beat))]}[module] || [];
  const label = {content:'status',calendar:'type',media:'tone',contacts:'beat'}[module];
  return '<div class="controls"><input type="search" id="record-search" aria-label="'+t('titleSearch')+'" placeholder="'+t('titleSearch')+'" value="'+esc(search)+'">'+
    (values.length?'<select id="record-filter" aria-label="'+t(label)+'"><option value="">'+t('all')+' · '+t(label)+'</option>'+values.map(value => '<option value="'+esc(value)+'" '+(value===filter?'selected':'')+'>'+esc(module==='contacts'?value:t(value))+'</option>').join('')+'</select>':'')+'</div>';
}
function records(module) {
  const rows = filtered(module);
  const summary = module==='media' ? '<div class="cards report-cards">'+['positive','neutral','negative'].map(tone => '<div class="card">'+pill(tone)+'<strong class="metric-value">'+rows.filter(row => row.tone===tone).length+'</strong></div>').join('')+'</div>' : '';
  return head(module,module+'Desc',button('add','add',{symbol:'plus',style:'primary',values:{module}}))+summary+'<section class="panel">'+controls(module)+table(module,rows)+'</section>';
}
function calendar() {
  const rows = filtered('calendar').sort((a,b) => a.date.localeCompare(b.date));
  const first = new Date(month.getFullYear(),month.getMonth(),1);
  const start = shifted(first,-((first.getDay()+6)%7));
  const days = Array.from({length:42},(_,i) => shifted(start,i));
  const headings = days.slice(0,7).map(day => '<span>'+fmt(day,{weekday:'short'})+'</span>').join('');
  const grid = days.map(day => {
    const key = dayKey(day);
    const events = rows.filter(row => row.date===key);
    return '<button type="button" class="day '+(day.getMonth()!==month.getMonth()?'outside ':'')+(key===dayKey()?'today ':'')+(key===selectedDay?'selected':'')+'" '+attrs('day',{date:key})+' aria-label="'+fmt(day,{dateStyle:'full'})+'" aria-pressed="'+(key===selectedDay)+'">'+day.getDate()+events.slice(0,2).map(row => '<small>'+show(row.name)+'</small>').join('')+'</button>';
  }).join('');
  return head('calendar','calendarDesc',button('add','add',{symbol:'plus',style:'primary',values:{module:'calendar'}}))+
    '<section class="panel">'+controls('calendar')+'<div class="panel-head"><h2>'+fmt(month,{month:'long',year:'numeric'})+'</h2><div class="button-row">'+button('previous','month',{symbol:'prev',square:true,values:{step:-1}})+button('today','today')+button('next','month',{symbol:'next',square:true,values:{step:1}})+'</div></div><div class="calendar-grid">'+headings+grid+'</div></section>'+
    '<section class="panel"><div class="panel-head"><h2>'+(selectedDay?fmt(selectedDay,{dateStyle:'long'}):t('calendar'))+'</h2>'+(selectedDay?button('clear','clear-day'):'')+'</div>'+eventList(rows.filter(row => selectedDay?row.date===selectedDay:row.date.slice(0,7)===dayKey(first).slice(0,7)))+'</section>';
}
function draftList(module) {
  const rows = data[module].filter(row => matches(module,row,search));
  const cards = rows.map(row => '<article class="card draft-card"><h3>'+show(row.name)+'</h3><p class="draft-body">'+show(row.body)+'</p><div class="button-row">'+button('copy','copy',{symbol:'copy',values:{module,id:row.id}})+rowButtons(module,row)+'</div></article>').join('');
  return controls(module)+(cards || blank(search?'noResults':'empty'));
}
function templateCard(template,index,module) {
  return '<article class="card"><span class="metric-icon">'+icon(module)+'</span><h3>'+esc(tri(template[0]))+'</h3><p>'+esc(tri(template[1]))+'</p>'+button('use','template',{values:{module,index},symbol:'arrow'})+'</article>';
}
function writing(module) {
  const isCrisis = module==='crisis';
  const templatesHtml = '<div class="template-grid">'+(isCrisis?templateCard(templates[5],5,module):templates.slice(0,5).map((template,index) => templateCard(template,index,module)).join(''))+'</div>';
  const checklist = '<div class="checklist">'+crisisSteps.map((step,index) => '<label><input type="checkbox" data-step="'+index+'" '+(data.checklist.includes(index)?'checked':'')+'> '+esc(tri(step))+'</label>').join('')+'</div>';
  return head(module,module+'Desc',button('add','add',{symbol:'plus',style:'primary',values:{module}}))+
    (isCrisis?panel('response',checklist,'<small>'+data.checklist.length+' / '+crisisSteps.length+'</small>'):'')+
    panel(isCrisis?'statement':'templates',templatesHtml)+panel(isCrisis?'statements':'drafts',draftList(module));
}
function report() {
  const valid = reportFrom && reportTo && reportFrom<=reportTo;
  const toneRows = data.media.filter(row => row.date >= reportFrom && row.date <= reportTo);
  const sentiment = ['positive','neutral','negative'].map(tone => '<tr><td>'+pill(tone)+'</td><td>'+toneRows.filter(row => row.tone===tone).length+'</td></tr>').join('');
  const actions = '<div class="button-row">'+button('goals','goals',{symbol:'edit'})+(valid?button('export','export',{symbol:'install'})+button('print','print',{symbol:'print'}):'')+'</div>';
  const controls = '<div class="controls"><label>'+t('from')+' <input type="date" id="report-from" value="'+reportFrom+'"></label><label>'+t('to')+' <input type="date" id="report-to" value="'+reportTo+'"></label></div>';
  return head('kpi','kpiDesc',actions)+controls+(valid?'<p class="date-label" style="margin-bottom:10px">'+shortDate(reportFrom)+' — '+shortDate(reportTo)+'</p><div class="cards report-cards">'+metricCards(count(reportFrom,reportTo))+'</div>'+
    panel('tone','<div class="table-area"><table><thead><tr><th scope="col">'+t('tone')+'</th><th scope="col">'+t('mentions')+'</th></tr></thead><tbody>'+sentiment+'</tbody></table></div>'):blank('periodError'));
}
function results() {
  const groups = recordModules.map(module => ({
    module, rows: data[module].filter(row => matches(module,row,globalSearch))
  })).filter(group => group.rows.length);
  return head('search','',button('clear','navigate',{values:{page:'home'}}))+(groups.length ? groups.map(({module,rows})=>
    panel(module,'<ul class="row-list">'+rows.map(row => '<li><div class="row-text"><strong>'+show(row.name || row.person)+'</strong><small>'+shortDate(row.date)+'</small></div>'+rowButtons(module,row)+'</li>').join('')+'</ul>')).join('') : blank('noResults'));
}
function render(preserveSearch = false) {
  const position = preserveSearch ? $('#record-search')?.selectionStart : null;
  const views = {home:dashboard,calendar,content:()=>records('content'),media:()=>records('media'),contacts:()=>records('contacts'),assistant:()=>writing('assistant'),crisis:()=>writing('crisis'),kpi:report,results};
  $('#main').innerHTML = views[page]();
  if (preserveSearch) {
    const input = $('#record-search');
    input?.focus();
    if (position !== null) input?.setSelectionRange(position,position);
  }
}
const dialog = $('#dialog');
const editor = $('#editor');
let submitEditor;
function modal(title, fields, callback, submit = 'save') {
  submitEditor = callback;
  editor.innerHTML = '<h2 id="dialog-title">'+t(title)+'</h2>'+fields+
    '<div class="button-row">'+button('cancel','cancel')+'<button type="submit" class="btn '+(submit==='remove'?'danger':'primary')+'">'+t(submit)+'</button></div>';
  dialog.setAttribute('aria-labelledby','dialog-title');
  if (!dialog.open) dialog.showModal();
  editor.querySelector('input,select,textarea')?.focus();
}
function field([key,type = 'text',required = true], value) {
  const common = ' name="'+key+'" '+(required?'required':'');
  let input;
  if (Array.isArray(type)) {
    input = '<select'+common+'>'+type.map(option => '<option value="'+option+'" '+(value===option?'selected':'')+'>'+t(option)+'</option>').join('')+'</select>';
  } else if (type === 'textarea') {
    input = '<textarea'+common+' maxlength="24000">'+show(value)+'</textarea>';
  } else {
    const rules = type==='number'?' min="1" max="1000000" step="1"':type==='url'?' pattern="https?://.+"':'';
    input = '<input'+common+' type="'+type+'"'+rules+' value="'+show(value)+'">';
  }
  return '<label>'+t(key)+input+'</label>';
}
function edit(module,id,defaults={}) {
  const row = data[module].find(entry => entry.id===id);
  const draft = row || defaults;
  modal(row?'edit':'add',settings[module].map(spec => field(spec,draft[spec[0]] ?? (spec[1]==='date'?dayKey():''))).join(''), values => {
    const next = Object.fromEntries([...values].map(([key,value]) => [key,row && Array.isArray(row[key]) && localized(row[key])===value.trim()?row[key]:value.trim()]));
    if (row) Object.assign(row,next);
    else data[module].push({id:crypto.randomUUID(),...next});
    persist();
    dialog.close();
    const target = module==='tasks'?'home':module;
    if (page!==target && page!=='results') navigate(target);
    else render();
    notice('saved');
  });
}
function exportReport() {
  const values = count(reportFrom, reportTo);
  const records = [[t('from'),reportFrom],[t('to'),reportTo],[],[t('kpi'),t('actual'),t('goal'),'%'],...metrics.map(key => [t(key),values[key],data.goals[key],Math.round(100*values[key]/data.goals[key])+'%']),[],[t('tone'),t('mentions')],
    ...['positive','neutral','negative'].map(tone => [t(tone),data.media.filter(row => row.date>=reportFrom && row.date<=reportTo && row.tone===tone).length])];
  const csv = records.map(row => row.map(cell => '"'+String(cell).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'pr-navigator-'+reportFrom+'_'+reportTo+'.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}
const handlers = {
  navigate: ({page}) => navigate(page),
  menu: () => {
    const open = $('#sidebar').classList.toggle('open');
    $('.menu-button').setAttribute('aria-expanded',String(open));
  },
  theme: () => {
    theme = theme==='dark'?'light':'dark';
    localStorage.setItem('pr-navigator-theme',JSON.stringify(theme));
    draw();
  },
  new: () => {
    if (settings[page]) return edit(page,undefined,{date:page==='calendar' && selectedDay || dayKey()});
    const choices = '<label>'+t('selectModule')+'<select name="module">'+recordModules.map(module => '<option value="'+module+'">'+t(module)+'</option>').join('')+'</select></label>';
    modal('add',choices,values => edit(values.get('module')),'next');
  },
  add: ({module}) => edit(module,undefined,{date:module==='calendar' && selectedDay || dayKey()}),
  edit: ({module,id}) => edit(module,id),
  delete: ({module,id}) => modal('remove','<p>'+t('confirmDelete')+'</p>',() => {
    data[module] = data[module].filter(row => row.id!==id);
    persist();
    dialog.close();
    render();
    notice('deleted');
  },'remove'),
  cancel: () => dialog.close(),
  month: ({step}) => {
    month = new Date(month.getFullYear(),month.getMonth()+Number(step),1);
    selectedDay = '';
    render();
  },
  today: () => { month = new Date(); selectedDay = dayKey(); render(); },
  day: ({date}) => { selectedDay = date; render(); },
  'clear-day': () => { selectedDay = ''; render(); },
  template: ({module,index}) => edit(module,undefined,{name:tri(templates[index][0]),body:tri(templates[index][1])}),
  copy: async ({module,id}) => {
    try {
      await navigator.clipboard.writeText(localized(data[module].find(row => row.id===id).body));
      notice('copied');
    } catch { notice('copyError'); }
  },
  goals: () => modal('goals',metrics.map(key => field([key,'number'],data.goals[key])).join(''), values => {
    for (const metric of metrics) data.goals[metric] = Number(values.get(metric));
    persist();
    dialog.close();
    render();
    notice('saved');
  }),
  export: exportReport,
  print: () => window.print(),
  install: async () => {
    if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return notice('installDone');
    if (!installEvent) return notice('installHelp');
    const prompt = installEvent;
    installEvent = undefined;
    await prompt.prompt();
  }
};
document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-action]');
  if (trigger) handlers[trigger.dataset.action](trigger.dataset);
  else if ($('#sidebar').classList.contains('open') && !event.target.closest('#sidebar')) {
    $('#sidebar').classList.remove('open');
    $('.menu-button').setAttribute('aria-expanded','false');
  }
});
document.addEventListener('input', event => {
  if (event.target.id==='record-search') {
    search = event.target.value;
    render(true);
  }
});
document.addEventListener('change', event => {
  const {id,value,dataset,checked} = event.target;
  if (id==='lang') {
    locale = value;
    localStorage.setItem('pr-navigator-locale',JSON.stringify(locale));
    draw();
  }
  if (id==='record-filter') { filter = value; render(); }
  if (id==='report-from') { reportFrom = value; render(); }
  if (id==='report-to') { reportTo = value; render(); }
  if (dataset.step!==undefined) {
    const step = Number(dataset.step);
    data.checklist = checked?[...new Set([...data.checklist,step])]:data.checklist.filter(value => value!==step);
    persist();
    const counter = event.target.closest('.panel').querySelector('.panel-head small');
    counter.textContent = data.checklist.length+' / '+crisisSteps.length;
  }
});
document.addEventListener('submit', event => {
  event.preventDefault();
  if (event.target.id==='global-form') {
    const query = $('#global-search').value.trim();
    if (!query) return navigate('home');
    globalSearch = query;
    page = 'results';
    draw();
    return;
  }
  const inputs = [...editor.querySelectorAll('[required]')];
  const blank = inputs.find(input => !input.value.trim());
  if (blank) {
    blank.value = '';
    blank.reportValidity();
    return;
  }
  submitEditor(new FormData(editor));
});
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installEvent = event;
});
window.addEventListener('appinstalled', () => notice('installDone'));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(console.error);
draw();
