const PAGE_TITLES = {
    home: "Markazul Uloom School of Arabic & Islamic Studies",
    about: "About Us | Markazul Uloom",
    services: "Admissions | Markazul Uloom",
    programmes: "Programmes | Markazul Uloom",
    staff: "Staff | Markazul Uloom",
    students: "Students | Markazul Uloom",
    alumni: "Alumni | Markazul Uloom",
    administration: "Administration | Markazul Uloom",
    anniversary: "40th Anniversary | Markazul Uloom",
    "masjid-project": "Al-Uloom Central Mosque | Markazul Uloom",
    contact: "Contact Us | Markazul Uloom",
    events: "Events | Markazul Uloom",
    donate: "Donate | Markazul Uloom"
};

// moveFocus is false only for the very first render on page load, so we
// don't steal focus (or jump the scroll) before the visitor has done anything.
function showPage(pageId, moveFocus = true) {
    // Pages are only hidden, so a playing video would keep playing its sound
    document.querySelectorAll('video').forEach(v => v.pause());

    // Hide all pages
    document.querySelectorAll(".page").forEach(page => {
        page.style.display = "none";
        page.classList.remove("active");
    });

    // Deactivate all navigation buttons
    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.remove("active");
    });
    document.querySelectorAll(".nav-btn, .dropdown-item").forEach(button => {
        button.removeAttribute("aria-current");
    });

    // Show the selected page and activate its button
    const selectedPage = document.getElementById(pageId + "-page");
    const selectedButton = document.getElementById(pageId + "-btn");

    if (selectedPage) {
        selectedPage.style.display = "block";
        selectedPage.classList.add("active");
    }
    if (selectedButton) {
        selectedButton.classList.add("active");
        selectedButton.setAttribute("aria-current", "page");
    }

    // Let the sliding nav highlight follow the new current page
    if (window.updateNavGlider) window.updateNavGlider();

    // Update tab title so bookmarks/history show the actual section
    if (PAGE_TITLES[pageId]) {
        document.title = PAGE_TITLES[pageId];
    }

    // Update URL hash
    window.location.hash = pageId;

    // Scroll to top
    window.scrollTo(0, 0);

    // This is a single-page app, so the browser never announces a "new page".
    // Move focus to the new page's heading so screen reader users hear where
    // they landed and keyboard users continue from the top of the new content
    // instead of from the nav button they just pressed.
    if (moveFocus && selectedPage) {
        const heading = selectedPage.querySelector("h1, h2");
        if (heading) {
            heading.setAttribute("tabindex", "-1");
            heading.focus({ preventScroll: true });
        }
    }
}

// Handle hash-based navigation
function handleHashNavigation(moveFocus = true) {
    const hash = window.location.hash.substring(1); // Remove the # symbol
    const pageId = hash && hash !== '' ? hash : 'home';

    // Avoid redundant re-render: showPage() itself updates the hash, which
    // fires this same handler again via 'hashchange'. Skip if already shown.
    const currentActive = document.querySelector('.page.active');
    if (currentActive && currentActive.id === pageId + '-page') {
        return;
    }

    showPage(pageId, moveFocus);
}

// Handle initial page load
window.addEventListener("DOMContentLoaded", () => {
    handleHashNavigation(false);
});

// Keep the footer copyright year current without manual edits every year
document.addEventListener("DOMContentLoaded", () => {
    const year = new Date().getFullYear();

    const yearEl = document.getElementById("copyright-year");
    if (yearEl) {
        yearEl.textContent = year;
    }

    const yearArEl = document.getElementById("copyright-year-ar");
    if (yearArEl) {
        const easternArabicDigits = "٠١٢٣٤٥٦٧٨٩";
        yearArEl.textContent = String(year).replace(/[0-9]/g, d => easternArabicDigits[d]);
    }
});

// Handle hash changes (when user navigates with back/forward buttons)
window.addEventListener("hashchange", () => {
    handleHashNavigation();
});

