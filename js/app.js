class BlogApp {
    constructor() {
        this.init();
    }

    init() {
        this.loadTheme();
        this.setupEventListeners();
        this.loadInitialData();
    }

    loadTheme() {
        const settings = storage.getSettings();
        document.documentElement.setAttribute('data-theme', settings.theme);
    }

    setupEventListeners() {
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.dataset.page;
                UI.showPage(page + 'Page');
            });
        });
        
        const searchInput = document.getElementById('searchInput');
        searchInput.addEventListener('input', Utils.debounce(() => {
            UI.refreshPosts();
        }, 300));
        
        document.getElementById('categoryFilter').addEventListener('change', () => {
            UI.refreshPosts();
        });
        
        document.getElementById('sortFilter').addEventListener('change', () => {
            UI.refreshPosts();
        });
        
        document.getElementById('postForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handlePostSubmit();
        });
        
        document.getElementById('cancelBtn').addEventListener('click', () => {
            UI.resetPostForm();
            UI.showPage('homePage');
        });
        
        document.getElementById('postImage').addEventListener('change', (e) => {
            this.handleImageUpload(e.target.files[0]);
        });
        
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.switchEditorTab(btn.dataset.tab);
            });
        });
        
        document.getElementById('postContent').addEventListener('input', Utils.debounce(() => {
            this.updateMarkdownPreview();
        }, 500));
        
        document.getElementById('commentForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleCommentSubmit();
        });
        
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportData();
        });
        
        document.getElementById('importBtn').addEventListener('click', () => {
            document.getElementById('importFile').click();
        });
        
        document.getElementById('importFile').addEventListener('change', (e) => {
            this.importData(e.target.files[0]);
        });
        
        document.getElementById('clearDataBtn').addEventListener('click', () => {
            this.clearAllData();
        });
        
        document.querySelector('.modal-close').addEventListener('click', () => {
            this.closeModal();
        });
        
        document.getElementById('modal').addEventListener('click', (e) => {
            if (e.target.id === 'modal') {
                this.closeModal();
            }
        });
    }

    loadInitialData() {
        UI.refreshPosts();
        UI.updateCategoryFilter();
        
        const posts = storage.getAllPosts();
        if (posts.length === 0) {
            this.createSamplePosts();
        }
    }

    createSamplePosts() {
        const samplePosts = [
            {
                title: "Getting Started with JavaScript",
                category: "Programming",
                tags: ["javascript", "tutorial", "beginner"],
                content: `# Welcome to JavaScript

JavaScript is a versatile programming language that powers the modern web. In this tutorial, we'll explore the fundamentals.

## Variables and Data Types

\`\`\`javascript
let name = "John";
const age = 30;
var isStudent = true;
\`\`\`

## Functions

Functions are reusable blocks of code:

\`\`\`javascript
function greet(name) {
    return \`Hello, \${name}!\`;
}
\`\`\`

JavaScript is essential for web development and offers endless possibilities!`
            },
            {
                title: "The Art of Responsive Design",
                category: "Web Design",
                tags: ["css", "responsive", "design"],
                content: `# Responsive Web Design

Creating websites that work on all devices is crucial in today's mobile-first world.

## Key Principles

1. **Fluid Grids** - Use relative units like percentages
2. **Flexible Images** - Images that scale with their containers
3. **Media Queries** - CSS rules for different screen sizes

\`\`\`css
@media (max-width: 768px) {
    .container {
        flex-direction: column;
    }
}
\`\`\`

Remember: Mobile-first approach is the best practice!`
            },
            {
                title: "10 Tips for Better Code",
                category: "Best Practices",
                tags: ["coding", "tips", "productivity"],
                content: `# Writing Better Code

Here are 10 essential tips to improve your coding skills:

1. **Write Clean Code** - Make it readable
2. **Use Meaningful Names** - Variables should be descriptive
3. **Keep Functions Small** - Single responsibility principle
4. **Comment Wisely** - Explain why, not what
5. **Test Your Code** - Write unit tests
6. **Refactor Regularly** - Improve existing code
7. **Learn Design Patterns** - Solve common problems
8. **Version Control** - Use Git effectively
9. **Code Reviews** - Learn from others
10. **Stay Updated** - Technology evolves fast

> "Any fool can write code that a computer can understand. Good programmers write code that humans can understand." - Martin Fowler`
            }
        ];

        samplePosts.forEach(post => {
            post.readTime = Utils.calculateReadTime(post.content);
            storage.savePost(post);
        });

        UI.refreshPosts();
        UI.updateCategoryFilter();
        Utils.showToast('Sample posts created!', 'success');
    }

    async handlePostSubmit() {
        const postId = document.getElementById('postId').value;
        const title = document.getElementById('postTitle').value.trim();
        const category = document.getElementById('postCategory').value.trim();
        const tagsInput = document.getElementById('postTags').value.trim();
        const content = document.getElementById('postContent').value.trim();
        
        if (!title || !content) {
            Utils.showToast('Title and content are required', 'error');
            return;
        }
        
        const tags = tagsInput ? tagsInput.split(',').map(tag => tag.trim()).filter(Boolean) : [];
        const readTime = Utils.calculateReadTime(content);
        
        const imagePreview = document.getElementById('imagePreview').querySelector('img');
        const image = imagePreview ? imagePreview.src : null;
        
        const post = {
            id: postId || undefined,
            title,
            category,
            tags,
            content,
            image,
            readTime
        };
        
        storage.savePost(post);
        
        UI.resetPostForm();
        UI.showPage('homePage');
        UI.refreshPosts();
        UI.updateCategoryFilter();
        
        Utils.showToast(postId ? 'Post updated successfully!' : 'Post created successfully!', 'success');
    }

    async handleImageUpload(file) {
        if (!file) return;
        
        if (!file.type.startsWith('image/')) {
            Utils.showToast('Please select an image file', 'error');
            return;
        }
        
        if (file.size > 5 * 1024 * 1024) {
            Utils.showToast('Image size should be less than 5MB', 'error');
            return;
        }
        
        try {
            const base64 = await Utils.imageToBase64(file);
            document.getElementById('imagePreview').innerHTML = `<img src="${base64}" alt="Preview">`;
        } catch (error) {
            Utils.showToast('Error uploading image', 'error');
        }
    }

    switchEditorTab(tab) {
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
        
        const editor = document.getElementById('postContent');
        const preview = document.getElementById('markdownPreview');
        
        if (tab === 'write') {
            editor.style.display = 'block';
            preview.style.display = 'none';
        } else {
            editor.style.display = 'none';
            preview.style.display = 'block';
            this.updateMarkdownPreview();
        }
    }

    updateMarkdownPreview() {
        const content = document.getElementById('postContent').value;
        const preview = document.getElementById('markdownPreview');
        preview.innerHTML = Utils.parseMarkdown(content);
        
        if (typeof hljs !== 'undefined') {
            preview.querySelectorAll('pre code').forEach(block => {
                hljs.highlightElement(block);
            });
        }
    }

    handleCommentSubmit() {
        const postId = document.getElementById('commentPostId').value;
        const parentId = document.getElementById('commentParentId').value || null;
        const content = document.getElementById('commentContent').value.trim();
        
        if (!content) {
            Utils.showToast('Comment cannot be empty', 'error');
            return;
        }
        
        const comment = {
            postId,
            parentId,
            content
        };
        
        storage.saveComment(comment);
        UI.renderComments(postId);
        
        document.getElementById('commentContent').value = '';
        document.getElementById('commentParentId').value = '';
        
        Utils.showToast('Comment posted!', 'success');
    }

    toggleTheme() {
        const settings = storage.getSettings();
        const newTheme = settings.theme === 'light' ? 'dark' : 'light';
        settings.theme = newTheme;
        storage.saveSettings(settings);
        document.documentElement.setAttribute('data-theme', newTheme);
    }

    exportData() {
        const data = storage.exportData();
        const filename = `blog-backup-${new Date().toISOString().split('T')[0]}.json`;
        Utils.downloadJSON(data, filename);
        Utils.showToast('Data exported successfully!', 'success');
    }

    async importData(file) {
        if (!file) return;
        
        try {
            const data = await Utils.readJSONFile(file);
            
            if (Utils.confirmDialog('This will replace all existing data. Continue?')) {
                storage.importData(data);
                UI.refreshPosts();
                UI.updateCategoryFilter();
                Utils.showToast('Data imported successfully!', 'success');
            }
        } catch (error) {
            Utils.showToast('Error importing data: ' + error.message, 'error');
        }
    }

    clearAllData() {
        if (Utils.confirmDialog('This will delete all posts and comments. Are you sure?')) {
            storage.clearAllData();
            UI.refreshPosts();
            UI.updateCategoryFilter();
            Utils.showToast('All data cleared', 'success');
        }
    }

    closeModal() {
        document.getElementById('modal').classList.remove('active');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new BlogApp();
});
