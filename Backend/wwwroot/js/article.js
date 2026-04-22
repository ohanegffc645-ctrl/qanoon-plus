document.addEventListener('DOMContentLoaded', async () => {
    const articleContainer = document.getElementById('articleContent');
    const urlParams = new URLSearchParams(window.location.search);
    const articleId = urlParams.get('id');

    if (!articleId) {
        const errorMsg = localStorage.getItem('preferredLang') === 'en' ? 'Article not found.' : 'المقال غير موجود.';
        const backBtn = localStorage.getItem('preferredLang') === 'en' ? 'Back to Home' : 'العودة للرئيسية';
        articleContainer.innerHTML = `<div style="text-align: center; padding: 50px;"><h2 class="error-text">${errorMsg}</h2><a href="/" class="btn btn-primary" style="margin-top: 20px;">${backBtn}</a></div>`;
        return;
    }

    try {
        const response = await fetch(`/api/articles/${articleId}`);
        
        if (!response.ok) {
            throw new Error('Article not found');
        }

        const article = await response.json();
        const currentLang = localStorage.getItem('preferredLang') || 'ar';
        const dateLocale = currentLang === 'en' ? 'en-US' : 'ar-EG';
        const publishedIn = currentLang === 'en' ? 'Published on:' : 'نُشر في:';
        const queryText = currentLang === 'en' ? 'Do you have a legal inquiry regarding this topic?' : 'هل لديك استفسار قانوني حول هذا الموضوع؟';
        const bookBtnText = currentLang === 'en' ? 'Book a consultation with our experts now' : 'احجز استشارة مع خبرائنا الآن';
        
        // Format the content (preserve line breaks)
        const formattedContent = article.content.replace(/\n/g, '<br>');

        document.title = `${article.title} - قانون بلس`;

        articleContainer.innerHTML = `
            <div class="admin-card" style="max-width: 900px; margin: 0 auto; padding: 3rem;">
                <h1 style="color: var(--primary-color); margin-bottom: 10px; font-size: 2.5rem;">${article.title}</h1>
                <p style="color: var(--text-secondary); margin-bottom: 2rem; font-size: 0.9rem;">
                    ${publishedIn} ${new Date(article.createdAt).toLocaleDateString(dateLocale)}
                </p>
                <div class="article-body" style="line-height: 1.9; font-size: 1.15rem; color: var(--text-primary);">
                    ${formattedContent}
                </div>
                <div style="margin-top: 4rem; border-top: 1px solid var(--border-color); padding-top: 2rem; text-align: center;">
                    <p style="margin-bottom: 1.5rem; font-size: 1.1rem;" data-i18n="article_query">${queryText}</p>
                    <a href="/book.html" class="btn btn-primary" style="padding: 12px 30px;" data-i18n="article_book_btn">${bookBtnText}</a>
                </div>
            </div>
        `;
        
        if (window.applyTranslations) window.applyTranslations(currentLang);

    } catch (error) {
        console.error('Error fetching article:', error);
        const errorMsg = localStorage.getItem('preferredLang') === 'en' ? 'An error occurred while loading the article or the article was deleted.' : 'حدث خطأ أثناء تحميل المقال أو أن المقال تم حذفه.';
        const backBtn = localStorage.getItem('preferredLang') === 'en' ? 'Back to Home' : 'العودة للرئيسية';
        articleContainer.innerHTML = `<div style="text-align: center; padding: 50px;"><h2 class="error-text">${errorMsg}</h2><a href="/" class="btn btn-outline" style="margin-top: 20px;">${backBtn}</a></div>`;
    }
});