// The header used to hide on scroll-down and reappear on scroll-up, but
// that scroll listener + transform transition was the source of visible
// lag/jank on scroll (especially on phones). The header is simpler and
// smoother just staying fixed in place at all times.

// Close the mobile nav menu after tapping a nav item, so users aren't
// left staring at the open menu after navigating on a phone.
document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('.nav');
    if (!nav) return;
    nav.addEventListener('click', (e) => {
        if (e.target.closest('.nav-btn, .dropdown-item, .nav-prayer') && nav.classList.contains('mobile-open')) {
            toggleMobileMenu();
        }
    });
});




// Dynamic Prayer Times Functionality
class PrayerTimesManager {
    constructor() {
        this.latitude = 6.5244; // Lagos, Nigeria latitude
        this.longitude = 3.3792; // Lagos, Nigeria longitude
        this.timezone = 'Africa/Lagos';
        this.method = 2; // Islamic Society of North America (ISNA) method
        this.initializePrayerTimes();
    }

    async fetchPrayerData() {
        try {
            const today = new Date();
            const year = today.getFullYear();
            const month = today.getMonth() + 1;
            const day = today.getDate();

            // Using Aladhan API for prayer times
            const response = await fetch(
                `https://api.aladhan.com/v1/timings/${day}-${month}-${year}?latitude=${this.latitude}&longitude=${this.longitude}&method=${this.method}&tune=0,0,0,0,0,0,0,0,0`
            );

            if (!response.ok) {
                throw new Error('Failed to fetch prayer times');
            }

            const data = await response.json();
            return { timings: data.data.timings, hijri: data.data.date.hijri };
        } catch (error) {
            console.error('Error fetching prayer times:', error);
            // Fall back to approximate times; there's no reasonable
            // client-side fallback for the Hijri date, so leave it unset
            // rather than show a guess that could be off by a day.
            return { timings: this.getFallbackTimes(), hijri: null };
        }
    }

    getFallbackTimes() {
        // Fallback prayer times for Lagos (approximate)
        return {
            Fajr: "05:13",
            Dhuhr: "12:47", 
            Asr: "16:15",
            Maghrib: "19:04",
            Isha: "20:15"
        };
    }

    formatTime(time24) {
        // Convert 24-hour format to 12-hour format
        const [hours, minutes] = time24.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const hour12 = hour % 12 || 12;
        return `${hour12}:${minutes} ${ampm}`;
    }

    async updatePrayerTimesDisplay() {
        const { timings, hijri } = await this.fetchPrayerData();
        this.timings = timings;
        // The Hijri date only comes from the live API; if it is missing the times are
        // the built-in approximations, which the small chip should not present as fact.
        this.live = !!hijri;

        // Update every prayer time display on the page (homepage + contact page)
        const prayerTimeElements = document.querySelectorAll('.prayer-time-display');
        prayerTimeElements.forEach(element => {
            const prayerName = element.dataset.prayer;
            if (timings[prayerName]) {
                element.textContent = this.formatTime(timings[prayerName]);
            }
        });

        this.updateIqamah();
        this.markJumuahToday();
        this.updateHijriDate(hijri);
        this.updateNextPrayerCountdown();
    }

    // On Fridays (Lagos time) the Jumu'ah card is highlighted and marked "Today"
    markJumuahToday() {
        const card = document.getElementById('jumuah-card');
        if (!card) return;
        const day = new Intl.DateTimeFormat('en-US', { timeZone: this.timezone, weekday: 'long' }).format(new Date());
        const isFriday = day === 'Friday';
        card.classList.toggle('is-today', isFriday);
        const badge = card.querySelector('.jumuah-today');
        if (badge) badge.hidden = !isFriday;
    }

    // Iqamah (start of the congregation) = adhan time + a fixed gap set in the markup
    // (data-offset minutes: Fajr 30; Dhuhr, Asr and Isha 15). Shown only for live times.
    addMinutes(time24, minutes) {
        const [h, m] = time24.split(':').map(Number);
        const total = (h * 60 + m + minutes + 1440) % 1440;
        const pad = (n) => String(n).padStart(2, '0');
        return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
    }

