// ============================================================================
// ADVANCED JAVASCRIPT - TRUTHLENS WEBSITE
// ============================================================================

// ============================================================================
// STATE MANAGEMENT
// ============================================================================
const AppState = {
    currentPage: 'home',
    darkMode: localStorage.getItem('theme') === 'dark',
    billingType: 'monthly',
    analyses: [],
    currentAnalysis: null,
    userPreferences: {
        fontSize: localStorage.getItem('fontSize') || 'normal',
        animation: localStorage.getItem('animation') !== 'false'
    },
    apiCache: new Map(),
    rateLimiter: {
        lastRequestTime: 0,
        requestCount: 0,
        maxRequests: 10
    }
};

// ============================================================================
// DOM ELEMENTS
// ============================================================================
const DOM = {
    navbar: document.getElementById('navbar'),
    navLinks: document.querySelectorAll('.nav-link'),
    pageElements: document.querySelectorAll('.page'),
    hamburger: document.getElementById('hamburger'),
    navMenu: document.getElementById('navMenu'),
    themeToggle: document.getElementById('themeToggle'),
    analyzeBtn: document.getElementById('analyzeBtn'),
    textInput: document.getElementById('textInput'),
    urlInput: document.getElementById('urlInput'),
    loadingSpinner: document.getElementById('loadingSpinner'),
    resultsSection: document.getElementById('resultsSection'),
    startBtn: document.getElementById('startBtn'),
    buttons: document.querySelectorAll('[data-page]'),
    tabBtns: document.querySelectorAll('.tab-btn'),
    faqQuestions: document.querySelectorAll('.faq-question'),
    billingToggle: document.getElementById('billingToggle'),
    resetBtn: document.getElementById('resetBtn'),
    newsletterEmail: document.getElementById('newsletterEmail'),
    newsletterBtn: document.getElementById('newsletterBtn')
};

// ============================================================================
// INITIALIZATION
// ============================================================================
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 TruthLens App Initialized');
    initTheme();
    setupEventListeners();
    setupScrollEffects();
    preloadAnalysisData();
    setupFormValidation();
    initializeIntersectionObserver();
    setupPerformanceOptimizations();
});

// ============================================================================
// THEME MANAGEMENT
// ============================================================================
function initTheme() {
    if (AppState.darkMode) {
        document.body.classList.add('dark-mode');
        DOM.themeToggle.textContent = '☀️';
    } else {
        document.body.classList.remove('dark-mode');
        DOM.themeToggle.textContent = '🌙';
    }
}

function toggleTheme() {
    AppState.darkMode = !AppState.darkMode;
    document.body.classList.toggle('dark-mode');
    DOM.themeToggle.textContent = AppState.darkMode ? '☀️' : '🌙';
    localStorage.setItem('theme', AppState.darkMode ? 'dark' : 'light');
    
    // Trigger smooth transition
    document.body.style.transition = 'background-color 0.5s ease, color 0.5s ease';
}

// ============================================================================
// EVENT LISTENERS SETUP
// ============================================================================
function setupEventListeners() {
    // Navigation
    DOM.navLinks.forEach(link => {
        link.addEventListener('click', handleNavClick);
    });

    DOM.buttons.forEach(btn => {
        btn.addEventListener('click', handleDataPageClick);
    });

    DOM.hamburger.addEventListener('click', toggleMobileMenu);
    DOM.themeToggle.addEventListener('click', toggleTheme);

    // Tab switching
    DOM.tabBtns.forEach(btn => {
        btn.addEventListener('click', switchTab);
    });

    // Analysis
    DOM.analyzeBtn.addEventListener('click', initiateAnalysis);
    DOM.resetBtn?.addEventListener('click', resetAnalysis);

    // FAQ
    DOM.faqQuestions.forEach(question => {
        question.addEventListener('click', toggleFAQ);
    });

    // Billing toggle
    DOM.billingToggle?.addEventListener('change', toggleBillingType);

    // Newsletter
    DOM.newsletterBtn?.addEventListener('click', subscribeNewsletter);
    DOM.newsletterEmail?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') subscribeNewsletter();
    });

    // Scroll effects
    window.addEventListener('scroll', handleScroll);

    // Close mobile menu when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.nav-container')) {
            DOM.navMenu.classList.remove('active');
            DOM.hamburger.classList.remove('active');
        }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
}

