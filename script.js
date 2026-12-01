const dialog = document.querySelector('.lightbox');
const preview = dialog.querySelector('img');
const caption = dialog.querySelector('p');
let previousFocus;
document.querySelectorAll('[data-photo]').forEach(button => {
  button.addEventListener('click', () => {
    previousFocus = button;
    preview.src = button.dataset.photo;
    preview.alt = button.dataset.caption;
    caption.textContent = button.dataset.caption;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
  });
});
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  document.body.style.overflow = '';
  previousFocus?.focus({ preventScroll: true });
});

// Keep both navigation menus aligned with the section being read.
const toc = document.querySelector('.toc');
const mobileLayout = matchMedia('(max-width: 760px)');
const setTocLayout = () => { toc.open = !mobileLayout.matches; };
setTocLayout();
mobileLayout.addEventListener('change', setTocLayout);
const tocLinks = [...document.querySelectorAll('.resume-nav a')];
const headerLinks = [...document.querySelectorAll('.header nav a')];
const sections = tocLinks.map(link => document.querySelector(link.getAttribute('href')));
let activeId;
let openingHeaderId;
const folderTimers = new WeakMap();
function openFolder(link) {
  clearTimeout(folderTimers.get(link));
  link.classList.remove('is-opening');
  void link.offsetWidth;
  link.classList.add('is-opening');
  folderTimers.set(link, setTimeout(() => link.classList.remove('is-opening'), 760));
}
headerLinks.forEach(link => link.addEventListener('click', () => {
  openingHeaderId = link.hash.slice(1);
  if (link.hasAttribute('aria-current')) {
    openFolder(link);
    openingHeaderId = null;
  }
}));
const pageHeader = document.querySelector('.header');
const heroSection = document.querySelector('.hero');
const headerContact = document.querySelector('.header-contact');
function updateNavigation() {
  const headerBottom = pageHeader.getBoundingClientRect().bottom;
  const showHeaderContact = heroSection.getBoundingClientRect().bottom <= headerBottom;
  headerContact.hidden = !showHeaderContact;
  pageHeader.classList.toggle('has-contact', showHeaderContact);
  const readingTop = headerBottom + 45;
  let current;
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= readingTop) current = section;
  }
  // The last section may not reach the reading line on a tall viewport.
  const lastSection = sections[sections.length - 1];
  const atPageBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  if (atPageBottom && lastSection.getBoundingClientRect().top < window.innerHeight) current = lastSection;
  if (current?.id === activeId) return;
  activeId = current?.id;
  for (const link of tocLinks) {
    if (link.hash === '#' + activeId) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  const activeLink = document.querySelector('.resume-nav [aria-current]');
  if (activeLink && !mobileLayout.matches) {
    const item = activeLink.getBoundingClientRect();
    const viewport = toc.getBoundingClientRect();
    if (item.bottom > viewport.bottom - 8) toc.scrollTop += item.bottom - viewport.bottom + 8;
    else if (item.top < viewport.top + 8) toc.scrollTop -= viewport.top + 8 - item.top;
  }
  const group = current?.closest('.resume-body > section');
  for (const link of headerLinks) {
    if (group && link.hash === '#' + group.id) {
      link.setAttribute('aria-current', 'location');
      if (openingHeaderId === group.id) {
        openFolder(link);
        openingHeaderId = null;
      }
    }
    else link.removeAttribute('aria-current');
  }
}
let navFrame;
window.addEventListener('scroll', () => {
  if (navFrame) return;
  navFrame = requestAnimationFrame(() => { navFrame = null; updateNavigation(); });
}, { passive: true });
window.addEventListener('resize', updateNavigation);
window.addEventListener('load', updateNavigation);
tocLinks.forEach(link => link.addEventListener('click', () => {
  if (mobileLayout.matches) toc.open = false;
}));
updateNavigation();

// Company disclosures: hover previews, click pins, Escape/outside click closes.
const companyInfos = [...document.querySelectorAll('.company-info')];
function closeCompanyInfo(info) {
  info.dataset.pinned = 'false';
  info.querySelector('button').setAttribute('aria-expanded', 'false');
  info.querySelector('.company-info-panel').hidden = true;
}
function openCompanyInfo(info) {
  companyInfos.filter(other => other !== info).forEach(closeCompanyInfo);
  info.querySelector('button').setAttribute('aria-expanded', 'true');
  info.querySelector('.company-info-panel').hidden = false;
}
companyInfos.forEach(info => {
  const button = info.querySelector('button');
  info.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') openCompanyInfo(info);
  });
  info.addEventListener('pointerleave', () => {
    if (info.dataset.pinned !== 'true' && !info.contains(document.activeElement)) closeCompanyInfo(info);
  });
  info.addEventListener('focusin', () => openCompanyInfo(info));
  info.addEventListener('focusout', event => {
    if (!info.contains(event.relatedTarget)) closeCompanyInfo(info);
  });
  button.addEventListener('click', () => {
    if (info.dataset.pinned === 'true') closeCompanyInfo(info);
    else { openCompanyInfo(info); info.dataset.pinned = 'true'; }
  });
  info.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      button.focus();
      closeCompanyInfo(info);
      event.preventDefault();
      event.stopPropagation();
    }
  });
});
document.addEventListener('click', event => {
  companyInfos.filter(info => !info.contains(event.target)).forEach(closeCompanyInfo);
});