    updateIqamah() {
        const panel = document.querySelector('.prayer-panel');
        if (panel) panel.classList.toggle('has-iqamah', !!this.live);
        document.querySelectorAll('.prayer-iqamah[data-iqamah]').forEach((el) => {
            const adhan = this.timings && this.timings[el.dataset.iqamah];
            const offset = Number(el.dataset.offset);
            if (!this.live || !adhan || Number.isNaN(offset)) {
                el.hidden = true;
                return;
            }
            el.querySelector('.iq-time').textContent = this.formatTime(this.addMinutes(adhan, offset));
            el.hidden = false;
        });
    }

    updateHijriDate(hijri) {
        const hijriEl = document.getElementById('hijri-date');
        if (!hijriEl || !hijri) return;
        hijriEl.textContent = `${hijri.day} ${hijri.month.en} ${hijri.year} ${hijri.designation.abbreviated}`;
    }

    // Wall-clock time in Lagos right now, as seconds since midnight.
    // Working in Lagos wall-clock time throughout (rather than building
    // real Date instants) means the countdown is correct for every visitor,
    // not just ones whose own device happens to be set to WAT.
    getLagosNowSeconds() {
        const parts = new Intl.DateTimeFormat('en-GB', {
            timeZone: this.timezone,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hourCycle: 'h23'
        }).formatToParts(new Date());
        const get = (type) => Number(parts.find(p => p.type === type).value);
        return get('hour') * 3600 + get('minute') * 60 + get('second');
    }

    timeStringToSeconds(time24) {
        const [hours, minutes] = time24.split(':').map(Number);
        return hours * 3600 + minutes * 60;
    }

    computeNextPrayer() {
        if (!this.timings) return null;
        const order = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
        const nowSeconds = this.getLagosNowSeconds();

        for (const name of order) {
            const targetSeconds = this.timeStringToSeconds(this.timings[name]);
            if (targetSeconds > nowSeconds) {
                return { name, secondsUntil: targetSeconds - nowSeconds };
            }
        }

        // Every prayer today has passed - count down to tomorrow's Fajr.
        // Fajr shifts by only a minute or two day-to-day, so reusing
        // today's time is close enough for a live countdown display.
        const fajrSeconds = this.timeStringToSeconds(this.timings.Fajr);
        return { name: 'Fajr', secondsUntil: (86400 - nowSeconds) + fajrSeconds };
    }

    // Small "next prayer" line in the header menu (every page); it opens the full panel on Home
    updateChip(next) {
        const chip = document.getElementById('prayer-chip');
        if (!chip) return;
        if (!this.live) { chip.hidden = true; return; }
        const total = Math.floor(next.secondsUntil);
        const h = Math.floor(total / 3600);
        const m = Math.floor((total % 3600) / 60);
        const when = h > 0 ? `in ${h}h ${m}m` : (m > 0 ? `in ${m}m` : 'in under 1m');
        const nameEl = document.getElementById('pc-name');
        const timeEl = document.getElementById('pc-time');
        if (nameEl.textContent !== next.name) nameEl.textContent = next.name;
        if (timeEl.textContent !== when) timeEl.textContent = when;
        chip.hidden = false;
    }

    updateNextPrayerCountdown() {
        const nameEl = document.getElementById('next-prayer-name');
        const countdownEl = document.getElementById('next-prayer-countdown');
        if (!nameEl || !countdownEl) return;

        const next = this.computeNextPrayer();
        if (!next || next.secondsUntil <= 0) return; // the next tick recomputes against the following prayer
        this.updateChip(next);

        const totalSeconds = Math.floor(next.secondsUntil);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        nameEl.textContent = next.name;
        countdownEl.textContent = hours > 0
            ? `${hours}h ${minutes}m ${seconds}s`
            : `${minutes}m ${seconds}s`;

        if (this.highlightedPrayer !== next.name) {
            document.querySelectorAll('[data-prayer-card]').forEach(card => {
                card.classList.toggle('is-next', card.dataset.prayerCard === next.name);
            });
            this.highlightedPrayer = next.name;
        }
    }

