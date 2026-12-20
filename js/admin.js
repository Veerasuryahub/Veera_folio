import { supabase } from './supabase-client.js';
(function () {
  'use strict';
  const ADMIN_EMAIL = 'veerasurya39@gmail.com';
  const loginForm = document.getElementById('loginForm');
  const loginPanel = document.getElementById('adminLogin');
  const dashboard = document.getElementById('adminDashboard');
  const loginError = document.getElementById('loginError');
  const logoutBtn = document.getElementById('logoutBtn');
  const msgContainer = document.getElementById('messagesContainer');
  const msgCount = document.getElementById('messageCount');
  const noMessages = document.getElementById('noMessages');
  const toast = document.getElementById('toast');
  const resetPanel = document.getElementById('passwordResetPanel');
  const resetForm = document.getElementById('passwordResetForm');
  function notify(message, type) {
    if (!toast) return;
    toast.textContent = message; toast.className = 'toast ' + (type || '') + ' show';
    window.setTimeout(() => toast.classList.remove('show'), 3500);
  }
  function loginProblem(message) { loginError.textContent = message; loginError.style.display = 'block'; }
  function showLogin() { loginPanel.classList.remove('hidden'); dashboard.classList.remove('active'); }
  function showDashboard() { loginPanel.classList.add('hidden'); dashboard.classList.add('active'); }
  function textNode(tag, cls, value) { const el=document.createElement(tag); el.className=cls; el.textContent=value || ''; return el; }
  function renderMessage(item) {
    const card=document.createElement('article'); card.className='message-card';
    const header=document.createElement('div'); header.className='message-card__header';
    header.append(textNode('span','message-card__sender',item.name), textNode('span','message-card__date',new Date(item.created_at).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})));
    const email=textNode('p','message-card__email',item.email), body=textNode('p','message-card__body',item.message);
    const actions=document.createElement('div'); actions.style.cssText='display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;';
    const read=document.createElement('button'); read.className='btn btn-outline'; read.type='button'; read.textContent=item.is_read?'Mark unread':'Mark read';
    read.addEventListener('click',()=>updateMessage(item.id,{is_read:!item.is_read}));
    const del=document.createElement('button'); del.className='btn btn-outline'; del.type='button'; del.textContent='Delete';
    del.addEventListener('click',()=>deleteMessage(item.id)); actions.append(read,del);
    if(!item.is_read) card.style.borderLeft='3px solid var(--accent, #8b7355)';
    card.append(header,email,body,actions); return card;
  }
  async function loadMessages() {
    msgCount.textContent='Loading messages...';
    const {data,error}=await supabase.from('contact_messages').select('id,name,email,message,is_read,created_at').order('created_at',{ascending:false}).limit(100);
    if(error){console.error(error);msgCount.textContent='Unable to load messages';notify('Could not load inbox. Check your admin account and database policies.','error');return;}
    const items=data||[], unread=items.filter(x=>!x.is_read).length;
    msgCount.textContent=items.length+' messages · '+unread+' unread';
    msgContainer.replaceChildren(...items.map(renderMessage)); noMessages.style.display=items.length?'none':'block';
  }
  async function updateMessage(id, changes) {
    const {error}=await supabase.from('contact_messages').update(changes).eq('id',id);
    if(error){notify('Could not update this message.','error');return;} await loadMessages();
  }
  async function deleteMessage(id) {
    if(!window.confirm('Delete this contact message permanently?')) return;
    const {error}=await supabase.from('contact_messages').delete().eq('id',id);
    if(error){notify('Could not delete this message.','error');return;}
    notify('Message deleted.','success'); await loadMessages();
  }
  document.querySelectorAll('.password-visibility').forEach(toggle=>{
    toggle.addEventListener('click',()=>{
      const input=document.getElementById(toggle.dataset.passwordTarget);
      const visible=input.type==='password';
      input.type=visible?'text':'password';
      toggle.setAttribute('aria-pressed',String(visible));
      toggle.setAttribute('aria-label',visible?'Hide password':'Show password');
      toggle.innerHTML=visible
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10.7 10.7 0 0 0 4-.8"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
    });
  });
  const otpPanel=document.getElementById('otpPanel');
  const otpForm=document.getElementById('otpForm');
  const otpStatus=(message)=>loginProblem(message);
  async function sendAdminOtp(){
    const email=document.getElementById('adminUsername').value.trim().toLowerCase();
    loginError.style.display='none';
    if(email!==ADMIN_EMAIL){otpStatus('Enter your authorized admin email address first.');return;}
    const buttons=[document.getElementById('sendOtpBtn'),document.getElementById('resendOtpBtn')];
    buttons.forEach(button=>{if(button)button.disabled=true;});
    try{
      const {error}=await supabase.auth.signInWithOtp({email,options:{shouldCreateUser:false}});
      if(error) throw error;
      otpPanel.style.display='block';
      notify('A sign-in code was requested. Check your inbox and spam folder.','success');
      document.getElementById('adminOtp').focus();
    }catch(error){
      console.error('Admin OTP request failed:',error);
      if(error.code==='over_email_send_rate_limit'||error.status===429){otpStatus('Supabase has temporarily rate-limited email delivery. Please wait before requesting another code; repeated requests will extend the wait.');}
      else{otpStatus('Could not send the sign-in code. Check Supabase email provider and OTP email template settings.');}
    }finally{buttons.forEach(button=>{if(button)button.disabled=false;});}
  }
  document.getElementById('sendOtpBtn').addEventListener('click',sendAdminOtp);
  document.getElementById('resendOtpBtn').addEventListener('click',sendAdminOtp);
  otpForm.addEventListener('submit',async(event)=>{
    event.preventDefault();
    const email=document.getElementById('adminUsername').value.trim().toLowerCase();
    const token=document.getElementById('adminOtp').value.trim();
    if(email!==ADMIN_EMAIL){otpStatus('The admin email address changed. Enter the authorized email and request a new code.');return;}
    if(!/^[0-9]{6}$/.test(token)){otpStatus('Enter the six-digit code from your email.');return;}
    const button=otpForm.querySelector('button[type="submit"]');button.disabled=true;button.textContent='Verifying...';
    try{
      const {error}=await supabase.auth.verifyOtp({email,token,type:'email'});
      if(error) throw error;
      otpForm.reset();otpPanel.style.display='none';
    }catch(error){
      console.error('Admin OTP verification failed:',error);
      otpStatus('The code is invalid or expired. Request a fresh code and try again.');
    }finally{button.disabled=false;button.textContent='Verify and Sign In';}
  });
  loginForm.addEventListener('submit',async(event)=>{
    event.preventDefault(); loginError.style.display='none';
    const email=document.getElementById('adminUsername').value.trim().toLowerCase();
    const password=document.getElementById('adminPassword').value;
    if(email!==ADMIN_EMAIL){loginProblem('This email is not authorized for the portfolio inbox.');return;}
    const button=loginForm.querySelector('button[type="submit"]'); button.disabled=true;
    try { const {error}=await supabase.auth.signInWithPassword({email,password}); if(error) throw error; }
    catch(error){console.error(error);loginProblem('Sign-in failed. Check your password and confirm the admin account exists in Supabase.');}
    finally{button.disabled=false;}
  });
  document.getElementById('resetPasswordBtn').addEventListener('click',async()=>{
    const email=document.getElementById('adminUsername').value.trim().toLowerCase();
    if(email!==ADMIN_EMAIL){loginProblem('Enter your authorized admin email first.');return;}
    const button=document.getElementById('resetPasswordBtn'); button.disabled=true;
    try {
      const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+'/admin.html'});
      if(error) throw error; notify('Password reset email requested. Check your inbox and spam folder.','success');
    } catch(error){console.error(error);loginProblem('Could not send a reset email. Check Supabase Auth email and redirect URL settings.');}
    finally{button.disabled=false;}
  });
  resetForm.addEventListener('submit',async(event)=>{
    event.preventDefault(); const password=document.getElementById('newAdminPassword').value;
    if(password.length<10){notify('Use at least 10 characters for your new password.','error');return;}
    const {error}=await supabase.auth.updateUser({password});
    if(error){notify('Password update failed. Request a new reset email.','error');return;}
    resetForm.reset(); resetPanel.style.display='none'; notify('Password updated successfully.','success');
  });
  const changePasswordForm = document.getElementById('changePasswordForm');
  const changePasswordToggle = document.getElementById('togglePasswordForm');
  const changePasswordStatus = document.getElementById('passwordChangeStatus');
  changePasswordToggle.addEventListener('click',()=>{
    const opening=changePasswordForm.style.display==='none';
    changePasswordForm.style.display=opening?'block':'none';
    changePasswordToggle.textContent=opening?'Hide':'Change password';
    changePasswordStatus.textContent='';
  });
  document.getElementById('cancelPasswordChange').addEventListener('click',()=>{
    changePasswordForm.reset();
    changePasswordForm.style.display='none';
    changePasswordToggle.textContent='Change password';
    changePasswordStatus.textContent='';
  });
  changePasswordForm.addEventListener('submit',async(event)=>{
    event.preventDefault();
    const currentPassword=document.getElementById('currentAdminPassword').value;
    const newPassword=document.getElementById('newAdminPassword').value;
    const confirmPassword=document.getElementById('confirmAdminPassword').value;
    const submit=changePasswordForm.querySelector('button[type="submit"]');
    changePasswordStatus.style.color='var(--error)';
    if(newPassword.length<12){changePasswordStatus.textContent='Choose a password with at least 12 characters.';return;}
    if(newPassword!==confirmPassword){changePasswordStatus.textContent='The new passwords do not match.';return;}
    if(currentPassword===newPassword){changePasswordStatus.textContent='Choose a password different from your current password.';return;}
    submit.disabled=true; submit.textContent='Updating...';
    try{
      const {data,error:authError}=await supabase.auth.getUser();
      if(authError||!data.user||data.user.email!==ADMIN_EMAIL) throw new Error('Your admin session could not be verified. Sign in again.');
      const {error:verifyError}=await supabase.auth.signInWithPassword({email:ADMIN_EMAIL,password:currentPassword});
      if(verifyError) throw new Error('Your current password is incorrect.');
      const {error:updateError}=await supabase.auth.updateUser({password:newPassword});
      if(updateError) throw updateError;
      changePasswordForm.reset();
      changePasswordForm.style.display='none';
      changePasswordToggle.textContent='Change password';
      changePasswordStatus.style.color='var(--success, #16834a)';
      changePasswordStatus.textContent='Password updated successfully.';
      notify('Admin password updated successfully.','success');
    }catch(error){
      console.error('Admin password change failed:',error);
      changePasswordStatus.textContent=error.message||'Could not update password. Please try again.';
    }finally{
      submit.disabled=false;submit.textContent='Update password';
    }
  });
  logoutBtn.addEventListener('click',async()=>{await supabase.auth.signOut();showLogin();notify('Signed out.','success');});
  supabase.auth.onAuthStateChange((event,session)=>{
    if(event==='PASSWORD_RECOVERY'){resetPanel.style.display='block';showLogin();return;}
    const user=session&&session.user;
    if(user&&user.email===ADMIN_EMAIL){showDashboard();window.setTimeout(()=>loadMessages(),0);}
    else{if(user) window.setTimeout(()=>supabase.auth.signOut(),0);showLogin();}
  });
})();
