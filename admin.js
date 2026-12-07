/* نظامي مطاعم — المنيو والإعدادات */
(function(){
  var App = window.App;

  /* ================= المنيو ================= */
  App.menuView = function(){
    var cats = App.state.categories;
    var rows = App.state.items.map(function(i){
      var cat = (cats.filter(function(c){ return c.id===i.cat; })[0]||{}).name || '—';
      var mods = (i.groups||[]).map(function(g){
        var mg = (App.state.modGroups||[]).filter(function(x){ return x.id===g; })[0];
        return mg ? mg.name : '';
      }).filter(Boolean).join('، ');
      return '<tr><td class="num">' + App.esc(i.code) + '</td><td>' + App.esc(i.name) + '</td><td>' + App.esc(cat) + '</td>' +
        '<td class="num">' + App.money(i.price) + '</td><td class="num">' + App.money(i.cost) + '</td>' +
        '<td class="num">' + (i.price ? Math.round((i.price - i.cost) / i.price * 100) : 0) + '%</td>' +
        '<td>' + App.esc(i.station) + '</td><td class="small">' + App.esc(mods || '—') + '</td>' +
        '<td>' + (i.active ? '<span class="badge done">متاح</span>' : '<span class="badge void">موقوف</span>') + '</td>' +
        '<td><button class="btn sm" data-act="item-edit" data-id="' + i.id + '">تعديل</button> ' +
        '<button class="btn sm" data-act="item-toggle" data-id="' + i.id + '">' + (i.active?'إيقاف':'تشغيل') + '</button></td></tr>';
    }).join('');

    var catCards = cats.map(function(c){
      var n = App.state.items.filter(function(i){ return i.cat===c.id; }).length;
      return '<div class="row" style="justify-content:space-between;border-bottom:1px solid #eee7da;padding:8px 0">' +
        '<span><b>' + App.esc(c.name) + '</b> <span class="tiny muted">(' + n + ' صنف)</span></span>' +
        '<span class="row"><button class="btn sm" data-act="cat-edit" data-id="' + c.id + '">تعديل</button>' +
        '<button class="btn sm bad" data-act="cat-del" data-id="' + c.id + '">حذف</button></span></div>';
    }).join('');

    var mgCards = (App.state.modGroups||[]).map(function(g){
      return '<div style="border-bottom:1px solid #eee7da;padding:8px 0">' +
        '<div class="row" style="justify-content:space-between"><b>' + App.esc(g.name) + '</b>' +
        '<span class="tiny muted">' + (g.required?'مطلوب':'اختياري') + ' · ' + (g.multi?'أكتر من اختيار':'اختيار واحد') + '</span></div>' +
        '<div class="tiny muted">' + g.options.map(function(o){ return App.esc(o.name) + (o.price? ' (+' + App.money(o.price) + ')':''); }).join(' · ') + '</div>' +
        '</div>';
    }).join('');

    return '<div class="card"><div class="card-b row">' +
        '<button class="btn primary" data-act="item-new">+ صنف جديد</button>' +
        '<button class="btn" data-act="cat-new">+ قسم جديد</button>' +
        '<span class="spacer"></span><span class="chip">' + App.state.items.length + ' صنف</span>' +
        '<span class="chip">' + cats.length + ' قسم</span></div></div>' +
      '<div class="card"><div class="card-h"><h3>الأصناف والأسعار</h3></div><div class="card-b" style="overflow:auto">' +
        '<table class="tbl"><thead><tr><th>الكود</th><th>الصنف</th><th>القسم</th><th>السعر</th><th>التكلفة</th><th>الهامش</th><th>المحطة</th><th>إضافات</th><th>الحالة</th><th></th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div></div>' +
      '<div class="grid g2">' +
        '<div class="card"><div class="card-h"><h3>الأقسام</h3></div><div class="card-b">' + catCards + '</div></div>' +
        '<div class="card"><div class="card-h"><h3>مجموعات الإضافات</h3></div><div class="card-b">' + mgCards + '</div></div>' +
      '</div>';
  };

  App.addActions({
    'item-new': function(){ App.itemModal(null); },
    'item-edit': function(el, id){ App.itemModal(App.item(id)); },
    'item-toggle': function(el, id){
      var i = App.item(id); if (!i) return;
      i.active = !i.active; App.save(); App.render();
    },
    'cat-new': function(){ App.catModal(null); },
    'cat-edit': function(el, id){
      App.catModal((App.state.categories.filter(function(c){ return c.id===id; })[0]));
    },
    'cat-del': function(el, id){
      var n = App.state.items.filter(function(i){ return i.cat===id; }).length;
      if (n) { App.toast('فيه ' + n + ' صنف على القسم ده', 'bad'); return; }
      App.state.categories = App.state.categories.filter(function(c){ return c.id!==id; });
      App.save(); App.render();
    }
  });

  App.itemModal = function(item){
    var cats = App.state.categories.map(function(c){
      return '<option value="' + c.id + '" ' + (item && item.cat===c.id?'selected':'') + '>' + App.esc(c.name) + '</option>';
    }).join('');
    var stations = App.state.stations.map(function(s){
      return '<option ' + (item && item.station===s?'selected':'') + '>' + s + '</option>';
    }).join('');
    var modChecks = (App.state.modGroups||[]).map(function(g){
      var on = item && (item.groups||[]).indexOf(g.id)>=0;
      return '<label class="row" style="gap:6px;font-size:13px"><input type="checkbox" style="width:auto" id="im-mg-' + g.id + '" ' + (on?'checked':'') + '> ' + App.esc(g.name) + '</label>';
    }).join('');
    App.modal({ title: item ? 'تعديل صنف — ' + item.name : 'صنف جديد', wide:true,
      body:'<div class="grid g2">' +
        '<label class="f">الكود<input id="im-code" value="' + App.esc(item?item.code:'') + '"></label>' +
        '<label class="f">اسم الصنف<input id="im-name" value="' + App.esc(item?item.name:'') + '"></label>' +
        '<label class="f">القسم<select id="im-cat">' + cats + '</select></label>' +
        '<label class="f">المحطة<select id="im-station">' + stations + '</select></label>' +
        '<label class="f">سعر البيع (جنيه)<input id="im-price" type="number" min="0" step="1" value="' + (item?App.egp(item.price):'') + '"></label>' +
        '<label class="f">التكلفة (جنيه)<input id="im-cost" type="number" min="0" step="1" value="' + (item?App.egp(item.cost):'') + '"></label>' +
      '</div>' +
      '<div><div class="small" style="font-weight:700;margin-bottom:6px">مجموعات الإضافات</div>' + modChecks + '</div>',
      footer:'<button class="btn primary" data-act="item-save" data-id="' + (item?item.id:'') + '">حفظ</button><button class="btn" data-act="modal-close">إلغاء</button>' });
  };

  App.addActions({
    'item-save': function(el, id){
      var name = (document.getElementById('im-name')||{}).value || '';
      if (!name.trim()) { App.toast('اكتب اسم الصنف', 'bad'); return; }
      var groups = (App.state.modGroups||[]).filter(function(g){
        var cb = document.getElementById('im-mg-' + g.id);
        return cb && cb.checked;
      }).map(function(g){ return g.id; });
      var data = {
        code: (document.getElementById('im-code')||{}).value || '',
        name: name.trim(),
        cat: (document.getElementById('im-cat')||{}).value,
        station: (document.getElementById('im-station')||{}).value,
        price: App.p(Number((document.getElementById('im-price')||{}).value||0)),
        cost: App.p(Number((document.getElementById('im-cost')||{}).value||0)),
        groups: groups
      };
      if (id) {
        var it = App.item(id);
        Object.assign(it, data);
      } else {
        data.id = App.uid('i'); data.active = true;
        App.state.items.push(data);
      }
      App.audit((id?'تعديل':'إضافة') + ' صنف: ' + data.name);
      App.save(); App.closeModal(); App.render(); App.toast('اتحفظ', 'ok');
    },
    'cat-save': function(el, id){
      var name = (document.getElementById('cm-name')||{}).value || '';
      if (!name.trim()) { App.toast('اكتب اسم القسم', 'bad'); return; }
      if (id) {
        var c = App.state.categories.filter(function(x){ return x.id===id; })[0];
        c.name = name.trim();
      } else {
        App.state.categories.push({ id: App.uid('c'), name: name.trim(), sort: App.state.categories.length+1 });
      }
      App.save(); App.closeModal(); App.render();
    }
  });
  App.catModal = function(cat){
    App.modal({ title: cat ? 'تعديل قسم' : 'قسم جديد',
      body:'<label class="f">اسم القسم<input id="cm-name" value="' + App.esc(cat?cat.name:'') + '"></label>',
      footer:'<button class="btn primary" data-act="cat-save" data-id="' + (cat?cat.id:'') + '">حفظ</button><button class="btn" data-act="modal-close">إلغاء</button>' });
  };

  /* ================= الإعدادات ================= */
  App.settingsView = function(){
    var r = App.state.restaurant;
    var users = App.state.users.map(function(u){
      return '<tr><td>' + App.esc(u.name) + '</td><td>' + App.roleLabel(u.role) + '</td><td class="num">' + (u.pin?'••••':'—') + '</td>' +
        '<td>' + (u.active?'<span class="badge done">شغال</span>':'<span class="badge void">موقوف</span>') + '</td>' +
        '<td><button class="btn sm" data-act="user-edit" data-id="' + u.id + '">تعديل</button></td></tr>';
    }).join('');
    var tables = App.state.tables.map(function(t){
      return '<tr><td>' + App.esc(t.name) + '</td><td>' + App.esc(t.zone) + '</td><td class="num">' + t.seats + '</td>' +
        '<td>' + (t.active?'متاحة':'موقوفة') + '</td>' +
        '<td><button class="btn sm bad" data-act="table-del" data-id="' + t.id + '">حذف</button></td></tr>';
    }).join('');

    return '<div class="grid g2">' +
      '<div class="card"><div class="card-h"><h3>بيانات المطعم</h3></div><div class="card-b">' +
        '<div class="grid g2">' +
          '<label class="f">اسم المطعم<input id="st-name" value="' + App.esc(r.name) + '"></label>' +
          '<label class="f">الفرع<input id="st-branch" value="' + App.esc(r.branch) + '"></label>' +
          '<label class="f">التليفون<input id="st-phone" value="' + App.esc(r.phone) + '"></label>' +
          '<label class="f">العنوان<input id="st-addr" value="' + App.esc(r.address) + '"></label>' +
          '<label class="f">نسبة الخدمة %<input id="st-svc" type="number" min="0" max="30" value="' + r.servicePct + '"></label>' +
          '<label class="f">نسبة الضريبة %<input id="st-tax" type="number" min="0" max="30" value="' + r.taxPct + '"></label>' +
        '</div>' +
        '<div class="row" style="margin-top:12px"><button class="btn primary" data-act="settings-save">حفظ البيانات</button></div>' +
      '</div></div>' +
      '<div class="card"><div class="card-h"><h3>إعدادات التشغيل</h3></div><div class="card-b">' +
        '<label class="f">دقائق تأخير أوردر المطبخ<input id="st-late" type="number" min="1" max="60" value="' + App.state.settings.lateMinutes + '"></label>' +
        '<label class="f">أقصى خصم للكاشير %<input id="st-disc" type="number" min="0" max="50" value="' + App.state.settings.discountLimitPct + '"></label>' +
        '<label class="row" style="gap:8px;margin-top:10px"><input type="checkbox" id="st-blind" style="width:auto" ' + (App.state.settings.blindClose?'checked':'') + '> تقفيل الوردية بعدّ أعمى (المفروض يختفي لحد ما تكتب الموجود)</label>' +
        '<label class="row" style="gap:8px"><input type="checkbox" id="st-mgrvoid" style="width:auto" ' + (App.state.settings.managerVoid?'checked':'') + '> إلغاء صنف راح المطبخ يحتاج مدير</label>' +
        '<div class="row" style="margin-top:12px"><button class="btn primary" data-act="settings-ops-save">حفظ الإعدادات</button></div>' +
      '</div></div>' +
      '</div>' +
      '<div class="card"><div class="card-h"><h3>المستخدمين والصلاحيات</h3><span class="spacer"></span>' +
        '<button class="btn sm" data-act="user-new">+ مستخدم</button></div><div class="card-b">' +
        '<table class="tbl"><thead><tr><th>الاسم</th><th>الدور</th><th>الرقم السري</th><th>الحالة</th><th></th></tr></thead><tbody>' + users + '</tbody></table>' +
        '<div class="tiny muted" style="margin-top:8px">الكاشير بيشوف الصالة والأوردر والدليفري والمطبخ والوردية. المدير كل حاجة ما عدا الإعدادات. المالك كل حاجة.</div>' +
      '</div></div>' +
      '<div class="grid g2">' +
      '<div class="card"><div class="card-h"><h3>الطاولات</h3><span class="spacer"></span><button class="btn sm" data-act="table-new">+ طاولة</button></div>' +
        '<div class="card-b"><table class="tbl"><thead><tr><th>الطاولة</th><th>المنطقة</th><th>أفراد</th><th>الحالة</th><th></th></tr></thead><tbody>' + tables + '</tbody></table></div></div>' +
      '<div class="card"><div class="card-h"><h3>النسخ والبيانات</h3></div><div class="card-b">' +
        '<p class="small muted" style="margin-top:0">البيانات محفوظة على الجهاز ده نفسه (زي ما هي في الفرع). مفيش سيرفر ومفيش نت مطلوب.</p>' +
        '<div class="row"><button class="btn" data-act="export-data">تنزيل نسخة من البيانات</button>' +
        '<button class="btn bad" data-act="reset-demo">رجّع البيانات التجريبية</button></div>' +
        '<div class="tiny muted" style="margin-top:8px">عدد الأوردرات: ' + App.state.orders.length + ' — عدد الفواتير المحصلة: ' + App.closedOrders().length + '</div>' +
      '</div></div>' +
      '</div>';
  };

  App.addActions({
    'settings-save': function(){
      var r = App.state.restaurant;
      r.name = (document.getElementById('st-name')||{}).value || r.name;
      r.branch = (document.getElementById('st-branch')||{}).value || '';
      r.phone = (document.getElementById('st-phone')||{}).value || '';
      r.address = (document.getElementById('st-addr')||{}).value || '';
      r.servicePct = Number((document.getElementById('st-svc')||{}).value||0);
      r.taxPct = Number((document.getElementById('st-tax')||{}).value||0);
      App.calcAll(); App.save(); App.render(); App.toast('اتحفظ', 'ok');
    },
    'settings-ops-save': function(){
      var s = App.state.settings;
      s.lateMinutes = Number((document.getElementById('st-late')||{}).value||12);
      s.discountLimitPct = Number((document.getElementById('st-disc')||{}).value||10);
      s.blindClose = !!(document.getElementById('st-blind')||{}).checked;
      s.managerVoid = !!(document.getElementById('st-mgrvoid')||{}).checked;
      App.save(); App.render(); App.toast('اتحفظ', 'ok');
    },
    'user-new': function(){ App.userModal(null); },
    'user-edit': function(el, id){
      App.userModal((App.state.users.filter(function(u){ return u.id===id; })[0]));
    },
    'user-save': function(el, id){
      var name = (document.getElementById('um-name')||{}).value || '';
      var role = (document.getElementById('um-role')||{}).value;
      var pin = (document.getElementById('um-pin')||{}).value || '';
      if (!name.trim() || !pin.trim()) { App.toast('اكتب الاسم والرقم السري', 'bad'); return; }
      if (id) {
        var u = App.user(id); u.name = name.trim(); u.role = role; u.pin = pin.trim();
      } else {
        App.state.users.push({ id: App.uid('u'), name:name.trim(), role:role, pin:pin.trim(), active:true });
      }
      App.save(); App.closeModal(); App.render(); App.toast('اتحفظ', 'ok');
    },
    'table-new': function(){
      App.modal({ title:'طاولة جديدة',
        body:'<label class="f">الاسم<input id="tm-name" placeholder="طاولة 14"></label>' +
             '<label class="f">المنطقة<input id="tm-zone" value="' + App.esc(App.state.zones[0]||'الصالة') + '"></label>' +
             '<label class="f">عدد الأفراد<input id="tm-seats" type="number" min="1" value="4"></label>',
        footer:'<button class="btn primary" data-act="table-save">حفظ</button><button class="btn" data-act="modal-close">إلغاء</button>' });
    },
    'table-save': function(){
      var name = (document.getElementById('tm-name')||{}).value || '';
      if (!name.trim()) { App.toast('اكتب اسم الطاولة', 'bad'); return; }
      var zone = (document.getElementById('tm-zone')||{}).value || 'الصالة';
      if (App.state.zones.indexOf(zone) < 0) App.state.zones.push(zone);
      App.state.tables.push({ id: App.uid('tb'), name:name.trim(), zone:zone, seats: Number((document.getElementById('tm-seats')||{}).value||4), active:true });
      App.save(); App.closeModal(); App.render();
    },
    'table-del': function(el, id){
      if (App.tableOrder(id)) { App.toast('الطاولة عليها أوردر مفتوح', 'bad'); return; }
      App.state.tables = App.state.tables.filter(function(t){ return t.id!==id; });
      App.save(); App.render();
    },
    'export-data': function(){
      var blob = new Blob([JSON.stringify(App.state, null, 2)], { type:'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'nizami-resto-backup-' + App.dayKey(Date.now()) + '.json';
      a.click();
      setTimeout(function(){ URL.revokeObjectURL(a.href); }, 2000);
    },
    'reset-demo': function(){
      App.confirm('رجوع البيانات التجريبية', 'كل الأوردرات والفواتير اللي عملتها هتتمسح وترجع بيانات العرض. متأكد؟', 'امسح ورجّع', true)
        .then(function(ok){ if (ok) { App.resetDemo(); App.me = null; App.render(); } });
    }
  });

  App.userModal = function(u){
    App.modal({ title: u ? 'تعديل مستخدم' : 'مستخدم جديد',
      body:'<label class="f">الاسم<input id="um-name" value="' + App.esc(u?u.name:'') + '"></label>' +
           '<label class="f">الدور<select id="um-role">' +
             ['owner','manager','cashier'].map(function(r){
               return '<option value="' + r + '" ' + (u && u.role===r?'selected':'') + '>' + App.roleLabel(r) + '</option>';
             }).join('') + '</select></label>' +
           '<label class="f">الرقم السري (4 أرقام)<input id="um-pin" inputmode="numeric" maxlength="4" value="' + App.esc(u?u.pin:'') + '"></label>',
      footer:'<button class="btn primary" data-act="user-save" data-id="' + (u?u.id:'') + '">حفظ</button><button class="btn" data-act="modal-close">إلغاء</button>' });
  };
})();