    initializePrayerTimes() {
        // Show today's times as soon as the page loads
        this.updatePrayerTimesDisplay();

        // Tick the "next prayer" countdown every second
        setInterval(() => this.updateNextPrayerCountdown(), 1000);

        // Then silently refresh once a day at midnight — prayer times only
        // change once per day, so there's no need for anything more frequent
        // or any user-facing control.
        const now = new Date();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        const msUntilMidnight = tomorrow.getTime() - now.getTime();

        setTimeout(() => {
            this.updatePrayerTimesDisplay();
            setInterval(() => {
                this.updatePrayerTimesDisplay();
            }, 86400000); // 24 hours
        }, msUntilMidnight);
    }
}

// Initialize prayer times manager when DOM is loaded; refreshing happens
// automatically in the background (see initializePrayerTimes above).
document.addEventListener('DOMContentLoaded', () => {
    new PrayerTimesManager();
});

// Enhanced Loading Animation
function showLoading(element) {
    element.classList.add('loading');
    setTimeout(() => {
        element.classList.remove('loading');
    }, 1500);
}

// Intersection Observer for Scroll Animations
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Enhanced Mobile Menu Toggle
function toggleMobileMenu() {
    const nav = document.querySelector('.nav');
    const backdrop = document.querySelector('.nav-backdrop');
    const toggleBtn = document.querySelector('.mobile-menu-toggle');
    const isOpen = nav.classList.contains('mobile-open');

    if (isOpen) {
        nav.classList.remove('mobile-open');
        if (backdrop) backdrop.classList.remove('mobile-open');
        if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('menu-open');
        document.body.style.overflow = '';
    } else {
        nav.classList.add('mobile-open');
        if (backdrop) backdrop.classList.add('mobile-open');
        if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'true');
        document.body.classList.add('menu-open');
        // The menu is a side drawer over a dimmed backdrop, so lock
        // background scroll while it's open rather than letting the page
        // scroll behind it.
        document.body.style.overflow = 'hidden';
    }
}

