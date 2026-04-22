document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const loginStep1 = document.getElementById('loginStep1');
    const loginStep2 = document.getElementById('loginStep2');
    const errorMessage = document.getElementById('errorMessage');
    const verify2faBtn = document.getElementById('verify2faBtn');
    const backToLogin = document.getElementById('backToLogin');
    const registerLink = document.getElementById('registerLink');

    let currentUsername = '';

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const submitBtn = loginForm.querySelector('button[type="submit"]');

        errorMessage.style.display = 'none';
        submitBtn.disabled = true;
        submitBtn.textContent = 'جاري التحقق...';

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (response.ok) {
                if (data.requires2FA) {
                    currentUsername = data.username;
                    loginStep1.style.display = 'none';
                    loginStep2.style.display = 'block';
                    registerLink.style.display = 'none';
                } else {
                    // This fallback is only if 2FA was disabled server-side
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('role', data.role);
                    window.location.href = data.role === 'Admin' ? '/admin.html' : '/';
                }
            } else {
                errorMessage.textContent = 'اسم المستخدم أو كلمة المرور غير صحيحة.';
                errorMessage.style.display = 'block';
            }
        } catch (error) {
            console.error('Login error:', error);
            errorMessage.textContent = 'حدث خطأ في الاتصال بالسيرفر.';
            errorMessage.style.display = 'block';
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'دخول';
        }
    });

    verify2faBtn.addEventListener('click', async () => {
        const code = document.getElementById('twoFactorCode').value;
        
        if (!code) {
            errorMessage.textContent = 'يرجى إدخال كود التحقق.';
            errorMessage.style.display = 'block';
            return;
        }

        errorMessage.style.display = 'none';
        verify2faBtn.disabled = true;
        verify2faBtn.textContent = 'جاري التحقق من الكود...';

        try {
            const response = await fetch('/api/verify-2fa', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username: currentUsername, code: code })
            });

            const data = await response.json();

            if (response.ok) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('role', data.role);
                window.location.href = data.role === 'Admin' ? '/admin.html' : '/';
            } else {
                errorMessage.textContent = data.message || 'كود التحقق غير صحيح.';
                errorMessage.style.display = 'block';
            }
        } catch (error) {
            console.error('2FA error:', error);
            errorMessage.textContent = 'حدث خطأ أثناء التحقق.';
            errorMessage.style.display = 'block';
        } finally {
            verify2faBtn.disabled = false;
            verify2faBtn.textContent = 'تحقق ودخول';
        }
    });

    backToLogin.addEventListener('click', () => {
        loginStep1.style.display = 'block';
        loginStep2.style.display = 'none';
        registerLink.style.display = 'block';
        errorMessage.style.display = 'none';
    });
});
