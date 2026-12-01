(function(){
  'use strict';
  const SUPABASE_URL='https://xgjnmhedqwehxgwnlggo.supabase.co';
  const SUPABASE_KEY='sb_publishable_p_Y0qsHy4W4cv5f--pprEg_5Bdq1-kt';
  const requested=new URLSearchParams(location.search).get('page')||'main';
  const PAGE_SLUG=/^(main|page[1-9][0-9]*)$/.test(requested)?requested:'main';
  let step=1;
  const formPage=document.body.dataset.formPage==='true';
  const prefectures=['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];
  const modal=document.createElement('div');modal.className='f-modal';modal.id='fModal';modal.innerHTML=`<section class="f-dialog" role="dialog" aria-modal="true" aria-label="お申し込みフォーム"><header class="f-head"><strong>かんたんお申し込み</strong><button class="f-close" type="button" aria-label="閉じる">×</button></header><div class="f-body"><div class="f-progress"><span></span><span></span><span></span></div><form id="fForm" novalidate>
  <div class="f-panel" data-step="1"><h2 class="f-title">基本情報をご入力ください</h2><p class="f-desc">入力は約1分で完了します。担当者より確認のご連絡を差し上げます。</p><div class="f-grid"><label class="f-field"><span>お名前</span><input name="name" autocomplete="name" required placeholder="山田 太郎"></label><label class="f-field"><span>年齢</span><input name="age" inputmode="numeric" required placeholder="例：35"></label><label class="f-field"><span>LINE ID</span><input name="line_id" required placeholder="LINE ID"></label><label class="f-field"><span>電話番号</span><input name="phone" type="tel" autocomplete="tel" required placeholder="090-1234-5678"></label></div><div class="f-privacy"><b>✓</b><span>ご入力いただいたお名前・電話番号などの情報は、資格確認およびお申し込みに関するご連絡のみに使用し、プライバシーポリシーに基づき適切に管理します。ご本人の同意なく、本サービスと関係のない目的には使用しません。</span></div></div>
  <div class="f-panel" data-step="2"><h2 class="f-title">お申し込み内容</h2><p class="f-desc">審査に必要な情報をご入力ください。</p><div class="f-grid"><label class="f-field full"><span>本人確認番号</span><input name="id_number" required autocomplete="off" placeholder="本人確認書類の番号"></label><label class="f-field"><span>お住まいの都道府県</span><select name="residence" required><option value="">選択してください</option>${prefectures.map(x=>`<option>${x}</option>`).join('')}</select></label><label class="f-field"><span>ご希望金額</span><select name="apply_amount" required><option value="">選択してください</option><option>50万円〜100万円</option><option>100万円〜150万円</option><option>150万円〜250万円</option><option>250万円〜500万円</option><option>500万円以上</option></select></label><div class="f-field full"><span>ご利用目的</span><div class="f-options">${['医療費','車検・修理','引越し費用','資格・教育','冠婚葬祭','家電買い替え'].map((x,i)=>`<label><input type="radio" name="apply_type" value="${x}" ${i===0?'required':''}><span>${x}</span></label>`).join('')}</div></div></div></div>
  <div class="f-panel" data-step="3"><h2 class="f-title">お振込先の確認</h2><p class="f-desc">内容を確認後、担当者よりご連絡します。</p><div class="f-grid"><label class="f-field full"><span>振込先銀行</span><select name="payout_bank" required><option value="">選択してください</option>${['ゆうちょ銀行','三菱UFJ銀行','三井住友銀行','みずほ銀行','楽天銀行','PayPay銀行','住信SBIネット銀行','その他'].map(x=>`<option>${x}</option>`).join('')}</select></label><div class="f-field full"><span>口座の利用制限・凍結</span><div class="f-options"><label><input type="radio" name="warning_account" value="なし" required><span>なし</span></label><label><input type="radio" name="warning_account" value="あり"><span>あり</span></label></div></div></div></div>
  <div class="f-panel" data-step="4"><div class="f-success"><div class="f-success-icon">✓</div><h2>お申し込みを受け付けました</h2><p>下のボタンから担当者のLINEを追加し、融資手続きを進めてください。</p><div class="f-code" id="fCode"></div><a class="f-line" id="fLine" hidden style="display:none">担当者のLINEを追加する</a><p id="fLineHelp" role="status">LINEの連絡先を読み込んでいます…</p></div></div>
  <div class="f-error" id="fError"></div><div class="f-actions"><button class="f-btn f-back" type="button">戻る</button><button class="f-btn f-next" type="button">次へ</button></div></form></div></section>`;
  document.body.appendChild(modal);
  const form=modal.querySelector('#fForm'),error=modal.querySelector('#fError'),back=modal.querySelector('.f-back'),next=modal.querySelector('.f-next');
  function setLineContact(config) {
    const button=modal.querySelector('#fLine');
    const help=modal.querySelector('#fLineHelp');
    const id=String(config?.line_id || '').trim();
    let url;
    try {
      url=new URL(String(config?.line_url || '').trim());
      if (url.protocol !== 'https:' || !['lin.ee','line.me'].includes(url.hostname) ||
          url.username || url.password || url.port || url.pathname === '/') url=undefined;
      if (url?.hostname === 'line.me' && /^\/R\/ti\/p\/@[a-z0-9_.-]+\/?$/i.test(url.pathname)) {
        url.pathname=url.pathname.replace('@','%40');
      }
    } catch {}
    if (!url && /^@[a-z0-9_.-]+$/i.test(id)) {
      url=new URL('https://line.me/R/ti/p/'+encodeURIComponent(id));
    }
    if (url) {
      button.href=url.href;
      button.hidden=false;
      button.style.removeProperty('display');
    }
    help.textContent=id
      ? 'LINEが開かない場合は、LINEアプリで「'+id+'」を検索してください。'
      : url
        ? 'LINEが開かない場合は、このページをSafariまたはChromeで開いてください。'
        : 'LINEの連絡先を読み込めませんでした。ページを閉じずに、下のボタンで再試行してください。';
    if (!url) {
      const retry=document.createElement('button');
      retry.type='button';
      retry.className='f-btn';
      retry.textContent='LINEの連絡先を再読み込み';
      retry.onclick=()=>{help.textContent='LINEの連絡先を読み込んでいます…';settings(true)};
      help.appendChild(retry);
    }
  }
  function update(){modal.querySelectorAll('.f-panel').forEach(x=>x.classList.toggle('on',Number(x.dataset.step)===step));modal.querySelectorAll('.f-progress span').forEach((x,i)=>x.classList.toggle('on',i<step));back.style.display=step===1||step===4?'none':'';next.style.display=step===4?'none':'';next.textContent=step===3?'申し込む':'次へ';error.classList.remove('on')}
  function open(){step=1;update();modal.classList.add('is-open');document.documentElement.style.overflow=formPage?'':'hidden'}
  function close(){if(formPage){location.href='./landing.html?page='+encodeURIComponent(PAGE_SLUG);return}modal.classList.remove('is-open');document.documentElement.style.overflow=''}
  function valid(){const panel=modal.querySelector(`.f-panel[data-step="${step}"]`);const fields=[...panel.querySelectorAll('input,select')];for(const el of fields){if(!el.checkValidity()){el.reportValidity();return false}}return true}
  document.addEventListener('click',function(e){const b=e.target.closest('a,button');if(!b||modal.contains(b)||formPage)return;const text=(b.textContent||'').replace(/\s/g,'');if(text.includes('お申し込み')||text.includes('申し込む')||text.includes('今すぐ')){e.preventDefault();e.stopImmediatePropagation();location.href='./form.html?page='+encodeURIComponent(PAGE_SLUG)}},true);
  modal.querySelector('.f-close').onclick=close;modal.addEventListener('click',e=>{if(e.target===modal)close()});back.onclick=()=>{if(step>1){step--;update()}};
  next.onclick=async()=>{if(!valid())return;if(step<3){step++;update();return}next.disabled=true;next.textContent='送信中…';const fd=new FormData(form),id=crypto.randomUUID();const payload={id,page_slug:PAGE_SLUG,apply_type:fd.get('apply_type'),apply_amount:fd.get('apply_amount'),name:fd.get('name'),age:fd.get('age'),residence:fd.get('residence'),line_id:fd.get('line_id'),phone:fd.get('phone'),id_number:fd.get('id_number'),payout_bank:fd.get('payout_bank'),warning_account:fd.get('warning_account'),source_url:location.href,user_agent:navigator.userAgent,status:'new'};try{const r=await fetch(SUPABASE_URL+'/rest/v1/f_subsidy_leads',{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(payload)});if(!r.ok)throw new Error(await r.text());document.querySelector('#fCode').textContent='受付番号 F-'+id.slice(0,8).toUpperCase();step=4;update();if(typeof fbq==='function'){fbq('track','Lead',{page_slug:PAGE_SLUG});fbq('track','CompleteRegistration')}}catch(err){console.error(err);error.textContent='現在送信できません。通信環境をご確認のうえ、もう一度お試しください。';error.classList.add('on')}finally{next.disabled=false;next.textContent='申し込む'}};
  async function settings(contactOnly=false){let contactLoaded=false;try{const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/get_f_page_config',{method:'POST',signal:AbortSignal.timeout(8000),headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({target_slug:PAGE_SLUG})});if(!r.ok)throw new Error('Page config unavailable');const x=await r.json();if(formPage){setLineContact(x);contactLoaded=true}if(contactOnly)return;const pixels=Array.isArray(x&&x.pixel_ids)?x.pixel_ids:[];pixels.map(v=>typeof v==='string'?{id:v,enabled:true}:v).filter(v=>v&&v.id&&v.enabled!==false&&(v.platform||'facebook')==='facebook').forEach(v=>{if(typeof window.fbq==='undefined'){window.fbq=function(){fbq.callMethod?fbq.callMethod.apply(fbq,arguments):fbq.queue.push(arguments)};fbq.queue=[];fbq.loaded=true;fbq.version='2.0';const s=document.createElement('script');s.async=true;s.src='https://connect.facebook.net/en_US/fbevents.js';document.head.appendChild(s)}fbq('init',String(v.id).trim())});if(typeof window.fbq==='function')fbq('track','PageView')}catch(e){if(formPage&&!contactLoaded)setLineContact(null);console.warn('settings unavailable')}}
  if(formPage){document.documentElement.classList.add('form-page');open()}else{update()}
  settings();
})();
