/* ============================================================
   DRAPEÉ Auth (Demo)
   ------------------------------------------------------------
   This is a client-side only demo for an academic project.
   Accounts are stored in the browser's localStorage — there is
   no real server/database, so this is NOT secure for a real
   production site (passwords are stored in plain text). It's
   just enough to make signup → login → account settings work
   end-to-end for the assignment.
   ============================================================ */

const DRAPEE_USERS_KEY = 'drapee_users';
const DRAPEE_SESSION_KEY = 'drapee_session';
const DRAPEE_ADDRESSES_KEY = 'drapee_addresses';
const DRAPEE_CART_KEY = 'drapeeCartItems';

function drapeeGetUsers() {
  return JSON.parse(localStorage.getItem(DRAPEE_USERS_KEY) || '[]');
}

function drapeeSaveUsers(users) {
  localStorage.setItem(DRAPEE_USERS_KEY, JSON.stringify(users));
}

function drapeeGetSession() {
  return JSON.parse(localStorage.getItem(DRAPEE_SESSION_KEY) || 'null');
}

function drapeeSetSession(user) {
  localStorage.setItem(DRAPEE_SESSION_KEY, JSON.stringify({
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone || ''
  }));
}

function drapeeClearSession() {
  localStorage.removeItem(DRAPEE_SESSION_KEY);
}

/* Returns { ok: true } or { ok: false, message } */
function drapeeSignup(firstName, lastName, email, password) {
  const users = drapeeGetUsers();
  const exists = users.some(u => u.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    return { ok: false, message: 'An account with this email already exists. Please log in instead.' };
  }
  users.push({ firstName, lastName, email, password, phone: '' });
  drapeeSaveUsers(users);
  return { ok: true };
}

/* Returns { ok: true, user } or { ok: false, message } */
function drapeeLogin(email, password) {
  const users = drapeeGetUsers();
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  if (!user) {
    return { ok: false, message: 'Incorrect email or password.' };
  }
  drapeeSetSession(user);
  return { ok: true, user };
}

function drapeeLogout() {
  drapeeClearSession();
  window.location.href = 'login.html';
}

function drapeeUpdateProfile(firstName, lastName, phone) {
  const session = drapeeGetSession();
  if (!session) return false;
  const users = drapeeGetUsers();
  const idx = users.findIndex(u => u.email === session.email);
  if (idx > -1) {
    users[idx].firstName = firstName;
    users[idx].lastName = lastName;
    users[idx].phone = phone;
    drapeeSaveUsers(users);
    drapeeSetSession(users[idx]);
    return true;
  }
  return false;
}


function drapeeGetAllAddresses() {
  return JSON.parse(localStorage.getItem(DRAPEE_ADDRESSES_KEY) || '{}');
}
 
function drapeeSaveAllAddresses(all) {
  localStorage.setItem(DRAPEE_ADDRESSES_KEY, JSON.stringify(all));
}
 
/* Returns an array of address objects for the logged-in user (or []) */
function drapeeGetAddresses() {
  const session = drapeeGetSession();
  if (!session) return [];
  const all = drapeeGetAllAddresses();
  return all[session.email] || [];
}
 
/* addr: { label, fullName, phone, line1, line2, city, postcode, state, isDefault } */
function drapeeAddAddress(addr) {
  const session = drapeeGetSession();
  if (!session) return { ok: false, message: 'You must be logged in.' };
 
  const all = drapeeGetAllAddresses();
  const list = all[session.email] || [];
 
  const newAddr = {
    id: 'addr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    label: addr.label || 'Home',
    fullName: addr.fullName || '',
    phone: addr.phone || '',
    line1: addr.line1 || '',
    line2: addr.line2 || '',
    city: addr.city || '',
    postcode: addr.postcode || '',
    state: addr.state || '',
    isDefault: !!addr.isDefault
  };
 
  // If this one is set as default, unset default on the others
  if (newAddr.isDefault) {
    list.forEach(a => { a.isDefault = false; });
  }
  // If it's the very first address, make it default automatically
  if (list.length === 0) {
    newAddr.isDefault = true;
  }
 
  list.push(newAddr);
  all[session.email] = list;
  drapeeSaveAllAddresses(all);
  return { ok: true, address: newAddr };
}
 