// ============================================================================
// NAVIGATION HANDLERS
// ============================================================================
function handleNavClick(e) {
    e.preventDefault();
    const pageId = e.currentTarget.getAttribute('data-page');
    navigateTo(pageId);
    closeMenus();
}

function handleDataPageClick(e) {
    e.preventDefault();
    const pageId = e.currentTarget.getAttribute('data-page');
    navigateTo(pageId);
    closeMenus();
}

function navigateTo(pageId) {
    // Validate page exists
    const selectedPage = document.getElementById(pageId);
    if (!selectedPage) {
        console.error(`Page ${pageId} not found`);
        return;
    }

    // Update state
    AppState.currentPage = pageId;

    // Remove active class from all pages with animation
    DOM.pageElements.forEach(page => {
        page.classList.remove('active');
    });

    // Add active class to selected page
    selectedPage.classList.add('active');

    // Update active nav link
    DOM.navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-page') === pageId) {
            link.classList.add('active');
        }
    });

    // Scroll to top with smooth animation
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Track navigation
    trackEvent('navigation', { page: pageId });
}

function toggleMobileMenu() {
    DOM.hamburger.classList.toggle('active');
    DOM.navMenu.classList.toggle('active');
}

function closeMenus() {
    DOM.navMenu.classList.remove('active');
    DOM.hamburger.classList.remove('active');
}

// ============================================================================
// TAB MANAGEMENT
// ============================================================================
function switchTab(e) {
    const tabName = e.currentTarget.getAttribute('data-tab');
    
    // Remove active class from all tabs and contents
    DOM.tabBtns.forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });

    // Add active class to clicked tab and corresponding content
    e.currentTarget.classList.add('active');
    const tabContent = document.getElementById(`${tabName}-tab`);
    if (tabContent) {
        tabContent.classList.add('active');
    }

    trackEvent('tab_switch', { tab: tabName });
}

// ============================================================================
// ANALYSIS ENGINE WITH ADVANCED LOGIC
// ============================================================================
function initiateAnalysis() {
    const textContent = DOM.textInput?.value.trim();
    const urlContent = DOM.urlInput?.value.trim();
    const content = textContent || urlContent;

    // Validation
    if (!content) {
        showNotification('Please enter URL or article text', 'error');
        return;
    }

    // Rate limiting
    if (!checkRateLimit()) {
        showNotification('Too many requests. Please wait before analyzing again.', 'warning');
        return;
    }

    // Check cache
    const cachedResult = AppState.apiCache.get(content);
    if (cachedResult) {
        console.log('📦 Using cached result');
        displayAnalysisResults(cachedResult);
        return;
    }

    // Show loading
    showLoading();
    DOM.resultsSection.style.display = 'none';

    // Simulate API call with advanced processing
    setTimeout(() => {
        const analysisResult = performAdvancedAnalysis(content);
        AppState.apiCache.set(content, analysisResult);
        AppState.currentAnalysis = analysisResult;
        AppState.analyses.push({
            timestamp: new Date(),
            content: content.substring(0, 100),
            result: analysisResult
        });

        hideLoading();
        displayAnalysisResults(analysisResult);
        trackEvent('analysis_completed', { score: analysisResult.credibilityScore });
    }, 2000);
}

function performAdvancedAnalysis(content) {
    // Analyze text characteristics
    const textAnalysis = analyzeTextCharacteristics(content);
    
    // Determine credibility factors
    const credibilityFactors = calculateCredibilityFactors(textAnalysis);
    
    // Calculate final score
    const credibilityScore = calculateCredibilityScore(credibilityFactors);
    
    // Generate detailed report
    const report = generateDetailedReport(textAnalysis, credibilityFactors, credibilityScore);
    
    return {
        credibilityScore,
        textAnalysis,
        credibilityFactors,
        report,
        timestamp: new Date()
    };
}

