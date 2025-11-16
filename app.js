// Shared application logic for multi-page Ciclo1 Web App (static, localStorage-backed)

// Utilities
const uid = (p='') => p + Math.random().toString(36).slice(2,9);

const DB = {
  get(key){ try{ return JSON.parse(localStorage.getItem(key) || 'null'); }catch(e){ return null; } },
  set(key,val){ localStorage.setItem(key, JSON.stringify(val)); },
  ensure(){
    if(!this.get('users')) this.set('users', []);
    if(!this.get('friendRequests')) this.set('friendRequests', []);
    if(!this.get('tastings')) this.set('tastings', []);
    if(!this.get('locals')) this.set('locals', [
      {id: uid('loc_'), name:'La Cervecería', address:'C/Falsa 123'},
      {id: uid('loc_'), name:'Bar del Pueblo', address:'Plaza Central 8'}
    ]);
    if(!this.get('beers')) this.set('beers', [
      {id: uid('beer_'), name:'Pilsner Classic', style:'Pilsner'},
      {id: uid('beer_'), name:'Stout Midnight', style:'Stout'},
      {id: uid('beer_'), name:'Summer Ale', style:'Ale'}
    ]);
  }
};

DB.ensure();

// Session helpers
function getSessionUsername(){
  const raw = localStorage.getItem('sessionUser');
  if(!raw) return null;
  // If someone stored a JSON user object, extract username
  if(raw.trim().startsWith('{') || raw.trim().startsWith('[')){
    try{
      const parsed = JSON.parse(raw);
      if(parsed && typeof parsed.username === 'string') return parsed.username;
    }catch(e){}
  }
  return raw;
}
function setSessionUsername(un){
  // Accept either a username string or a user object and persist only the username
  const value = (un && typeof un === 'object') ? un.username : un;
  localStorage.setItem('sessionUser', value || '');
}
function clearSession(){ localStorage.removeItem('sessionUser'); }

// Auth & Users
function saveUser(user){
  const users = DB.get('users') || [];
  users.push(user);
  DB.set('users', users);
}
function findUserByUsername(username){
  const users = DB.get('users') || [];
  return users.find(u => u.username === username);
}
function authenticate(username,password){
  const users = DB.get('users') || [];
  return users.find(u => u.username === username && u.password === password);
}

// Friend requests
function sendFriendRequest(from, to){
  const fr = DB.get('friendRequests') || [];
  if(fr.find(r=>r.fromUsername===from && r.toUsername===to && r.status==='pending')) return false;
  fr.push({ id: uid('fr_'), fromUsername: from, toUsername: to, status: 'pending' });
  DB.set('friendRequests', fr);
  return true;
}
function acceptFriendRequest(id){
  const fr = DB.get('friendRequests') || [];
  const req = fr.find(r=>r.id===id);
  if(!req) return;
  req.status = 'accepted';
  DB.set('friendRequests', fr);
  const users = DB.get('users') || [];
  const a = users.find(u=>u.username===req.fromUsername);
  const b = users.find(u=>u.username===req.toUsername);
  if(a && b){
    a.friends = Array.from(new Set([...(a.friends||[]), b.username]));
    b.friends = Array.from(new Set([...(b.friends||[]), a.username]));
    DB.set('users', users);
  }
}
function rejectFriendRequest(id){
  const fr = DB.get('friendRequests') || [];
  const req = fr.find(r=>r.id===id);
  if(!req) return;
  req.status = 'rejected';
  DB.set('friendRequests', fr);
}

// Tastings & locals
function createTasting(tasting){
  const t = DB.get('tastings') || [];
  t.unshift(tasting);
  DB.set('tastings', t);
}
function createLocal(local){
  const ls = DB.get('locals') || [];
  ls.push(local);
  DB.set('locals', ls);
}

// Helpers for pages
function requireLogin(redirectTo){
  const u = getSessionUsername();
  if(!u){ window.location.href = redirectTo || 'login.html'; return null; }
  return u;
}

// Expose functions globally for inline handlers in HTML
window.app = {
  uid, DB, getSessionUsername, setSessionUsername, clearSession,
  saveUser, findUserByUsername, authenticate,
  sendFriendRequest, acceptFriendRequest, rejectFriendRequest,
  createTasting, createLocal
};
