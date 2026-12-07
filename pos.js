/* نظامي مطاعم — الرئيسية، الصالة، الأوردر، المطبخ، الدليفري */
(function(){
  var App = window.App;

  /* ================= الرئيسية ================= */
  App.homeView = function(){
    var today = App.dayKey(Date.now());
    var dayOrders = App.ordersOnDay(today);
    var open = App.openOrders();
    var sales = dayOrders.reduce(function(a,o){ return a + (o.total||0); }, 0);
    var avg = dayOrders.length ? Math.round(sales / dayOrders.length) : 0;
    var busyTables = App.state.tables.filter(function(t){ return !!App.tableOrder(t.id); }).length;
    var shift = App.currentShift();
    var st = shift ? App.shiftTotals(shift) : null;
    var kitchen = App.kitchenLines();

    var kpis = '<div class="grid g4">' +
      App.kpi('مبيعات النهاردة', App.money(sales) + ' <span class="small muted">ج.م</span>', dayOrders.length + ' فاتورة محصلة') +
      App.kpi('متوسط الفاتورة', App.money(avg) + ' <span class="small muted">ج.م</span>', 'من الفواتير المحصلة') +
      App.kpi('طاولات مشغولة', busyTables + ' من ' + App.state.tables.length, open.filter(function(o){return o.type==='dine';}).length + ' أوردر مفتوح') +
      App.kpi('أوردرات في المطبخ', String(kitchen.length), kitchen.filter(function(l){ return App.sinceMin(l.sentAt) > App.state.settings.lateMinutes; }).length + ' متأخر') +
    '</div>';

    var shiftCard;
    if (!shift) {
      shiftCard = '<div class="card"><div class="card-b row"><b>مفيش وردية مفتوحة.</b>' +
        '<span class="muted small">لازم تفتح وردية وتحدد العهدة قبل أي تحصيل.</span>' +
        '<span class="spacer"></span><button class="btn primary" data-act="open-shift">افتح وردية</button></div></div>';
    } else {
      shiftCard = '<div class="card"><div class="card-h"><h3>الوردية الحالية</h3><span class="chip ok">مفتوحة من ' + App.timeStr(shift.openedAt) + '</span>' +
        '<span class="spacer"></span><button class="btn sm" data-act="nav" data-route="shift">تفاصيل الوردية</button></div>' +
        '<div class="card-b grid g4">' +
          App.kpi('عهدة البداية', App.money(shift.openingFloat)) +
          App.kpi('مبيعات كاش', App.money(st.cash)) +
          App.kpi('مصروفات', App.money(st.expenses)) +
          App.kpi('المفروض في الدرج', App.money(st.expected)) +
        '</div></div>';
    }

    var openRows = open.slice().sort(function(a,b){ return b.openedAt - a.openedAt; }).slice(0,6);
    var openTable = '<div class="card"><div class="card-h"><h3>أوردرات مفتوحة</h3><span class="spacer"></span>' +
      '<button class="btn sm" data-act="nav" data-route="tables">الصالة</button></div><div class="card-b">' +
      (openRows.length ? '<table class="tbl"><thead><tr><th>أوردر</th><th>النوع</th><th>الطاولة/العميل</th><th>الوقت</th><th>الإجمالي</th><th></th></tr></thead><tbody>' +
        openRows.map(function(o){
          var t = o.tableId ? (App.state.tables.filter(function(x){return x.id===o.tableId;})[0]||{}).name : (o.guestName || '—');
          return '<tr><td class="num">#' + o.number + '</td><td>' + App.typeLabel(o.type) + '</td><td>' + App.esc(t) + '</td>' +
            '<td class="num">' + App.timeStr(o.openedAt) + ' · ' + App.sinceMin(o.openedAt) + ' د</td>' +
            '<td class="num">' + App.money(o.total) + '</td>' +
            '<td><button class="btn sm" data-act="open-order" data-id="' + o.id + '">فتح</button></td></tr>';
        }).join('') + '</tbody></table>' : '<div class="empty">مفيش أوردرات مفتوحة دلوقتي</div>') +
      '</div></div>';

    var recent = dayOrders.slice().sort(function(a,b){ return b.closedAt - a.closedAt; }).slice(0,5);
    var recentTable = '<div class="card"><div class="card-h"><h3>آخر 5 فواتير</h3><span class="spacer"></span><span class="tiny muted">النهاردة</span></div><div class="card-b">' +
      (recent.length ? '<table class="tbl"><thead><tr><th>فاتورة</th><th>الوقت</th><th>النوع</th><th>الدفع</th><th>الإجمالي</th></tr></thead><tbody>' +
        recent.map(function(o){
          return '<tr><td class="num">فاتورة ' + o.invoiceNo + '</td><td class="num">' + App.timeStr(o.closedAt) + '</td><td>' + App.typeLabel(o.type) + '</td>' +
            '<td>' + App.payLabel(o.paid && o.paid.method) + '</td><td class="num">' + App.money(o.total) + '</td></tr>';
        }).join('') + '</tbody></table>' : '<div class="empty">مفيش فواتير محصلة النهاردة</div>') +
      '</div></div>';

    return kpis + shiftCard +
      '<div class="grid g2">' + openTable + recentTable + '</div>' +
      '<div class="card"><div class="card-h"><h3>اختصارات</h3><span class="spacer"></span><span class="tiny muted">F1 بحث · F2 خصم · F3 دفع · F4 حفظ وطباعة · F7 الدرج · F8 رجوع · F9 أوردر جديد</span></div>' +
      '<div class="card-b row">' +
        '<button class="btn primary lg" data-act="new-order">+ أوردر جديد</button>' +
        '<button class="btn lg" data-act="nav" data-route="tables">الصالة والطاولات</button>' +
        '<button class="btn lg" data-act="nav" data-route="kitchen">المطبخ</button>' +
        '<button class="btn lg" data-act="nav" data-route="delivery">دليفري / تيك أواي</button>' +
      '</div></div>';
  };

  App.typeLabel = function(t){ return t==='dine' ? 'صالة' : t==='delivery' ? 'دليفري' : 'تيك أواي'; };
  App.payLabel = function(m){ return m==='cash' ? 'كاش' : m==='card' ? 'فيزا' : m==='wallet' ? 'محفظة' : '—'; };

  /* ================= الصالة ================= */
  App.tablesView = function(){
    var zones = App.state.zones;
    var html = '<div class="card"><div class="card-b row">' +
      '<span class="chip brand">' + App.openOrders().filter(function(o){return o.type==='dine';}).length + ' أوردر على الطاولات</span>' +
      '<span class="chip">فاضية: ' + App.state.tables.filter(function(t){ return !App.tableOrder(t.id); }).length + '</span>' +
      '<span class="spacer"></span>' +
      '<button class="btn primary" data-act="new-order">+ أوردر جديد</button>' +
      '</div></div>';

    zones.forEach(function(z){
      var tables = App.state.tables.filter(function(t){ return t.zone === z && t.active; });
      if (!tables.length) return;
      html += '<div class="zone-title">' + App.esc(z) + '</div><div class="floor">' + tables.map(function(t){
        var o = App.tableOrder(t.id);
        var cls = 'free', badge = '<span class="badge free">فاضية</span>', amt = '—', tm = '';
        if (o) {
          if (o.status === 'bill') { cls='pay'; badge='<span class="badge pay">في انتظار الدفع</span>'; }
          else { cls='busy'; badge='<span class="badge busy">مشغولة</span>'; }
          amt = App.money(o.total);
          tm = 'أوردر ' + o.number + ' · ' + App.sinceMin(o.openedAt) + ' دقيقة';
        }
        return '<div class="tbl-card ' + cls + '" data-act="table-click" data-id="' + t.id + '">' +
          '<div class="nm"><span>' + App.esc(t.name) + '</span>' + badge + '</div>' +
          '<div class="seats">' + t.seats + ' أفراد</div>' +
          '<div class="amt">' + amt + '</div>' +
          '<div class="tm">' + tm + '</div>' +
        '</div>';
      }).join('') + '</div>';
    });

    html += '<div class="card"><div class="card-h"><h3>إجراءات سريعة</h3></div><div class="card-b row">' +
      '<button class="btn" data-act="new-order" data-type="takeaway">تيك أواي جديد</button>' +
      '<button class="btn" data-act="new-order" data-type="delivery">دليفري جديد</button>' +
      '<button class="btn" data-act="nav" data-route="delivery">قائمة الدليفري</button>' +
      '</div></div>';
    return html;
  };

  App.tableClick = function(tableId){
    var o = App.tableOrder(tableId);
    if (o) { App.go('order', o.id); return; }
    var t = App.state.tables.filter(function(x){ return x.id===tableId; })[0];
    App.confirm('فتح طاولة', 'نفتح أوردر جديد على ' + t.name + '؟', 'افتح الطاولة')
      .then(function(ok){ if (ok) App.createOrder({ type:'dine', tableId: tableId }); });
  };

  App.createOrder = function(opts){
    if (!App.currentShift()) { App.toast('افتح وردية الأول', 'bad'); App.go('shift'); return null; }
    var st = App.state;
    st.counters.order += 1;
    var o = {
      id: App.uid('o'), number: st.counters.order, type: opts.type||'dine', tableId: opts.tableId||null,
      items: [], status:'open', openedAt: Date.now(), openedBy: App.me.id, cashierId: App.me.id,
      guestName: opts.guestName||'', phone: opts.phone||'', address: opts.address||'',
      driver:'', aggregator: opts.aggregator||'', commissionPct: opts.commissionPct||0,
      discount:0, payments:[], paid:null, closedAt:null, note:''
    };
    App.calc(o);
    st.orders.push(o);
    App.audit('فتح أوردر #' + o.number + ' (' + App.typeLabel(o.type) + ')');
    App.save();
    App.go('order', o.id);
    return o;
  };

  /* ================= الأوردر ================= */
  App.orderId = null;
  App.orderCat = null;
  App.orderSearch = '';

  App.orderView = function(id){
    if (id === 'first') {
      var f = App.openOrders().filter(function(x){ return x.type==='dine'; })[0] || App.openOrders()[0];
      id = f ? f.id : null;
    }
    var o = (App.state.orders||[]).filter(function(x){ return x.id===id; })[0];
    if (!o) return '<div class="card"><div class="card-b">الأوردر مش موجود. <button class="btn sm" data-act="nav" data-route="tables">رجوع للصالة</button></div></div>';
    App.orderId = o.id;
    App.calc(o);
    if (!App.orderCat) App.orderCat = App.state.categories[0].id;

    var table = o.tableId ? (App.state.tables.filter(function(t){ return t.id===o.tableId; })[0]||{}).name : null;
    var head = '<div class="card"><div class="card-b row">' +
      '<span class="chip brand">أوردر ' + o.number + '</span>' +
      '<span class="chip">' + App.typeLabel(o.type) + (table ? ' — ' + App.esc(table) : '') + '</span>' +
      '<span class="chip">' + App.timeStr(o.openedAt) + ' · ' + App.sinceMin(o.openedAt) + ' دقيقة</span>' +
      (o.guestName ? '<span class="chip">' + App.esc(o.guestName) + '</span>' : '') +
      '<span class="spacer"></span>' +
      '<button class="btn sm" data-act="order-info">بيانات الأوردر</button>' +
      '<button class="btn sm" data-act="nav" data-route="tables">رجوع</button>' +
      '</div></div>';

    var cats = '<div class="cats">' + App.state.categories.map(function(c){
      return '<button class="cat ' + (App.orderCat===c.id?'on':'') + '" data-act="order-cat" data-id="' + c.id + '">' + App.esc(c.name) + '</button>';
    }).join('') + '</div>';

    var q = (App.orderSearch||'').trim();
    var items = App.state.items.filter(function(i){ return i.active && (q ? (i.name.indexOf(q)>=0 || i.code.indexOf(q)>=0) : i.cat===App.orderCat); });
    var itemsGrid = '<div class="items-grid">' + items.map(function(i){
      return '<button class="item-btn" data-act="add-item" data-id="' + i.id + '">' +
        '<b>' + App.esc(i.name) + '</b><span class="st">' + App.esc(i.code) + ' · ' + App.esc(i.station) + '</span>' +
        '<span class="pr">' + App.money(i.price) + ' ج.م</span></button>';
    }).join('') + (items.length ? '' : '<div class="empty">مفيش أصناف بالاسم ده</div>') + '</div>';

    var search = '<input type="search" placeholder="ابحث بالاسم أو الكود (F1)" id="order-search" value="' + App.esc(App.orderSearch) + '">';

    var lines = App.activeLines(o);
    var cartLines = lines.length ? lines.map(function(l){
      var mods = (l.mods||[]).map(function(m){ return m.name + (m.price? ' (+' + App.money(m.price) + ')':''); }).join(' · ');
      return '<div class="line">' +
        '<div class="t"><span>' + App.esc(l.name) + '</span><span class="num">' + App.money((l.price + (l.modPrice||0)) * l.qty) + '</span></div>' +
        (mods ? '<div class="m">' + App.esc(mods) + '</div>' : '') +
        (l.note ? '<div class="m">ملاحظة: ' + App.esc(l.note) + '</div>' : '') +
        '<div class="m">' + (l.sentAt ? '<span class="badge done">راح المطبخ</span>' : '<span class="badge free">لسه ما اتبعتش</span>') + ' · ' + App.esc(l.station) + '</div>' +
        '<div class="c">' +
          '<span class="qty"><button data-act="qty-dec" data-id="' + l.id + '">−</button><span>' + l.qty + '</span><button data-act="qty-inc" data-id="' + l.id + '">+</button></span>' +
          '<button class="btn sm" data-act="line-note" data-id="' + l.id + '">ملاحظة</button>' +
          '<button class="btn sm" data-act="line-mods" data-id="' + l.id + '">إضافات</button>' +
          '<button class="btn sm bad" data-act="line-void" data-id="' + l.id + '">إلغاء</button>' +
        '</div></div>';
    }).join('') : '<div class="empty">اضغط على الأصناف على الشمال عشان تنزل في الأوردر</div>';

    var unsent = lines.filter(function(l){ return !l.sentAt; }).length;
    var paidTotal = (o.payments||[]).reduce(function(a,p){ return a + p.amount; }, 0);
    var due = Math.max(0, o.total - paidTotal);

    var totals = '<div class="totals">' +
      '<div class="r"><span>إجمالي الأصناف</span><span class="num">' + App.money(o.itemsTotal + o.modsTotal) + '</span></div>' +
      (o.discount ? '<div class="r"><span>خصم</span><span class="num">− ' + App.money(o.discount) + '</span></div>' : '') +
      '<div class="r"><span>خدمة ' + o.servicePct + '%</span><span class="num">' + App.money(o.service) + '</span></div>' +
      (o.tax ? '<div class="r"><span>ضريبة ' + o.taxPct + '%</span><span class="num">' + App.money(o.tax) + '</span></div>' : '') +
      '<div class="r big"><span>الإجمالي</span><span class="num">' + App.money(o.total) + ' ج.م</span></div>' +
      (paidTotal ? '<div class="r"><span>مدفوع</span><span class="num">' + App.money(paidTotal) + '</span></div>' +
        '<div class="r"><span>الباقي</span><span class="num">' + App.money(due) + '</span></div>' : '') +
      (o.type==='delivery' && o.commissionPct ? '<div class="r"><span>عمولة ' + App.esc(o.aggregator||'التطبيق') + ' ' + o.commissionPct + '%</span><span class="num">− ' + App.money(o.commission) + '</span></div>' +
        '<div class="r"><span>صافي الأوردر</span><span class="num">' + App.money(o.total - o.commission) + '</span></div>' : '') +
      '</div>';

    var actions = '<div class="row">' +
      '<button class="btn primary" data-act="send-kitchen" ' + (unsent?'':'disabled') + '>إرسال للمطبخ (' + unsent + ')</button>' +
      '<button class="btn" data-act="print-bill">طباعة الحساب</button>' +
      '<button class="btn accent" data-act="pay">تحصيل (F3)</button>' +
      '</div>' +
      '<div class="row">' +
      '<button class="btn sm" data-act="discount">خصم</button>' +
      '<button class="btn sm" data-act="service-toggle">خدمة ' + (o.servicePct? 'شغالة':'مقفولة') + '</button>' +
      '<button class="btn sm" data-act="split">تقسيم</button>' +
      (o.type==='dine' ? '<button class="btn sm" data-act="transfer">تحويل طاولة</button><button class="btn sm" data-act="merge">دمج</button>' : '') +
      '<button class="btn sm bad" data-act="cancel-order">إلغاء الأوردر</button>' +
      '</div>';

    var cart = '<div class="cart card"><div class="card-h"><h3>الأوردر</h3><span class="spacer"></span>' +
      '<span class="tiny muted">' + lines.reduce(function(a,l){return a+l.qty;},0) + ' صنف</span></div>' +
      '<div class="card-b"><div class="cart-lines">' + cartLines + '</div>' + totals + actions + '</div></div>';

    return head + '<div class="order-grid"><div class="menu-pane card"><div class="card-b" style="display:flex;flex-direction:column;gap:10px">' +
      search + cats + itemsGrid + '</div></div>' + cart + '</div>';
  };

  App.afterRenderOrderSearch = function(){
    var s = document.getElementById('order-search');
    if (!s) return;
    s.addEventListener('input', function(){
      App.orderSearch = s.value;
      var grid = document.querySelector('.items-grid');
      var q = s.value.trim();
      var items = App.state.items.filter(function(i){ return i.active && (q ? (i.name.indexOf(q)>=0 || i.code.indexOf(q)>=0) : i.cat===App.orderCat); });
      if (grid) grid.innerHTML = items.map(function(i){
        return '<button class="item-btn" data-act="add-item" data-id="' + i.id + '"><b>' + App.esc(i.name) + '</b>' +
          '<span class="st">' + App.esc(i.code) + ' · ' + App.esc(i.station) + '</span><span class="pr">' + App.money(i.price) + ' ج.م</span></button>';
      }).join('') || '<div class="empty">مفيش أصناف بالاسم ده</div>';
    });
  };

  App.curOrder = function(){
    return (App.state.orders||[]).filter(function(x){ return x.id===App.orderId; })[0] || null;
  };

  App.addItem = function(itemId){
    var o = App.curOrder(); if (!o) return;
    if (o.status === 'closed') { App.toast('الأوردر مقفول', 'bad'); return; }
    var item = App.item(itemId);
    var groups = (item.groups||[]).map(function(gid){
      return (App.state.modGroups||[]).filter(function(g){ return g.id===gid; })[0];
    }).filter(Boolean);
    if (groups.length) { App.modsModal(item, null); return; }
    App.pushLine(o, item, [], '');
  };

  App.pushLine = function(o, item, mods, note){
    var modPrice = 0;
    (mods||[]).forEach(function(m){ modPrice += m.price||0; });
    o.items.push({
      id: App.uid('l'), itemId:item.id, name:item.name, code:item.code, price:item.price,
      mods: mods||[], modPrice: modPrice, qty:1, note: note||'', station:item.station, sentAt:null, voided:false
    });
    App.calc(o); App.save(); App.render();
  };

  App.modsModal = function(item, lineId){
    var o = App.curOrder();
    var line = lineId ? (o.items||[]).filter(function(l){ return l.id===lineId; })[0] : null;
    var groups = (item.groups||[]).map(function(gid){
      return (App.state.modGroups||[]).filter(function(g){ return g.id===gid; })[0];
    }).filter(Boolean);
    var selected = line ? (line.mods||[]).slice() : [];
    var html = groups.map(function(g){
      return '<div><div class="small" style="font-weight:700;margin-bottom:6px">' + App.esc(g.name) +
        (g.required ? ' <span class="tiny" style="color:#b91c1c">(مطلوب)</span>' : '') + '</div><div class="row" data-group="' + g.id + '">' +
        g.options.map(function(op){
          var on = selected.some(function(m){ return m.name===op.name; });
          return '<button class="btn sm ' + (on?'primary':'') + '" data-act="mod-toggle" data-group="' + g.id + '" data-name="' + App.esc(op.name) + '" data-price="' + op.price + '">' +
            App.esc(op.name) + (op.price ? ' +' + App.money(op.price) : '') + '</button>';
        }).join('') + '</div></div>';
    }).join('');
    App.modal({
      title: item.name, body: html + '<label class="f">ملاحظة للشيف<input id="mod-note" value="' + App.esc(line? line.note : '') + '" placeholder="مثال: بدون شطة، تغليف"></label>',
      footer: '<button class="btn primary" data-act="mod-save">' + (line ? 'حفظ التعديل' : 'نزّل الأوردر') + '</button>' +
              '<button class="btn" data-act="modal-close">إلغاء</button>'
    });
    App._modCtx = { item:item, line:line, groups:groups, selected:selected };
  };

  App.actions['mod-toggle'] = function(el){
    var ctx = App._modCtx; if (!ctx) return;
    var gid = el.getAttribute('data-group'), name = el.getAttribute('data-name'), price = Number(el.getAttribute('data-price'));
    var g = ctx.groups.filter(function(x){ return x.id===gid; })[0];
    var exists = ctx.selected.filter(function(m){ return m.name===name && m.group===gid; })[0];
    if (exists) { ctx.selected = ctx.selected.filter(function(m){ return !(m.name===name && m.group===gid); }); }
    else {
      if (!g.multi) ctx.selected = ctx.selected.filter(function(m){ return m.group !== gid; });
      ctx.selected.push({ name:name, price:price, group:gid });
    }
    var bg = document.querySelector('.modal-bg'); var scroll = bg ? bg.scrollTop : 0;
    var note = (document.getElementById('mod-note')||{}).value || '';
    App.modsModal(ctx.item, ctx.line ? ctx.line.id : null);
    var n2 = document.getElementById('mod-note'); if (n2) n2.value = note;
  };

  App.actions['mod-save'] = function(){
    var ctx = App._modCtx; if (!ctx) return;
    var note = (document.getElementById('mod-note')||{}).value || '';
    var mods = ctx.selected.map(function(m){ return { name:m.name, price:m.price||0 }; });
    var missing = ctx.groups.filter(function(g){ return g.required && !ctx.selected.some(function(m){ return m.group===g.id; }); });
    if (missing.length) { App.toast('اختار ' + missing[0].name, 'bad'); return; }
    var o = App.curOrder();
    App.closeModal();
    if (ctx.line) {
      ctx.line.mods = mods;
      ctx.line.modPrice = mods.reduce(function(a,m){ return a + (m.price||0); }, 0);
      ctx.line.note = note;
      App.calc(o); App.save(); App.render(); App.toast('اتعدل', 'ok');
    } else {
      App.pushLine(o, ctx.item, mods, note);
    }
    App._modCtx = null;
  };

  /* ================= المطبخ ================= */
  App.kitchenLines = function(){
    var out = [];
    App.openOrders().forEach(function(o){
      (o.items||[]).forEach(function(l){
        if (l.sentAt && !l.voided && !l.doneAt) out.push(Object.assign({}, l, { order:o }));
      });
    });
    return out;
  };

  App.kitchenView = function(){
    var station = App.kitchenStation || 'الكل';
    var tickets = {};
    App.kitchenLines().forEach(function(l){
      if (station !== 'الكل' && l.station !== station) return;
      var k = l.order.id;
      if (!tickets[k]) tickets[k] = { order:l.order, lines:[] };
      tickets[k].lines.push(l);
    });
    var keys = Object.keys(tickets).sort(function(a,b){ return tickets[a].order.openedAt - tickets[b].order.openedAt; });
    var late = App.state.settings.lateMinutes;

    var filter = '<div class="card"><div class="card-b row">' +
      ['الكل'].concat(App.state.stations).map(function(s){
        return '<button class="cat ' + (station===s?'on':'') + '" data-act="kds-station" data-id="' + s + '">' + s + '</button>';
      }).join('') +
      '<span class="spacer"></span><span class="chip">' + App.kitchenLines().length + ' صنف في المطبخ</span>' +
      '<button class="btn sm" data-act="refresh">تحديث</button></div></div>';

    if (!keys.length) return filter + '<div class="card"><div class="empty">مفيش حاجة في المطبخ دلوقتي</div></div>';

    var cards = keys.map(function(k){
      var t = tickets[k], o = t.order;
      var mins = Math.min.apply(null, t.lines.map(function(l){ return App.sinceMin(l.sentAt); }));
      var isLate = mins > late;
      var table = o.tableId ? (App.state.tables.filter(function(x){return x.id===o.tableId;})[0]||{}).name : (o.guestName||'—');
      return '<div class="ticket ' + (isLate?'late':'') + '">' +
        '<div class="h"><span>أوردر ' + o.number + ' · ' + App.esc(table) + '</span><span class="t">' + mins + ' د' + (isLate?' ⚠':'') + '</span></div>' +
        '<ul>' + t.lines.map(function(l){
          var mods = (l.mods||[]).map(function(m){ return m.name; }).join('، ');
          return '<li class="' + (l.doneAt?'done':'') + '"><span><b>' + l.qty + '×</b> ' + App.esc(l.name) +
            (mods ? '<div class="tiny muted">' + App.esc(mods) + '</div>' : '') +
            (l.note ? '<div class="tiny" style="color:#b45309">' + App.esc(l.note) + '</div>' : '') + '</span>' +
            '<button class="btn sm ' + (l.doneAt?'':'ok') + '" data-act="kds-done" data-id="' + l.id + '">' + (l.doneAt?'رجّع':'تم') + '</button></li>';
        }).join('') + '</ul>' +
        '<div class="f"><button class="btn sm" data-act="kds-print" data-id="' + o.id + '">طباعة تيكت</button>' +
        '<button class="btn sm" data-act="kds-all" data-id="' + o.id + '">الكل جاهز</button></div>' +
      '</div>';
    }).join('');

    return filter + '<div class="kds">' + cards + '</div>';
  };

  /* ================= الدليفري ================= */
  App.deliveryView = function(){
    var list = App.openOrders().filter(function(o){ return o.type==='delivery' || o.type==='takeaway'; });
    var rows = list.map(function(o){
      return '<tr><td class="num">أوردر ' + o.number + '</td><td>' + App.typeLabel(o.type) + '</td>' +
        '<td>' + App.esc(o.guestName||'—') + '<div class="tiny muted">' + App.esc(o.phone||'') + '</div></td>' +
        '<td>' + App.esc(o.address||'—') + '</td>' +
        '<td>' + (o.aggregator ? '<span class="badge busy">' + App.esc(o.aggregator) + ' ' + o.commissionPct + '%</span>' : '<span class="badge free">المطعم</span>') + '</td>' +
        '<td>' + App.esc(o.driver||'—') + '</td>' +
        '<td class="num">' + App.money(o.total) + '</td>' +
        '<td><button class="btn sm" data-act="open-order" data-id="' + o.id + '">فتح</button>' +
        ' <button class="btn sm" data-act="assign-driver" data-id="' + o.id + '">المندوب</button>' +
        ' <button class="btn sm accent" data-act="pay" data-id="' + o.id + '">تحصيل</button></td></tr>';
    }).join('');

    var doneToday = App.ordersOnDay(App.dayKey(Date.now())).filter(function(o){ return o.type!=='dine'; });
    var agg = {};
    doneToday.forEach(function(o){
      var k = o.aggregator || 'المطعم';
      agg[k] = agg[k] || { count:0, total:0, commission:0 };
      agg[k].count++; agg[k].total += o.total||0; agg[k].commission += o.commission||0;
    });

    return '<div class="card"><div class="card-b row">' +
      '<button class="btn primary" data-act="new-order" data-type="delivery">+ دليفري</button>' +
      '<button class="btn" data-act="new-order" data-type="takeaway">+ تيك أواي</button>' +
      '<span class="spacer"></span><span class="chip">' + list.length + ' أوردر مفتوح</span></div></div>' +
      '<div class="card"><div class="card-h"><h3>أوردرات الدليفري والتيك أواي المفتوحة</h3></div><div class="card-b">' +
      (rows ? '<table class="tbl"><thead><tr><th>أوردر</th><th>النوع</th><th>العميل</th><th>العنوان</th><th>المصدر</th><th>المندوب</th><th>الإجمالي</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>'
        : '<div class="empty">مفيش أوردرات دليفري مفتوحة</div>') + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>النهاردة — مبيعات وعمولات</h3></div><div class="card-b">' +
      (Object.keys(agg).length ? '<table class="tbl"><thead><tr><th>المصدر</th><th>عدد الأوردرات</th><th>إجمالي المبيعات</th><th>العمولة</th><th>الصافي</th></tr></thead><tbody>' +
        Object.keys(agg).map(function(k){
          var a = agg[k];
          return '<tr><td>' + App.esc(k) + '</td><td class="num">' + a.count + '</td><td class="num">' + App.money(a.total) + '</td>' +
            '<td class="num">' + App.money(a.commission) + '</td><td class="num">' + App.money(a.total - a.commission) + '</td></tr>';
        }).join('') + '</tbody></table>' : '<div class="empty">مفيش مبيعات دليفري النهاردة</div>') +
      '</div></div>';
  };

  /* ================= أفعال مشتركة ================= */
  App.addActions({
    'open-order': function(el, id){ App.go('order', id || App.orderId); },
    'table-click': function(el, id){ App.tableClick(id); },
    'new-order': function(el){
      var type = el.getAttribute('data-type') || 'dine';
      if (type === 'dine') { App.go('tables'); return; }
      App.newDeliveryModal(type);
    },
    'order-cat': function(el, id){ App.orderCat = id; App.orderSearch=''; App.render(); },
    'add-item': function(el, id){ App.addItem(id); },
    'qty-inc': function(el, id){
      var o = App.curOrder(); var l = (o.items||[]).filter(function(x){ return x.id===id; })[0];
      if (!l) return; l.qty += 1; App.calc(o); App.save(); App.render();
    },
    'qty-dec': function(el, id){
      var o = App.curOrder(); var l = (o.items||[]).filter(function(x){ return x.id===id; })[0];
      if (!l) return;
      if (l.qty > 1) { l.qty -= 1; } else { o.items = o.items.filter(function(x){ return x.id!==id; }); }
      App.calc(o); App.save(); App.render();
    },
    'line-note': function(el, id){
      var o = App.curOrder(); var l = (o.items||[]).filter(function(x){ return x.id===id; })[0]; if (!l) return;
      App.modal({ title:'ملاحظة على ' + l.name,
        body:'<label class="f">الملاحظة<input id="ln-note" value="' + App.esc(l.note||'') + '" placeholder="بدون ملح، تغليف…"></label>',
        footer:'<button class="btn primary" data-act="line-note-save" data-id="' + id + '">حفظ</button><button class="btn" data-act="modal-close">إلغاء</button>' });
    },
    'line-note-save': function(el, id){
      var o = App.curOrder(); var l = (o.items||[]).filter(function(x){ return x.id===id; })[0];
      l.note = (document.getElementById('ln-note')||{}).value || '';
      App.closeModal(); App.save(); App.render();
    },
    'line-mods': function(el, id){
      var o = App.curOrder(); var l = (o.items||[]).filter(function(x){ return x.id===id; })[0]; if (!l) return;
      App.modsModal(App.item(l.itemId), l.id);
    },
    'line-void': function(el, id){
      var o = App.curOrder(); var l = (o.items||[]).filter(function(x){ return x.id===id; })[0]; if (!l) return;
      var needMgr = !!l.sentAt && App.state.settings.managerVoid && App.me.role === 'cashier';
      var doVoid = function(){
        l.voided = true; App.calc(o); App.save(); App.render();
        App.audit('إلغاء صنف ' + l.name + ' من أوردر #' + o.number);
        App.toast('الصنف اتلغى', 'ok');
      };
      if (needMgr) { App.askManager('إلغاء صنف راح المطبخ يحتاج موافقة مدير').then(function(u){ if (u) doVoid(); }); }
      else doVoid();
    },
    'send-kitchen': function(){
      var o = App.curOrder(); if (!o) return;
      var n = 0;
      (o.items||[]).forEach(function(l){ if (!l.sentAt && !l.voided) { l.sentAt = Date.now(); n++; } });
      if (!n) { App.toast('مفيش جديد يتبعت', 'bad'); return; }
      App.calc(o); App.save(); App.render();
      App.audit('إرسال ' + n + ' صنف للمطبخ — أوردر #' + o.number);
      App.toast('راح للمطبخ (' + n + ' صنف)', 'ok');
    },
    'service-toggle': function(){
      var o = App.curOrder(); if (!o) return;
      o.servicePct = o.servicePct ? 0 : (App.state.restaurant.servicePct||0);
      App.calc(o); App.save(); App.render();
    },
    'discount': function(){
      var o = App.curOrder(); if (!o) return;
      App.modal({ title:'خصم على أوردر #' + o.number,
        body:'<label class="f">الخصم بالجنيه<input id="disc-amt" type="number" min="0" step="1" value="' + App.egp(o.discount||0) + '"></label>' +
             '<div class="small muted">أقصى خصم للكاشير ' + App.state.settings.discountLimitPct + '% من الأصناف. أكبر من كده يحتاج مدير.</div>',
        footer:'<button class="btn primary" data-act="discount-save">تطبيق</button><button class="btn" data-act="modal-close">إلغاء</button>' });
    }
  });
})();