// Header polish.
// 1) Scrolling down shrinks the header; scrolling back up (or reaching the top)
//    restores it. Only a class toggle, throttled with requestAnimationFrame, so it
//    stays smooth (the old hide-on-scroll header was removed for jank).
// 2) On desktop a single highlight glides between the menu buttons: it follows
//    the pointer or keyboard focus and settles back on the current page.
(function initHeaderPolish() {
    const header = document.querySelector('.header');
    const nav = document.getElementById('main-nav');
    if (!header || !nav) return;

    let lastY = window.scrollY;
    let compact = false;
    let ticking = false;

    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            ticking = false;
            const y = Math.max(0, window.scrollY);
            if (nav.classList.contains('mobile-open')) { lastY = y; return; }
            let next = compact;
            if (y < 40) {
                next = false;
            } else if (y - lastY > 6) {
                next = true;
            } else if (lastY - y > 6) {
                next = false;
            } else {
                return; // too small a move to count; keep lastY so slow scrolls still add up
            }
            lastY = y;
            if (next !== compact) {
                compact = next;
                header.classList.toggle('is-compact', compact);
            }
        });
    }
    window.addEventListener('scroll', onScroll, { passive: true });

    const glider = document.createElement('span');
    glider.className = 'nav-glider';
    glider.setAttribute('aria-hidden', 'true');
    nav.insertBefore(glider, nav.firstChild); // first child so the buttons paint above it

    const desktop = window.matchMedia('(min-width: 1200px)');
    const skip = (btn) => !btn || btn.id === 'donate-btn'; // Donate keeps its own gold pill

    function currentButton() {
        let btn = nav.querySelector('.nav-btn.active');
        // On a sub-page (Staff, Programmes...) highlight its parent, Admissions
        if (!btn && nav.querySelector('.dropdown-item[aria-current]')) {
            btn = document.getElementById('services-btn');
        }
        return skip(btn) ? null : btn;
    }

    let target = null;
    function place(btn) {
        target = btn;
        if (!btn || !desktop.matches) {
            glider.classList.remove('is-on');
            return;
        }
        const n = nav.getBoundingClientRect();
        const b = btn.getBoundingClientRect();
        if (!b.width) return;
        glider.style.setProperty('--x', (b.left - n.left) + 'px');
        glider.style.setProperty('--y', (b.top - n.top) + 'px');
        glider.style.setProperty('--w', b.width + 'px');
        glider.style.setProperty('--h', b.height + 'px');
        if (!glider.classList.contains('is-on')) {
            // First appearance: drop into place without sliding in from the corner
            glider.classList.add('is-tracking');
            glider.getBoundingClientRect();
            glider.classList.add('is-on');
            requestAnimationFrame(() => glider.classList.remove('is-tracking'));
        }
    }

    function settle() { place(currentButton()); }
    window.updateNavGlider = settle;

    nav.addEventListener('pointerover', (e) => {
        if (e.pointerType === 'touch') return;
        const btn = e.target.closest('.nav-btn');
        if (!skip(btn)) place(btn);
    });
    nav.addEventListener('pointerleave', settle);
    nav.addEventListener('focusin', (e) => {
        const btn = e.target.closest('.nav-btn');
        if (!skip(btn)) place(btn);
    });
    nav.addEventListener('focusout', (e) => {
        if (!nav.contains(e.relatedTarget)) settle();
    });

    // The bar changes size while it shrinks and when fonts load; keep the
    // highlight glued to its button without sliding during those changes.
    if (window.ResizeObserver) {
        let release = 0;
        new ResizeObserver(() => {
            glider.classList.add('is-tracking');
            place(target);
            cancelAnimationFrame(release);
            release = requestAnimationFrame(() => {
                release = requestAnimationFrame(() => glider.classList.remove('is-tracking'));
            });
        }).observe(nav);
    }
    desktop.addEventListener('change', settle);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);
    settle();
})();

// Classroom videos: only one plays at a time, and the card hides its caption and
// play button while it plays (see .photo-video in the stylesheet).
document.querySelectorAll('.photo-video video').forEach((video) => {
    const card = video.closest('.photo-video');
    video.addEventListener('play', () => {
        document.querySelectorAll('video').forEach((other) => { if (other !== video) other.pause(); });
        card.classList.add('is-playing');
    });
    ['pause', 'ended'].forEach((type) => video.addEventListener(type, () => card.classList.remove('is-playing')));
});

// Enhanced Page Initialization
document.addEventListener("DOMContentLoaded", () => {
    // Initialize scroll animations
    document.querySelectorAll('.section, .card').forEach(element => {
        element.style.opacity = '0';
        element.style.transform = 'translateY(20px)';
        observer.observe(element);
    });

    // Initialize navigation
    handleHashNavigation(false);

    // Initialize loading animations for images
    document.querySelectorAll('img').forEach(img => {
        if (img.complete) {
            img.style.opacity = '1';
        } else {
            img.addEventListener('load', () => {
                img.style.opacity = '1';
            });
        }
    });
    
    // Add enhanced hover effects to cards
    document.querySelectorAll('.card').forEach(card => {
        card.addEventListener('mouseenter', () => {
            showLoading(card);
        });
    });
    
    console.log('Enhanced Markazul Uloom website loaded successfully!');
});

// Enhanced Error Handling
window.addEventListener('error', (e) => {
    console.error('Website error:', e.error);
    // Could implement user-friendly error reporting here
});

// Performance Monitoring
window.addEventListener('load', () => {
    const loadTime = performance.now();
    console.log(`Page loaded in ${Math.round(loadTime)}ms`);
    
    // Could implement performance analytics here
});

