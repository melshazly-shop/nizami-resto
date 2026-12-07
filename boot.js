/* نظامي مطاعم — التشغيل والاختصارات */
(function(){
  var App = window.App;

  App.shortcut = function(name){
    var o = App.curOrder();
    switch(name){
      case 'search':
        var s = document.getElementById('order-search'); if (s) { s.focus(); s.select(); }
        break;
      case 'discount': if (o) App.actions['discount'](); break;
      case 'pay': if (o) App.payModal(o.id); break;
      case 'save-print':
        if (o) {
          var n = 0;
          (o.items||[]).forEach(function(l){ if (!l.sentAt && !l.voided) { l.sentAt = Date.now(); n++; } });
          App.save();
          App.printHtml(App.ticketHtml(o));
          App.render();
          App.toast(n ? 'اتبعت للمطبخ واتطبع' : 'اتطبع تيكت', 'ok');
        }
        break;
      case 'refresh': App.render(); break;
      case 'void':
        if (o) {
          var lines = App.activeLines(o);
          if (lines.length) App.actions['line-void']({ getAttribute:function(){ return lines[lines.length-1].id; } }, lines[lines.length-1].id);
        }
        break;
      case 'drawer': App.go('shift'); break;
      case 'back': App.go('tables'); break;
      case 'new': App.go('tables'); break;
    }
  };

  function boot(){
    if (!App.load()) { App.state = App.seed(); App.save(); }
    App.calcAll();
    var params = new URLSearchParams(location.search);
    var demo = params.get('demo');
    if (demo) {
      var u = App.state.users.filter(function(x){ return x.role===demo || x.id===demo; })[0];
      if (u) App.me = u;
    }
    App.parseHash();
    if (!App.me) App.route = { name:'login', param:null };
    App.render();
    /* تحديث الساعة في الشريط العلوي كل دقيقة */
    setInterval(function(){
      var chips = document.querySelectorAll('.top .chip.brand');
      if (chips.length) chips[0].textContent = App.dateStr(Date.now()) + ' — ' + App.timeStr(Date.now());
    }, 30000);
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('sw.js').catch(function(){});
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

