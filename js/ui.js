const UI = {
    renderPosts(posts) {
        const container = document.getElementById('postsContainer');
        
        if (posts.length === 0) {
            container.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
                    <h3 style="color: var(--text-secondary);">No posts found</h3>
                    <p style="color: var(--text-secondary);">Create your first post to get started!</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = posts.map(post => `
            <div class="post-card" data-post-id="${post.id}">
                ${post.image ? `<img src="${post.image}" alt="${post.title}" class="post-image">` : '<div class="post-image"></div>'}
                <div class="post-card-content">
                    <div class="post-meta">
                        ${post.category ? `<span class="post-category">${post.category}</span>` : ''}
                        <span>${Utils.formatDate(post.createdAt)}</span>
                    </div>
                    <h3>${Utils.escapeHtml(post.title)}</h3>
                    <p class="post-excerpt">${Utils.truncateText(Utils.stripHtml(Utils.parseMarkdown(post.content)), 150)}</p>
                    ${post.tags && post.tags.length > 0 ? `
                        <div class="post-tags">
                            ${post.tags.map(tag => `<span class="tag">#${tag}</span>`).join('')}
                        </div>
                    ` : ''}
                    <div class="post-footer">
                        <div class="post-stats">
                            <span>👁️ ${post.views || 0}</span>
                            <span>⏱️ ${post.readTime || 0} min read</span>
                            <span>💬 ${this.getCommentCount(post.id)}</span>
                        </div>
                        <div class="post-actions">
                            <button class="icon-btn edit-post" data-id="${post.id}" title="Edit">✏️</button>
                            <button class="icon-btn delete-post" data-id="${post.id}" title="Delete">🗑️</button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
        
        container.querySelectorAll('.post-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.closest('.post-actions')) {
                    const postId = card.dataset.postId;
                    this.showPostDetail(postId);
                }
            });
        });
        
        container.querySelectorAll('.edit-post').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const postId = btn.dataset.id;
                this.editPost(postId);
            });
        });
        
        container.querySelectorAll('.delete-post').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const postId = btn.dataset.id;
                this.deletePost(postId);
            });
        });
    },

    getCommentCount(postId) {
        const comments = storage.getCommentsByPostId(postId);
        return comments.length;
    },

    showPostDetail(postId) {
        const post = storage.getPostById(postId);
        if (!post) return;
        
        storage.incrementViews(postId);
        
        const detailContainer = document.getElementById('postDetail');
        detailContainer.innerHTML = `
            <div class="post-detail-header">
                <h1 class="post-detail-title">${Utils.escapeHtml(post.title)}</h1>
                <div class="post-detail-meta">
                    ${post.category ? `<span class="post-category">${post.category}</span>` : ''}
                    <span>📅 ${Utils.formatDate(post.createdAt)}</span>
                    <span>👁️ ${post.views || 0} views</span>
                    <span>⏱️ ${post.readTime || 0} min read</span>
                </div>
                ${post.tags && post.tags.length > 0 ? `
                    <div class="post-tags">
                        ${post.tags.map(tag => `<span class="tag">#${tag}</span>`).join('')}
                    </div>
                ` : ''}
            </div>
            ${post.image ? `<img src="${post.image}" alt="${post.title}" class="post-detail-image">` : ''}
            <div class="post-detail-content">${Utils.parseMarkdown(post.content)}</div>
        `;
        
        if (typeof hljs !== 'undefined') {
            detailContainer.querySelectorAll('pre code').forEach(block => {
                hljs.highlightElement(block);
            });
        }
        
        this.renderComments(postId);
        this.showPage('postDetailPage');
    },

    renderComments(postId) {
        const comments = storage.getCommentsByPostId(postId);
        const commentsList = document.getElementById('commentsList');
        document.getElementById('commentPostId').value = postId;
        
        const buildCommentTree = (parentId = null) => {
            return comments
                .filter(comment => comment.parentId === parentId)
                .map(comment => `
                    <div class="comment ${parentId ? 'comment-reply' : ''}" data-comment-id="${comment.id}">
                        <div class="comment-header">
                            <strong>Anonymous</strong>
                            <span>${Utils.formatDate(comment.createdAt)}</span>
                        </div>
                        <div class="comment-content">${Utils.escapeHtml(comment.content)}</div>
                        <div class="comment-actions">
                            <button class="reply-comment" data-id="${comment.id}">Reply</button>
                            <button class="delete-comment" data-id="${comment.id}">Delete</button>
                        </div>
                        ${buildCommentTree(comment.id)}
                    </div>
                `).join('');
        };
        
        commentsList.innerHTML = buildCommentTree();
        
        commentsList.querySelectorAll('.reply-comment').forEach(btn => {
            btn.addEventListener('click', () => {
                document.getElementById('commentParentId').value = btn.dataset.id;
                document.getElementById('commentContent').focus();
                Utils.showToast('Replying to comment', 'success');
            });
        });
        
        commentsList.querySelectorAll('.delete-comment').forEach(btn => {
            btn.addEventListener('click', () => {
                if (Utils.confirmDialog('Delete this comment?')) {
                    storage.deleteComment(btn.dataset.id);
                    this.renderComments(postId);
                    Utils.showToast('Comment deleted', 'success');
                }
            });
        });
    },

    editPost(postId) {
        const post = storage.getPostById(postId);
        if (!post) return;
        
        document.getElementById('postId').value = post.id;
        document.getElementById('postTitle').value = post.title;
        document.getElementById('postCategory').value = post.category || '';
        document.getElementById('postTags').value = post.tags ? post.tags.join(', ') : '';
        document.getElementById('postContent').value = post.content;
        
        if (post.image) {
            document.getElementById('imagePreview').innerHTML = `<img src="${post.image}" alt="Preview">`;
        }
        
        this.showPage('createPage');
        Utils.showToast('Editing post', 'success');
    },

    deletePost(postId) {
        if (Utils.confirmDialog('Are you sure you want to delete this post?')) {
            storage.deletePost(postId);
            this.refreshPosts();
            Utils.showToast('Post deleted successfully', 'success');
        }
    },

    refreshPosts() {
        const searchQuery = document.getElementById('searchInput').value;
        const category = document.getElementById('categoryFilter').value;
        const sortBy = document.getElementById('sortFilter').value;
        
        const posts = storage.searchPosts(searchQuery, category, sortBy);
        this.renderPosts(posts);
    },

    updateCategoryFilter() {
        const categories = storage.getCategories();
        const select = document.getElementById('categoryFilter');
        const currentValue = select.value;
        
        select.innerHTML = '<option value="">All Categories</option>' +
            categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
        
        select.value = currentValue;
    },

    renderAnalytics() {
        const analytics = storage.getAnalytics();
        
        document.getElementById('totalPosts').textContent = analytics.totalPosts;
        document.getElementById('totalComments').textContent = analytics.totalComments;
        document.getElementById('totalViews').textContent = analytics.totalViews;
        document.getElementById('avgReadTime').textContent = analytics.avgReadTime;
        
        const popularList = document.getElementById('popularPostsList');
        popularList.innerHTML = analytics.popularPosts.map(post => `
            <div class="popular-post-item" data-post-id="${post.id}">
                <div>
                    <strong>${Utils.escapeHtml(post.title)}</strong>
                    <p style="color: var(--text-secondary); font-size: 0.875rem;">${Utils.formatDate(post.createdAt)}</p>
                </div>
                <div style="text-align: right;">
                    <div>👁️ ${post.views || 0}</div>
                    <div style="color: var(--text-secondary); font-size: 0.875rem;">💬 ${this.getCommentCount(post.id)}</div>
                </div>
            </div>
        `).join('');
        
        popularList.querySelectorAll('.popular-post-item').forEach(item => {
            item.addEventListener('click', () => {
                this.showPostDetail(item.dataset.postId);
            });
        });
    },

    showPage(pageId) {
        document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
        document.getElementById(pageId).classList.add('active');
        
        document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
        const activeLink = document.querySelector(`[data-page="${pageId.replace('Page', '')}"]`);
        if (activeLink) activeLink.classList.add('active');
        
        if (pageId === 'analyticsPage') {
            this.renderAnalytics();
        }
    },

    resetPostForm() {
        document.getElementById('postForm').reset();
        document.getElementById('postId').value = '';
        document.getElementById('imagePreview').innerHTML = '';
        document.getElementById('markdownPreview').style.display = 'none';
        document.getElementById('postContent').style.display = 'block';
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector('[data-tab="write"]').classList.add('active');
    }
};
