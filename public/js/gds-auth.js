(() => {
  'use strict';
  async function api(endpoint, body) {
    const response = await fetch('/api/auth/'+endpoint,{
      method:body===undefined?'GET':'POST',
      credentials:'same-origin', cache:'no-store',
      headers:body===undefined?{Accept:'application/json'}:{'Content-Type':'application/json',Accept:'application/json'},
      ...(body!==undefined?{body:JSON.stringify(body)}:{})
    });
    const json = await response.json().catch(()=>({}));
    if(!response.ok) throw Error(typeof json.message==='string'?json.message:'Yêu cầu thất bại (HTTP '+response.status+')');
    return json;
  }
  function status(form,message,error=false){
    const node=form.parentNode.querySelector('[data-auth-status]');
    if(node){node.textContent=message;node.style.color=error?'#b91c1c':'#166534';}
  }
  function startCooldown(btn, seconds = 60) {
    let left = seconds;
    const baseText = 'Gửi mã OTP';
    btn.disabled = true;
    btn.textContent = `Gửi lại (${left}s)`;
    const timer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(timer);
        btn.disabled = false;
        btn.textContent = baseText;
      } else {
        btn.textContent = `Gửi lại (${left}s)`;
      }
    }, 1000);
  }
  const login=document.querySelector('#loginForm');
  const forgot=document.querySelector('#forgotPasswordForm');
  const openForgot=document.querySelector('#openForgotPass');
  const backToLogin=document.querySelector('#backToLogin');
  if(openForgot&&login&&forgot){
    openForgot.addEventListener('click',e=>{
      e.preventDefault();
      login.style.display='none';
      forgot.style.display='block';
      status(forgot,'Nhập email để nhận mã OTP đặt lại mật khẩu.');
    });
  }
  if(backToLogin&&login&&forgot){
    backToLogin.addEventListener('click',e=>{
      e.preventDefault();
      forgot.style.display='none';
      login.style.display='block';
      status(login,'');
    });
  }
  const sendResetOtpBtn=document.querySelector('#sendResetOtpBtn');
  if(sendResetOtpBtn&&forgot){
    sendResetOtpBtn.addEventListener('click',async()=>{
      const email=forgot.elements.namedItem('email').value.trim();
      if(!email){status(forgot,'Vui lòng nhập email trước khi gửi mã OTP.',true);return;}
      sendResetOtpBtn.disabled=true;
      status(forgot,'Đang gửi mã OTP...');
      try{
        const res=await api('forgot-password/request-otp',{email});
        status(forgot,res.message||'Đã gửi mã OTP tới email của bạn.');
        startCooldown(sendResetOtpBtn,60);
      }catch(err){status(forgot,err.message,true);sendResetOtpBtn.disabled=false;}
    });
  }
  if(forgot)forgot.addEventListener('submit',async e=>{
    e.preventDefault();
    const submit=forgot.querySelector('button[type="submit"]');
    const newPassword=forgot.elements.namedItem('newPassword').value;
    const confirmPassword=forgot.elements.namedItem('confirmPassword').value;
    if(newPassword!==confirmPassword){status(forgot,'Hai mật khẩu mới không khớp',true);return;}
    submit.disabled=true;status(forgot,'Đang xác minh OTP và đặt lại mật khẩu...');
    try{
      const res=await api('forgot-password/reset',{
        email:forgot.elements.namedItem('email').value.trim(),
        otp:forgot.elements.namedItem('otp').value.trim(),
        newPassword,confirmPassword
      });
      status(forgot,res.message||'Đặt lại mật khẩu thành công.');
      setTimeout(()=>{
        forgot.reset();
        forgot.style.display='none';
        if(login)login.style.display='block';
      },1200);
    }catch(err){status(forgot,err.message,true);}finally{submit.disabled=false;}
  });
  if(login)login.addEventListener('submit',async e=>{
    e.preventDefault();const submit=login.querySelector('button[type="submit"]');submit.disabled=true;
    status(login,'Đang xác thực...');
    try{
      await api('login',{email:login.elements.namedItem('email').value.trim(),password:login.elements.namedItem('password').value});
      let target='index.html';
      try{
        const me=await api('me');
        const roles=me?.user?.roles||[];
        if(roles.some(r=>['admin','author','editor','reviewer','publisher'].includes(r))) target='admin.html';
      }catch{}
      status(login,'Đăng nhập thành công. Đang chuyển trang...');
      location.assign(target);
    }catch(err){status(login,err.message,true);}finally{submit.disabled=false;}
  });
  const register=document.querySelector('#registerForm');
  const sendRegisterOtpBtn=document.querySelector('#sendRegisterOtpBtn');
  if(sendRegisterOtpBtn&&register){
    sendRegisterOtpBtn.addEventListener('click',async()=>{
      const email=register.elements.namedItem('email').value.trim();
      if(!email){status(register,'Vui lòng nhập email trước khi gửi mã OTP.',true);return;}
      sendRegisterOtpBtn.disabled=true;
      status(register,'Đang gửi mã OTP xác minh...');
      try{
        const res=await api('register/request-otp',{email});
        status(register,res.message||'Đã gửi mã OTP tới email của bạn.');
        startCooldown(sendRegisterOtpBtn,60);
      }catch(err){status(register,err.message,true);sendRegisterOtpBtn.disabled=false;}
    });
  }
  if(register)register.addEventListener('submit',async e=>{
    e.preventDefault();const submit=register.querySelector('button[type="submit"]');
    if(register.elements.namedItem('password').value!==register.elements.namedItem('confirmPassword').value){status(register,'Hai mật khẩu không khớp',true);return;}
    submit.disabled=true;status(register,'Đang xác minh OTP và đăng ký...');
    try{
      await api('register',{displayName:register.elements.namedItem('displayName').value.trim(),email:register.elements.namedItem('email').value.trim(),otp:register.elements.namedItem('otp').value.trim(),password:register.elements.namedItem('password').value,confirmPassword:register.elements.namedItem('confirmPassword').value});
      status(register,'Đăng ký thành công. Chuyển sang đăng nhập...');
      setTimeout(()=>location.assign('login.html'),900);
    }catch(err){status(register,err.message,true);}finally{submit.disabled=false;}
  });
  const isStaticHost = typeof location !== 'undefined' && location.hostname.endsWith('.github.io');
  if (isStaticHost) {
    document.querySelectorAll('#loginForm, #registerForm, #forgotPasswordForm').forEach((f) => {
      status(f, 'Bản trình diễn tĩnh trên GitHub Pages chưa hỗ trợ đăng nhập/đăng ký (cần máy chủ backend). Bạn có thể quay lại Trang chủ để tra cứu.', true);
      f.querySelectorAll('button[type="submit"], button[data-otp-btn]').forEach((b) => { b.disabled = true; });
    });
  }
  const authLinks=document.querySelector('.auth-links');
  if(authLinks && !isStaticHost){
    api('me').then(({user})=>{
      authLinks.replaceChildren();
      const label=document.createElement('span');label.textContent='Xin chào, '+user.displayName+' ';
      const logout=document.createElement('button');logout.type='button';logout.textContent='Đăng xuất';
      logout.style.cssText='border:0;background:none;color:#1a365d;font:inherit;font-weight:700;cursor:pointer;text-decoration:underline';
      logout.addEventListener('click',async()=>{
        logout.disabled=true;
        try{await api('logout',{});location.reload();}catch(err){alert(err.message);logout.disabled=false;}
      });
      if(user.roles?.some(role=>['author','editor','reviewer','publisher','admin'].includes(role))){
        const admin=document.createElement('a');admin.href='./admin.html';admin.textContent='Quản trị nội dung';
        admin.style.margin='0 10px';authLinks.append(admin);
      }
      authLinks.append(label,logout);
    }).catch(()=>{});
  }
})();