function analyzeTextCharacteristics(content) {
    const wordCount = content.split(/\s+/).length;
    const sentenceCount = (content.match(/[.!?]/g) || []).length;
    const avgWordsPerSentence = wordCount / (sentenceCount || 1);
    const capitalLetters = (content.match(/[A-Z]/g) || []).length;
    const capitalPercentage = (capitalLetters / content.length) * 100;
    const exclamationCount = (content.match(/!/g) || []).length;
    const questionCount = (content.match(/\?/g) || []).length;
    const uniqueWords = new Set(content.toLowerCase().split(/\s+/)).size;
    const vocabularyRichness = uniqueWords / wordCount;
    
    // Detect bias indicators
    const biasKeywords = [
        'obviously', 'clearly', 'definitely', 'certainly', 'always', 'never',
        'incredible', 'amazing', 'terrible', 'horrible', 'shocking', 'outrageous'
    ];
    const biasIndicators = biasKeywords.filter(keyword => 
        content.toLowerCase().includes(keyword)
    ).length;
    
    // Detect sentiment
    const positiveWords = ['good', 'great', 'excellent', 'amazing', 'wonderful', 'positive'];
    const negativeWords = ['bad', 'terrible', 'awful', 'horrible', 'negative', 'wrong'];
    const positiveCount = positiveWords.filter(word => content.toLowerCase().includes(word)).length;
    const negativeCount = negativeWords.filter(word => content.toLowerCase().includes(word)).length;
    const neutralCount = Math.max(0, sentenceCount - positiveCount - negativeCount);
    
    return {
        wordCount,
        sentenceCount,
        avgWordsPerSentence,
        capitalPercentage,
        exclamationCount,
        questionCount,
        vocabularyRichness,
        biasIndicators,
        positiveCount,
        negativeCount,
        neutralCount,
        contentLength: content.length
    };
}

function calculateCredibilityFactors(textAnalysis) {
    const factors = {};
    
    // Grammar and formality (0-25)
    factors.formalityScore = Math.min(25, 
        Math.max(0, (textAnalysis.avgWordsPerSentence / 30) * 25)
    );
    
    // Content quality (0-20)
    factors.contentQualityScore = Math.min(20,
        (textAnalysis.contentLength / 1000) * 20
    );
    
    // Vocabulary diversity (0-20)
    factors.vocabularyScore = textAnalysis.vocabularyRichness * 20;
    
    // Emotional manipulation penalty (0-15)
    let emotionalScore = 15;
    emotionalScore -= textAnalysis.exclamationCount * 2;
    emotionalScore -= textAnalysis.biasIndicators * 3;
    emotionalScore -= (textAnalysis.capitalPercentage - 5) * 0.5;
    factors.emotionalScore = Math.max(0, emotionalScore);
    
    // Sentiment balance (0-20)
    const totalSentiment = textAnalysis.positiveCount + textAnalysis.negativeCount;
    if (totalSentiment === 0) {
        factors.sentimentScore = 20;
    } else {
        const balance = Math.min(textAnalysis.positiveCount, textAnalysis.negativeCount) / 
                       Math.max(textAnalysis.positiveCount, textAnalysis.negativeCount);
        factors.sentimentScore = balance * 20;
    }
    
    return factors;
}

function calculateCredibilityScore(factors) {
    const weights = {
        formalityScore: 0.25,
        contentQualityScore: 0.20,
        vocabularyScore: 0.20,
        emotionalScore: 0.15,
        sentimentScore: 0.20
    };
    
    let totalScore = 0;
    let totalWeight = 0;
    
    for (const [factor, weight] of Object.entries(weights)) {
        totalScore += (factors[factor] || 0) * weight;
        totalWeight += weight;
    }
    
    // Add random variation for realism (±5%)
    const variation = (Math.random() - 0.5) * 10;
    return Math.round(Math.max(0, Math.min(100, totalScore + variation)));
}

