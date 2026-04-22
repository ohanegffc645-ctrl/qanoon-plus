document.addEventListener('DOMContentLoaded', () => {
    const registerForm = document.getElementById('registerForm');
    const errorMessage = document.getElementById('errorMessage');
    const successMessage = document.getElementById('successMessage');

    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const username = document.getElementById('username').value;
        const phoneNumber = document.getElementById('phoneNumber').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const submitBtn = registerForm.querySelector('button[type="submit"]');

        errorMessage.style.display = 'none';
        successMessage.style.display = 'none';

        if (password !== confirmPassword) {
            errorMessage.textContent = 'كلمتا المرور غير متطابقتين.';
            errorMessage.style.display = 'block';
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'جاري إنشاء الحساب...';

        try {
            const response = await fetch('/api/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password, phoneNumber })
            });

            const data = await response.json();

            if (response.ok) {
                successMessage.textContent = 'تم إنشاء الحساب بنجاح! جاري تحويلك لصفحة تسجيل الدخول...';
                successMessage.style.display = 'block';
                
                setTimeout(() => {
                    window.location.href = '/login.html';
                }, 2000);
            } else {
                errorMessage.textContent = data.message || 'حدث خطأ أثناء إنشاء الحساب.';
                errorMessage.style.display = 'block';
            }
        } catch (error) {
            console.error('Registration error:', error);
            errorMessage.textContent = 'حدث خطأ في الاتصال بالسيرفر.';
            errorMessage.style.display = 'block';
        } finally {
            if (!successMessage.style.display || successMessage.style.display === 'none') {
                submitBtn.disabled = false;
                submitBtn.textContent = 'تسجيل';
            }
        }
    });
});
