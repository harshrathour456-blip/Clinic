const CLINIC = {
  email: "harshrathour456@gmail.com",
  web3formsKey: "5606c0d8-bc1f-4d16-ba7c-b18665e19962", // <-- your Web3Forms key
  whatsapp: "919805088144",
  address: "Dr. Rattan's Clinic, Your Street, Your City",
  /* TIME SLOTS: edit the lists below. Format "HH:MM". Add/remove freely. */
  slots: {
    Morning:   ["09:00","09:30","10:00","10:30","11:00","11:30"],
    Afternoon: ["12:00","12:30","14:00","14:30","15:00","15:30"],
    Evening:   ["17:00","17:30","18:00","18:30","19:00"]
  },
  closedDays: [0] // 0 = Sunday. Days with no appointments. e.g. [0,6] closes Sat & Sun
};

const SERVICES = [
  "Seasonal fever, cough & cold",
  "Digestive issues",
  "Chronic Management",
  "Acute Care",
  "Family Wellness",
  "General Checkup"
];

/* mobile menu */
const burger = document.getElementById('burger');
if (burger) burger.onclick = () => document.getElementById('menu').classList.toggle('open');

/* scroll reveal animation (fixes empty/hidden sections) */
const io = new IntersectionObserver(
  e => e.forEach(x => x.isIntersecting && x.target.classList.add('show')),
  { threshold: 0.15 }
);
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

/* draggable / cursor-moving service cards */
const sl = document.getElementById('slider');
if (sl) {
  let down = false, sx = 0, sl0 = 0, moved = 0;
  sl.addEventListener('pointerdown', e => {
    down = true;
    moved = 0;
    sx = e.pageX;
    sl0 = sl.scrollLeft;
    sl.style.cursor = 'grabbing';
  });
  addEventListener('pointerup', () => {
    down = false;
    sl.style.cursor = 'grab';
  });
  sl.addEventListener('pointermove', e => {
    if (down) {
      moved = Math.abs(e.pageX - sx);
      sl.scrollLeft = sl0 - (e.pageX - sx);
    } else if (e.pointerType === 'mouse') {
      const r = sl.getBoundingClientRect();
      sl.scrollTo({
        left: ((e.clientX - r.left) / r.width) * (sl.scrollWidth - sl.clientWidth),
        behavior: 'smooth'
      });
    }
  });
  sl.addEventListener('click', e => { if (moved > 6) e.preventDefault(); }, true);
}

/* helper: send form data to your Gmail through Web3Forms (fast, ~1s response) */
async function sendMail(data) {
  if (location.protocol === 'file:') {
    throw new Error('Web3Forms does not work when opening HTML files directly (file://). Please run via Live Server or a live website URL.');
  }

  data.access_key = CLINIC.web3formsKey;
  data.from_name = "Dr. Rattan's Clinic";

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const r = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(data),
      signal: controller.signal
    });

    clearTimeout(timeoutId);
    const res = await r.json().catch(() => ({}));

    if (!r.ok || !res.success) {
      throw new Error(res.message || 'Web3Forms rejected the request.');
    }
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw new Error('Request timed out. Please try again or book via WhatsApp.');
    }
    throw err;
  }
}

/* contact form */
const cf = document.getElementById('contactForm');
if (cf) cf.onsubmit = async e => {
  e.preventDefault();
  const btn = cf.querySelector('button');
  const origText = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Sending...';

  const d = Object.fromEntries(new FormData(cf));
  d.subject = 'New message from ' + d.name;
  if (d.email) d.replyto = d.email;

  try {
    await sendMail(d);
    cf.style.display = 'none';
    document.getElementById('cok').style.display = 'block';
  } catch (err) {
    console.error('Contact form error:', err);
    alert('Could not send: ' + err.message);
    btn.disabled = false;
    btn.textContent = origText;
  }
};

/* appointment page */
const af = document.getElementById('apptForm');
if (af) {
  const dateIn = af.date, slotsEl = document.getElementById('slots');
  dateIn.min = new Date().toISOString().split('T')[0];
  af.service.innerHTML = SERVICES.map(s => `<option>${s}</option>`).join('');
  dateIn.onchange = () => {
    slotsEl.innerHTML = '';
    if (CLINIC.closedDays.includes(new Date(dateIn.value + 'T00:00').getDay())) {
      slotsEl.textContent = 'Clinic closed on this day. Please pick another date.';
      return;
    }
    Object.entries(CLINIC.slots).forEach(([grp, list]) => {
      const h = document.createElement('p');
      h.innerHTML = '<b>' + grp + '</b>';
      h.style.margin = '10px 0 6px';
      slotsEl.append(h);
      const w = document.createElement('div');
      w.className = 'slots';
      list.forEach(t => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'slot';
        b.textContent = t;
        b.onclick = () => {
          document.querySelectorAll('.slot').forEach(x => x.classList.remove('on'));
          b.classList.add('on');
          af.slot.value = t;
        };
        w.append(b);
      });
      slotsEl.append(w);
    });
  };
  af.onsubmit = async e => {
    e.preventDefault();
    if (!af.slot.value) return alert('Please choose a time slot.');
    const btn = af.querySelector('button.solid') || af.querySelector('button[type="submit"]');
    const origText = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Booking...';
    }

    const d = Object.fromEntries(new FormData(af));
    d.subject = 'New appointment: ' + d.name;
    if (d.email) d.replyto = d.email;

    try {
      await sendMail(d);
      af.style.display = 'none';
      document.getElementById('aok').style.display = 'block';
      document.getElementById('summary').textContent = `${d.name} — ${d.service}, ${d.date} at ${d.slot} (${d.mode}). ${CLINIC.address}`;
      document.getElementById('waConfirm').href = 'https://wa.me/' + CLINIC.whatsapp + '?text=' + encodeURIComponent(`Hello, I booked an appointment.\nName: ${d.name}\nService: ${d.service}\nDate: ${d.date}\nTime: ${d.slot}`);
    } catch (err) {
      console.error('Appointment form error:', err);
      alert('Could not submit: ' + err.message);
      if (btn) {
        btn.disabled = false;
        btn.textContent = origText;
      }
    }
  };
}

/* floating WhatsApp appointment button (shown on every page) */
document.body.insertAdjacentHTML('beforeend', `
<button class="wa" id="waBtn" aria-label="Book on WhatsApp">💬</button>
<div id="waModal"><div class="box"><button class="x" id="waX">×</button>
<h3 style="color:var(--primary)">Book on WhatsApp</h3>
<form id="waForm">
<label>Full Name</label><input name="n" required>
<label>Gender</label><select name="g"><option>Male</option><option>Female</option><option>Other</option></select>
<label>Service</label><select name="s">${SERVICES.map(s => `<option>${s}</option>`).join('')}</select>
<div class="g2"><div><label>Date</label><input type="date" name="d" required min="${new Date().toISOString().split('T')[0]}"></div>
<div><label>Time slot</label><select name="t">${Object.values(CLINIC.slots).flat().map(t => `<option>${t}</option>`).join('')}</select></div></div>
<button class="btn solid">Send on WhatsApp</button></form></div></div>`);
const m = document.getElementById('waModal');
waBtn.onclick = () => m.style.display = 'grid';
waX.onclick = () => m.style.display = 'none';
waForm.onsubmit = e => {
  e.preventDefault();
  const f = waForm;
  open('https://wa.me/' + CLINIC.whatsapp + '?text=' + encodeURIComponent(`Appointment request\nName: ${f.n.value}\nGender: ${f.g.value}\nService: ${f.s.value}\nDate: ${f.d.value}\nTime: ${f.t.value}`), '_blank');
};