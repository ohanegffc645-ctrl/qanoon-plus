document.addEventListener('DOMContentLoaded', () => {
    // Smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });

    // Fetch and display articles on the homepage
    const articlesContainer = document.getElementById('articles-container');
    
    if (articlesContainer) {
        async function loadArticles() {
            try {
                const response = await fetch('/api/articles');
                const articles = await response.json();

                if (articles.length === 0) {
                    articlesContainer.innerHTML = `<p class="text-secondary" style="grid-column: 1 / -1; text-align: center;" data-i18n="no_articles">${localStorage.getItem('preferredLang') === 'en' ? 'No articles published yet.' : 'لا توجد مقالات منشورة حالياً.'}</p>`;
                    return;
                }

                // Display only the latest 3 articles for the homepage
                const latestArticles = articles.slice(0, 3);
                const currentLang = localStorage.getItem('preferredLang') || 'ar';
                const dateLocale = currentLang === 'en' ? 'en-US' : 'ar-EG';

                articlesContainer.innerHTML = latestArticles.map(article => `
                    <div class="service-card article-preview">
                        <h3>${article.title}</h3>
                        <p class="article-date" style="color: var(--primary-color); font-size: 0.85rem; margin-bottom: 1rem;">
                            ${new Date(article.createdAt).toLocaleDateString(dateLocale)}
                        </p>
                        <p>${article.excerpt || article.content.substring(0, 100) + '...'}</p>
                        <a href="/article.html?id=${article.id}" class="btn btn-outline" style="margin-top: 1.5rem; display: inline-block;" data-i18n="btn_read_more">${currentLang === 'en' ? 'Read More' : 'اقرأ المزيد'}</a>
                    </div>
                `).join('');

                // Trigger translation again for dynamic content
                if (window.applyTranslations) window.applyTranslations(currentLang);

            } catch (error) {
                console.error('Error fetching articles:', error);
                articlesContainer.innerHTML = '<p class="error-text" style="grid-column: 1 / -1; text-align: center;">حدث خطأ أثناء تحميل المقالات.</p>';
            }
        }

        loadArticles();
    }
});