function generateDetailedReport(textAnalysis, factors, credibilityScore) {
    const findings = [];
    const recommendations = [];
    
    // Generate findings based on analysis
    if (textAnalysis.vocabularyRichness > 0.6) {
        findings.push({
            text: 'Rich vocabulary detected - indicates professional writing',
            type: 'success'
        });
    }
    
    if (textAnalysis.avgWordsPerSentence > 25) {
        findings.push({
            text: 'Complex sentence structure suggests comprehensive analysis',
            type: 'success'
        });
    }
    
    if (textAnalysis.biasIndicators > 3) {
        findings.push({
            text: 'Multiple bias indicators detected in language',
            type: 'warning'
        });
        recommendations.push('💡 Consider cross-referencing with multiple sources');
    }
    
    if (textAnalysis.exclamationCount > 3) {
        findings.push({
            text: 'Excessive use of exclamation marks - emotional tone detected',
            type: 'warning'
        });
        recommendations.push('💡 Exercise caution - emotional language may indicate bias');
    }
    
    if (textAnalysis.capitalPercentage > 10) {
        findings.push({
            text: 'Unusual capitalization pattern - possible emotional emphasis',
            type: 'warning'
        });
    }
    
    if (Math.abs(textAnalysis.positiveCount - textAnalysis.negativeCount) > 5) {
        findings.push({
            text: 'Sentiment imbalance detected',
            type: 'warning'
        });
        recommendations.push('💡 Look for opposing viewpoints to get balanced perspective');
    } else {
        findings.push({
            text: 'Balanced sentiment throughout article',
            type: 'success'
        });
    }
    
    if (textAnalysis.contentLength > 1000) {
        findings.push({
            text: 'Comprehensive article with substantial content',
            type: 'success'
        });
    }
    
    if (!recommendations.length) {
        recommendations.push('✓ Article appears to follow journalistic standards');
        recommendations.push('✓ Content is well-structured and informative');
    }
    
    return { findings, recommendations };
}

function displayAnalysisResults(analysisResult) {
    const { credibilityScore, textAnalysis, report } = analysisResult;
    
    // Update score
    animateCounter(credibilityScore);
    updateProgressCircle(credibilityScore);
    
    // Update score interpretation
    let interpretation = '';
    if (credibilityScore >= 80) {
        interpretation = '✓ Highly credible - Appears to be reliable and well-researched';
    } else if (credibilityScore >= 60) {
        interpretation = '⚠ Moderately credible - Cross-reference with other sources';
    } else {
        interpretation = '✗ Low credibility - Exercise caution, verify before sharing';
    }
    document.getElementById('scoreInterpretation').textContent = interpretation;
    
    // Update other metrics
    const sourceRating = credibilityScore >= 75 ? 'High' : 
                        credibilityScore >= 50 ? 'Medium' : 'Low';
    document.getElementById('sourceRating').textContent = sourceRating;
    document.getElementById('sourceDetail').textContent = 
        `${sourceRating} reliability score based on content analysis`;
    
    // Update sentiment
    const sentiment = textAnalysis.positiveCount > textAnalysis.negativeCount ?
                     'Positive tone' :
                     textAnalysis.negativeCount > textAnalysis.positiveCount ?
                     'Negative tone' : 'Neutral tone';
    document.getElementById('sentimentResult').textContent = `Mixed - ${sentiment} detected`;
    
    // Update language
    const languageType = textAnalysis.vocabularyRichness > 0.6 ? 'Professional' : 'Conversational';
    document.getElementById('languageResult').textContent = `${languageType} writing detected`;
    
    // Update confidence
    const confidence = Math.max(70, credibilityScore - 10 + Math.random() * 20);
    document.getElementById('confidenceDisplay').textContent = Math.round(confidence) + '%';
    
    // Display findings
    displayFindings(report.findings);
    displayRecommendations(report.recommendations);
    
    // Show results
    DOM.resultsSection.style.display = 'block';
}

