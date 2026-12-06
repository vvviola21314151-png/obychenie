const byId = (id) => document.getElementById(id);
const dateText = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const monthText = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const moscow = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' });
const moscowToday = () => moscow.format(new Date());
const iso = (date) => date.toISOString().slice(0, 10);
const asDate = (value) => new Date(value + 'T00:00:00Z');
const monthStart = (date, offset = 0) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1));
const service = byId('service');
const confirmation = byId('confirmation');
const storageKey = 'tochka-opory-booking-v1';
const times = ['10:00', '12:30', '15:00', '18:30'];
let month = monthStart(asDate(moscowToday()));
let chosenDate = '';
let chosenTime = '';
let booking = null;

function readBooking() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey));
    if (value && typeof value.date === 'string' && times.includes(value.time) &&
        Array.from(service.options).some((option) => option.value === value.service)) return value;
  } catch {}
  return null;
}
booking = readBooking();

function saveBooking(value) {
  booking = value;
  try {
    if (value) localStorage.setItem(storageKey, JSON.stringify(value));
    else localStorage.removeItem(storageKey);
  } catch {}
}

function choice(label, selected, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.setAttribute('aria-pressed', String(selected));
  button.addEventListener('click', action);
  return button;
}

function renderSlots() {
  byId('slots').replaceChildren();
  byId('slot-label').textContent = chosenDate ? dateText.format(asDate(chosenDate)) + ' · МСК' : 'Выберите дату';
  if (chosenDate) {
    for (const time of times) {
      const button = choice(time, time === chosenTime, () => {
        chosenTime = time;
        renderSlots();
        byId('slots').querySelector('[aria-pressed="true"]').focus();
      });
      button.disabled = booking?.date === chosenDate && booking?.time === time;
      if (button.disabled) button.setAttribute('aria-label', time + ', уже занято вашей записью');
      byId('slots').append(button);
    }
  }
  byId('reserve').disabled = !chosenDate || !chosenTime || Boolean(booking);
  byId('reserve').textContent = booking ? 'У вас уже есть тестовая запись' : 'Подтвердить запись';
  byId('saved').hidden = !booking;
}

function renderCalendar() {
  const today = moscowToday();
  byId('month').textContent = monthText.format(month);
  byId('prev').disabled = month <= monthStart(asDate(today));
  byId('next').disabled = month >= monthStart(asDate(today), 5);
  const days = byId('days');
  days.replaceChildren();
  for (let i = 0; i < (month.getUTCDay() + 6) % 7; i++) days.append(document.createElement('span'));
  for (let day = 1; day <= (monthStart(month, 1) - month) / 86400000; day++) {
    const date = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), day));
    const value = iso(date);
    const button = choice(day, value === chosenDate, () => {
      chosenDate = value;
      chosenTime = '';
      renderCalendar();
      days.querySelector('[aria-pressed="true"]').focus();
    });
    button.setAttribute('aria-label', dateText.format(date));
    button.disabled = value <= today || [0, 6].includes(date.getUTCDay());
    days.append(button);
  }
  renderSlots();
}

function moveMonth(offset) {
  month = monthStart(month, offset);
  chosenDate = '';
  chosenTime = '';
  renderCalendar();
}

function openBooking(title) {
  const name = Array.from(service.options).find((option) => option.value === booking.service).textContent;
  byId('dialog-title').textContent = title;
  byId('summary').textContent = name + ' · ' + dateText.format(asDate(booking.date)) + ' в ' + booking.time + ' МСК';
  confirmation.showModal();
}

byId('next').addEventListener('click', () => moveMonth(1));
byId('prev').addEventListener('click', () => moveMonth(-1));
byId('reserve').addEventListener('click', () => {
  if (!chosenDate || !chosenTime || chosenDate <= moscowToday() || booking) return;
  saveBooking({ date: chosenDate, time: chosenTime, service: service.value });
  chosenTime = '';
  renderSlots();
  openBooking('Тестовая запись создана');
});
byId('saved').addEventListener('click', () => openBooking('Ваша тестовая запись'));
byId('close').addEventListener('click', () => confirmation.close());
byId('cancel').addEventListener('click', () => {
  saveBooking(null);
  confirmation.close();
  renderSlots();
  service.focus();
});
window.addEventListener('storage', (event) => {
  if (event.key !== storageKey && event.key !== null) return;
  booking = readBooking();
  if (confirmation.open) confirmation.close();
  chosenTime = '';
  renderSlots();
});

document.querySelectorAll('[data-service]').forEach((link) => {
  link.addEventListener('click', () => {
    service.value = link.dataset.service;
  });
});
const menu = byId('menu');
const nav = byId('nav');
function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

const stories = [
  ['«Я стала замечать усталость раньше и разрешать себе паузу».', 'История об усталости', 'Чувство вины за отдых и постоянное напряжение.', 'Разобрали, в каких ситуациях было трудно остановиться, и попробовали небольшие паузы.', 'Стало легче замечать перегрузку и заранее выбирать время для отдыха.'],
  ['«Теперь я могу сказать, что мне неудобно».', 'История о личных границах', 'Привычка соглашаться, даже когда хотелось отказаться.', 'Разобрали конкретные разговоры и потренировались формулировать отказ.', 'Стало проще говорить о своих границах в повседневных ситуациях.'],
  ['«Мне стало проще решать, что делать дальше».', 'История о переменах', 'Тревога после смены работы и ощущение неопределённости.', 'Отделили ближайшие задачи от долгосрочных решений и составили план на неделю.', 'Появился понятный список шагов, которые можно сделать в своём темпе.']
];
let storyIndex = 0;
function renderStory() {
  const [quote, name, before, process, after] = stories[storyIndex];
  const container = byId('story');
  const quoteEl = document.createElement('blockquote');
  const label = document.createElement('p');
  const details = document.createElement('dl');
  quoteEl.textContent = quote;
  label.textContent = name + ' · ' + (storyIndex + 1) + ' из ' + stories.length;
  for (const [title, value] of [['С чем пришли', before], ['Что делали', process], ['Что изменилось', after]]) {
    const group = document.createElement('div');
    const term = document.createElement('dt');
    const desc = document.createElement('dd');
    term.textContent = title;
    desc.textContent = value;
    group.append(term, desc);
    details.append(group);
  }
  container.replaceChildren(quoteEl, label, details);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    container.getAnimations().forEach((animation) => animation.cancel());
    container.animate([{ opacity: .25, transform: 'translateY(7px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 320 });
  }
}
for (const [id, delta] of [['story-prev', -1], ['story-next', 1]]) {
  byId(id).addEventListener('click', () => {
    storyIndex = (storyIndex + delta + stories.length) % stories.length;
    renderStory();
  });
}

const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      entry.target.classList.add('reveal');
      observer.unobserve(entry.target);
    }
  }
}, { threshold: .15 });
document.querySelectorAll('.about-inner, .cards, .story-head').forEach((item) => observer.observe(item));
renderCalendar();
renderStory();