// Enhanced Accessibility Features
document.addEventListener('keydown', (e) => {
    // Enhanced keyboard navigation
    if (e.key === 'Tab') {
        document.body.classList.add('keyboard-navigation');
    }
    
    // Escape key to close mobile menu
    if (e.key === 'Escape') {
        const nav = document.querySelector('.nav');
        if (nav.classList.contains('mobile-open')) {
            toggleMobileMenu();
            // Hand focus back to the button that opened the menu
            const toggleBtn = document.querySelector('.mobile-menu-toggle');
            if (toggleBtn) toggleBtn.focus();
        }
    }
});

// Skip link: the site uses hash routing, so a normal "#main-content" anchor
// would be treated as a page name and blank the site. Focus <main> directly.
document.addEventListener('DOMContentLoaded', () => {
    const skipLink = document.querySelector('.skip-link');
    const main = document.getElementById('main-content');
    if (skipLink && main) {
        skipLink.addEventListener('click', (e) => {
            e.preventDefault();
            main.focus();
        });
    }

    // The logo is a div with a click handler; make it work from the keyboard too.
    const logo = document.querySelector('.logo');
    if (logo) {
        logo.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                showPage('home');
            }
        });
    }
});

document.addEventListener('mousedown', () => {
    document.body.classList.remove('keyboard-navigation');
});

