/* نظامي مطاعم — الطباعة، المطبخ، الدليفري، إجراءات الأوردر */
(function(){
  var App = window.App;

  App.afterRender = function(){
    if (App.route.name === 'order') App.afterRenderOrderSearch();
  };

  /* ============ طباعة ============ */
  App.printHtml = function(html){
    var area = document.createElement('div');
    area.className = 'print-area';
    area.innerHTML = '<div class="receipt">' + html + '</div>';
    document.body.appendChild(area);
    window.print();
    setTimeout(function(){ area.remove(); }, 500);
  };

  App.billHtml = function(o){
    var r = App.state.restaurant;
    var lines = App.activeLines(o).map(function(l){
      var mods = (l.mods||[]).map(function(m){ return m.name; }).join('، ');
      return l.qty + ' × ' + l.name + (mods ? ' (' + mods + ')' : '') + '   ' + App.money((l.price + (l.modPrice||0)) * l.qty);
    }).join('\n');
    var table = o.tableId ? (App.state.tables.filter(function(t){return t.id===o.tableId;})[0]||{}).name : (o.guestName || App.typeLabel(o.type));
    var s = '';
    s += (r.name + '\n' + r.branch + '\n' + r.phone + '\n');
    s += '--------------------------------\n';
    s += 'أوردر ' + o.number + (o.invoiceNo ? ' — فاتورة ' + o.invoiceNo : '') + '\n';
    s += App.dtStr(o.closedAt || Date.now()) + '\n';
    s += App.typeLabel(o.type) + ' — ' + table + '\n';
    s += 'الكاشير: ' + ((App.user(o.cashierId)||{}).name || '—') + '\n';
    s += '--------------------------------\n';
    s += lines + '\n';
    s += '--------------------------------\n';
    s += 'الأصناف: ' + App.money(o.itemsTotal + o.modsTotal) + '\n';
    if (o.discount) s += 'خصم: -' + App.money(o.discount) + '\n';
    if (o.service) s += 'خدمة ' + o.servicePct + '%: ' + App.money(o.service) + '\n';
    if (o.tax) s += 'ضريبة ' + o.taxPct + '%: ' + App.money(o.tax) + '\n';
    s += 'الإجمالي: ' + App.money(o.total) + ' ج.م\n';
    var paid = (o.payments||[]).reduce(function(a,p){ return a + p.amount; }, 0);
    if (paid) s += 'المدفوع: ' + App.money(paid) + ' (' + App.payLabel((o.payments[0]||{}).method) + ')\n';
    s += '--------------------------------\n';
    s += 'شكراً لزيارتكم — نظامي مطاعم\n';
    return s;
  };

  App.ticketHtml = function(o){
    var lines = App.activeLines(o).filter(function(l){ return l.sentAt; }).map(function(l){
      var mods = (l.mods||[]).map(function(m){ return m.name; }).join('، ');
      return l.qty + ' × ' + l.name + (mods ? '\n   + ' + mods : '') + (l.note ? '\n   * ' + l.note : '') + '\n   [' + l.station + ']';
    }).join('\n');
    var table = o.tableId ? (App.state.tables.filter(function(t){return t.id===o.tableId;})[0]||{}).name : (o.guestName || App.typeLabel(o.type));
    return 'مطبخ — أوردر ' + o.number + '\n' + App.typeLabel(o.type) + ' — ' + table + '\n' + App.timeStr(Date.now()) + '\n' +
      '--------------------------------\n' + lines + '\n';
  };

  /* ============ المطبخ ============ */
  App.addActions({
    'kds-station': function(el, id){ App.kitchenStation = id; App.render(); },
    'kds-done': function(el, id){
      var found = null;
      App.openOrders().forEach(function(o){
        (o.items||[]).forEach(function(l){ if (l.id === id) found = l; });
      });
      if (!found) return;
      found.doneAt = found.doneAt ? null : Date.now();
      App.save(); App.render();
    },
    'kds-all': function(el, id){
      var o = (App.state.orders||[]).filter(function(x){ return x.id===id; })[0];
      if (!o) return;
      (o.items||[]).forEach(function(l){ if (l.sentAt && !l.voided && !l.doneAt) l.doneAt = Date.now(); });
      App.save(); App.render(); App.toast('التيكت خلص', 'ok');
    },
    'kds-print': function(el, id){
      var o = (App.state.orders||[]).filter(function(x){ return x.id===id; })[0];
      if (!o) return;
      App.printHtml(App.ticketHtml(o));
    },
    'refresh': function(){ App.render(); App.toast('اتحدث'); }
  });

  /* ============ إجراءات الأوردر ============ */
  App.addActions({
    'order-info': function(){
      var o = App.curOrder(); if (!o) return;
      var body = '<div class="grid g2">' +
        '<label class="f">اسم العميل<input id="oi-name" value="' + App.esc(o.guestName||'') + '"></label>' +
        '<label class="f">التليفون<input id="oi-phone" value="' + App.esc(o.phone||'') + '"></label>' +
        '<label class="f">العنوان<input id="oi-addr" value="' + App.esc(o.address||'') + '"></label>' +
        '<label class="f">المندوب<input id="oi-driver" value="' + App.esc(o.driver||'') + '"></label>' +
        '</div>' +
        (o.type==='delivery' ? '<div class="grid g2">' +
          '<label class="f">التطبيق<select id="oi-agg">' + ['المطعم','طلبات','إلمينوس','كريم'].map(function(a){
            return '<option ' + ((o.aggregator||'المطعم')===a?'selected':'') + '>' + a + '</option>'; }).join('') + '</select></label>' +
          '<label class="f">نسبة العمولة %<input id="oi-comm" type="number" min="0" max="50" value="' + (o.commissionPct||0) + '"></label>' +
        '</div>' : '');
      App.modal({ title:'بيانات أوردر ' + o.number, body: body,
        footer:'<button class="btn primary" data-act="order-info-save">حفظ</button><button class="btn" data-act="modal-close">إلغاء</button>' });
    },
    'order-info-save': function(){
      var o = App.curOrder(); if (!o) return;
      o.guestName = (document.getElementById('oi-name')||{}).value || '';
      o.phone = (document.getElementById('oi-phone')||{}).value || '';
      o.address = (document.getElementById('oi-addr')||{}).value || '';
      o.driver = (document.getElementById('oi-driver')||{}).value || '';
      var agg = document.getElementById('oi-agg'), comm = document.getElementById('oi-comm');
      if (agg) o.aggregator = agg.value === 'المطعم' ? '' : agg.value;
      if (comm) o.commissionPct = Number(comm.value||0);
      App.calc(o); App.save(); App.closeModal(); App.render();
    },
    'print-bill': function(){
      var o = App.curOrder(); if (!o) return;
      if (o.status === 'open') { o.status = 'bill'; }
      App.printHtml(App.billHtml(o));
      App.save(); App.render();
    },
    'discount-save': function(){
      var o = App.curOrder(); if (!o) return;
      var val = Number((document.getElementById('disc-amt')||{}).value || 0);
      var amt = App.p(val);
      var base = o.itemsTotal + o.modsTotal;
      var pct = base ? (amt / base) * 100 : 0;
      var apply = function(){
        o.discount = amt; App.calc(o); App.save(); App.closeModal(); App.render();
        App.audit('خصم ' + App.money(amt) + ' على أوردر #' + o.number);
      };
      if (pct > App.state.settings.discountLimitPct && App.me.role === 'cashier') {
        App.askManager('الخصم ' + pct.toFixed(0) + '% أكبر من المسموح للكاشير (' + App.state.settings.discountLimitPct + '%)').then(function(u){ if (u) apply(); });
      } else apply();
    },
    'split': function(){
      var o = App.curOrder(); if (!o) return;
      App.modal({ title:'تقسيم أوردر ' + o.number,
        body:'<label class="f">عدد الأشخاص<input id="split-n" type="number" min="2" value="2"></label>' +
             '<div class="card" style="box-shadow:none"><div class="card-b" id="split-out" style="font-size:14px">—</div></div>' +
             '<div class="small muted">التقسيم ده للعرض والحساب. كل واحد يدفع: افتح «تحصيل» واكتب المبلغ المدفوع، والنظام يفضل شايل الباقي لحد ما الفاتورة تتقفل.</div>',
        footer:'<button class="btn" data-act="modal-close">قفل</button>' });
      var inp = document.getElementById('split-n');
      var paint = function(){
        var n = Math.max(2, Number(inp.value||2));
        var per = Math.round(o.total / n);
        var last = o.total - per*(n-1);
        document.getElementById('split-out').innerHTML =
          'الإجمالي ' + App.money(o.total) + ' ج.م — كل شخص <b>' + App.money(per) + ' ج.م</b>' +
          (last !== per ? '<div class="tiny muted">آخر شخص عليه ' + App.money(last) + ' ج.م (فرق التقريب)</div>' : '');
      };
      inp.addEventListener('input', paint); paint();
    },
    'transfer': function(){
      var o = App.curOrder(); if (!o) return;
      var free = App.state.tables.filter(function(t){ return t.active && !App.tableOrder(t.id); });
      if (!free.length) { App.toast('مفيش طاولة فاضية', 'bad'); return; }
      App.modal({ title:'تحويل أوردر ' + o.number,
        body:'<label class="f">الطاولة الجديدة<select id="tr-to">' + free.map(function(t){
          return '<option value="' + t.id + '">' + App.esc(t.name) + ' — ' + App.esc(t.zone) + '</option>'; }).join('') + '</select></label>',
        footer:'<button class="btn primary" data-act="transfer-save">حوّل</button><button class="btn" data-act="modal-close">إلغاء</button>' });
    },
    'transfer-save': function(){
      var o = App.curOrder(); if (!o) return;
      var to = (document.getElementById('tr-to')||{}).value;
      var old = o.tableId;
      o.tableId = to; App.save(); App.closeModal(); App.render();
      App.audit('تحويل أوردر #' + o.number + ' من ' + old + ' إلى ' + to);
      App.toast('اتحول', 'ok');
    },
    'merge': function(){
      var o = App.curOrder(); if (!o) return;
      var others = App.openOrders().filter(function(x){ return x.type==='dine' && x.id !== o.id; });
      if (!others.length) { App.toast('مفيش أوردر تاني على الطاولات', 'bad'); return; }
      App.modal({ title:'دمج أوردر ' + o.number + ' مع أوردر تاني',
        body:'<label class="f">الأوردر التاني<select id="mg-from">' + others.map(function(x){
          var t = (App.state.tables.filter(function(tb){ return tb.id===x.tableId; })[0]||{}).name || '—';
          return '<option value="' + x.id + '">أوردر ' + x.number + ' — ' + App.esc(t) + ' — ' + App.money(x.total) + '</option>'; }).join('') + '</select></label>' +
          '<div class="small muted">أصناف الأوردر التاني تتنقل على الأوردر الحالي، والأوردر التاني يتقفل كـ«مدموج».</div>',
        footer:'<button class="btn primary" data-act="merge-save">ادمج</button><button class="btn" data-act="modal-close">إلغاء</button>' });
    },
    'merge-save': function(){
      var o = App.curOrder(); if (!o) return;
      var fromId = (document.getElementById('mg-from')||{}).value;
      var from = (App.state.orders||[]).filter(function(x){ return x.id===fromId; })[0];
      if (!from) return;
      App.activeLines(from).forEach(function(l){ l.id = App.uid('l'); o.items.push(l); });
      from.items = [];
      from.status = 'merged'; from.closedAt = Date.now();
      App.calc(o); App.calc(from); App.save(); App.closeModal(); App.render();
      App.audit('دمج أوردر #' + from.number + ' في #' + o.number);
      App.toast('اتدمج', 'ok');
    },
    'cancel-order': function(){
      var o = App.curOrder(); if (!o) return;
      var sent = App.activeLines(o).some(function(l){ return l.sentAt; });
      var doCancel = function(){
        o.status = 'void'; o.closedAt = Date.now(); App.save(); App.render();
        App.audit('إلغاء أوردر #' + o.number);
        App.toast('الأوردر اتلغى', 'ok'); App.go('tables');
      };
      App.confirm('إلغاء أوردر', 'هيتقفل كأوردر ملغي ومش هيحسب في المبيعات. متأكد؟', 'الغِ الأوردر', true).then(function(ok){
        if (!ok) return;
        if (sent && App.me.role === 'cashier') App.askManager('إلغاء أوردر فيه أصناف راحت المطبخ').then(function(u){ if (u) doCancel(); });
        else doCancel();
      });
    }
  });

  /* ============ دليفري ============ */
  App.newDeliveryModal = function(type){
    if (!App.currentShift()) { App.toast('افتح وردية الأول', 'bad'); App.go('shift'); return; }
    var isDelivery = type === 'delivery';
    App.modal({ title: isDelivery ? 'دليفري جديد' : 'تيك أواي جديد',
      body:'<div class="grid g2">' +
        '<label class="f">اسم العميل<input id="nd-name" placeholder="مطلوب"></label>' +
        '<label class="f">التليفون<input id="nd-phone" placeholder="01xxxxxxxxx"></label>' +
        (isDelivery ? '<label class="f" style="grid-column:1/-1">العنوان<input id="nd-addr" placeholder="الشارع، رقم العمارة، الدور"></label>' : '') +
        '<label class="f">المصدر<select id="nd-agg">' + ['المطعم','طلبات','إلمينوس','كريم'].map(function(a){ return '<option>' + a + '</option>'; }).join('') + '</select></label>' +
        '<label class="f">نسبة العمولة %<input id="nd-comm" type="number" min="0" max="50" value="0"></label>' +
        '<label class="f">المندوب<input id="nd-driver" placeholder="اسم المندوب (اختياري)"></label>' +
        '</div>' +
        '<div class="small muted">لو الطلب جاي من تطبيق، اكتب نسبة عمولته عشان التقارير تطلع صافي المبيعات صح.</div>',
      footer:'<button class="btn primary" data-act="new-delivery-save" data-type="' + type + '">افتح الأوردر</button><button class="btn" data-act="modal-close">إلغاء</button>' });
    var agg = document.getElementById('nd-agg');
    agg.addEventListener('change', function(){
      var map = { 'طلبات':25, 'إلمينوس':20, 'كريم':20, 'المطعم':0 };
      document.getElementById('nd-comm').value = map[agg.value] || 0;
    });
  };

  App.addActions({
    'new-delivery-save': function(el, id, e){
      var type = el.getAttribute('data-type');
      var name = (document.getElementById('nd-name')||{}).value || '';
      if (!name.trim()) { App.toast('اكتب اسم العميل', 'bad'); return; }
      var aggSel = (document.getElementById('nd-agg')||{}).value;
      var o = App.createOrder({
        type: type,
        guestName: name.trim(),
        phone: (document.getElementById('nd-phone')||{}).value || '',
        address: (document.getElementById('nd-addr')||{}).value || '',
        aggregator: aggSel === 'المطعم' ? '' : aggSel,
        commissionPct: Number((document.getElementById('nd-comm')||{}).value || 0),
        driver: (document.getElementById('nd-driver')||{}).value || ''
      });
      if (o) { o.driver = (document.getElementById('nd-driver')||{}).value || ''; App.save(); }
      App.closeModal();
    },
    'assign-driver': function(el, id){
      var o = (App.state.orders||[]).filter(function(x){ return x.id===id; })[0]; if (!o) return;
      App.modal({ title:'مندوب أوردر ' + o.number,
        body:'<label class="f">اسم المندوب<input id="ad-name" value="' + App.esc(o.driver||'') + '"></label>',
        footer:'<button class="btn primary" data-act="assign-driver-save" data-id="' + id + '">حفظ</button><button class="btn" data-act="modal-close">إلغاء</button>' });
    },
    'assign-driver-save': function(el, id){
      var o = (App.state.orders||[]).filter(function(x){ return x.id===id; })[0]; if (!o) return;
      o.driver = (document.getElementById('ad-name')||{}).value || '';
      App.save(); App.closeModal(); App.render(); App.toast('اتحفظ', 'ok');
    }
  });
})();
