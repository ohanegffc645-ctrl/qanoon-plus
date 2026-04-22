document.addEventListener('DOMContentLoaded', () => {
    // Check authentication
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');

    if (!token || role !== 'Admin') {
        window.location.href = '/login.html';
        return;
    }

    const logoutBtn = document.getElementById('logoutBtn');
    logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        window.location.href = '/login.html';
    });

    const articleForm = document.getElementById('articleForm');
    const articlesList = document.getElementById('articlesList');
    const formTitle = document.getElementById('formTitle');
    const cancelEditBtn = document.getElementById('cancelEditBtn');
    
    // Fetch and display articles
    async function fetchArticles() {
        try {
            const response = await fetch('/api/articles');
            const articles = await response.json();
            
            if (articles.length === 0) {
                articlesList.innerHTML = '<p class="text-secondary">لا توجد مقالات منشورة حالياً.</p>';
                return;
            }

            articlesList.innerHTML = articles.map(article => `
                <div class="article-item" data-id="${article.id}">
                    <div class="article-info">
                        <h4>${article.title}</h4>
                        <p>${new Date(article.createdAt).toLocaleDateString('ar-EG')}</p>
                    </div>
                    <div class="article-actions">
                        <button onclick="editArticle(${article.id})" class="btn btn-secondary btn-sm">تعديل</button>
                        <button onclick="deleteArticle(${article.id})" class="btn btn-danger btn-sm">حذف</button>
                    </div>
                </div>
            `).join('');

            // Store articles globally for easy editing access
            window.currentArticles = articles;
        } catch (error) {
            console.error('Error fetching articles:', error);
            articlesList.innerHTML = '<p class="error-text">حدث خطأ أثناء جلب المقالات.</p>';
        }
    }

    // Submit form (Create or Update)
    articleForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const id = document.getElementById('articleId').value;
        const title = document.getElementById('title').value;
        const excerpt = document.getElementById('excerpt').value;
        const content = document.getElementById('content').value;

        const articleData = { title, excerpt, content, authorId: 1 }; // AuthorId is static for demo
        const method = id ? 'PUT' : 'POST';
        const url = id ? `/api/articles/${id}` : '/api/articles';

        try {
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(articleData)
            });

            if (response.ok) {
                articleForm.reset();
                document.getElementById('articleId').value = '';
                formTitle.textContent = 'إضافة مقال جديد';
                cancelEditBtn.style.display = 'none';
                fetchArticles();
            } else if (response.status === 401 || response.status === 403) {
                alert('جلستك انتهت أو ليس لديك صلاحية. يرجى تسجيل الدخول مجدداً.');
                logoutBtn.click();
            } else {
                alert('حدث خطأ أثناء حفظ المقال.');
            }
        } catch (error) {
            console.error('Error saving article:', error);
        }
    });

    // Edit Article function (global)
    window.editArticle = function(id) {
        const article = window.currentArticles.find(a => a.id === id);
        if (article) {
            document.getElementById('articleId').value = article.id;
            document.getElementById('title').value = article.title;
            document.getElementById('excerpt').value = article.excerpt;
            document.getElementById('content').value = article.content;
            
            formTitle.textContent = 'تعديل المقال';
            cancelEditBtn.style.display = 'inline-block';
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    // Cancel Edit
    cancelEditBtn.addEventListener('click', () => {
        articleForm.reset();
        document.getElementById('articleId').value = '';
        formTitle.textContent = 'إضافة مقال جديد';
        cancelEditBtn.style.display = 'none';
    });

    // Delete Article function (global)
    window.deleteArticle = async function(id) {
        if (!confirm('هل أنت متأكد من حذف هذا المقال؟')) return;

        try {
            const response = await fetch(`/api/articles/${id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                fetchArticles();
            } else {
                alert('حدث خطأ أثناء الحذف.');
            }
        } catch (error) {
            console.error('Error deleting article:', error);
        }
    };

    // Change Password Logic
    const togglePasswordForm = document.getElementById('togglePasswordForm');
    const changePasswordForm = document.getElementById('changePasswordForm');
    const toggleIcon = document.getElementById('toggleIcon');
    const passwordMessage = document.getElementById('passwordMessage');

    if (togglePasswordForm) {
        togglePasswordForm.addEventListener('click', () => {
            const isHidden = changePasswordForm.style.display === 'none';
            changePasswordForm.style.display = isHidden ? 'block' : 'none';
            toggleIcon.textContent = isHidden ? '▲' : '▼';
        });
    }

    if (changePasswordForm) {
        changePasswordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const currentPassword = document.getElementById('currentPassword').value;
            const newPassword = document.getElementById('newPassword').value;
            const submitBtn = changePasswordForm.querySelector('button[type="submit"]');

            passwordMessage.style.display = 'none';
            passwordMessage.style.backgroundColor = '';
            passwordMessage.style.color = '';
            passwordMessage.style.borderColor = '';

            if (currentPassword === newPassword) {
                passwordMessage.textContent = 'كلمة المرور الجديدة يجب أن تكون مختلفة عن الحالية.';
                passwordMessage.style.display = 'block';
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = 'جاري التغيير...';

            try {
                const response = await fetch('/api/users/change-password', {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ currentPassword, newPassword })
                });

                const data = await response.json();

                if (response.ok) {
                    passwordMessage.textContent = 'تم تغيير كلمة المرور بنجاح!';
                    passwordMessage.style.display = 'block';
                    passwordMessage.style.backgroundColor = 'rgba(40, 167, 69, 0.1)';
                    passwordMessage.style.color = '#28a745';
                    passwordMessage.style.borderColor = 'rgba(40, 167, 69, 0.3)';
                    changePasswordForm.reset();
                    
                    // Optionally force logout after password change
                    // setTimeout(() => logoutBtn.click(), 2000);
                } else {
                    passwordMessage.textContent = data.message || 'حدث خطأ أثناء تغيير كلمة المرور.';
                    passwordMessage.style.display = 'block';
                }
            } catch (error) {
                console.error('Error changing password:', error);
                passwordMessage.textContent = 'حدث خطأ في الاتصال بالسيرفر.';
                passwordMessage.style.display = 'block';
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'تغيير كلمة المرور';
            }
        });
    }

    // Initial fetch
    fetchArticles();
});
