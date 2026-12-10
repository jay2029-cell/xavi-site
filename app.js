// Xavi shared: Supabase client, login/signup box, record helpers.
window.Xavi = (() => {
  const cfg = window.XAVI_CONFIG || {};
  const ready = cfg.url && cfg.key && window.supabase;
  const sb = ready ? window.supabase.createClient(cfg.url, cfg.key) : null;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const KINDS = {reading:'독서', study:'학문', project:'프로젝트', invest:'투자 일지', event:'사건'};

  function authBox(el, onUser) {
    if (!sb) { el.innerHTML = '<div class="card"><h3>아직 연결 전이에요</h3><p class="mute">config.js에 Supabase 주소와 키를 넣으면 가입과 저장이 켜져요.</p></div>'; return; }
    const draw = (mode) => {
      el.innerHTML = `<div class="card" style="max-width:420px"><h2>${mode==='up'?'가입하기':'로그인'}</h2>
        <form id="af">${mode==='up'?'<label>별명 (실명·부대 정보 말고)<input id="an" required maxlength="20" autocomplete="nickname"></label>':''}
        <label>이메일<input id="ae" type="email" required autocomplete="email"></label>
        <label>비밀번호 (6자 이상)<input id="ap" type="password" required minlength="6" autocomplete="${mode==='up'?'new-password':'current-password'}"></label>
        <div class="row"><button class="btn" type="submit">${mode==='up'?'가입':'로그인'}</button>
        <button class="btn ghost" type="button" id="sw">${mode==='up'?'이미 계정이 있어요':'처음이에요'}</button></div>
        <div class="msg" id="am" aria-live="polite"></div></form></div>`;
      el.querySelector('#sw').onclick = () => draw(mode==='up'?'in':'up');
      el.querySelector('#af').onsubmit = async e => {
        e.preventDefault(); const m = el.querySelector('#am'); m.textContent = '잠시만요…';
        const email = el.querySelector('#ae').value.trim(), password = el.querySelector('#ap').value;
        const r = mode==='up'
          ? await sb.auth.signUp({email, password, options:{data:{nickname: el.querySelector('#an').value.trim()}}})
          : await sb.auth.signInWithPassword({email, password});
        if (r.error) { m.textContent = '안 됐어요: ' + r.error.message; return; }
        if (mode==='up' && !r.data.session) { m.textContent = '확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인하세요.'; return; }
      };
    };
    draw('in');
    sb.auth.getSession().then(({data}) => { if (data.session) onUser(data.session.user); });
    sb.auth.onAuthStateChange((ev, s) => { if (ev === 'SIGNED_IN' && s) onUser(s.user); if (ev === 'SIGNED_OUT') location.reload(); });
  }
  const name = u => esc(u?.user_metadata?.nickname || (u?.email || '').split('@')[0]);
  const signOut = () => sb && sb.auth.signOut();
  const list = async () => { const {data, error} = await sb.from('records').select('*').order('day', {ascending:false}).order('created_at', {ascending:false}); if (error) throw error; return data; };
  const add = async row => { const {error} = await sb.from('records').insert(row); if (error) throw error; };
  const del = async id => { const {error} = await sb.from('records').delete().eq('id', id); if (error) throw error; };
  const proposals = async () => { const {data, error} = await sb.from('proposals').select('*').order('created_at', {ascending:false}); if (error) throw error; return data; };
  const setStatus = async (id, status) => { const {error} = await sb.from('proposals').update({status}).eq('id', id); if (error) throw error; };
  const posts = async cats => { const {data, error} = await sb.from('posts').select('*').in('category', cats).order('sort').order('created_at', {ascending:false}); if (error) throw error; return data; };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  return {sb, esc, KINDS, authBox, name, signOut, list, add, del, proposals, setStatus, posts, today};
})();
