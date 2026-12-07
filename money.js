/* نظامي مطاعم — التحصيل، الوردية، تقفيل اليوم، التقارير */
(function(){
  var App = window.App;

  /* ================= التحصيل ================= */
  App.payModal = function(orderId){
    var o = (App.state.orders||[]).filter(function(x){ return x.id===orderId; })[0] || App.curOrder();
    if (!o) return;
    if (o.status === 'closed') { App.toast('الفاتورة مقفولة', 'bad'); return; }
    var shift = App.currentShift();
    if (!shift) { App.toast('افتح وردية الأول عشان التحصيل يتسجل', 'bad'); App.go('shift'); return; }
    App.calc(o);
    var paid = (o.payments||[]).reduce(function(a,p){ return a + p.amount; }, 0);
    var due = Math.max(0, o.total - paid);
    var body = '<div class="grid g2">' +
        App.kpi('إجمالي الفاتورة', App.money(o.total) + ' ج.م') +
        App.kpi('الباقي المطلوب', App.money(due) + ' ج.م') +
      '</div>' +
      '<div class="row" id="pay-methods">' +
        ['cash','card','wallet'].map(function(m){
          return '<button class="btn ' + (m==='cash'?'primary':'') + '" data-act="pay-method" data-m="' + m + '">' + App.payLabel(m) + '</button>';
        }).join('') +
      '</div>' +
      '<label class="f">المبلغ المدفوع<input id="pay-amt" type="number" min="0" step="1" value="' + App.egp(due) + '"></label>' +
      '<label class="f" id="tender-wrap">المبلغ المستلم من العميل (كاش)<input id="pay-tender" type="number" min="0" step="1" value="' + App.egp(due) + '"></label>' +
      '<div class="card" style="box-shadow:none"><div class="card-b" id="pay-out"></div></div>';
    App.modal({ title:'تحصيل أوردر ' + o.number, body: body,
      footer:'<button class="btn ok" data-act="pay-confirm" data-id="' + o.id + '">تأكيد الدفع</button>' +
             '<button class="btn" data-act="modal-close">إلغاء</button>' });
    App._pay = { order:o, method:'cash', due:due };
    var paint = function(){
      var amt = App.p(App.egp(Number((document.getElementById('pay-amt')||{}).value||0)));
      var tender = App.p(App.egp(Number((document.getElementById('pay-tender')||{}).value||0)));
      var change = tender - amt;
      var rest = Math.max(0, o.total - paid - amt);
      document.getElementById('tender-wrap').style.display = (App._pay.method==='cash') ? '' : 'none';
      document.getElementById('pay-out').innerHTML =
        '<div class="row" style="justify-content:space-between"><span>المدفوع الآن</span><b class="num">' + App.money(amt) + ' ج.م</b></div>' +
        (App._pay.method==='cash' ? '<div class="row" style="justify-content:space-between"><span>الباقي للعميل</span><b class="num">' + App.money(Math.max(0,change)) + ' ج.م</b></div>' : '') +
        '<div class="row" style="justify-content:space-between"><span>الباقي على الفاتورة بعد الدفعة</span><b class="num">' + App.money(rest) + ' ج.م</b></div>' +
        (amt > due ? '<div class="small" style="color:#b45309">المبلغ أكبر من المطلوب — هيتسجل بالزيادة. راجع الرقم.</div>' : '');
    };
    ['pay-amt','pay-tender'].forEach(function(id){
      var el = document.getElementById(id); if (el) el.addEventListener('input', paint);
    });
    paint();
  };

  App.addActions({
    'pay': function(el, id){
      var oid = id || (el.getAttribute('data-id')) || (App.curOrder() && App.curOrder().id);
      App.payModal(oid);
    },
    'pay-method': function(el){
      if (!App._pay) return;
      App._pay.method = el.getAttribute('data-m');
      document.querySelectorAll('#pay-methods .btn').forEach(function(b){
        b.className = 'btn ' + (b.getAttribute('data-m')===App._pay.method ? 'primary' : '');
      });
      var amt = document.getElementById('pay-amt');
      amt.dispatchEvent(new Event('input'));
    },
    'pay-confirm': function(el, id){
      var o = (App.state.orders||[]).filter(function(x){ return x.id===id; })[0];
      if (!o || !App._pay) return;
      var amt = App.p(App.egp(Number((document.getElementById('pay-amt')||{}).value||0)));
      var tender = App.p(App.egp(Number((document.getElementById('pay-tender')||{}).value||0)));
      if (amt <= 0) { App.toast('اكتب مبلغ صحيح', 'bad'); return; }
      if (App._pay.method === 'cash' && tender < amt) { App.toast('المستلم أقل من المدفوع', 'bad'); return; }
      o.payments = o.payments || [];
      o.payments.push({ method: App._pay.method, amount: amt, tender: tender, change: Math.max(0, tender-amt), at: Date.now(), by: App.me.id });
      var paid = o.payments.reduce(function(a,p){ return a + p.amount; }, 0);
      App.calc(o);
      var fullyPaid = paid >= o.total;
      if (fullyPaid) {
        o.status = 'closed';
        o.closedAt = Date.now();
        App.state.counters.invoice += 1;
        o.invoiceNo = App.state.counters.invoice;
        o.paid = { method: o.payments[0].method, tendered: paid, change: paid - o.total };
        App.audit('تحصيل فاتورة #' + o.invoiceNo + ' بمبلغ ' + App.money(o.total) + ' (' + App.payLabel(o.paid.method) + ')');
      } else {
        App.audit('دفعة جزئية ' + App.money(amt) + ' على أوردر #' + o.number);
      }
      App.save(); App.closeModal(); App._pay = null;
      if (fullyPaid) { App.go('tables'); } else { App.render(); }
      App.toast(fullyPaid ? 'الفاتورة اتقفلت واتسجلت' : 'اتسجلت دفعة والباقي ' + App.money(o.total - paid), 'ok');
      if (fullyPaid) {
        App.modal({ title:'الفاتورة اتقفلت', body:'<p style="margin:0" class="small">فاتورة رقم <b>' + o.invoiceNo + '</b> بإجمالي <b>' + App.money(o.total) + ' ج.م</b> — ' + App.payLabel(o.paid.method) + '.</p>',
          footer:'<button class="btn primary" data-act="print-closed" data-id="' + o.id + '">طباعة الفاتورة</button><button class="btn" data-act="modal-close">قفل</button>' });
      }
    }
  });

  /* ================= الوردية ================= */
  App.shiftView = function(){
    var shift = App.currentShift();
    if (!shift) {
      return '<div class="card"><div class="card-h"><h3>فتح وردية</h3></div><div class="card-b">' +
        '<p class="muted small" style="margin-top:0">قبل أي تحصيل لازم وردية باسمك وعهدة افتتاحية. العهدة هي الفلوس اللي في الدرج في أول الشيفت.</p>' +
        '<label class="f" style="max-width:280px">العهدة الافتتاحية (جنيه)<input id="sh-float" type="number" min="0" step="1" value="500"></label>' +
        '<div class="row" style="margin-top:12px"><button class="btn primary" data-act="open-shift-save">افتح الوردية</button></div>' +
        '</div></div>';
    }
    var st = App.shiftTotals(shift);
    var orders = App.ordersInShift(shift).slice().sort(function(a,b){ return b.closedAt - a.closedAt; });
    var expRows = (shift.expenses||[]).map(function(e){
      return '<tr><td class="num">' + App.timeStr(e.at) + '</td><td>' + App.esc(e.reason) + '</td><td>' + App.esc((App.user(e.by)||{}).name||'') + '</td>' +
        '<td class="num">' + App.money(e.amount) + '</td></tr>';
    }).join('');

    return '<div class="grid g4">' +
        App.kpi('عهدة البداية', App.money(shift.openingFloat)) +
        App.kpi('مبيعات الوردية', App.money(st.total), st.orders + ' فاتورة') +
        App.kpi('مصروفات', App.money(st.expenses)) +
        App.kpi('المفروض في الدرج', App.money(st.expected), 'عهدة + كاش − مصروفات') +
      '</div>' +
      '<div class="card"><div class="card-h"><h3>الوردية الحالية</h3>' +
        '<span class="chip ok">مفتوحة من ' + App.timeStr(shift.openedAt) + '</span>' +
        '<span class="chip">' + App.esc((App.user(shift.openedBy)||{}).name||'') + '</span>' +
        '<span class="spacer"></span>' +
        '<button class="btn sm" data-act="add-expense">+ مصروف من الدرج</button>' +
        '<button class="btn sm accent" data-act="close-shift">تقفيل الوردية</button></div>' +
        '<div class="card-b"><table class="tbl"><thead><tr><th>البيان</th><th>المبلغ</th></tr></thead><tbody>' +
          '<tr><td>مبيعات كاش</td><td class="num">' + App.money(st.cash) + '</td></tr>' +
          '<tr><td>مبيعات فيزا</td><td class="num">' + App.money(st.card) + '</td></tr>' +
          '<tr><td>مبيعات محفظة</td><td class="num">' + App.money(st.wallet) + '</td></tr>' +
          '<tr><td>خصومات</td><td class="num">' + App.money(st.discounts) + '</td></tr>' +
          '<tr><td>خدمة</td><td class="num">' + App.money(st.service) + '</td></tr>' +
          '<tr><td>عمولات تطبيقات</td><td class="num">' + App.money(st.commission) + '</td></tr>' +
          '<tr><td><b>إجمالي الوردية</b></td><td class="num"><b>' + App.money(st.total) + '</b></td></tr>' +
        '</tbody></table></div></div>' +
      '<div class="card"><div class="card-h"><h3>مصروفات من الدرج</h3></div><div class="card-b">' +
        (expRows ? '<table class="tbl"><thead><tr><th>الوقت</th><th>السبب</th><th>اللي صرفه</th><th>المبلغ</th></tr></thead><tbody>' + expRows + '</tbody></table>'
          : '<div class="empty">مفيش مصروفات على الوردية</div>') + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>فواتير الوردية</h3><span class="spacer"></span><span class="tiny muted">' + orders.length + ' فاتورة</span></div><div class="card-b">' +
        (orders.length ? '<table class="tbl"><thead><tr><th>فاتورة</th><th>الوقت</th><th>النوع</th><th>الدفع</th><th>الأصناف</th><th>خدمة</th><th>الإجمالي</th></tr></thead><tbody>' +
          orders.map(function(o){
            return '<tr><td class="num">فاتورة ' + o.invoiceNo + '</td><td class="num">' + App.timeStr(o.closedAt) + '</td><td>' + App.typeLabel(o.type) + '</td>' +
              '<td>' + App.payLabel(o.paid && o.paid.method) + '</td><td class="num">' + App.money(o.itemsTotal + o.modsTotal) + '</td>' +
              '<td class="num">' + App.money(o.service) + '</td><td class="num">' + App.money(o.total) + '</td></tr>';
          }).join('') + '</tbody><tfoot><tr><td colspan="6">الإجمالي</td><td class="num">' + App.money(st.total) + '</td></tr></tfoot></table>'
          : '<div class="empty">مفيش فواتير على الوردية دي</div>') + '</div></div>';
  };

  App.addActions({
    'open-shift': function(){ App.go('shift'); },
    'open-shift-save': function(){
      if (App.currentShift()) { App.toast('فيه وردية مفتوحة بالفعل', 'bad'); return; }
      var fl = App.p(Number((document.getElementById('sh-float')||{}).value||0));
      App.state.shifts.push({
        id: App.uid('sh'), openedAt: Date.now(), openedBy: App.me.id, openingFloat: fl,
        expenses: [], closedAt:null, counted:null, expected:null, diff:null, closedBy:null
      });
      App.audit('فتح وردية بعهدة ' + App.money(fl));
      App.save(); App.render(); App.toast('الوردية اتفتحت', 'ok');
    },
    'add-expense': function(){
      var shift = App.currentShift(); if (!shift) return;
      App.modal({ title:'مصروف من الدرج',
        body:'<label class="f">السبب<input id="ex-reason" placeholder="مثال: خضار، غاز، إكرامية"></label>' +
             '<label class="f">المبلغ (جنيه)<input id="ex-amt" type="number" min="1" step="1"></label>',
        footer:'<button class="btn primary" data-act="expense-save">تسجيل المصروف</button><button class="btn" data-act="modal-close">إلغاء</button>' });
    },
    'expense-save': function(){
      var shift = App.currentShift(); if (!shift) return;
      var reason = (document.getElementById('ex-reason')||{}).value || '';
      var amt = App.p(Number((document.getElementById('ex-amt')||{}).value||0));
      if (!reason.trim() || amt <= 0) { App.toast('اكتب السبب والمبلغ', 'bad'); return; }
      shift.expenses = shift.expenses || [];
      shift.expenses.push({ id: App.uid('ex'), at: Date.now(), reason: reason.trim(), amount: amt, by: App.me.id });
      App.audit('مصروف من الدرج: ' + reason.trim() + ' — ' + App.money(amt));
      App.save(); App.closeModal(); App.render(); App.toast('اتسجل', 'ok');
    },
    'close-shift': function(){
      var shift = App.currentShift(); if (!shift) return;
      var st = App.shiftTotals(shift);
      var blind = App.state.settings.blindClose;
      App.modal({ title:'تقفيل الوردية',
        body:'<div class="card" style="box-shadow:none"><div class="card-b">' +
          '<div class="row" style="justify-content:space-between"><span>عهدة البداية</span><b class="num">' + App.money(shift.openingFloat) + '</b></div>' +
          '<div class="row" style="justify-content:space-between"><span>مبيعات كاش</span><b class="num">' + App.money(st.cash) + '</b></div>' +
          '<div class="row" style="justify-content:space-between"><span>مصروفات</span><b class="num">− ' + App.money(st.expenses) + '</b></div>' +
          (blind ? '<div class="small muted">عدّ الدرج الأول واكتب اللي لقيتة. المفروض في الدرج مش هيظهر غير بعد ما تكتب.</div>'
                 : '<div class="row" style="justify-content:space-between"><span>المفروض في الدرج</span><b class="num">' + App.money(st.expected) + '</b></div>') +
          '</div></div>' +
          '<label class="f">اللي لقيتة في الدرج فعلاً (جنيه)<input id="cs-count" type="number" min="0" step="1" value=""></label>' +
          '<div id="cs-out" class="small"></div>',
        footer:'<button class="btn accent" data-act="close-shift-save">اقفل الوردية</button><button class="btn" data-act="modal-close">إلغاء</button>' });
      var inp = document.getElementById('cs-count');
      inp.addEventListener('input', function(){
        var counted = App.p(Number(inp.value||0));
        var diff = counted - st.expected;
        document.getElementById('cs-out').innerHTML = counted ? (
          'المفروض ' + App.money(st.expected) + ' — الفرق ' +
          (diff === 0 ? '<b style="color:#15803d">مضبوط</b>' :
            diff > 0 ? '<b style="color:#1d4ed8">زيادة ' + App.money(diff) + '</b>' :
            '<b style="color:#b91c1c">عجز ' + App.money(-diff) + '</b>')) : '';
      });
    },
    'close-shift-save': function(){
      var shift = App.currentShift(); if (!shift) return;
      var counted = App.p(Number((document.getElementById('cs-count')||{}).value||0));
      if (!counted) { App.toast('اكتب اللي في الدرج', 'bad'); return; }
      var st = App.shiftTotals(shift);
      shift.closedAt = Date.now(); shift.counted = counted; shift.expected = st.expected;
      shift.diff = counted - st.expected; shift.closedBy = App.me.id;
      shift.totals = st;
      App.audit('تقفيل وردية — مفروض ' + App.money(st.expected) + ' / موجود ' + App.money(counted) + ' / فرق ' + App.money(shift.diff));
      App.save(); App.closeModal(); App.render();
      App.shiftReport(shift);
    }
  });

  App.shiftReport = function(shift){
    var st = shift.totals || App.shiftTotals(shift);
    var body = '<div class="grid g2">' +
        App.kpi('إجمالي الوردية', App.money(st.total) + ' ج.م', st.orders + ' فاتورة') +
        App.kpi('الفرق في الدرج', App.money(shift.diff), shift.diff === 0 ? 'مضبوط' : (shift.diff > 0 ? 'زيادة' : 'عجز')) +
      '</div>' +
      '<table class="tbl"><tbody>' +
        '<tr><td>عهدة البداية</td><td class="num">' + App.money(shift.openingFloat) + '</td></tr>' +
        '<tr><td>مبيعات كاش</td><td class="num">' + App.money(st.cash) + '</td></tr>' +
        '<tr><td>فيزا</td><td class="num">' + App.money(st.card) + '</td></tr>' +
        '<tr><td>محفظة</td><td class="num">' + App.money(st.wallet) + '</td></tr>' +
        '<tr><td>مصروفات</td><td class="num">− ' + App.money(st.expenses) + '</td></tr>' +
        '<tr><td><b>المفروض في الدرج</b></td><td class="num"><b>' + App.money(shift.expected) + '</b></td></tr>' +
        '<tr><td><b>الموجود</b></td><td class="num"><b>' + App.money(shift.counted) + '</b></td></tr>' +
      '</tbody></table>';
    App.modal({ title:'تقرير تقفيل الوردية', wide:true, body: body,
      footer:'<button class="btn primary" data-act="print-z" data-id="' + shift.id + '">طباعة</button><button class="btn" data-act="modal-close">قفل</button>' });
  };

  App.addActions({
    'print-z': function(el, id){
      var shift = (App.state.shifts||[]).filter(function(s){ return s.id===id; })[0];
      if (!shift) return;
      var st = shift.totals || App.shiftTotals(shift);
      var r = App.state.restaurant;
      var txt = r.name + '\n' + r.branch + '\nتقفيل وردية\n' + App.dtStr(shift.openedAt) + ' → ' + App.dtStr(shift.closedAt) + '\n' +
        '--------------------------------\n' +
        'عهدة البداية: ' + App.money(shift.openingFloat) + '\n' +
        'كاش: ' + App.money(st.cash) + '\nفيزا: ' + App.money(st.card) + '\nمحفظة: ' + App.money(st.wallet) + '\n' +
        'خصومات: ' + App.money(st.discounts) + '\nخدمة: ' + App.money(st.service) + '\n' +
        'مصروفات: ' + App.money(st.expenses) + '\n' +
        '--------------------------------\n' +
        'إجمالي المبيعات: ' + App.money(st.total) + '\nعدد الفواتير: ' + st.orders + '\n' +
        'المفروض في الدرج: ' + App.money(shift.expected) + '\nالموجود: ' + App.money(shift.counted) + '\n' +
        'الفرق: ' + App.money(shift.diff) + '\n';
      App.printHtml(txt);
    }
  });

  /* ================= تقفيل اليوم ================= */
  App.dayView = function(){
    var day = App.dayKey(Date.now());
    var orders = App.ordersOnDay(day);
    var sum = function(fn){ return orders.reduce(function(a,o){ return a + (fn(o)||0); }, 0); };
    var sales = sum(function(o){ return o.total; });
    var cash = sum(function(o){ return (o.paid&&o.paid.method==='cash') ? o.total : 0; });
    var card = sum(function(o){ return (o.paid&&o.paid.method==='card') ? o.total : 0; });
    var wallet = sum(function(o){ return (o.paid&&o.paid.method==='wallet') ? o.total : 0; });
    var disc = sum(function(o){ return o.discount; });
    var svc = sum(function(o){ return o.service; });
    var comm = sum(function(o){ return o.commission; });
    var items = sum(function(o){ return o.itemsTotal + o.modsTotal; });
    var voids = (App.state.orders||[]).filter(function(o){ return o.status==='void' && o.closedAt && App.dayKey(o.closedAt)===day; }).length;
    var shifts = (App.state.shifts||[]).filter(function(s){ return App.dayKey(s.openedAt) === day; });
    var expenses = shifts.reduce(function(a,s){ return a + (s.expenses||[]).reduce(function(x,e){ return x+e.amount; },0); }, 0);
    var openShift = App.currentShift();

    var byType = { dine:0, takeaway:0, delivery:0 };
    orders.forEach(function(o){ byType[o.type] = (byType[o.type]||0) + o.total; });

    var shiftRows = shifts.map(function(s){
      var st = s.totals || App.shiftTotals(s);
      return '<tr><td class="num">' + App.timeStr(s.openedAt) + '</td>' +
        '<td>' + App.esc((App.user(s.openedBy)||{}).name||'') + '</td>' +
        '<td>' + (s.closedAt ? App.timeStr(s.closedAt) : '<span class="badge busy">مفتوحة</span>') + '</td>' +
        '<td class="num">' + App.money(st.total) + '</td>' +
        '<td class="num">' + App.money(s.expected||0) + '</td>' +
        '<td class="num">' + (s.counted!=null ? App.money(s.counted) : '—') + '</td>' +
        '<td class="num">' + (s.diff!=null ? App.money(s.diff) : '—') + '</td></tr>';
    }).join('');

    return '<div class="grid g4">' +
        App.kpi('مبيعات اليوم', App.money(sales) + ' ج.م', orders.length + ' فاتورة') +
        App.kpi('كاش', App.money(cash)) +
        App.kpi('فيزا ومحفظة', App.money(card + wallet)) +
        App.kpi('صافي بعد العمولات', App.money(sales - comm), 'عمولات ' + App.money(comm)) +
      '</div>' +
      '<div class="card"><div class="card-h"><h3>ملخص اليوم — ' + App.dateStr(Date.now()) + '</h3><span class="spacer"></span>' +
        (openShift ? '<span class="chip bad">فيه وردية مفتوحة — اقفلها الأول</span>' : '<span class="chip ok">كل الورديات مقفولة</span>') +
        '<button class="btn sm" data-act="day-print">طباعة تقفيل اليوم</button></div>' +
        '<div class="card-b"><table class="tbl"><tbody>' +
          '<tr><td>مبيعات الأصناف</td><td class="num">' + App.money(items) + '</td></tr>' +
          '<tr><td>الخدمة</td><td class="num">' + App.money(svc) + '</td></tr>' +
          '<tr><td>الخصومات</td><td class="num">− ' + App.money(disc) + '</td></tr>' +
          '<tr><td>عمولات التطبيقات</td><td class="num">− ' + App.money(comm) + '</td></tr>' +
          '<tr><td>مصروفات من الدرج</td><td class="num">− ' + App.money(expenses) + '</td></tr>' +
          '<tr><td><b>إجمالي المبيعات</b></td><td class="num"><b>' + App.money(sales) + '</b></td></tr>' +
          '<tr><td>مبيعات الصالة</td><td class="num">' + App.money(byType.dine) + '</td></tr>' +
          '<tr><td>مبيعات التيك أواي</td><td class="num">' + App.money(byType.takeaway) + '</td></tr>' +
          '<tr><td>مبيعات الدليفري</td><td class="num">' + App.money(byType.delivery) + '</td></tr>' +
          '<tr><td>أوردرات ملغية</td><td class="num">' + voids + '</td></tr>' +
        '</tbody></table></div></div>' +
      '<div class="card"><div class="card-h"><h3>ورديات اليوم</h3></div><div class="card-b">' +
        (shiftRows ? '<table class="tbl"><thead><tr><th>فتحت</th><th>الكاشير</th><th>قفلت</th><th>مبيعات</th><th>مفروض</th><th>موجود</th><th>فرق</th></tr></thead><tbody>' + shiftRows + '</tbody></table>'
          : '<div class="empty">مفيش ورديات النهاردة</div>') + '</div></div>';
  };

  App.addActions({
    'day-print': function(){
      var day = App.dayKey(Date.now());
      var orders = App.ordersOnDay(day);
      var sales = orders.reduce(function(a,o){ return a + o.total; }, 0);
      var cash = orders.reduce(function(a,o){ return a + ((o.paid&&o.paid.method==='cash')?o.total:0); }, 0);
      var card = orders.reduce(function(a,o){ return a + ((o.paid&&o.paid.method==='card')?o.total:0); }, 0);
      var wallet = orders.reduce(function(a,o){ return a + ((o.paid&&o.paid.method==='wallet')?o.total:0); }, 0);
      var comm = orders.reduce(function(a,o){ return a + (o.commission||0); }, 0);
      var r = App.state.restaurant;
      var txt = r.name + '\n' + r.branch + '\nتقفيل يوم ' + App.dateStr(Date.now()) + '\n' +
        '--------------------------------\n' +
        'عدد الفواتير: ' + orders.length + '\n' +
        'كاش: ' + App.money(cash) + '\nفيزا: ' + App.money(card) + '\nمحفظة: ' + App.money(wallet) + '\n' +
        'إجمالي: ' + App.money(sales) + '\nعمولات تطبيقات: ' + App.money(comm) + '\nصافي: ' + App.money(sales - comm) + '\n' +
        '--------------------------------\n' + 'نظامي مطاعم\n';
      App.printHtml(txt);
    }
  });

  /* ================= التقارير ================= */
  App.reportRange = 'today';
  App.reportsView = function(){
    var range = App.reportRange;
    var from = new Date(); from.setHours(0,0,0,0);
    if (range === 'week') from = new Date(Date.now() - 6*86400000), from.setHours(0,0,0,0);
    if (range === 'month') from = new Date(Date.now() - 29*86400000), from.setHours(0,0,0,0);
    var orders = App.closedOrders().filter(function(o){ return o.closedAt >= from.getTime(); });
    var sales = orders.reduce(function(a,o){ return a + o.total; }, 0);
    var items = orders.reduce(function(a,o){ return a + o.itemsTotal + o.modsTotal; }, 0);
    var disc = orders.reduce(function(a,o){ return a + (o.discount||0); }, 0);
    var comm = orders.reduce(function(a,o){ return a + (o.commission||0); }, 0);
    var svc = orders.reduce(function(a,o){ return a + (o.service||0); }, 0);
    var avg = orders.length ? Math.round(sales/orders.length) : 0;

    /* مبيعات بالأصناف */
    var byItem = {};
    orders.forEach(function(o){
      App.activeLines(o).forEach(function(l){
        var k = l.name;
        byItem[k] = byItem[k] || { qty:0, total:0 };
        byItem[k].qty += l.qty;
        byItem[k].total += (l.price + (l.modPrice||0)) * l.qty;
      });
    });
    var topItems = Object.keys(byItem).map(function(k){ return { name:k, qty:byItem[k].qty, total:byItem[k].total }; })
      .sort(function(a,b){ return b.total - a.total; }).slice(0,10);

    /* بالساعة */
    var byHour = {};
    orders.forEach(function(o){
      var h = new Date(o.closedAt).getHours();
      byHour[h] = (byHour[h]||0) + o.total;
    });
    var hours = Object.keys(byHour).map(Number).sort(function(a,b){ return a-b; });

    /* بالكاشير */
    var byCashier = {};
    orders.forEach(function(o){
      var k = (App.user(o.cashierId)||{}).name || '—';
      byCashier[k] = byCashier[k] || { count:0, total:0 };
      byCashier[k].count++; byCashier[k].total += o.total;
    });

    var days = {};
    orders.forEach(function(o){
      var k = App.dayKey(o.closedAt);
      days[k] = days[k] || { count:0, total:0 };
      days[k].count++; days[k].total += o.total;
    });
    var dayKeys = Object.keys(days).sort();

    var methodRows = ['cash','card','wallet'].map(function(m){
      var t = orders.filter(function(o){ return o.paid && o.paid.method===m; }).reduce(function(a,o){ return a + o.total; }, 0);
      return '<tr><td>' + App.payLabel(m) + '</td><td class="num">' + App.money(t) + '</td></tr>';
    }).join('');

    var typeRows = ['dine','takeaway','delivery'].map(function(t){
      var list = orders.filter(function(o){ return o.type===t; });
      var tot = list.reduce(function(a,o){ return a + o.total; }, 0);
      return '<tr><td>' + App.typeLabel(t) + '</td><td class="num">' + list.length + '</td><td class="num">' + App.money(tot) + '</td></tr>';
    }).join('');

    var tab = function(key, label){
      return '<button class="cat ' + (range===key?'on':'') + '" data-act="report-range" data-id="' + key + '">' + label + '</button>';
    };

    return '<div class="card"><div class="card-b row">' + tab('today','النهاردة') + tab('week','آخر 7 أيام') + tab('month','آخر 30 يوم') +
        '<span class="spacer"></span><span class="tiny muted">كل الأرقام من الفواتير المحصلة فقط</span></div></div>' +
      '<div class="grid g4">' +
        App.kpi('المبيعات', App.money(sales) + ' ج.م', orders.length + ' فاتورة') +
        App.kpi('متوسط الفاتورة', App.money(avg) + ' ج.م') +
        App.kpi('خصومات', App.money(disc)) +
        App.kpi('عمولات تطبيقات', App.money(comm), 'صافي ' + App.money(sales - comm)) +
      '</div>' +
      '<div class="grid g2">' +
        '<div class="card"><div class="card-h"><h3>الأكثر مبيعًا</h3></div><div class="card-b">' +
          (topItems.length ? '<table class="tbl"><thead><tr><th>الصنف</th><th>الكمية</th><th>الإجمالي</th></tr></thead><tbody>' +
            topItems.map(function(t){ return '<tr><td>' + App.esc(t.name) + '</td><td class="num">' + t.qty + '</td><td class="num">' + App.money(t.total) + '</td></tr>'; }).join('') +
            '</tbody></table>' : '<div class="empty">مفيش مبيعات في الفترة دي</div>') + '</div></div>' +
        '<div class="card"><div class="card-h"><h3>طرق الدفع وأنواع الأوردرات</h3></div><div class="card-b">' +
          '<table class="tbl"><tbody>' + methodRows + '</tbody></table>' +
          '<div style="height:10px"></div>' +
          '<table class="tbl"><thead><tr><th>النوع</th><th>عدد</th><th>الإجمالي</th></tr></thead><tbody>' + typeRows + '</tbody></table>' +
        '</div></div>' +
      '</div>' +
      '<div class="grid g2">' +
        '<div class="card"><div class="card-h"><h3>المبيعات بالساعة</h3></div><div class="card-b">' +
          (hours.length ? '<table class="tbl"><thead><tr><th>الساعة</th><th>المبيعات</th></tr></thead><tbody>' +
            hours.map(function(h){ return '<tr><td class="num">' + h + ':00</td><td class="num">' + App.money(byHour[h]) + '</td></tr>'; }).join('') +
            '</tbody></table>' : '<div class="empty">مفيش بيانات</div>') + '</div></div>' +
        '<div class="card"><div class="card-h"><h3>بالكاشير واليوم</h3></div><div class="card-b">' +
          '<table class="tbl"><thead><tr><th>الكاشير</th><th>فواتير</th><th>إجمالي</th></tr></thead><tbody>' +
          Object.keys(byCashier).map(function(k){ return '<tr><td>' + App.esc(k) + '</td><td class="num">' + byCashier[k].count + '</td><td class="num">' + App.money(byCashier[k].total) + '</td></tr>'; }).join('') +
          '</tbody></table>' +
          '<div style="height:10px"></div>' +
          '<table class="tbl"><thead><tr><th>اليوم</th><th>فواتير</th><th>إجمالي</th></tr></thead><tbody>' +
          dayKeys.map(function(k){ return '<tr><td class="num">' + k.split('-').reverse().join('/') + '</td><td class="num">' + days[k].count + '</td><td class="num">' + App.money(days[k].total) + '</td></tr>'; }).join('') +
          '</tbody></table>' +
        '</div></div>' +
      '</div>';
  };

  App.addActions({
    'report-range': function(el, id){ App.reportRange = id; App.render(); }
  });
})();
