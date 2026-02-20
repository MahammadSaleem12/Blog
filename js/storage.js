class BlogStorage {
    constructor() {
        this.POSTS_KEY = 'blog_posts';
        this.COMMENTS_KEY = 'blog_comments';
        this.SETTINGS_KEY = 'blog_settings';
        this.initializeStorage();
    }

    initializeStorage() {
        if (!localStorage.getItem(this.POSTS_KEY)) {
            localStorage.setItem(this.POSTS_KEY, JSON.stringify([]));
        }
        if (!localStorage.getItem(this.COMMENTS_KEY)) {
            localStorage.setItem(this.COMMENTS_KEY, JSON.stringify([]));
        }
        if (!localStorage.getItem(this.SETTINGS_KEY)) {
            localStorage.setItem(this.SETTINGS_KEY, JSON.stringify({
                theme: 'light',
                postsPerPage: 10
            }));
        }
    }

    getAllPosts() {
        return JSON.parse(localStorage.getItem(this.POSTS_KEY)) || [];
    }

    getPostById(id) {
        const posts = this.getAllPosts();
        return posts.find(post => post.id === id);
    }

    savePost(post) {
        const posts = this.getAllPosts();
        
        if (post.id) {
            const index = posts.findIndex(p => p.id === post.id);
            if (index !== -1) {
                posts[index] = { ...posts[index], ...post, updatedAt: new Date().toISOString() };
            }
        } else {
            post.id = this.generateId();
            post.createdAt = new Date().toISOString();
            post.updatedAt = new Date().toISOString();
            post.views = 0;
            posts.unshift(post);
        }
        
        localStorage.setItem(this.POSTS_KEY, JSON.stringify(posts));
        return post;
    }

    deletePost(id) {
        const posts = this.getAllPosts();
        const filtered = posts.filter(post => post.id !== id);
        localStorage.setItem(this.POSTS_KEY, JSON.stringify(filtered));
        
        const comments = this.getAllComments();
        const filteredComments = comments.filter(comment => comment.postId !== id);
        localStorage.setItem(this.COMMENTS_KEY, JSON.stringify(filteredComments));
    }

    incrementViews(id) {
        const posts = this.getAllPosts();
        const post = posts.find(p => p.id === id);
        if (post) {
            post.views = (post.views || 0) + 1;
            localStorage.setItem(this.POSTS_KEY, JSON.stringify(posts));
        }
    }

    getAllComments() {
        return JSON.parse(localStorage.getItem(this.COMMENTS_KEY)) || [];
    }

    getCommentsByPostId(postId) {
        const comments = this.getAllComments();
        return comments.filter(comment => comment.postId === postId);
    }

    saveComment(comment) {
        const comments = this.getAllComments();
        comment.id = this.generateId();
        comment.createdAt = new Date().toISOString();
        comments.push(comment);
        localStorage.setItem(this.COMMENTS_KEY, JSON.stringify(comments));
        return comment;
    }

    deleteComment(id) {
        const comments = this.getAllComments();
        const filtered = comments.filter(comment => comment.id !== id && comment.parentId !== id);
        localStorage.setItem(this.COMMENTS_KEY, JSON.stringify(filtered));
    }

    getSettings() {
        return JSON.parse(localStorage.getItem(this.SETTINGS_KEY));
    }

    saveSettings(settings) {
        localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(settings));
    }

    exportData() {
        return {
            posts: this.getAllPosts(),
            comments: this.getAllComments(),
            settings: this.getSettings(),
            exportDate: new Date().toISOString()
        };
    }

    importData(data) {
        if (data.posts) {
            localStorage.setItem(this.POSTS_KEY, JSON.stringify(data.posts));
        }
        if (data.comments) {
            localStorage.setItem(this.COMMENTS_KEY, JSON.stringify(data.comments));
        }
        if (data.settings) {
            localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(data.settings));
        }
    }

    clearAllData() {
        localStorage.removeItem(this.POSTS_KEY);
        localStorage.removeItem(this.COMMENTS_KEY);
        this.initializeStorage();
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    searchPosts(query, category = '', sortBy = 'newest') {
        let posts = this.getAllPosts();
        
        if (query) {
            query = query.toLowerCase();
            posts = posts.filter(post => 
                post.title.toLowerCase().includes(query) ||
                post.content.toLowerCase().includes(query) ||
                (post.tags && post.tags.some(tag => tag.toLowerCase().includes(query)))
            );
        }
        
        if (category) {
            posts = posts.filter(post => post.category === category);
        }
        
        posts.sort((a, b) => {
            switch(sortBy) {
                case 'oldest':
                    return new Date(a.createdAt) - new Date(b.createdAt);
                case 'popular':
                    return (b.views || 0) - (a.views || 0);
                case 'title':
                    return a.title.localeCompare(b.title);
                default:
                    return new Date(b.createdAt) - new Date(a.createdAt);
            }
        });
        
        return posts;
    }

    getCategories() {
        const posts = this.getAllPosts();
        const categories = [...new Set(posts.map(post => post.category).filter(Boolean))];
        return categories;
    }

    getAnalytics() {
        const posts = this.getAllPosts();
        const comments = this.getAllComments();
        
        const totalViews = posts.reduce((sum, post) => sum + (post.views || 0), 0);
        const totalReadTime = posts.reduce((sum, post) => sum + (post.readTime || 0), 0);
        
        return {
            totalPosts: posts.length,
            totalComments: comments.length,
            totalViews: totalViews,
            avgReadTime: posts.length > 0 ? Math.round(totalReadTime / posts.length) : 0,
            popularPosts: posts.sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5)
        };
    }
}

const storage = new BlogStorage();