function displayFindings(findings) {
    const findingsList = document.getElementById('findingsList');
    findingsList.innerHTML = '';
    
    findings.forEach((finding, index) => {
        const item = document.createElement('div');
        item.className = `finding-item ${finding.type}`;
        item.innerHTML = `
            <span>${finding.type === 'success' ? '✓' : '⚠'}</span>
            <span>${finding.text}</span>
        `;
        item.style.animation = `slideInRight 0.4s ease ${index * 0.1}s both`;
        findingsList.appendChild(item);
    });
}

function displayRecommendations(recommendations) {
    const recommendationsList = document.getElementById('recommendationsList');
    recommendationsList.innerHTML = '';
    
    recommendations.forEach((rec, index) => {
        const item = document.createElement('div');
        item.className = 'recommendation-item';
        item.textContent = rec;
        item.style.animation = `slideInRight 0.4s ease ${index * 0.1}s both`;
        recommendationsList.appendChild(item);
    });
}

function animateCounter(targetScore) {
    const scoreElement = document.getElementById('scoreNumber');
    let currentScore = 0;
    const increment = targetScore / 50;
    
    const interval = setInterval(() => {
        currentScore += increment;
        if (currentScore >= targetScore) {
            currentScore = targetScore;
            clearInterval(interval);
        }
        scoreElement.textContent = Math.round(currentScore);
    }, 20);
}

function updateProgressCircle(score) {
    const circle = document.getElementById('progressCircle');
    const circumference = 339.292;
    const offset = circumference - (score / 100) * circumference;
    circle.style.strokeDashoffset = offset;
}

function resetAnalysis() {
    DOM.textInput.value = '';
    DOM.urlInput.value = '';
    DOM.resultsSection.style.display = 'none';
    DOM.textInput.focus();
}

// ============================================================================
// FORM VALIDATION
// ============================================================================
function setupFormValidation() {
    if (DOM.urlInput) {
        DOM.urlInput.addEventListener('blur', validateURL);
    }
    if (DOM.textInput) {
        DOM.textInput.addEventListener('input', validateTextInput);
    }
}

function validateURL(e) {
    const urlPattern = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;
    if (e.target.value && !urlPattern.test(e.target.value)) {
        showNotification('Please enter a valid URL', 'warning');
        e.target.style.borderColor = 'var(--danger-color)';
    } else {
        e.target.style.borderColor = '';
    }
}

function validateTextInput(e) {
    const minLength = 50;
    if (e.target.value.length < minLength && e.target.value.length > 0) {
        e.target.style.borderColor = 'var(--warning-color)';
    } else {
        e.target.style.borderColor = '';
    }
}

// ============================================================================
// FAQ MANAGEMENT
// ============================================================================
function toggleFAQ(e) {
    const faqItem = e.currentTarget.parentElement;
    faqItem.classList.toggle('active');
    
    // Close other FAQs
    DOM.faqQuestions.forEach(q => {
        if (q !== e.currentTarget) {
            q.parentElement.classList.remove('active');
        }
    });
    
    trackEvent('faq_opened', { question: e.currentTarget.textContent });
}

// ============================================================================
// BILLING MANAGEMENT
// ============================================================================
function toggleBillingType(e) {
    AppState.billingType = e.currentTarget.checked ? 'yearly' : 'monthly';
    
    // Update pricing display
    document.querySelectorAll('.pricing-card').forEach(card => {
        const prices = card.querySelectorAll('.price');
        prices.forEach(price => {
            const monthlyPrice = parseFloat(price.textContent) || 0;
            if (AppState.billingType === 'yearly') {
                const yearlyPrice = Math.round(monthlyPrice * 12 * 0.8);
                price.innerHTML = `$${yearlyPrice}<span>/year</span>`;
            } else {
                price.innerHTML = `$${monthlyPrice}<span>/month</span>`;
            }
        });
    });
    
    trackEvent('billing_toggled', { billingType: AppState.billingType });
}