// The footer already offers every way to get in touch, so tuck the floating
// contact buttons away once the footer scrolls into view. Otherwise they sit
// on top of its last lines (most noticeable on phones).
document.addEventListener('DOMContentLoaded', () => {
    const footer = document.querySelector('.footer');
    const floating = document.querySelector('.floating-actions');
    if (!footer || !floating || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(([entry]) => {
        floating.classList.toggle('is-hidden', entry.isIntersecting);
        // Don't leave the Call / Email / WhatsApp options open behind the footer.
        if (entry.isIntersecting) floating.dispatchEvent(new Event('fab:close'));
    }, { threshold: 0.15 }).observe(footer);
});

// One round contact button that opens Call / Email / WhatsApp (three always-on
// circles covered text on phones). A plain disclosure: the button keeps focus,
// Escape or a tap elsewhere closes it, and choosing an option closes it too.
document.addEventListener('DOMContentLoaded', () => {
    const wrap = document.querySelector('.floating-actions');
    const toggle = wrap && wrap.querySelector('.fab-toggle');
    if (!toggle) return;

    const setOpen = (open, returnFocus) => {
        wrap.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        if (!open && returnFocus) toggle.focus();
    };

    toggle.addEventListener('click', () => setOpen(!wrap.classList.contains('is-open')));
    wrap.querySelectorAll('.fab-link').forEach((link) => {
        link.addEventListener('click', () => setOpen(false));
    });
    wrap.addEventListener('fab:close', () => setOpen(false));
    document.addEventListener('pointerdown', (e) => {
        if (!wrap.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && wrap.classList.contains('is-open')) {
            setOpen(false, wrap.contains(document.activeElement));
        }
    });
});

// On phones some long card lists are swipeable rows. A row that scrolls must be
// reachable from the keyboard and announced, but only when it really overflows.
const SWIPE_ROW_SELECTOR = '.bot-list, .departments-grid, .admin-contact-grid, .anniversary-tiers, .events-grid, .life-grid';

function updateSwipeRows() {
    document.querySelectorAll(SWIPE_ROW_SELECTOR).forEach((row) => {
        const overflows = row.scrollWidth > row.clientWidth + 1;
        if (overflows) {
            row.setAttribute('tabindex', '0');
            row.setAttribute('role', 'group');
            if (!row.hasAttribute('aria-label')) {
                row.setAttribute('aria-label', 'Swipe sideways to see more');
            }
        } else {
            row.removeAttribute('tabindex');
            row.removeAttribute('role');
            row.removeAttribute('aria-label');
        }
    });
}

window.addEventListener('resize', updateSwipeRows);
window.addEventListener('hashchange', () => setTimeout(updateSwipeRows, 0));
document.addEventListener('DOMContentLoaded', () => setTimeout(updateSwipeRows, 0));

// The prayer chip opens the full prayer-times panel on the home page.
function goToPrayerTimes() {
    showPage('home', false);
    const panel = document.querySelector('.prayer-panel');
    if (panel) panel.scrollIntoView({ block: 'start' });
}

// Donate page: pick an amount (optional); it fills in the WhatsApp message that
// tells the school a gift was sent. Nothing is processed here; the gift itself is
// a normal bank transfer to the account shown on the page.
(function initGivePicker() {
    const picker = document.querySelector('.give-picker');
    const notify = document.getElementById('give-notify');
    if (!picker || !notify) return;
    const chips = Array.from(picker.querySelectorAll('.give-chip'));
    const other = document.getElementById('give-other');
    const summary = document.getElementById('give-summary');
    const copyBtn = document.querySelector('.copy-btn[data-copy]');
    const account = copyBtn ? copyBtn.getAttribute('data-copy') : '';
    const naira = (n) => '\u20A6' + n.toLocaleString('en-NG');
    let amount = 0;

    function render() {
        chips.forEach((chip) => {
            chip.setAttribute('aria-pressed', String(Number(chip.dataset.amount) === amount && document.activeElement !== other));
        });
        summary.textContent = amount
            ? `Your gift: ${naira(amount)}. Send it to the account below, then let us know.`
            : 'Send your gift to the account below, then let us know.';
        const what = amount ? `sent ${naira(amount)}` : 'made a donation';
        const acct = account ? ` (account ${account})` : '';
        const text = `Assalamu Alaikum. I have ${what} to Markazul Uloom${acct}. Here is my proof of payment.`;
        notify.href = 'https://wa.me/2348145318366?text=' + encodeURIComponent(text);
    }

    chips.forEach((chip) => {
        chip.addEventListener('click', () => {
            const value = Number(chip.dataset.amount);
            amount = amount === value ? 0 : value;
            other.value = '';
            render();
        });
    });
    other.addEventListener('input', () => {
        other.value = other.value.replace(/\D/g, '');
        amount = other.value ? parseInt(other.value, 10) : 0;
        render();
    });
    other.addEventListener('blur', render);
    render();
})();

// Masjid page: switch between the two views of the proposed design (thumbnails under the picture).
(function initPlanGallery() {
    const figure = document.getElementById('masjid-plan');
    if (!figure) return;
    const source = figure.querySelector('picture source');
    const image = figure.querySelector('.plan-main');
    const caption = figure.querySelector('figcaption');
    const thumbs = Array.from(figure.querySelectorAll('.plan-thumb'));
    thumbs.forEach((thumb) => {
        thumb.addEventListener('click', () => {
            source.srcset = thumb.dataset.srcset;
            image.src = thumb.dataset.src;
            image.alt = thumb.dataset.alt;
            image.width = Number(thumb.dataset.w);
            image.height = Number(thumb.dataset.h);
            caption.textContent = thumb.dataset.caption;
            thumbs.forEach((other) => other.setAttribute('aria-pressed', String(other === thumb)));
        });
    });
})();

// "Copy" buttons (e.g. the bank account number on the Donate page).
document.addEventListener('click', (e) => {
    const btn = e.target.closest('.copy-btn');
    if (!btn) return;
    const text = btn.getAttribute('data-copy');
    const original = btn.textContent;
    const done = () => {
        btn.textContent = 'Copied';
        btn.classList.add('is-copied');
        setTimeout(() => {
            btn.textContent = original;
            btn.classList.remove('is-copied');
        }, 1800);
    };
    const fallback = () => {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { if (document.execCommand('copy')) done(); } catch (err) { /* nothing more to try */ }
        document.body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
    } else {
        fallback();
    }
});

// Service Worker Registration - enables offline access and installing
// the site as an app on phones/desktop.
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch((error) => {
            console.error('Service worker registration failed:', error);
        });
    });
}











