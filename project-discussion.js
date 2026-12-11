(() => {
  const states = new Map();
  const labels = {pending:'Waiting for the project owner to review your application.',needs_info:'The owner has requested more information.',grant_pending:'Approved. Private channel access is being set up.',approved:'You have joined the project team.',rejected:'Your application was declined.',revoke_pending:'Your workspace access is being removed.',revoked:'Your project membership has ended.'};
  function setup(dialog) {
    const state = {dialog, api:dialog.dataset.applicationApi, auth:null, popup:null, application:null};
    states.set(dialog,state);
    const q = selector => dialog.querySelector(selector);
    const message = text => {q('[data-application-message]').textContent=text;};
    async function api(method='GET', data, suffix='') {
      const response=await fetch(`${state.api}/api/projects/${dialog.dataset.project}${suffix}`,{
        method, credentials:'omit', headers:{Authorization:`Bearer ${state.auth.token}`,...(data?{'Content-Type':'application/x-www-form-urlencoded'}:{})},
        body:data?new URLSearchParams({...data,csrf:state.auth.csrf}):undefined
      });
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to complete this request. Please try again.');
      return result;
    }
    function show(result) {
      state.application=result.application;
      const a=result.application;
      q('[data-application-form]').hidden=!!a||!!result.reviewer;
      q('[data-application-result]').hidden=!a;
      if(result.reviewer){message('You manage this project. Use the review inbox to review applications.');return;}
      if(!a){message(`Connected as ${result.username}. Your answers go only to this project's reviewers.`);q('.collab-submit').disabled=false;return;}
      message(`Application for ${result.username}`);
      q('[data-application-status]').textContent=labels[a.status]||a.status;
      q('[data-application-question]').textContent=a.question||a.decision_note||'';
      q('[data-application-answer]').hidden=a.status!=='needs_info';
      const link=q('[data-private-workspace]');link.hidden=!a.workspace_url;
      if(a.workspace_url)link.href=a.workspace_url;else link.removeAttribute('href');
    }
    async function refresh(){try{show(await api());}catch(error){message(error.message);}}
    q('[data-application-login]').addEventListener('click',()=>{
      if(!state.api)return;
      state.popup=window.open(`${state.api}/auth/login?next=${encodeURIComponent('/popup/'+dialog.dataset.project)}`,'yulin-discord-login','popup,width=500,height=740');
      message(state.popup?'Complete Discord sign-in in the login window. Your form stays here.':'Allow the login popup, then try again. Your form stays here.');
    });
    window.addEventListener('message',event=>{
      if(!state.popup||event.source!==state.popup||event.origin!==state.api||event.data?.type!=='yulin-auth')return;
      if(!/^[a-f0-9]{64}$/.test(event.data.token||'')||!/^[a-f0-9]{64}$/.test(event.data.csrf||''))return;
      state.auth={token:event.data.token,csrf:event.data.csrf};
      state.popup=null;q('[data-application-login]').textContent='Reconnect Discord';refresh();
    });
    q('[data-application-form]').addEventListener('submit',async event=>{
      event.preventDefault();
      if(!state.auth){message(state.api?'Connect Discord before submitting.':'Applications are not open yet. Nothing has been sent.');return;}
      const button=q('[data-application-form] button[type=submit]');button.disabled=true;
      try{show(await api('POST',Object.fromEntries(new FormData(event.target))));}
      catch(error){message(error.message);button.disabled=false;}
    });
    q('[data-application-answer]').addEventListener('submit',async event=>{
      event.preventDefault();const button=event.target.querySelector('button');button.disabled=true;
      try{show(await api('POST',{answer:new FormData(event.target).get('answer'),revision:state.application.revision},'/answer'));event.target.reset();}
      catch(error){message(error.message);}finally{button.disabled=false;}
    });
    q('[data-application-refresh]').addEventListener('click',refresh);
    dialog.addEventListener('close',()=>state.trigger?.focus());
    dialog.addEventListener('click',event=>{
      if(event.target!==dialog)return;const b=dialog.getBoundingClientRect();
      if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)dialog.close();
    });
    return state;
  }
  // Delegation keeps every card usable, including future dynamically inserted cards.
  document.addEventListener('click',event=>{
    const trigger=event.target.closest('[data-project-discussion]');
    if(!trigger||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const dialog=document.getElementById(trigger.getAttribute('aria-controls'));
    if(!dialog||typeof dialog.showModal!=='function')return;
    event.preventDefault();const state=states.get(dialog)||setup(dialog);state.trigger=trigger;dialog.showModal();
  });
})();