// ============================================================================
// NEWSLETTER SUBSCRIPTION
// ============================================================================
function subscribeNewsletter() {
    const email = DOM.newsletterEmail?.value;
    
    if (!email) {
        showNotification('Please enter your email', 'error');
        return;
    }
    
    if (!isValidEmail(email)) {
        showNotification('Please enter a valid email', 'error');
        return;
    }
    
    // Simulate subscription
    DOM.newsletterBtn.disabled = true;
    DOM.newsletterBtn.textContent = 'Subscribing...';
    
    setTimeout(() => {
        showNotification('✓ Successfully subscribed to newsletter!', 'success');
        DOM.newsletterEmail.value = '';
        DOM.newsletterBtn.disabled = false;
        DOM.newsletterBtn.textContent = 'Subscribe';
        trackEvent('newsletter_subscribed', { email });
    }, 1000);
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ============================================================================
// SCROLL EFFECTS
// ============================================================================
function setupScrollEffects() {
    window.addEventListener('scroll', handleScroll);
}

function handleScroll() {
    const scrollPosition = window.scrollY;
    
    // Navbar scroll effect
    if (scrollPosition > 50) {
        DOM.navbar.classList.add('scrolled');
    } else {
        DOM.navbar.classList.remove('scrolled');
    }
}

// ============================================================================
// INTERSECTION OBSERVER FOR ANIMATIONS
// ============================================================================
function initializeIntersectionObserver() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);
    
    // Observe all animated elements
    document.querySelectorAll('.feature-card, .stat-card, .testimonial-card, .step-card').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
}

// ============================================================================
// RATE LIMITING
// ============================================================================
function checkRateLimit() {
    const now = Date.now();
    const timeSinceLastRequest = now - AppState.rateLimiter.lastRequestTime;
    
    if (timeSinceLastRequest > 1000) {
        AppState.rateLimiter.requestCount = 1;
    } else {
        AppState.rateLimiter.requestCount++;
    }
    
    AppState.rateLimiter.lastRequestTime = now;
    
    return AppState.rateLimiter.requestCount <= AppState.rateLimiter.maxRequests;
}

// ============================================================================
// NOTIFICATION SYSTEM
// ============================================================================
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: ${
            type === 'success' ? '#4caf50' :
            type === 'error' ? '#f44336' :
            type === 'warning' ? '#ff9800' : '#0066ff'
        };
        color: white;
        padding: 16px 24px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        animation: slideInRight 0.3s ease;
        max-width: 400px;
        word-wrap: break-word;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

function showLoading() {
    DOM.loadingSpinner.style.display = 'block';
}

function hideLoading() {
    DOM.loadingSpinner.style.display = 'none';
}

// ============================================================================
// KEYBOARD SHORTCUTS
// ============================================================================
function handleKeyboardShortcuts(e) {
    if (e.ctrlKey || e.metaKey) {
        switch(e.key) {
            case 'k':
                e.preventDefault();
                navigateTo('analyze');
                DOM.textInput?.focus();
                break;
            case 't':
                e.preventDefault();
                toggleTheme();
                break;
            case '/':
                e.preventDefault();
                const query = prompt('Search for page:');
                if (query) {
                    searchPages(query);
                }
                break;
        }
    }
}

function searchPages(query) {
    const pages = ['home', 'features', 'analyze', 'how-it-works', 'pricing', 'faq', 'about'];
    const match = pages.find(page => page.includes(query.toLowerCase()));
    if (match) {
        navigateTo(match);
    } else {
        showNotification('Page not found', 'warning');
    }
}

// ============================================================================
// PERFORMANCE OPTIMIZATIONS
// ============================================================================
function setupPerformanceOptimizations() {
    // Lazy load images
    if ('IntersectionObserver' in window) {
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.src = entry.target.dataset.src;
                    observer.unobserve(entry.target);
                }
            });
        });
        
        document.querySelectorAll('img[data-src]').forEach(img => {
            imageObserver.observe(img);
        });
    }
    
    // Debounce scroll
    let scrollTimeout;
    window.addEventListener('scroll', () => {
        clearTimeout(scrollTimeout);
        scrollTimeout = setTimeout(() => {
            // Heavy operations here
        }, 250);
    });
}

