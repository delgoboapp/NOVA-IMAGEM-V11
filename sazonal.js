/* Nova Imagem V18.2.6 — enfeite do logo conforme a época (automático, pelo horário de Brasília).
   Novembro: laço do Novembro Azul.  1º de dezembro a 6 de janeiro: guirlanda de Natal.
   Fora dessas datas o logo fica normal. Nada para tirar ou colocar à mão. */
(function () {
  'use strict';
  let m, d;
  try {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', month: 'numeric', day: 'numeric' }).formatToParts(new Date());
    m = +p.find(x => x.type === 'month').value; d = +p.find(x => x.type === 'day').value;
  } catch (_) { const n = new Date(); m = n.getMonth() + 1; d = n.getDate(); }

  let cls = null, rotulo = '';
  if (m === 11) { cls = 'november-ribbon'; rotulo = 'Novembro Azul'; }
  else if (m === 12 || (m === 1 && d <= 6)) { cls = 'natal-guirlanda'; rotulo = 'Boas festas'; }
  if (!cls) return;

  if (cls === 'natal-guirlanda') {
    const st = document.createElement('style');
    st.textContent = '.natal-guirlanda{display:inline-block;width:20px;height:20px;margin-left:8px;vertical-align:middle;transform:translateY(-1px);' +
      'background:center/contain no-repeat url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E%3Ccircle cx=\'12\' cy=\'11\' r=\'7.5\' fill=\'none\' stroke=\'%232f6b4f\' stroke-width=\'4.2\'/%3E%3Ccircle cx=\'12\' cy=\'11\' r=\'7.5\' fill=\'none\' stroke=\'%233f8a63\' stroke-width=\'2\' stroke-dasharray=\'2.2 2.6\'/%3E%3Ccircle cx=\'6.2\' cy=\'7.6\' r=\'1.1\' fill=\'%23c8513b\'/%3E%3Ccircle cx=\'17.6\' cy=\'7.2\' r=\'1.1\' fill=\'%23c8513b\'/%3E%3Ccircle cx=\'12\' cy=\'3.6\' r=\'1.1\' fill=\'%23c8513b\'/%3E%3Ccircle cx=\'5.2\' cy=\'13.4\' r=\'1.1\' fill=\'%23c8513b\'/%3E%3Ccircle cx=\'18.8\' cy=\'13\' r=\'1.1\' fill=\'%23c8513b\'/%3E%3Cpath d=\'M12 18.2l-4.2 2.6.6-4.4zM12 18.2l4.2 2.6-.6-4.4z\' fill=\'%23b3412e\'/%3E%3Cpath d=\'M11 18.4l-1.6 5 1.8-.9zM13 18.4l1.6 5-1.8-.9z\' fill=\'%23a63a28\'/%3E%3Ccircle cx=\'12\' cy=\'18.2\' r=\'1.5\' fill=\'%23c8513b\'/%3E%3C/svg%3E")}' +
      '.site-brand .natal-guirlanda{width:19px;height:19px;margin-left:6px}.login-wordmark .natal-guirlanda{width:24px;height:24px;margin-left:10px}';
    document.head.appendChild(st);
  }
  const por = el => {
    if (!el || el.querySelector('.' + cls)) return;
    const s = document.createElement('span');
    s.className = cls; s.setAttribute('aria-label', rotulo); s.title = rotulo;
    el.appendChild(document.createTextNode(' ')); el.appendChild(s);
  };
  const aplicar = () => { por(document.querySelector('.site-brand strong')); por(document.querySelector('.login-wordmark')); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aplicar); else aplicar();
})();
