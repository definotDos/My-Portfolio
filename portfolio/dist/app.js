const nav = document.querySelector('#navigation');
const menu = document.querySelector('.menu-toggle');
const header = document.querySelector('.site-shell > header');
const updateNavigationHeight = () => document.documentElement.style.setProperty('--navigation-height', `${header.getBoundingClientRect().height}px`);
new ResizeObserver(updateNavigationHeight).observe(header);
updateNavigationHeight();
function closeMenu() { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-label', 'Open navigation'); }
menu.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation'); });
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => { if(event.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menu.focus(); } });
document.addEventListener('click', event => { if (!event.target.closest('header')) closeMenu(); });
const sections = [...document.querySelectorAll('main section[id]')];
const activeObserver = new IntersectionObserver(entries => { for (const entry of entries) if (entry.isIntersecting) { document.querySelectorAll('nav a').forEach(link => {const active = link.hash === '#' + entry.target.id; link.classList.toggle('active', active); if(active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current'); }); } }, {rootMargin: '-15% 0px -55% 0px'});
sections.forEach(section => activeObserver.observe(section));
const projects = [
  {
    "title": "School Logistics",
    "repo": "School-Logistics-Student-Resource-Management-System",
    "category": "web",
    "label": "Web application",
    "tech": [
      "JavaScript"
    ],
    "symbol": "01 / SYSTEMS",
    "headline": "Resources.<br>Organized.",
    "description": "A school logistics and student resource management system.",
    "detail": "Explore the public web application or browse the source code for this school resource management project.",
    "demo": "https://school-logistics-student-resource-m-beta.vercel.app",
    "demoLabel": "Open live site"
  },
  {
    "title": "Concert Booking Tickets",
    "image": "assets/concert-booking-preview.png",
    "imageAlt": "Concert Booking Tickets homepage featuring IV OF SPADES and concert search",
    "repo": "Concert-Booking-Tickets",
    "category": "web",
    "label": "Web application",
    "tech": [
      "JavaScript",
      "MongoDB"
    ],
    "symbol": "02 / EXPERIENCES",
    "headline": "Your next<br>live moment.",
    "description": "Browse concerts, check available seats, and book tickets digitally.",
    "detail": "A concert booking application with a backend and MongoDB database. The repository includes local setup instructions and demo data. Running it locally requires MongoDB; local payments use a development sandbox."
  },
  {
    "title": "CampusCare",
    "repo": "CampusCare",
    "category": "mobile",
    "label": "Android application",
    "tech": [
      "Kotlin",
      "Firebase"
    ],
    "symbol": "03 / CAMPUS",
    "headline": "A better<br>campus, together.",
    "description": "An Android app for reporting campus facility issues, with room and category selection and photo attachments.",
    "detail": "Built in Kotlin with Firebase authentication and database integration. The app includes report submission, report history, and a profile screen. Browse the Android source in the repository."
  }
];
const dialog = document.querySelector('#project-dialog');
let projectTrigger;
document.querySelectorAll('[data-project]').forEach(button => button.addEventListener('click', () => {
 const project = projects[Number(button.dataset.project)];
 projectTrigger = button;
 document.querySelector('#dialog-title').textContent = project.title;
 document.querySelector('#dialog-category').textContent = project.label;
 document.querySelector('#dialog-description').textContent = project.description;
 let preview = dialog.querySelector('.dialog-project-preview');
 if (!preview) {
   preview = document.createElement('a');
   preview.className = 'dialog-project-preview';
   preview.target = '_blank';
   preview.rel = 'noopener noreferrer';
   preview.setAttribute('aria-label', 'Open full-size project screenshot');
   preview.append(document.createElement('img'));
   document.querySelector('#dialog-description').after(preview);
 }
 preview.hidden = !project.image;
 dialog.classList.toggle('has-preview', Boolean(project.image));
 if (project.image) {
   preview.href = project.image;
   preview.firstElementChild.src = project.image;
   preview.firstElementChild.alt = project.imageAlt;
 } else {
   preview.removeAttribute('href');
   preview.firstElementChild.removeAttribute('src');
 }
 document.querySelector('#dialog-detail').textContent = project.detail;
 document.querySelector('#dialog-repository').href = 'https://github.com/definotDos/' + project.repo;
 document.querySelector('#dialog-tech').replaceChildren(...project.tech.map(tech => { const tag = document.createElement('span'); tag.textContent = tech; return tag; }));
 const demo = document.querySelector('#dialog-demo');
 demo.hidden = !project.demo;
 if (project.demo) { demo.href = project.demo; demo.textContent = project.demoLabel + ' \u2197'; } else { demo.removeAttribute('href'); }
 dialog.showModal();
}));
dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => projectTrigger?.focus({preventScroll: true}));
dialog.addEventListener('click', event => { const rect = dialog.getBoundingClientRect(); if(event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close(); });
const filters = document.querySelector('.project-filters');
filters.hidden = false;
filters.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
 filters.querySelectorAll('button').forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
 let count = 0;
 document.querySelectorAll('.repository-card').forEach(card => { card.hidden = button.dataset.filter !== 'all' && card.dataset.category !== button.dataset.filter; if (!card.hidden) count++; });
 document.querySelector('#project-count').textContent = count + (count === 1 ? ' project' : ' projects');
}));
document.querySelector('.copy-email').addEventListener('click', async () => { const status = document.querySelector('#copy-status'); try { await navigator.clipboard.writeText('dosramos2004@gmail.com'); status.textContent = 'Email address copied.'; } catch { status.textContent = 'Select and copy the email address above.'; } });
document.querySelector('#contact-form').addEventListener('submit', event => { event.preventDefault(); const data = new FormData(event.currentTarget); const name = data.get('name').trim(); const message = data.get('message').trim(); const status = document.querySelector('#form-status'); if(!name || !message) { status.textContent = 'Please add your name and a message.'; return; } const subject = encodeURIComponent('Portfolio inquiry from ' + name); const body = encodeURIComponent(message + '\n\nFrom: ' + name + '\nReply to: ' + data.get('email')); window.location.href = `mailto:dosramos2004@gmail.com?subject=${subject}&body=${body}`; status.textContent = 'Your email draft is ready to open. Send it from your email app, or contact me at the address shown here.'; });
document.querySelector('#year').textContent = new Date().getFullYear();

// The profile photo opens a native, keyboard-accessible preview.
const profileTrigger = document.querySelector('.profile-trigger');
const profileDialog = document.querySelector('#profile-dialog');
profileTrigger.addEventListener('click', () => profileDialog.showModal());
profileDialog.querySelector('.profile-close').addEventListener('click', () => profileDialog.close());
profileDialog.addEventListener('close', () => profileTrigger.focus({ preventScroll: true }));
profileDialog.addEventListener('click', event => {
  const rect = profileDialog.getBoundingClientRect();
  if (event.target === profileDialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) profileDialog.close();
});
