/* نظامي مطاعم — الهيكل والتنقل والأدوات */
(function(){
  var App = window.App;

  App.me = null;
  App.route = { name:'home', param:null };

  var ICONS = {
    home:'<path d="M4 11 12 4l8 7"/><path d="M6 10v9h12v-9"/>',
    tables:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.4"/>',
    delivery:'<rect x="2.5" y="7" width="11" height="8" rx="1.5"/><path d="M13.5 10h3.6l3.4 3.4V15h-7"/><circle cx="6.5" cy="17.5" r="1.7"/><circle cx="16.5" cy="17.5" r="1.7"/>',
    kitchen:'<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M4 10c0-3 3-5 8-5s8 2 8 5"/><path d="M9 3v2M15 3v2"/>',
    shift:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    day:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M8 4v16"/><path d="M12 9h4M12 13h4"/>',
    reports:'<path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/>',
    menu:'<path d="M4 6h16M4 12h16M4 18h10"/>',
    settings:'<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>'
  };
  App.icon = function(name){
    return '<svg class="ic" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name]||'') + '</svg>';
  };


  var NAV = [
    { key:'home',     label:'الرئيسية',        icon:'home',  roles:['owner','manager','cashier'] },
    { key:'tables',   label:'الصالة والطاولات', icon:'tables',  roles:['owner','manager','cashier'] },
    { key:'delivery', label:'الدليفري والتيك أواي', icon:'delivery', roles:['owner','manager','cashier'] },
    { key:'kitchen',  label:'المطبخ',           icon:'kitchen', roles:['owner','manager','cashier'] },
    { key:'shift',    label:'الكاشير والوردية',  icon:'shift', roles:['owner','manager','cashier'] },
    { key:'day',      label:'تقفيل اليوم',       icon:'day', roles:['owner','manager'] },
    { key:'reports',  label:'التقارير',         icon:'reports', roles:['owner','manager'] },
    { key:'menu',     label:'المنيو والأصناف',   icon:'menu', roles:['owner','manager'] },
    { key:'settings', label:'الإعدادات',        icon:'settings',  roles:['owner'] }
  ];

  App.esc = function(s){
    return String(s==null?'':s).replace(/[&<>"']/g, function(c){
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  };

  /* ===== تنقل ===== */
  App.go = function(name, param){
    App.route = { name:name, param:param || null };
    var hash = '#/' + name + (param ? '/' + encodeURIComponent(param) : '');
    if (location.hash !== hash) { history.pushState(null,'',hash); }
    App.render();
  };
  window.addEventListener('popstate', function(){
    App.parseHash(); App.render();
  });
  App.parseHash = function(){
    var h = (location.hash||'').replace(/^#\/?/,'');
    var parts = h.split('/').filter(Boolean).map(decodeURIComponent);
    App.route = { name: parts[0] || 'home', param: parts[1] || null };
  };

  /* ===== toast / modal ===== */
  App.toast = function(msg, type){
    var root = document.getElementById('toast-root');
    var d = document.createElement('div');
    d.className = 'toast ' + (type||'');
    d.textContent = msg;
    root.appendChild(d);
    setTimeout(function(){ d.style.opacity='0'; d.style.transition='opacity .3s'; }, 2200);
    setTimeout(function(){ d.remove(); }, 2600);
  };

  App.modal = function(opts){
    App.closeModal();
    var root = document.getElementById('modal-root');
    var bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = '<div class="modal ' + (opts.wide?'wide':'') + '">' +
      '<div class="modal-h"><h3>' + App.esc(opts.title||'') + '</h3><button class="x" data-act="modal-close">✕</button></div>' +
      '<div class="modal-b">' + (opts.body||'') + '</div>' +
      (opts.footer ? '<div class="modal-f">' + opts.footer + '</div>' : '') + '</div>';
    root.appendChild(bg);
    bg.addEventListener('click', function(e){ if (e.target === bg) App.closeModal(); });
    return bg;
  };
  App.closeModal = function(){
    var root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
  };
  App.confirm = function(title, text, okLabel, danger){
    return new Promise(function(resolve){
      App.modal({
        title: title,
        body: '<p style="margin:0;line-height:1.9">' + App.esc(text||'') + '</p>',
        footer: '<button class="btn ' + (danger?'bad':'primary') + '" data-act="confirm-yes">' + App.esc(okLabel||'تمام') + '</button>' +
                '<button class="btn" data-act="modal-close">إلغاء</button>'
      });
      App._confirmResolve = resolve;
    });
  };

  /* ===== طلب PIN للمدير ===== */
  App.askManager = function(reason){
    return new Promise(function(resolve){
      var body = '<p style="margin:0" class="small muted">' + App.esc(reason||'') + '</p>' +
        '<label class="f">الرقم السري للمدير أو المالك<input type="password" inputmode="numeric" id="mgr-pin" autocomplete="off" placeholder="••••"></label>' +
        '<div class="small" id="mgr-err" style="color:#b91c1c;min-height:16px"></div>';
      App.modal({
        title:'موافقة مدير مطلوبة', body:body,
        footer:'<button class="btn primary" data-act="mgr-ok">تأكيد</button><button class="btn" data-act="modal-close">إلغاء</button>'
      });
      var input = document.getElementById('mgr-pin');
      setTimeout(function(){ input && input.focus(); }, 30);
      input && input.addEventListener('keydown', function(e){ if (e.key==='Enter') App.submitManagerPin(resolve); });
      App._mgrResolve = resolve;
    });
  };
  App.submitManagerPin = function(resolve){
    var input = document.getElementById('mgr-pin');
    var pin = (input && input.value || '').trim();
    var u = (App.state.users||[]).filter(function(x){
      return x.pin === pin && (x.role==='manager' || x.role==='owner') && x.active;
    })[0];
    if (!u) {
      var err = document.getElementById('mgr-err');
      if (err) err.textContent = 'الرقم غلط. جرب تاني.';
      return;
    }
    App.closeModal();
    App.audit('موافقة مدير: ' + u.name);
    (resolve||App._mgrResolve)(u);
  };

  /* ===== الأذونات ===== */
  App.can = function(action){
    var role = App.me && App.me.role;
    if (!role) return false;
    if (role === 'owner') return true;
    if (role === 'manager') return action !== 'settings';
    return ['tables','order','delivery','kitchen','shift','home'].indexOf(action) >= 0;
  };

  /* ===== الهيكل ===== */
  App.render = function(){
    var app = document.getElementById('app');
    if (!App.me) { app.innerHTML = App.loginView(); return; }
    var navHtml = NAV.filter(function(n){ return n.roles.indexOf(App.me.role) >= 0; }).map(function(n){
      return '<a data-act="nav" data-route="' + n.key + '" class="' + (App.route.name===n.key?'on':'') + '">' +
        '<span class="ic">' + App.icon(n.icon) + '</span><span>' + n.label + '</span></a>';
    }).join('');

    var shift = App.currentShift();
    var shiftChip = shift
      ? '<span class="chip ok">وردية مفتوحة من ' + App.timeStr(shift.openedAt) + '</span>'
      : '<span class="chip bad">مفيش وردية مفتوحة</span>';

    app.innerHTML =
      '<div class="shell">' +
        '<aside class="side">' +
          '<div class="brand"><div class="logo">ن</div><div><b>نظامي مطاعم</b><span>' + App.esc(App.state.restaurant.name) + '</span></div></div>' +
          '<nav class="nav">' + navHtml + '</nav>' +
          '<div class="side-foot">' +
            '<div>' + App.esc(App.me.name) + ' — ' + App.roleLabel(App.me.role) + '</div>' +
            '<button data-act="logout">خروج</button>' +
          '</div>' +
        '</aside>' +
        '<div class="main">' +
          '<div class="top">' +
            '<button class="nav-toggle" data-act="nav-toggle">☰</button>' +
            '<h2 id="page-title">' + App.pageTitle() + '</h2>' +
            '<span class="spacer"></span>' +
            shiftChip +
            '<span class="chip brand hide-sm">' + App.dateStr(Date.now()) + ' — ' + App.timeStr(Date.now()) + '</span>' +
          '</div>' +
          '<div class="content" id="content"></div>' +
        '</div>' +
      '</div>';

    document.getElementById('content').innerHTML = App.screenHtml();
    if (App.afterRender) App.afterRender();
  };

  App.pageTitle = function(){
    var n = NAV.filter(function(x){ return x.key === App.route.name; })[0];
    return n ? n.label : 'نظامي مطاعم';
  };
  App.roleLabel = function(r){
    return r==='owner' ? 'المالك' : r==='manager' ? 'مدير' : 'كاشير';
  };

  App.screenHtml = function(){
    switch(App.route.name){
      case 'home': return App.homeView();
      case 'tables': return App.tablesView();
      case 'order': return App.orderView(App.route.param);
      case 'kitchen': return App.kitchenView();
      case 'delivery': return App.deliveryView();
      case 'shift': return App.shiftView();
      case 'day': return App.dayView();
      case 'reports': return App.reportsView();
      case 'menu': return App.menuView();
      case 'settings': return App.settingsView();
      default: return App.homeView();
    }
  };

  /* ===== شاشة الدخول ===== */
  App.loginView = function(){
    var users = (App.state.users||[]).filter(function(u){ return u.active; });
    return '<div class="login-wrap"><div class="login-card">' +
      '<div class="login-brand">' +
        '<div><h1>نظامي مطاعم</h1><div class="tag">كاشير وطاولات ومطبخ — يشتغل والنت مقطوع، بالجنيه، على جهاز المطعم.</div></div>' +
        '<ul><li>صالة وطاولات وأوردر كابتن</li><li>مطبخ بطابعة أو شاشة</li><li>وردية وعهدة وعجز باسم الكاشير</li><li>تقفيل يوم وتقارير</li></ul>' +
        '<div class="tiny" style="opacity:.7">النسخة التجريبية — بيانات وهمية لمطعم تجريبي</div>' +
      '</div>' +
      '<div class="login-form">' +
        '<h2>دخول</h2>' +
        '<div class="users-pick" id="users-pick">' + users.map(function(u){
          return '<button class="user-btn" data-act="pick-user" data-id="' + u.id + '"><b>' + App.esc(u.name) + '</b><span>' + App.roleLabel(u.role) + '</span></button>';
        }).join('') + '</div>' +
        '<div class="pin-dots" id="pin-dots">' + [0,1,2,3].map(function(){ return '<span class="pin-dot"></span>'; }).join('') + '</div>' +
        '<div class="keypad">' +
          ['1','2','3','4','5','6','7','8','9','C','0','✓'].map(function(k){
            return '<button data-act="pin-key" data-k="' + k + '">' + k + '</button>';
          }).join('') +
        '</div>' +
        '<div class="login-hint">أرقام الدخول للتجربة: المالك 1111 — المدير 2222 — الكاشير 3333</div>' +
      '</div>' +
    '</div></div>';
  };
  App.pinBuf = '';
  App.pickedUser = null;
  App.pinKey = function(k){
    if (!App.pickedUser) { App.toast('اختار المستخدم الأول', 'bad'); return; }
    if (k === 'C') { App.pinBuf = ''; }
    else if (k === '✓') { App.tryLogin(); return; }
    else if (App.pinBuf.length < 4) { App.pinBuf += k; }
    App.paintPin();
  };
  App.paintPin = function(){
    var dots = document.querySelectorAll('#pin-dots .pin-dot');
    for (var i=0;i<dots.length;i++) dots[i].className = 'pin-dot' + (i < App.pinBuf.length ? ' on' : '');
  };
  App.pickUser = function(id){
    App.pickedUser = App.user(id);
    App.pinBuf = '';
    document.querySelectorAll('.user-btn').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-id')===id); });
    App.paintPin();
  };
  App.tryLogin = function(){
    var u = App.pickedUser;
    if (!u) { App.toast('اختار المستخدم', 'bad'); return; }
    if (u.pin !== App.pinBuf) { App.toast('الرقم السري غلط', 'bad'); App.pinBuf=''; App.paintPin(); return; }
    App.login(u);
  };
  App.login = function(u){
    App.me = u;
    App.audit('دخول: ' + u.name);
    App.parseHash();
    if (App.route.name === 'login') App.route = { name:'home', param:null };
    if (!App.can(App.route.name)) App.route = { name:'home', param:null };
    App.render();
    App.toast('أهلاً ' + u.name, 'ok');
  };
  App.logout = function(){
    App.me = null; App.pinBuf=''; App.pickedUser=null;
    App.render();
  };

  /* ===== تفاعل عام ===== */
  document.addEventListener('click', function(e){
    var t = e.target.closest('[data-act]');
    if (!t) return;
    var act = t.getAttribute('data-act');
    var id = t.getAttribute('data-id');
    var fn = ACTIONS[act];
    if (!fn) return;
    e.preventDefault();
    fn(t, id, e);
  });
  document.addEventListener('keydown', function(e){
    if (document.querySelector('.modal-bg')) {
      if (e.key === 'Escape') { App.closeModal(); }
      return;
    }
    var map = { F1:'search', F2:'discount', F3:'pay', F4:'save-print', F5:'refresh', F6:'void', F7:'drawer', F8:'back', F9:'new' };
    if (map[e.key] && App.shortcut) { e.preventDefault(); App.shortcut(map[e.key]); }
  });

  var ACTIONS = {
    'nav': function(el){ App.go(el.getAttribute('data-route')); document.body.classList.remove('nav-open'); },
    'nav-toggle': function(){ document.body.classList.toggle('nav-open'); },
    'logout': function(){ App.logout(); },
    'modal-close': function(){ App.closeModal(); },
    'confirm-yes': function(){ App.closeModal(); if (App._confirmResolve) { App._confirmResolve(true); App._confirmResolve=null; } },
    'mgr-ok': function(){ App.submitManagerPin(App._mgrResolve); },
    'pick-user': function(el, id){ App.pickUser(id); },
    'pin-key': function(el){ App.pinKey(el.getAttribute('data-k')); }
  };
  App.actions = ACTIONS;
  App.addActions = function(obj){ Object.keys(obj).forEach(function(k){ ACTIONS[k] = obj[k]; }); };

  App.kpi = function(label, value, sub){
    return '<div class="kpi"><div class="lbl">' + App.esc(label) + '</div><div class="val">' + value + '</div>' +
      (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>';
  };
})();
