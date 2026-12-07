/* نظامي مطاعم — البيانات والحالة والتخزين */
(function(){
  var App = window.App = window.App || {};
  var KEY = 'nizami_resto_v1';

  /* ===== أرقام وفلوس: كل المبالغ بالقروش (عدد صحيح) ===== */
  App.p = function(egp){ return Math.round(Number(egp||0) * 100); };
  App.egp = function(piasters){ return (Number(piasters||0) / 100); };
  App.money = function(piasters){
    var v = App.egp(piasters);
    var s = Math.abs(v).toFixed(2);
    var parts = s.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (v < 0 ? '-' : '') + parts[0] + '.' + parts[1];
  };
  App.moneyInt = function(piasters){
    var v = Math.round(App.egp(piasters));
    var s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (v < 0 ? '-' : '') + s;
  };

  /* ===== تواريخ ===== */
  App.now = function(){ return Date.now(); };
  App.dayKey = function(ts){
    var d = new Date(ts == null ? Date.now() : ts);
    var m = String(d.getMonth()+1).padStart(2,'0'), dd = String(d.getDate()).padStart(2,'0');
    return d.getFullYear() + '-' + m + '-' + dd;
  };
  App.dateStr = function(ts){
    var d = new Date(ts); var m = String(d.getMonth()+1).padStart(2,'0'), dd = String(d.getDate()).padStart(2,'0');
    return dd + '/' + m + '/' + d.getFullYear();
  };
  App.timeStr = function(ts){
    var d = new Date(ts); var h = String(d.getHours()).padStart(2,'0'), mi = String(d.getMinutes()).padStart(2,'0');
    return h + ':' + mi;
  };
  App.dtStr = function(ts){ return App.dateStr(ts) + ' — ' + App.timeStr(ts); };
  App.sinceMin = function(ts){ return Math.max(0, Math.floor((Date.now() - ts) / 60000)); };

  /* ===== أدوات ===== */
  App.uid = function(pref){
    return (pref||'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2,7);
  };
  App.clone = function(o){ return JSON.parse(JSON.stringify(o)); };

  /* ===== الحالة ===== */
  App.state = null;

  App.save = function(){
    try { localStorage.setItem(KEY, JSON.stringify(App.state)); }
    catch(e){ console.warn('save failed', e); }
  };
  App.load = function(){
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { App.state = JSON.parse(raw); return true; }
    } catch(e){ console.warn('load failed', e); }
    return false;
  };
  App.resetDemo = function(){
    try { localStorage.removeItem(KEY); } catch(e){}
    App.state = App.seed();
    App.save();
  };

  /* ===== بيانات تجريبية ===== */
  App.seed = function(){
    var today = new Date(); today.setHours(0,0,0,0);
    var t0 = today.getTime();
    var H = 3600*1000, M = 60*1000;

    var users = [
      { id:'u_owner', name:'محمد الشاذلي', role:'owner',  pin:'1111', active:true },
      { id:'u_mgr',   name:'هدى محمود',    role:'manager',pin:'2222', active:true },
      { id:'u_cash',  name:'شيماء فتحي',   role:'cashier',pin:'3333', active:true }
    ];

    var zones = ['الصالة','التراس'];
    var tables = [];
    var i;
    for (i=1;i<=8;i++) tables.push({ id:'tb'+i, name:'طاولة ' + i, zone:'الصالة', seats: i<=4?2:4, active:true });
    for (i=9;i<=13;i++) tables.push({ id:'tb'+i, name:'طاولة ' + i, zone:'التراس', seats: 4, active:true });

    var stations = ['مشويات','مطبخ','بار'];

    var categories = [
      { id:'c_mez', name:'مقبلات وسلطات', sort:1 },
      { id:'c_grill', name:'مشويات', sort:2 },
      { id:'c_fish', name:'أسماك وجمبري', sort:3 },
      { id:'c_drinks', name:'مشروبات', sort:4 },
      { id:'c_sweet', name:'حلويات', sort:5 }
    ];

    var modGroups = [
      { id:'mg_done', name:'درجة التسوية', multi:false, required:true, options:[
        { name:'ميديوم', price:0 }, { name:'ويل دن', price:0 }, { name:'ريـر', price:0 }
      ]},
      { id:'mg_side', name:'إضافات', multi:true, required:false, options:[
        { name:'زيادة أرز', price:1500 }, { name:'زيادة طحينة', price:1000 },
        { name:'جبنة موزاريلا', price:2000 }, { name:'شطة', price:0 }, { name:'بدون بصل', price:0 }
      ]},
      { id:'mg_drink', name:'المشروب', multi:false, required:false, options:[
        { name:'ثلج', price:0 }, { name:'بدون ثلج', price:0 }, { name:'سكر زيادة', price:0 }, { name:'بدون سكر', price:0 }
      ]}
    ];

    function it(id, code, name, cat, price, cost, station, groups){
      return { id:id, code:code, name:name, cat:cat, price:App.p(price), cost:App.p(cost), station:station, groups:groups||[], active:true };
    }

    var items = [
      it('i01','MZ01','طحينة','c_mez',25,7,'مطبخ'),
      it('i02','MZ02','بابا غنوج','c_mez',30,9,'مطبخ'),
      it('i03','MZ03','سلطة خضراء','c_mez',25,6,'مطبخ'),
      it('i04','MZ04','حمص بالطحينة','c_mez',30,9,'مطبخ'),
      it('i05','MZ05','مخلل وليمون','c_mez',15,4,'مطبخ'),
      it('i06','MZ06','أرز صيادية','c_mez',45,14,'مطبخ'),
      it('i07','MZ07','بطاطس محمرة','c_mez',35,10,'مطبخ'),

      it('i10','GR01','كفتة مشوية','c_grill',180,95,'مشويات',['mg_done','mg_side']),
      it('i11','GR02','شيش طاووق','c_grill',190,98,'مشويات',['mg_side']),
      it('i12','GR03','كباب بلدي','c_grill',220,120,'مشويات',['mg_done','mg_side']),
      it('i13','GR04','ريش ضاني','c_grill',320,190,'مشويات',['mg_done','mg_side']),
      it('i14','GR05','نصف فرخة مشوية','c_grill',160,85,'مشويات',['mg_side']),

      it('i20','FS01','سمك بلطي مشوي','c_fish',140,80,'مشويات',['mg_side']),
      it('i21','FS02','دنيس مشوي','c_fish',220,130,'مشويات',['mg_side']),
      it('i22','FS03','قاروص مشوي','c_fish',260,150,'مشويات',['mg_side']),
      it('i23','FS04','جمبري مشوي','c_fish',320,190,'مشويات',['mg_side']),
      it('i24','FS05','كاليماري مقلي','c_fish',190,105,'مطبخ'),
      it('i25','FS06','سبيط مشوي','c_fish',200,110,'مشويات',['mg_side']),

      it('i30','DR01','شاي','c_drinks',15,2,'بار',['mg_drink']),
      it('i31','DR02','قهوة تركي','c_drinks',25,4,'بار',['mg_drink']),
      it('i32','DR03','بيبسي','c_drinks',20,9,'بار',['mg_drink']),
      it('i33','DR04','مياه معدنية','c_drinks',10,4,'بار'),
      it('i34','DR05','عصير مانجو','c_drinks',40,14,'بار',['mg_drink']),
      it('i35','DR06','ليمون بالنعناع','c_drinks',30,8,'بار',['mg_drink']),

      it('i40','SW01','أم علي','c_sweet',55,18,'مطبخ'),
      it('i41','SW02','رز بلبن','c_sweet',35,10,'مطبخ')
    ];

    var st = {
      restaurant: {
        name:'مطعم النخيل', branch:'شرم الشيخ — خليج نعمة',
        phone:'069 360 1122', address:'شارع السلام، خليج نعمة، شرم الشيخ',
        servicePct:12, taxPct:0, currency:'جنيه'
      },
      users:users, tables:tables, zones:zones, stations:stations,
      categories:categories, items:items, modGroups:modGroups,
      orders:[], shifts:[], audit:[],
      counters:{ order:100, invoice:1000 },
      settings:{ lateMinutes:12, managerVoid:true, discountLimitPct:10, blindClose:true }
    };

    App.state = st;

    /* ===== أوردرات مفتوحة على الطاولات ===== */
    function newOrder(opts){
      st.counters.order += 1;
      var o = {
        id: App.uid('o'), number: st.counters.order, type: opts.type || 'dine',
        tableId: opts.tableId || null, items: [], status:'open',
        openedAt: opts.openedAt || Date.now(), openedBy: opts.by || 'u_cash',
        cashierId: opts.by || 'u_cash',
        guestName: opts.guestName || '', phone: opts.phone || '', address: opts.address || '',
        driver:'', aggregator: opts.aggregator || '', commissionPct: opts.commissionPct || 0,
        discount: 0, discountPct: 0, paid: null, closedAt: null,
        note:'', voidReason:''
      };
      st.orders.push(o);
      return o;
    }
    function addLine(o, itemId, qty, mods, note, sent){
      var item = st.items.filter(function(x){ return x.id===itemId; })[0];
      if (!item) return;
      var modPrice = 0;
      (mods||[]).forEach(function(m){ modPrice += m.price||0; });
      o.items.push({
        id: App.uid('l'), itemId:item.id, name:item.name, code:item.code,
        price: item.price, mods: mods||[], modPrice: modPrice, qty: qty||1,
        note: note||'', station:item.station, sentAt: sent? (o.openedAt+60000) : null, voided:false
      });
    }

    var tNow = Date.now();
    /* طاولة 2: ضيوف جالسين من 22 دقيقة */
    var o1 = newOrder({ tableId:'tb2', openedAt: tNow - 22*M });
    addLine(o1,'i01',1,[],'',true); addLine(o1,'i10',2,[{name:'ميديوم',price:0},{name:'زيادة أرز',price:1500}],'بدون شطة',true);
    addLine(o1,'i30',2,[{name:'سكر زيادة',price:0}],'',true);

    /* طاولة 5: 3 ضيوف، أوردر لسه بيتكتب */
    var o2 = newOrder({ tableId:'tb5', openedAt: tNow - 8*M });
    addLine(o2,'i21',1,[{name:'ويل دن',price:0}],'سمكة كبيرة',true);
    addLine(o2,'i06',2,[],'',true);
    addLine(o2,'i32',3,[],'',false);

    /* طاولة 11 تراس: فاتورة في انتظار الدفع */
    var o3 = newOrder({ tableId:'tb11', openedAt: tNow - 48*M });
    addLine(o3,'i12',2,[{name:'ميديوم',price:0}],'',true);
    addLine(o3,'i07',1,[],'',true);
    addLine(o3,'i35',2,[],'',true);
    o3.status = 'bill';

    /* دليفري من طلبات */
    var o4 = newOrder({ type:'delivery', openedAt: tNow - 12*M, guestName:'أ. كريم سامي', phone:'0100 555 7711',
      address:'الهضبة — عمارة 12، الدور 3', aggregator:'طلبات', commissionPct:25 });
    addLine(o4,'i11',2,[],'',true); addLine(o4,'i04',1,[],'',true); addLine(o4,'i32',2,[],'',true);

    /* تيك أواي */
    var o5 = newOrder({ type:'takeaway', openedAt: tNow - 4*M, guestName:'أ. سيد' , phone:'0111 220 3344' });
    addLine(o5,'i14',1,[],'تغليف',true); addLine(o5,'i01',1,[],'',true);

    /* ===== أوردرات مغلقة النهاردة (فواتير محصلة) ===== */
    function closed(tableId, minsAgo, lines, method, by){
      var o = newOrder({ tableId: tableId, openedAt: tNow - minsAgo*M, by: by || 'u_cash', type: tableId ? 'dine' : 'takeaway', guestName: tableId ? '' : 'أ. سيد' });
      lines.forEach(function(l){ addLine(o, l[0], l[1], l[2]||[], '', true); });
      o.items.forEach(function(l){ l.sentAt = o.openedAt + 60000; });
      App.calc(o);
      o.status = 'closed';
      o.closedAt = o.openedAt + 35*M;
      st.counters.invoice += 1;
      o.invoiceNo = st.counters.invoice;
      o.paid = { method: method, tendered: o.total, change: 0 };
      return o;
    }
    closed('tb1', 300, [['i13',1,[{name:'ويل دن',price:0}]],['i01',1],['i30',2]], 'cash');
    closed('tb3', 265, [['i23',1],['i06',1],['i34',2]], 'card');
    closed('tb4', 210, [['i10',1],['i11',1],['i32',3],['i40',1]], 'cash');
    closed('tb7', 150, [['i22',1],['i03',1],['i33',2]], 'wallet');
    closed(null, 95, [['i11',2],['i35',1]], 'cash');
    closed('tb10', 60, [['i12',1],['i24',1],['i32',2]], 'card');

    /* ===== وردية مفتوحة ===== */
    st.shifts.push({
      id: App.uid('sh'), openedAt: t0 + 10*H, openedBy:'u_cash', openingFloat: App.p(500),
      expenses: [ { id: App.uid('ex'), at: t0 + 12*H + 30*M, reason:'خضار من السوق', amount: App.p(180), by:'u_cash' } ],
      closedAt: null, counted: null, expected: null, diff: null, closedBy: null
    });

    st.audit.push({ at: Date.now(), by:'system', text:'تم تجهيز بيانات تجريبية للنظام' });
    return st;
  };

  /* ===== الحساب: كل رقم على الشاشة بيطلع من هنا ===== */
  App.calc = function(order){
    var sub = 0, mods = 0;
    (order.items||[]).forEach(function(l){
      if (l.voided) return;
      sub += l.price * l.qty;
      mods += (l.modPrice||0) * l.qty;
    });
    var linesTotal = sub + mods;
    var disc = order.discount || 0;
    var afterDisc = Math.max(0, linesTotal - disc);
    var rest = App.state.restaurant || {};
    var svcPct = (order.servicePct != null ? order.servicePct : (rest.servicePct||0));
    var taxPct = (order.taxPct != null ? order.taxPct : (rest.taxPct||0));
    var service = Math.round(afterDisc * svcPct / 100);
    var tax = Math.round((afterDisc + service) * taxPct / 100);
    var total = afterDisc + service + tax;
    var commission = 0;
    if (order.type === 'delivery' && order.commissionPct){
      commission = Math.round(total * order.commissionPct / 100);
    }
    order.linesTotal = linesTotal; order.itemsTotal = sub; order.modsTotal = mods;
    order.servicePct = svcPct; order.taxPct = taxPct;
    order.service = service; order.tax = tax;
    order.total = total; order.commission = commission;
    order.net = total - commission - disc*0;
    return order;
  };
  App.calcAll = function(){ (App.state.orders||[]).forEach(function(o){ App.calc(o); }); };

  App.activeLines = function(order){
    return (order.items||[]).filter(function(l){ return !l.voided; });
  };

  /* ===== استعلامات ===== */
  App.openOrders = function(){
    return (App.state.orders||[]).filter(function(o){ return o.status !== 'closed' && o.status !== 'void'; });
  };
  App.tableOrder = function(tableId){
    var list = App.openOrders().filter(function(o){ return o.type==='dine' && o.tableId===tableId; });
    return list.length ? list[list.length-1] : null;
  };
  App.closedOrders = function(){
    return (App.state.orders||[]).filter(function(o){ return o.status==='closed'; });
  };
  App.currentShift = function(){
    var sh = (App.state.shifts||[]).filter(function(s){ return !s.closedAt; });
    return sh.length ? sh[sh.length-1] : null;
  };
  App.ordersInShift = function(shift){
    if (!shift) return [];
    return App.closedOrders().filter(function(o){ return o.closedAt >= shift.openedAt; });
  };
  App.ordersOnDay = function(dayKey){
    return App.closedOrders().filter(function(o){ return App.dayKey(o.closedAt) === dayKey; });
  };
  App.shiftTotals = function(shift){
    var res = { cash:0, card:0, wallet:0, total:0, orders:0, commission:0, discounts:0, service:0, expenses:0 };
    App.ordersInShift(shift).forEach(function(o){
      res.orders += 1;
      res.total += o.total || 0;
      res.discounts += o.discount || 0;
      res.service += o.service || 0;
      res.commission += o.commission || 0;
      var m = o.paid && o.paid.method;
      if (m === 'cash') res.cash += o.total || 0;
      else if (m === 'card') res.card += o.total || 0;
      else if (m === 'wallet') res.wallet += o.total || 0;
    });
    res.expenses = (shift.expenses||[]).reduce(function(a,e){ return a + e.amount; }, 0);
    res.expected = (shift.openingFloat||0) + res.cash - res.expenses;
    return res;
  };

  App.user = function(id){
    return (App.state.users||[]).filter(function(u){ return u.id===id; })[0] || null;
  };
  App.item = function(id){
    return (App.state.items||[]).filter(function(i){ return i.id===id; })[0] || null;
  };
  App.audit = function(text, by){
    App.state.audit.push({ at: Date.now(), by: by || (App.me && App.me.name) || 'system', text: text });
    if (App.state.audit.length > 400) App.state.audit.splice(0, 100);
  };
})();