// ============================================================================
// ANALYTICS & TRACKING
// ============================================================================
const EventTracker = {
    events: [],
    maxEvents: 100,
    
    track(eventName, data = {}) {
        const event = {
            name: eventName,
            data,
            timestamp: new Date(),
            url: window.location.href
        };
        
        this.events.push(event);
        if (this.events.length > this.maxEvents) {
            this.events.shift();
        }
        
        console.log(`📊 Event tracked: ${eventName}`, data);
    },
    
    getEvents() {
        return this.events;
    },
    
    clearEvents() {
        this.events = [];
    },
    
    exportEvents() {
        return JSON.stringify(this.events, null, 2);
    }
};

function trackEvent(eventName, data) {
    EventTracker.track(eventName, data);
}

// ============================================================================
// PRELOAD ANALYSIS DATA
// ============================================================================
function preloadAnalysisData() {
    // Sample data for faster loading
    const sampleAnalysis = {
        credibilityScore: 75,
        textAnalysis: {
            wordCount: 500,
            sentenceCount: 25,
            vocabularyRichness: 0.65
        },
        report: {
            findings: [
                { text: 'Source is verified and reputable', type: 'success' },
                { text: 'Article contains factual claims', type: 'success' }
            ],
            recommendations: [
                '✓ Article follows journalistic standards',
                '✓ Content is well-researched'
            ]
        }
    };
    
    AppState.apiCache.set('sample', sampleAnalysis);
}

// ============================================================================
// EXPORT FOR DEBUGGING
// ============================================================================
window.TruthLensDebug = {
    getState: () => AppState,
    getAnalyses: () => AppState.analyses,
    getEvents: () => EventTracker.getEvents(),
    clearCache: () => AppState.apiCache.clear(),
    exportData: () => {
        return {
            state: AppState,
            events: EventTracker.getEvents(),
            timestamp: new Date()
        };
    }
};

console.log('💡 Debug mode available: window.TruthLensDebug');
// Add: Enable Analyze tab switching for 'media'
function switchTab(e) {
    const tabName = e.currentTarget.getAttribute('data-tab');
    
    // Remove active class from all tabs and contents
    DOM.tabBtns.forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });

    // Add active class to clicked tab and corresponding content
    e.currentTarget.classList.add('active');
    const tabContent = document.getElementById(`${tabName}-tab`);
    if (tabContent) {
        tabContent.classList.add('active');
    }
}

// Add: Navbar "Start Analyzing" button fixes
document.getElementById('startBtn').addEventListener('click', function(e) {
    e.preventDefault();
    navigateTo('analyze');
});

// Add: Simple file preview (image/video)
const mediaInput = document.getElementById('mediaInput');
const mediaPreview = document.getElementById('mediaPreview');
if (mediaInput && mediaPreview) {
    mediaInput.addEventListener('change', function(){
        mediaPreview.innerHTML = '';
        if (!mediaInput.files.length) return;
        const file = mediaInput.files[0];
        if (file.type.startsWith('image/')) {
            const img = document.createElement('img');
            img.src = URL.createObjectURL(file);
            img.style.maxWidth = '200px';
            img.style.maxHeight = '120px';
            img.onload = () => URL.revokeObjectURL(img.src);
            mediaPreview.appendChild(img);
        } else if (file.type.startsWith('video/')) {
            const vid = document.createElement('video');
            vid.src = URL.createObjectURL(file);
            vid.controls = true;
            vid.style.maxWidth = '200px';
            vid.style.maxHeight = '120px';
            vid.onloadeddata = () => URL.revokeObjectURL(vid.src);
            mediaPreview.appendChild(vid);
        } else {
            mediaPreview.textContent = 'Unsupported file format';
        }
    });
}