function drapeeDeleteAddress(addressId) {
  const session = drapeeGetSession();
  if (!session) return false;
 
  const all = drapeeGetAllAddresses();
  let list = all[session.email] || [];
  const wasDefault = list.some(a => a.id === addressId && a.isDefault);
 
  list = list.filter(a => a.id !== addressId);
 
  // If we just deleted the default address, promote the next one
  if (wasDefault && list.length > 0) {
    list[0].isDefault = true;
  }
 
  all[session.email] = list;
  drapeeSaveAllAddresses(all);
  return true;
}

/* ============================================================
   SHOPPING CART
   ------------------------------------------------------------
   Shared across hijab_order.html (Add to Bag), guest_checkout.html
   (reads/removes items, places order) and every page's nav cart
   badge. Cart item shape: { title, priceNew, priceOld, image, qty }
   ============================================================ */
 
function drapeeGetCart() {
  return JSON.parse(localStorage.getItem(DRAPEE_CART_KEY) || '[]');
}
 
function drapeeSaveCart(cart) {
  localStorage.setItem(DRAPEE_CART_KEY, JSON.stringify(cart));
}
 
/* item: { title, priceNew, priceOld, image, qty } — adds a new line,
   or bumps the quantity if the same product is already in the cart */
function drapeeAddToCart(item) {
  const cart = drapeeGetCart();
  const existing = cart.find(c => c.title === item.title);
 
  if (existing) {
    existing.qty += item.qty || 1;
  } else {
    cart.push({
      title: item.title,
      priceNew: item.priceNew || 0,
      priceOld: item.priceOld || item.priceNew || 0,
      image: item.image || '',
      qty: item.qty || 1
    });
  }
 
  drapeeSaveCart(cart);
  drapeeRenderCartBadge();
  return cart;
}
 
function drapeeGetCartCount() {
  return drapeeGetCart().reduce((sum, item) => sum + (item.qty || 0), 0);
}
 
/* Keeps every "cart-badge" bubble in the nav (on every page) showing
   the current total quantity in the cart. */
function drapeeRenderCartBadge() {
  const count = drapeeGetCartCount();
  document.querySelectorAll('.cart-badge').forEach(badge => {
    badge.textContent = count;
  });
}

/* Swaps the nav login icon for the user's name + a logout link
   whenever someone is signed in. Runs on every page that includes
   this script (add it to index.html / about.html / contact.html
   too so the name shows up site-wide, not just on these 3 pages). */
function drapeeRenderAuthNav() {
  const slot = document.getElementById('navAuthSlot');
  if (!slot) return;

  const session = drapeeGetSession();

  if (session) {
    slot.innerHTML = `
      <div class="nav-account-logged-in">
        <a href="account.html" class="nav-account-name">${session.firstName}</a>
        <button type="button" class="nav-logout-btn" onclick="drapeeLogout()">Log out</button>
      </div>
    `;
  } else {
    slot.innerHTML = `
      <a href="account-frameset.html">
        <button class="icon-btn login-icon" aria-label="log in">
          <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" role="presentation" class="icon icon-account" fill="none" viewBox="0 0 18 19">
            <path fill-rule="evenodd" clip-rule="evenodd" d="M6 4.5a3 3 0 116 0 3 3 0 01-6 0zm3-4a4 4 0 100 8 4 4 0 000-8zm5.58 12.15c1.12.82 1.83 2.24 1.91 4.85H1.51c.08-2.6.79-4.03 1.9-4.85C4.66 11.75 6.5 11.5 9 11.5s4.35.26 5.58 1.15zM9 10.5c-2.5 0-4.65.24-6.17 1.35C1.27 12.98.5 14.93.5 18v.5h17V18c0-3.07-.77-5.02-2.33-6.15-1.52-1.1-3.67-1.35-6.17-1.35z" fill="currentColor"></path>
          </svg>
        </button>
      </a>
    `;
  }
}

document.addEventListener('DOMContentLoaded', drapeeRenderAuthNav);
