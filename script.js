const CLINIC = {
  email: "harshrathour456@gmail.com",
  web3formsKey: "5606c0d8-bc1f-4d16-ba7c-b18665e19962", // <-- paste your key from Gmail here
  whatsapp: "919805088144",
  address: "Dr. Rattan's Clinic, Your Street, Your City",
  slots: {
    Morning:   ["09:00","09:30","10:00","10:30","11:00","11:30"],
    Afternoon: ["12:00","12:30","14:00","14:30","15:00","15:30"],
    Evening:   ["17:00","17:30","18:00","18:30","19:00"]
  },
  closedDays: [0]
};

/* helper: send form data to your Gmail through Web3Forms (fast, ~1s response) */
async function sendMail(data) {
  if (location.protocol === 'file:') {
    throw new Error('Web3Forms does not work when opening HTML files directly (file://). Please run via Live Server or a live website URL.');
  }

  // Attach your Web3Forms Access Key and sender display name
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
  d.subject = 'New message from ' + d.name; // Web3Forms uses 'subject' (no underscore)
  if (d.email) d.replyto = d.email;         // Web3Forms uses 'replyto' (no underscore)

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
    if (CLINIC.closedDays.includes(new Date(dateIn.value + 'T00:00').getDay())) { slotsEl.textContent = 'Clinic closed on this day. Please pick another date.'; return; }
    Object.entries(CLINIC.slots).forEach(([grp, list]) => {
      const h = document.createElement('p'); h.innerHTML = '<b>' + grp + '</b>'; h.style.margin = '10px 0 6px'; slotsEl.append(h);
      const w = document.createElement('div'); w.className = 'slots';
      list.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.textContent = t;
        b.onclick = () => { document.querySelectorAll('.slot').forEach(x => x.classList.remove('on')); b.classList.add('on'); af.slot.value = t; };
        w.append(b); });
      slotsEl.append(w);
    });
  };
  af.onsubmit = async e => {
    e.preventDefault();
    if (!af.slot.value) return alert('Please choose a time slot.');
    const btn = af.querySelector('button.solid') || af.querySelector('button[type="submit"]');
    const origText = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Booking...'; }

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
      if (btn) { btn.disabled = false; btn.textContent = origText; }
    }
  };
}