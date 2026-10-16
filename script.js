// ============ BOOT: decide which screen to show ============
(function checkCachedUser() {
    const softLoggedOut = localStorage.getItem('an_soft_logged_out') === 'true';
    const remembered = JSON.parse(localStorage.getItem('an_remembered_accounts') || '[]');
    const authScreen = document.getElementById('auth-screen');

    if (softLoggedOut && remembered.length > 0) {
        // Soft-logout state — hide auth, picker will render after load
        if (authScreen) authScreen.classList.add('hidden');
    } else if (localStorage.getItem('an_logged_user')) {
        // Normal cached session
        if (authScreen) authScreen.classList.add('hidden');
    }
})();



        // ============ ONBOARDING LOGIC ============
        (function initOnboarding() {
            const SEEN_KEY = 'an_onboarding_seen';

            // If user has seen onboarding before, do nothing — auth screen handles itself
            if (localStorage.getItem(SEEN_KEY)) return;

            // First-time visitor: show onboarding immediately
            const screen = document.getElementById('onboarding-screen');
            setTimeout(() => {
                screen.classList.remove('hidden');
                lucide.createIcons();
            }, 80);
        })();

        // Current onboarding slide index
        let obCurrentSlide = 0;
        const OB_TOTAL = 3;

        function _obGoTo(index) {
            obCurrentSlide = index;
            const slider = document.getElementById('ob-slides');
            const dots   = document.querySelectorAll('.ob-dot');
            const skip   = document.getElementById('ob-skip');

            // Move slider
            slider.style.transform = `translateX(-${(100 / OB_TOTAL) * index}%)`;

            // Update dots
            dots.forEach((d, i) => d.classList.toggle('active', i === index));

            // Hide skip on last slide
            if (skip) skip.classList.toggle('hidden-btn', index === OB_TOTAL - 1);
        }

        function nextSlide() {
            if (obCurrentSlide < OB_TOTAL - 1) {
                _obGoTo(obCurrentSlide + 1);
            }
        }

        function skipOnboarding() {
            _markOnboardingSeen();
            _hideOnboarding();
        }

        function finishOnboarding() {
            _markOnboardingSeen();
            _hideOnboarding();
        }

        function _markOnboardingSeen() {
            localStorage.setItem('an_onboarding_seen', 'true');
        }

        function _hideOnboarding() {
            const screen = document.getElementById('onboarding-screen');
            screen.style.transition = 'opacity 0.45s ease';
            screen.style.opacity = '0';
            setTimeout(() => {
                screen.classList.add('hidden');
                screen.style.opacity = '';
                screen.style.transition = '';
            }, 450);
        }

        // ── Touch / swipe support ────────────────────────────
        (function addSwipeSupport() {
            let startX = 0;
            let isDragging = false;

            const el = document.getElementById('onboarding-screen');
            if (!el) return;

            el.addEventListener('touchstart', (e) => {
                startX = e.touches[0].clientX;
                isDragging = true;
            }, { passive: true });

            el.addEventListener('touchend', (e) => {
                if (!isDragging) return;
                isDragging = false;
                const diff = startX - e.changedTouches[0].clientX;
                if (Math.abs(diff) < 40) return; // too small
                if (diff > 0 && obCurrentSlide < OB_TOTAL - 1) {
                    _obGoTo(obCurrentSlide + 1);
                } else if (diff < 0 && obCurrentSlide > 0) {
                    _obGoTo(obCurrentSlide - 1);
                }
            }, { passive: true });
        })();

        // Dot clicks
        document.querySelectorAll('.ob-dot').forEach(dot => {
            dot.addEventListener('click', () => {
                const target = parseInt(dot.dataset.slide);
                _obGoTo(target);
            });
        });
        const firebaseConfig = {
            apiKey: "AIzaSyAoV_CPQQAu2q4LyoktjWL1THAqjZQNOsw",
            authDomain: "awesome-naturals-ba772.firebaseapp.com",
            projectId: "awesome-naturals-ba772",
            storageBucket: "awesome-naturals-ba772.firebasestorage.app",
            messagingSenderId: "316360489264",
            appId: "1:316360489264:web:acb4c1c70788cd40eaf0f5"
        };

        // Initialize Firebase
        firebase.initializeApp(firebaseConfig);
        const auth = firebase.auth();
        
        // Handle the redirect result when user comes back from Google (redirect fallback flow)
auth.getRedirectResult()
    .then((result) => {
        if (result && result.user) {
            console.log('Google redirect sign-in successful:', result.user);
            const userName = result.user.displayName || result.user.email.split('@')[0];
            const isNew = result.additionalUserInfo && result.additionalUserInfo.isNewUser;
            setTimeout(() => {
                showToast(isNew
                    ? `🎉 Welcome to Awesome Naturals, ${userName}!`
                    : `👋 Welcome back, ${userName}!`, 'success');
            }, 400);
            hideAuthScreen();
        }
    })
    .catch((error) => {
        console.error('Redirect result error:', error);
        const silent = ['auth/no-auth-event', 'auth/cancelled-popup-request', 'auth/popup-closed-by-user'];
        if (!error.code || silent.includes(error.code)) return;
        let msg = 'Google sign-in failed. Please try again.';
        if (error.code === 'auth/network-request-failed') msg = 'Network error. Check your connection.';
        if (error.code === 'auth/unauthorized-domain') msg = 'Domain not authorized for Google sign-in.';
        setTimeout(() => showToast(msg, 'error'), 400);
    });

        // Auth state variables
        let isAuthenticated = false;
        let currentUser = null;
        let currentPage = 'home';

// Listen for auth state changes
auth.onAuthStateChanged((user) => {
    if (user) {
        // If user soft-logged-out, don't auto-restore — show picker instead
        const softLoggedOut = localStorage.getItem('an_soft_logged_out') === 'true';
        if (softLoggedOut) {
            // Keep remembered accounts updated but don't restore session
            _addToRememberedAccounts({
                uid: user.uid,
                name: user.displayName || user.email.split('@')[0],
                email: user.email,
                photoURL: user.photoURL
            });
            // Ensure picker is visible
            const picker = document.getElementById('account-picker-screen');
            if (picker && picker.classList.contains('hidden')) showAccountPicker();
            return;
        }

        // Load saved address from localStorage
        const savedAddress = localStorage.getItem(`user_address_${user.uid}`) || '';

        currentUser = {
            uid: user.uid,
            name: user.displayName || user.email.split('@')[0],
            email: user.email,
            photoURL: user.photoURL,
            address: savedAddress
        };
        isAuthenticated = true;

        // Save to remembered accounts
        _addToRememberedAccounts({ uid: user.uid, name: currentUser.name, email: user.email, photoURL: user.photoURL });
        localStorage.removeItem('an_soft_logged_out');

        // Persist for boot-time check
        localStorage.setItem('an_logged_user', JSON.stringify({
            uid: user.uid, name: currentUser.name, email: user.email, photoURL: user.photoURL
        }));

        // Hide picker if visible
        const picker = document.getElementById('account-picker-screen');
        if (picker) picker.classList.add('hidden');

        hideAuthScreen();
        renderAccountPage();
        renderCategories();
        renderProducts();
        updateHeaderAvatar();
    } else {
        currentUser = null;
        isAuthenticated = false;
        renderAccountPage();
        updateHeaderAvatar();
    }
});

        // Switch between login and signup tabs
        function switchAuthTab(tab) {
            const tabs = document.querySelectorAll('.auth-tab');
            const forms = document.querySelectorAll('.auth-form');
            
            tabs.forEach(t => t.classList.remove('active'));
            forms.forEach(f => f.classList.remove('active'));
            
            if (tab === 'login') {
                tabs[0].classList.add('active');
                document.getElementById('login-form').classList.add('active');
            } else {
                tabs[1].classList.add('active');
                document.getElementById('signup-form').classList.add('active');
                // Reset signup to step 1
                document.querySelectorAll('.signup-step').forEach(s => s.classList.remove('active'));
                document.getElementById('signup-step-1').classList.add('active');
                signupCurrentStep = 1;
                updateSignupProgress();
            }
        }

        // Handle login with Firebase
        async function handleLogin(event) {
            event.preventDefault();
            
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;
            const submitBtn = event.target.querySelector('.auth-submit-btn');
            
            submitBtn.disabled = true;
            submitBtn.textContent = 'Logging in...';
            
            try {
                const userCredential = await auth.signInWithEmailAndPassword(email, password);
                showToast(`👋 Welcome back, ${userCredential.user.displayName || userCredential.user.email.split('@')[0]}!`, 'success');
                hideAuthScreen();
            } catch (error) {
                console.error('Login error:', error);
                let errorMessage = 'Login failed. Please try again.';
                
                switch (error.code) {
                    case 'auth/user-not-found':
                        errorMessage = 'No account found with this email.';
                        break;
                    case 'auth/wrong-password':
                        errorMessage = 'Incorrect password.';
                        break;
                    case 'auth/invalid-email':
                        errorMessage = 'Invalid email address.';
                        break;
                    case 'auth/user-disabled':
                        errorMessage = 'This account has been disabled.';
                        break;
                    case 'auth/too-many-requests':
                        errorMessage = 'Too many failed attempts. Please try again later.';
                        break;
                }
                
                alert(errorMessage);
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Login';
            }
        }

        // ── Step-based Signup ──────────────────────────────────────────────
        let signupCurrentStep = 1;
        const SIGNUP_TOTAL = 4;

        function updateSignupProgress() {
            document.getElementById('signup-progress-label').textContent = `Step ${signupCurrentStep} of ${SIGNUP_TOTAL}`;
            document.querySelectorAll('.progress-dot').forEach((dot, i) => {
                dot.classList.toggle('active', i < signupCurrentStep);
            });
            const backBtn = document.getElementById('signup-back-btn');
            backBtn.classList.toggle('hidden', signupCurrentStep === 1);
            const nextBtn = document.getElementById('signup-next-btn');
            nextBtn.textContent = signupCurrentStep === SIGNUP_TOTAL ? 'Create Account' : 'Continue →';
        }

        function signupGoBack() {
            if (signupCurrentStep <= 1) return;
            document.getElementById(`signup-step-${signupCurrentStep}`).classList.remove('active');
            signupCurrentStep--;
            document.getElementById(`signup-step-${signupCurrentStep}`).classList.add('active');
            updateSignupProgress();
        }

        async function handleSignupStep(event) {
            event.preventDefault();

            // Validate current step
            if (signupCurrentStep === 1) {
                const name = document.getElementById('signup-name').value.trim();
                if (!name) { showToast('Please enter your full name.', 'error'); return; }
            } else if (signupCurrentStep === 2) {
                const email = document.getElementById('signup-email').value.trim();
                if (!email || !email.includes('@')) { showToast('Please enter a valid email address.', 'error'); return; }
            } else if (signupCurrentStep === 3) {
                const pw = document.getElementById('signup-password').value;
                if (pw.length < 6) { showToast('Password must be at least 6 characters.', 'error'); return; }
            } else if (signupCurrentStep === 4) {
                // Final step — create account
                const name     = document.getElementById('signup-name').value.trim();
                const email    = document.getElementById('signup-email').value.trim();
                const password = document.getElementById('signup-password').value;
                const confirm  = document.getElementById('signup-confirm').value;

                if (password !== confirm) { showToast('Passwords do not match!', 'error'); return; }

                const nextBtn = document.getElementById('signup-next-btn');
                nextBtn.disabled = true;
                nextBtn.textContent = 'Creating account...';

                try {
                    const userCredential = await auth.createUserWithEmailAndPassword(email, password);
                    await userCredential.user.updateProfile({ displayName: name });
                    showSignupSuccess();
                } catch (error) {
                    let msg = 'Signup failed. Please try again.';
                    if (error.code === 'auth/email-already-in-use') msg = 'An account with this email already exists.';
                    else if (error.code === 'auth/invalid-email') msg = 'Invalid email address.';
                    else if (error.code === 'auth/weak-password') msg = 'Password too weak. Use at least 6 characters.';
                    showToast(msg, 'error');
                    nextBtn.disabled = false;
                    nextBtn.textContent = 'Create Account';
                }
                return;
            }

            // Advance to next step
            document.getElementById(`signup-step-${signupCurrentStep}`).classList.remove('active');
            signupCurrentStep++;
            document.getElementById(`signup-step-${signupCurrentStep}`).classList.add('active');
            updateSignupProgress();

            // Auto-focus the input in the new step
            const input = document.querySelector(`#signup-step-${signupCurrentStep} .form-input`);
            if (input) setTimeout(() => input.focus(), 80);
        }

        function showSignupSuccess() {
            const overlay = document.getElementById('signup-success-overlay');
            overlay.classList.remove('hidden');
            lucide.createIcons();
            setTimeout(() => {
                overlay.style.opacity = '0';
                setTimeout(() => {
                    overlay.classList.add('hidden');
                    overlay.style.opacity = '';
                    hideAuthScreen();
                }, 500);
            }, 3000);
        }

        // Handle signup with Firebase (kept for reference, replaced by step logic above)
        async function handleSignup(event) {
            event.preventDefault();
        }

        // Google Sign-In — popup first, redirect as fallback
async function socialLogin(provider) {
    if (provider !== 'google') {
        alert(`${provider} login coming soon!`);
        return;
    }

    const googleProvider = new firebase.auth.GoogleAuthProvider();
    googleProvider.addScope('profile');
    googleProvider.addScope('email');
    googleProvider.setCustomParameters({ prompt: 'select_account' });

    // Show loading state on all Google buttons
    const btns = document.querySelectorAll('.social-btn');
    btns.forEach(b => {
        b.disabled = true;
        b._originalHTML = b.innerHTML;
        b.innerHTML = `<svg style="animation:_gspin 1s linear infinite;width:20px;height:20px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg> Connecting…`;
    });

    // Inject spinner keyframes once
    if (!document.getElementById('_gspinstyle')) {
        const s = document.createElement('style');
        s.id = '_gspinstyle';
        s.textContent = '@keyframes _gspin{to{transform:rotate(360deg)}}';
        document.head.appendChild(s);
    }

    const resetBtns = () => {
        btns.forEach(b => { b.disabled = false; if (b._originalHTML) b.innerHTML = b._originalHTML; });
    };

    try {
        // PRIMARY: popup
        const result = await auth.signInWithPopup(googleProvider);
        const name = result.user.displayName || result.user.email.split('@')[0];
        const isNew = result.additionalUserInfo && result.additionalUserInfo.isNewUser;
        showToast(isNew ? `🎉 Welcome, ${name}!` : `👋 Welcome back, ${name}!`, 'success');
        hideAuthScreen();

    } catch (err) {
        console.warn('Popup failed:', err.code);

        if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
            // User dismissed — silently restore
            resetBtns();
            return;
        }

        if (err.code === 'auth/popup-blocked') {
            // FALLBACK: redirect
            showToast('Popup blocked — redirecting to Google…', 'info');
            try {
                await auth.signInWithRedirect(googleProvider);
                return; // page will reload; result caught by getRedirectResult above
            } catch (redirectErr) {
                console.error('Redirect also failed:', redirectErr);
                showToast('Google sign-in failed. Please try again.', 'error');
            }
        } else if (err.code === 'auth/network-request-failed') {
            showToast('Network error. Check your connection.', 'error');
        } else if (err.code === 'auth/unauthorized-domain') {
            showToast('Domain not authorized. Contact support.', 'error');
        } else {
            showToast('Google sign-in failed. Please try again.', 'error');
        }
    } finally {
        resetBtns();
    }
}

// ── Minimal toast (fully self-contained, zero CSS file changes) ──
function showToast(message, type) {
    document.querySelectorAll('._an_toast').forEach(t => t.remove());
    const bg = type === 'success' ? '#166534' : type === 'error' ? '#7f1d1d' : '#1e3a5f';
    const border = type === 'success' ? '#22c55e' : type === 'error' ? '#ef4444' : '#3b82f6';
    const t = document.createElement('div');
    t.className = '_an_toast';
    t.textContent = message;
    t.style.cssText = `position:fixed;top:18px;left:50%;transform:translateX(-50%) translateY(-60px);
        background:${bg};border:1.5px solid ${border};color:#fff;padding:11px 20px;border-radius:12px;
        font-size:14px;font-weight:600;z-index:999999;box-shadow:0 6px 24px rgba(0,0,0,.3);
        max-width:88vw;text-align:center;font-family:inherit;
        transition:transform .35s cubic-bezier(.34,1.56,.64,1),opacity .3s;opacity:0;pointer-events:none;`;
    document.body.appendChild(t);
    requestAnimationFrame(() => requestAnimationFrame(() => {
        t.style.opacity = '1';
        t.style.transform = 'translateX(-50%) translateY(0)';
    }));
    setTimeout(() => {
        t.style.opacity = '0';
        t.style.transform = 'translateX(-50%) translateY(-20px)';
        setTimeout(() => t.remove(), 400);
    }, 3800);
}

        // Password Reset
        async function resetPassword() {
            const email = prompt('Enter your email address to reset password:');
            
            if (!email) return;
            
            try {
                await auth.sendPasswordResetEmail(email);
                alert('Password reset email sent! Check your inbox.');
            } catch (error) {
                console.error('Password reset error:', error);
                
                if (error.code === 'auth/user-not-found') {
                    alert('No account found with this email.');
                } else {
                    alert('Failed to send password reset email. Please try again.');
                }
            }
        }

        // Skip authentication
        function skipAuth() {
            hideAuthScreen();
        }

// Hide auth screen and navigate to products page
function hideAuthScreen() {
    const authScreen = document.getElementById('auth-screen');
    authScreen.classList.add('hidden');
    // Always land on the products (home) page after auth
    switchPage('home');
}

        // Show auth screen
        function showAuthScreen() {
            document.getElementById('auth-screen').classList.remove('hidden');
        }

        // Soft logout — keeps Firebase session alive, shows account picker
        function logout() {
            closeSidebar();
            if (!currentUser) return;

            // Save to remembered accounts
            _addToRememberedAccounts({
                uid: currentUser.uid,
                name: currentUser.name,
                email: currentUser.email,
                photoURL: currentUser.photoURL
            });

            // Mark as soft-logged-out
            localStorage.setItem('an_soft_logged_out', 'true');
            localStorage.removeItem('an_logged_user');

            // Clear UI state (DO NOT call auth.signOut())
            currentUser = null;
            isAuthenticated = false;
            renderAccountPage();
            updateHeaderAvatar();

            // Show account picker
            showAccountPicker();
        }

        // Delete Account function
        async function deleteAccount() {
            const confirmed = confirm('⚠️ WARNING: This action cannot be undone!\n\nAre you absolutely sure you want to delete your account? All your data will be permanently removed.');
            
            if (!confirmed) return;
            
            // Additional confirmation
            const doubleConfirm = prompt('Type "DELETE" (in capital letters) to confirm account deletion:');
            
            if (doubleConfirm !== 'DELETE') {
                alert('Account deletion cancelled.');
                return;
            }
            
            try {
                const user = auth.currentUser;

                // Remove cached user so auth screen shows fresh on next visit
                localStorage.removeItem('an_logged_user');
                if (user) {
                    localStorage.removeItem(`user_address_${user.uid}`);
                }

                await user.delete();
                alert('Your account has been permanently deleted.');
                switchPage('home');
                showAuthScreen(); // Show auth screen so they can re-register
            } catch (error) {
                console.error('Delete account error:', error);
                
                if (error.code === 'auth/requires-recent-login') {
                    alert('For security reasons, please log out and log back in, then try deleting your account again.');
                } else {
                    alert('Failed to delete account. Please try again or contact support.');
                }
            }
        }

// Products Data with Variants
const products = [
    { id: 1, name: 'Stress Relieve Tea', price: 7000, category: 'Tea', image: 'https://i.imgur.com/mNGYUHt.png' },
    { id: 2, name: 'Olive Tea Weight Loss', price: 7000, category: 'Tea', image: 'https://i.postimg.cc/25XqV0wP/1768192890524.png' },
    { 
        id: 3, 
        name: 'Dates Powder', 
        category: 'Superfoods', 
        image: 'https://i.postimg.cc/HsSk9TTR/1765232715534-Firefly-Gemini-Flash-Generate-a-studio-edited-product-image-with-the-image-provided-72.png',
        hasVariants: true,
        variants: [
            { id: '3a', name: 'Dates Powder (350g)', price: 5000 },
            { id: '3b', name: 'Dates Powder (500g)', price: 7000 },
            { id: '3c', name: 'Dates Powder (1kg)', price: 14000 }
        ]
    },
    { id: 6, name: 'Curry Powder', price: 3000, category: 'Spices', image: 'https://i.postimg.cc/hj4YsRDw/IMG_20251203_WA0067.jpg' },
    { id: 7, name: 'Rosemary', price: 3500, category: 'Spices', image: 'https://i.postimg.cc/zv2j47kv/1768474758738.png' },
    { 
        id: 8, 
        name: 'Thyme', 
        category: 'Spices', 
        image: 'https://i.postimg.cc/MH3Dg5mF/1768474590581.png',
        hasVariants: true,
        variants: [
            { id: '8a', name: 'Thyme 200g', price: 2500 },
            { id: '8b', name: 'Thyme 500g', price: 4000 }
        ]
    },
    { 
        id: 10, 
        name: 'Natural Honey', 
        category: 'Honey', 
        image: 'https://i.postimg.cc/85kY4gpw/1765232813764_Firefly_Gemini_Flash_Generate_a_studio_edited_product_image_with_the_image_provided_44.png',
        hasVariants: true,
        variants: [
            { id: '10a', name: 'Natural Honey 75cl', price: 7000 },
            { id: '10b', name: 'Natural Honey 35cl', price: 3500 }
        ]
    },
    { id: 12, name: 'Turmeric Powder', price: 3000, category: 'Spices', image: 'https://i.postimg.cc/N0ry21zg/1768193108360.png' },
    { id: 13, name: 'Jollof and Stew Spice', price: 3000, category: 'Spices', image: 'https://i.postimg.cc/rmXknWFp/1768192463446.png' },
    { id: 14, name: 'Pepper Soup Spice', price: 3000, category: 'Spices', image: 'https://i.postimg.cc/Pxf7ynXR/IMG_20251203_WA0066.jpg' },
    { 
        id: 15, 
        name: 'Fura Drink', 
        category: 'Beverages', 
        image: 'https://i.postimg.cc/vTZhPk5d/IMG_20251203_WA0069.jpg',
        hasVariants: true,
        variants: [
            { id: '15a', name: 'Fura Drink 50cl', price: 1800 },
            { id: '15b', name: 'Fura Drink 35cl', price: 1200 }
        ]
    },
    { id: 17, name: 'Oregano', price: 4000, category: 'Spices', image: 'https://i.postimg.cc/7hZ9Bd0j/1768474539138.png' },
    { id: 18, name: 'Basil', price: 3000, category: 'Spices', image: 'https://i.postimg.cc/j2GPB5Jh/1768519422336.png' },
    { id: 19, name: 'Detoxifier', price: 7000, category: 'Tea', image: 'https://i.postimg.cc/tTrMmv7X/1765232897716_Firefly_Gemini_Flash_Generate_a_studio_edited_product_image_with_the_image_provided_36.png' },
    { id: 20, name: 'Chia Seeds', price: 7000, category: 'Superfoods', image: 'https://i.postimg.cc/TYPZcQqq/1768192602846.png' },
    { id: 21, name: 'Cayenne Pepper', price: 3000, category: 'Spices', image: 'https://i.postimg.cc/d3NBg69t/1768474895266.png' },
    
    // New Products
    { id: 22, name: 'Banga Spice', price: 3000, category: 'Spices', image: 'https://i.postimg.cc/VvwN4Mzt/37db412788fe87a6653e6e3d45149e4d.png' },
    { id: 23, name: 'Sesame', price: 4000, category: 'Superfoods', image: 'https://i.postimg.cc/8zctdBRJ/Notes-260220-222925-c5d.png' },
    { id: 24, name: 'Pumpkin Seed', price: 4500, category: 'Superfoods', image: 'https://i.postimg.cc/02FJ3Ygz/5ae9ec84015837f9ae73f29646544ac1.png' },
    { id: 25, name: 'Paprika Powder', price: 4500, category: 'Spices', image: 'https://i.postimg.cc/v8S1grZg/25db2e6ed730b8f92f6904ae54cc13e9.png' },
    { id: 26, name: 'Neem Powder', price: 2500, category: 'Superfoods', image: 'https://i.postimg.cc/9fyRZFB1/bbcf60f560164e2d772e0fa294baa279.png' },
    { id: 27, name: 'Moringa Powder', price: 3500, category: 'Superfoods', image: 'https://i.postimg.cc/qq9MmGtB/82d57dc29d09aa67b673f5c085201bfa.png' },
    { id: 28, name: 'Parsley', price: 4000, category: 'Spices', image: 'https://i.postimg.cc/s2wfFzBP/cef1331d4b7af9cd1fb540547baec59c.png' },
    { id: 29, name: 'Sage', price: 5500, category: 'Spices', image: 'https://i.postimg.cc/VLnbxSzH/52dfe9580de799a2382a32e5b5864776.png' },
    { id: 30, name: 'Green Tea', price: 4000, category: 'Tea', image: 'https://i.postimg.cc/5yv6WGWJ/86f61a9db7daef476046dc580facde2b.png' },
    { id: 31, name: 'Mint', price: 3500, category: 'Spices', image: 'https://i.postimg.cc/Gmb96q72/570ecf9116434ba8876a5d94764fbd4e.png' },
    { id: 32, name: 'Ginger & Garlic Powder', price: 4500, category: 'Spices', image: 'https://i.postimg.cc/hvtrJXNR/IMG_20260222_WA0033.jpg' },
    { id: 33, name: 'Cinnamon Powder', price: 4500, category: 'Spices', image: 'https://i.postimg.cc/FsVHb0rQ/e818209a209ddbeab22ef35a401dd997.png' },
    { id: 34, name: 'Ginseng Powder', price: 8000, category: 'Superfoods', image: 'https://i.postimg.cc/gjPG82Q5/cd57c4f32808689300418a361268f8d9.png' },
    { id: 35, name: 'Maca Root Powder', price: 7000, category: 'Superfoods', image: 'https://i.postimg.cc/kXs7R9cF/1a00cf41f5f98236f4b818dbb3415e33.png' },
    { id: 36, name: 'Garlic Powder', price: 2500, category: 'Spices', image: 'https://i.postimg.cc/YqsHCgTF/414fd38b7bf29edff72d3cb9b8a1546e.png' },
    { id: 37, name: 'Wellnest Pap', price: 9000, category: 'Beverages', image: 'https://i.postimg.cc/2ySwq1gk/IMG_20260222_WA0031.jpg' },
    { id: 38, name: 'Nutty Pap', price: 10000, category: 'Beverages', image: 'https://i.postimg.cc/kGC5w87X/be6d1a43decf8bc3966ddce2e576cefb.png' },
    { id: 39, name: 'Stevia', price: 6000, category: 'Superfoods', image: 'https://i.postimg.cc/QCdbBFvs/IMG_20260222_WA0032.jpg' },
    { id: 40, name: 'Almond', price: 6000, category: 'Superfoods', image: 'https://i.postimg.cc/mD7sLGkK/6cc458727fbd15944ffe780dc7b0b281.png' },
    { id: 41, name: 'Baobab Powder', price: 5000, category: 'Superfoods', image: 'https://i.postimg.cc/TYtXY0dz/374f55acbef28008a76a29cf6a99d503.png' },
    { id: 42, name: 'Castor Oil', price: 3000, category: 'Oils', image: 'https://i.postimg.cc/tT3K0tvf/d981a6813bcecc5442083b30721ae3c2.png' },
    { id: 43, name: 'Vitex Powder', price: 8000, category: 'Superfoods', image: 'https://i.postimg.cc/L827xrVQ/7e2497d6e752b270c92ab570ccfb22f8.png' },
    { id: 44, name: 'Beetroot Extract', price: 6500, category: 'Superfoods', image: 'https://i.postimg.cc/02qHNLFB/0490a0ee3bed08fde9734ef2fb70c9e8.png' },
    { id: 45, name: 'Fenugreek Oil', price: 4000, category: 'Oils', image: 'https://i.postimg.cc/26Z2kwxg/8a5344ec417696913bc860cc1ca43847.png' },
    { id: 46, name: 'White Pepper', price: 5000, category: 'Spices', image: 'https://i.postimg.cc/9MYwYwX9/861ee6c773392ee1570ce2529f3beb7c.png' },
    { id: 47, name: 'Black Pepper', price: 5000, category: 'Spices', image: 'https://i.postimg.cc/QCVNKFFG/8bdadc3b11434186ba66cbaf0c9288c1.png' },
    { id: 48, name: 'Green Coffee', price: 6000, category: 'Beverages', image: 'https://i.postimg.cc/CKYFHPRH/32133aa3c05d493b4e1d3a32540ac924.png' },
    { id: 49, name: 'Red Clovers', price: 7000, category: 'Tea', image: 'https://i.postimg.cc/wMB5tQ5M/eb97c03ef8a07e4cc71e316bf4f452fe.png' },
    { id: 50, name: 'Anise Star', price: 4000, category: 'Spices', image: 'https://i.postimg.cc/x1QvMQP0/1d52efa89c6fa089406760a2652a7de1.png' },
    { id: 51, name: 'Sunflower Seeds', price: 5000, category: 'Superfoods', image: 'https://i.postimg.cc/zGqh3jJV/da784b6e5d7683eabb188acb9e1e38ea.png' },
    { id: 52, name: 'Lemon Balm', price: 7500, category: 'Tea', image: 'https://i.postimg.cc/prd728pD/0210c82bc56761ad0d38e6aa05f57204.png' },
    { id: 53, name: 'Aloe Vera Powder', price: 6500, category: 'Superfoods', image: 'https://i.postimg.cc/mDmX6D8M/a9bc61725b123c725041894362eadcda.png' },
    { id: 54, name: 'Fried Rice Spices', price: 3500, category: 'Spices', image: 'https://i.postimg.cc/MHwGtRzv/64ee13ede48500686eecb9b3a3d1bb33.png' },
    { id: 55, name: 'Flaxseed', price: 3000, category: 'Superfoods', image: 'https://i.postimg.cc/vT6KgytT/baaeab0ab031b07ba31090732857c4b6.png' },
    { id: 56, name: 'Fenugreek', price: 6000, category: 'Spices', image: 'https://i.postimg.cc/52nMMx7z/1cc1fb51e2773d901f337930dad5992c.png' },
    { id: 57, name: 'Fennel', price: 3000, category: 'Spices', image: 'https://i.postimg.cc/NGmqj8Ch/a060a8d7d9ca5aeb3d89dc54af9493cb.png' },
    { id: 58, name: 'Dandelion Root', price: 5000, category: 'Tea', image: 'https://i.postimg.cc/9fKKWzGD/647ea536262986d917c84888a9affab9.png' },
    { id: 59, name: 'Dandelion Mix', price: 10000, category: 'Tea', image: 'https://i.postimg.cc/yxKNn97S/5870cd564a9d46a06a4723c1d73d26d8.png' },
    { id: 60, name: 'Cloves', price: 5000, category: 'Spices', image: 'https://i.postimg.cc/28Gt104w/e0f3d7b68a222c71be0aaafda536c67f.png' },
    { id: 61, name: 'Chamomile', price: 7500, category: 'Tea', image: 'https://i.postimg.cc/5tQ8Dy0F/307204ac04d7bc8e249d4db4ae16dd10.png' },
    { id: 62, name: 'Cardamom', price: 13000, category: 'Spices', image: 'https://i.postimg.cc/QxN1h0CK/c07c8b46964e7de8e94fd7d66e598590.png' },
    { id: 63, name: 'Calendula', price: 6500, category: 'Tea', image: 'https://i.postimg.cc/mgzcgqGp/fe0eb061ff282c75e5ff32ebf52e0429.png' },
    { id: 64, name: 'Blackseed', price: 3000, category: 'Superfoods', image: 'https://i.postimg.cc/vT2BQ72b/97568a31be8c28f4165145c64ba8a9e0.png' },
    { id: 65, name: 'Blackseed Oil', price: 10000, category: 'Oils', image: 'https://i.postimg.cc/vT2BQ72y/14682310f947156470f02aded4cd5e37.png' },
    { id: 66, name: 'Beetroot Powder', price: 3000, category: 'Superfoods', image: 'https://i.postimg.cc/bNGYxtFY/7122d1f3d739bc8aa7c7a987c8cd6d94.png' },
    { id: 67, name: 'Tiger Nut Powder', price: 8000, category: 'Superfoods', image: 'https://i.postimg.cc/8cGCwWTf/c7de48d8458a47f9b13307bd4039ff72.png' },
    { id: 68, name: 'Wormwood', price: 7000, category: 'Tea', image: 'https://i.postimg.cc/ZqfKPxZC/70ca2de88f311de4cd7f3a2b71565ee8.png' },
    { id: 69, name: 'Slippery Elm', price: 7000, category: 'Superfoods', image: 'https://i.postimg.cc/QN7hV3BH/d5951b426ef1e4dbdf6890ebdd55ac8c.png' },
    { id: 70, name: 'Cumin Seeds', price: 2850, category: 'Spices', image: 'https://i.postimg.cc/Gm2H7xxR/9405706e36de319d8af0e726b2eb1d9e.png' },
    { id: 71, name: 'Yaji Spices', price: 3000, category: 'Spices', image: 'https://i.postimg.cc/hv0tYjGv/c06d593457542309cc1b31eae13c6cc5.png' },
    { id: 72, name: 'Spearmint Powder', price: 7000, category: 'Spices', image: 'https://i.postimg.cc/XNLjRyJG/89dadd5778e27a2a499641c8881df00c.png' },
    { id: 73, name: 'Milk Thistle', price: 7500, category: 'Superfoods', image: 'https://i.postimg.cc/CLR3cZfY/e9e2d5d60327ae83ddb2932c1e4882b7.png' },
    { id: 74, name: 'Black Tea', price: 3000, category: 'Tea', image: 'https://i.postimg.cc/PJ9Fg48h/c17309388788a46cbc13911f25b195c1.png' },
    { id: 75, name: 'Gum Arabic', price: 2500, category: 'Superfoods', image: 'https://i.postimg.cc/s2mHjyZY/14791c6ce424e688d1f9adcbd3477404.png' },
    { id: 76, name: 'Walnut', price: 5000, category: 'Superfoods', image: 'https://i.postimg.cc/L4GSKBSP/9c7ce0076dcca2783e867aa65f18a136.png' },
    { id: 77, name: 'Goji Berry', price: 8000, category: 'Superfoods', image: 'https://i.postimg.cc/XJhRW3Ts/eebeeffb18508c84766f37a5461c5d3e.png' },
    { id: 78, name: 'Matcha', price: 7000, category: 'Tea', image: 'https://i.postimg.cc/rF2HNhcp/8101282039fa539cbc3abfc7dfd69b1e.png' },
    { id: 79, name: 'Acha Grain', price: 7000, category: 'Superfoods', image: 'https://i.postimg.cc/D0kx5ZV8/fce5fbc0ed4b1e813743f5ede617b56a.png' },
    { id: 80, name: 'Ashwagandha', price: 7000, category: 'Superfoods', image: 'https://i.postimg.cc/tC95g8pd/6a2894067304496da0158b4f6c33c55d.png' },
    { id: 81, name: 'Tigernut Milk Powder', price: 9000, category: 'Beverages', image: 'https://i.postimg.cc/yx8PJD26/IMG_20260222_WA0027.jpg' }
];

const categories = ['General', 'Tea', 'Spices', 'Superfoods', 'Honey', 'Beverages', 'Oils'];
let cart = [];
let selectedCategory = 'General';
let darkMode = false;
let currentProductPage = 1;
const productsPerPage = 20;
let searchQuery = '';

// Currency conversion
let currentCurrency = 'NGN';
let currentCurrencySymbol = '₦';
let currentCurrencyFlag = '🇳🇬';
let exchangeRates = {
    NGN: 1 // Default, will be updated from API
};

let currencySymbols = {
    NGN: '₦', USD: '$', EUR: '€', GBP: '£',
    CAD: 'CA$', AUD: 'A$', CNY: '¥', INR: '₹',
    JPY: '¥', ZAR: 'R', GHS: 'GH₵', XAF: 'CFA',
    KES: 'KSh', EGP: 'E£', MAD: 'MAD', AED: 'AED',
    SAR: 'SAR', BRL: 'R$', MXN: 'MX$', SGD: 'S$',
    CHF: 'CHF'
};

let isLoadingRates = false;

// Fetch live exchange rates from API
async function fetchExchangeRates() {
    if (isLoadingRates) return;
    
    isLoadingRates = true;
    console.log('Fetching exchange rates...');
    
    try {
        const response = await fetch('https://api.exchangerate-api.com/v4/latest/NGN');
        const data = await response.json();
        
        if (data && data.rates) {
            exchangeRates = {
                NGN: 1,
                USD: data.rates.USD, EUR: data.rates.EUR, GBP: data.rates.GBP,
                CAD: data.rates.CAD, AUD: data.rates.AUD, CNY: data.rates.CNY,
                INR: data.rates.INR, JPY: data.rates.JPY, ZAR: data.rates.ZAR,
                GHS: data.rates.GHS, XAF: data.rates.XAF, KES: data.rates.KES,
                EGP: data.rates.EGP, MAD: data.rates.MAD, AED: data.rates.AED,
                SAR: data.rates.SAR, BRL: data.rates.BRL, MXN: data.rates.MXN,
                SGD: data.rates.SGD, CHF: data.rates.CHF
            };
            
            console.log('Exchange rates updated:', exchangeRates);
            
            // Save to localStorage with timestamp
            localStorage.setItem('exchangeRates', JSON.stringify(exchangeRates));
            localStorage.setItem('exchangeRatesTimestamp', Date.now().toString());
            
            // Refresh prices if not on NGN
            if (currentCurrency !== 'NGN') {
                renderProducts();
                renderCartPage();
            }
        }
    } catch (error) {
        console.error('Failed to fetch exchange rates:', error);
        
        // Try to load from localStorage if API fails
        const savedRates = localStorage.getItem('exchangeRates');
        if (savedRates) {
            exchangeRates = JSON.parse(savedRates);
            console.log('Using cached exchange rates');
        } else {
            // Fallback to approximate rates if both API and cache fail
            exchangeRates = {
                NGN: 1,
                USD: 0.00072,
                EUR: 0.00060,
                GBP: 0.00050,
                CAD: 0.00088,
                AUD: 0.00098,
                CNY: 0.0046,
                INR: 0.054,
                JPY: 0.095,
                ZAR: 0.012,
                GHC: 0.0079
            };
            console.log('Using fallback exchange rates');
        }
    } finally {
        isLoadingRates = false;
    }
}



// Load exchange rates on page load (with caching)
function loadExchangeRates() {
    const savedRates = localStorage.getItem('exchangeRates');
    const timestamp = localStorage.getItem('exchangeRatesTimestamp');
    const oneHour = 60 * 60 * 1000; // 1 hour in milliseconds
    
    // Use cached rates if less than 1 hour old
    if (savedRates && timestamp && (Date.now() - parseInt(timestamp)) < oneHour) {
        exchangeRates = JSON.parse(savedRates);
        console.log('Using cached exchange rates (less than 1 hour old)');
    } else {
        // Fetch fresh rates
        fetchExchangeRates();
    }
}

// Toggle currency dropdown
function toggleCurrencyDropdown() {
    const dropdown = document.getElementById('currency-dropdown');
    dropdown.classList.toggle('active');
    
    // Stop propagation to prevent immediate close
    event.stopPropagation();
    
    // Close dropdown when clicking outside
    if (dropdown.classList.contains('active')) {
        setTimeout(() => {
            document.addEventListener('click', closeCurrencyDropdown);
        }, 10);
    }
}

// Close currency dropdown when clicking outside
function closeCurrencyDropdown(event) {
    const dropdown = document.getElementById('currency-dropdown');
    const currencySelector = document.querySelector('.currency-selector');
    
    if (!currencySelector.contains(event.target)) {
        dropdown.classList.remove('active');
        document.removeEventListener('click', closeCurrencyDropdown);
    }
}

// Change currency
function changeCurrency(code, flag, name) {
    currentCurrency = code;
    currentCurrencyFlag = flag;
    currentCurrencySymbol = currencySymbols[code];
    
    // Update button display
    document.getElementById('selected-currency-flag').textContent = flag;
    document.getElementById('selected-currency-code').textContent = code;
    
    // Update active state in dropdown
    document.querySelectorAll('.currency-option').forEach(option => {
        option.classList.remove('active');
    });
    event.target.closest('.currency-option').classList.add('active');
    
    // Close dropdown
    document.getElementById('currency-dropdown').classList.remove('active');
    document.removeEventListener('click', closeCurrencyDropdown);
    
    // Save preference
    localStorage.setItem('selectedCurrency', code);
    localStorage.setItem('selectedCurrencyFlag', flag);
    
    // Refresh all displayed prices
    renderProducts();
    renderCartPage();
    
    // If on search or detail page, refresh those too
    const searchPage = document.getElementById('search-page');
    const detailPage = document.getElementById('product-detail-page');
    
    if (searchPage.classList.contains('active')) {
        const query = document.getElementById('search-page-input').value.toLowerCase().trim();
        if (query) performSearch(query);
    }
    
    if (detailPage.classList.contains('active')) {
        const productId = getCurrentProductId();
        if (productId) openDetailPage(productId);
    }
    
    console.log(`Currency changed to ${name} (${code})`);
}

// Convert price from NGN to selected currency
function convertPrice(ngnPrice) {
    if (!exchangeRates[currentCurrency]) {
        console.warn(`Exchange rate for ${currentCurrency} not found`);
        return ngnPrice;
    }
    
    const converted = ngnPrice * exchangeRates[currentCurrency];
    return converted;
}

// Format price with currency symbol
function formatPriceWithCurrency(ngnPrice) {
    const convertedPrice = convertPrice(ngnPrice);
    
    // Format based on currency
    let formattedPrice;
    if (currentCurrency === 'JPY' || currentCurrency === 'CNY') {
        // No decimal places for Yen/Yuan
        formattedPrice = Math.round(convertedPrice).toLocaleString();
    } else if (currentCurrency === 'NGN') {
        // No decimal places for Naira
        formattedPrice = Math.round(convertedPrice).toLocaleString();
    } else {
        formattedPrice = convertedPrice.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }
    
    return `${currentCurrencySymbol}${formattedPrice}`;
}

// Restore saved currency preference
function restoreCurrencyPreference() {
    const savedCurrency = localStorage.getItem('selectedCurrency');
    const savedFlag = localStorage.getItem('selectedCurrencyFlag');
    
    if (savedCurrency && savedFlag) {
        currentCurrency = savedCurrency;
        currentCurrencyFlag = savedFlag;
        currentCurrencySymbol = currencySymbols[savedCurrency];
        
        // Update UI
        document.getElementById('selected-currency-flag').textContent = savedFlag;
        document.getElementById('selected-currency-code').textContent = savedCurrency;
        
        // Update active state in dropdown
        document.querySelectorAll('.currency-option').forEach(option => {
            option.classList.remove('active');
            const optionCode = option.querySelector('.currency-code').textContent;
            if (optionCode === savedCurrency) {
                option.classList.add('active');
            }
        });
    }
}

// Product descriptions
const productDescriptions = {
    1: "Our Stress Relieve Tea is a carefully crafted blend of natural herbs designed to help you unwind and relax. Made with premium black tea, ashwagandha, mint, and chamomile, this soothing beverage promotes calmness and mental clarity. Perfect for those hectic days when you need a moment of peace. Brew a cup and let the stress melt away naturally.",
    2: "Olive Tea Weight Loss is a natural weight management solution packed with antioxidants and metabolism-boosting properties. This premium blend helps support your weight loss journey while providing numerous health benefits. Rich in polyphenols, it aids digestion and promotes overall wellness. Enjoy a cup daily as part of your healthy lifestyle.",
    3: "Our Dates Powder is made from the finest quality dates, carefully dried and ground to perfection. Rich in natural sugars, fiber, and essential nutrients, it's a healthy sweetener alternative. Perfect for smoothies, baking, or as a natural energy booster. Available in multiple sizes to suit your needs.",
    6: "Premium Curry Powder is a vibrant blend of aromatic spices that brings authentic flavor to your dishes. Carefully selected and ground to perfection, this versatile seasoning is perfect for curries, stews, marinades, and more. Add warmth and depth to your cooking with this essential spice blend.",
    7: "Fresh Rosemary brings the essence of Mediterranean cuisine to your kitchen. This aromatic herb is perfect for seasoning meats, vegetables, breads, and oils. Known for its distinctive pine-like flavor and numerous health benefits, our premium rosemary will elevate your culinary creations.",
    8: "Our premium Thyme is carefully selected and processed to preserve its natural oils and intense flavor. This versatile herb is essential in many cuisines and pairs beautifully with meats, vegetables, and soups. Known for its aromatic properties and health benefits, thyme is a must-have in every kitchen.",
    10: "Pure Natural Honey harvested from pristine locations, our raw honey is unprocessed and packed with natural enzymes, antioxidants, and nutrients. This golden nectar is perfect for sweetening beverages, drizzling over foods, or enjoying straight from the jar. Experience the pure taste of nature in every spoonful.",
    12: "Premium Turmeric powder is known for its vibrant golden color and numerous health benefits. Rich in curcumin, this powerful anti-inflammatory spice adds warmth and depth to dishes while supporting overall wellness. Perfect for curries, golden milk, smoothies, and more.",
    13: "Our Jollof and Stew Spice is a perfectly balanced blend of aromatic spices designed specifically for African cuisine. This authentic seasoning brings rich, complex flavors to your jollof rice and stews, making every meal a celebration of taste. Create restaurant-quality dishes at home.",
    14: "Pepper Soup Spice is a traditional African spice blend that brings authentic heat and flavor to your pepper soup. This aromatic combination of spices creates that distinctive, soul-warming taste that pepper soup is famous for. Perfect for cold days or when you need a comforting, spicy meal.",
    15: "Fura Drink is a refreshing, nutritious traditional beverage made from millet. Rich in natural energy and packed with essential nutrients, this cooling drink is perfect for hot days. Enjoy the authentic taste of this beloved West African beverage, available in convenient sizes.",
    17: "Aromatic Oregano brings the taste of Mediterranean and Mexican cuisine to your kitchen. This fragrant herb is perfect for pizzas, pastas, sauces, and marinades. Our premium oregano is carefully dried to preserve its intense flavor and health-promoting properties.",
    18: "Sweet Basil is a culinary essential that adds fresh, aromatic flavor to countless dishes. Perfect for Italian cuisine, Thai cooking, and fresh salads. Our premium basil is carefully processed to maintain its vibrant flavor and beneficial compounds. Elevate your cooking with this versatile herb.",
    19: "Our Detoxifier blend is a carefully formulated herbal tea designed to support your body's natural cleansing processes. Made with selected herbs known for their detoxifying properties, this refreshing beverage helps promote overall wellness and vitality. Enjoy as part of your healthy lifestyle routine.",
    20: "Chia Seeds are tiny nutritional powerhouses packed with omega-3 fatty acids, fiber, protein, and essential minerals. These versatile seeds can be added to smoothies, yogurt, oatmeal, or used to make chia pudding. Support your health goals with these ancient super seeds.",
    21: "Fiery Cayenne Pepper adds bold heat and flavor to your dishes. Rich in capsaicin, this spicy powder not only enhances taste but also offers metabolic benefits. Use sparingly to add kick to soups, stews, marinades, and sauces. A little goes a long way!",
    22: "Banga Spice is an authentic Nigerian palm nut soup seasoning blend. This traditional spice mix brings rich, earthy flavors to your banga soup and other palm-based dishes. Expertly combined to deliver the perfect balance of heat and aroma, making your meals taste like home.",
    23: "Premium Sesame Seeds are nutrient-dense powerhouses rich in healthy fats, protein, and antioxidants. These tiny seeds add a delightful nutty flavor and crunchy texture to dishes. Perfect for topping bread, salads, stir-fries, or grinding into tahini paste.",
    24: "Pumpkin Seeds are a nutritious snack packed with magnesium, zinc, and healthy fats. These crunchy seeds support heart health and provide sustained energy. Enjoy them roasted as a snack, sprinkled on salads, or blended into smoothies for added nutrition.",
    25: "Vibrant Paprika Powder adds beautiful color and mild, sweet flavor to your dishes. Made from dried red peppers, this versatile spice is essential for Hungarian cuisine and perfect for seasoning meats, vegetables, and rice dishes. Add depth and visual appeal to your cooking.",
    26: "Neem Powder is a traditional Ayurvedic superfood known for its purifying properties. Rich in antioxidants and natural compounds, this bitter powder supports overall wellness when consumed in moderation. Can be used in health drinks or as a natural supplement.",
    27: "Moringa Powder is often called the 'miracle tree' superfood. Packed with vitamins, minerals, and amino acids, this nutrient-dense green powder supports energy, immunity, and overall health. Add to smoothies, soups, or sprinkle over meals for a nutritional boost.",
    28: "Fresh Parsley brings bright, clean flavor to countless dishes. This versatile herb is rich in vitamins and antioxidants, perfect for garnishing, making tabbouleh, or adding to sauces and marinades. Our premium parsley retains its vibrant color and fresh taste.",
    29: "Aromatic Sage is a savory herb with earthy, slightly peppery notes. Perfect for seasoning poultry, pork, and pasta dishes. Known for its medicinal properties and distinctive flavor, sage adds depth and complexity to both traditional and modern recipes.",
    30: "Pure Green Tea is loaded with antioxidants and natural compounds that promote health and wellness. This classic beverage supports metabolism, mental clarity, and overall vitality. Enjoy hot or iced for a refreshing, health-boosting drink any time of day.",
    31: "Refreshing Mint adds cool, crisp flavor to beverages, salads, and desserts. This versatile herb is perfect for brewing soothing teas, garnishing cocktails, or adding to savory dishes. Known for its digestive benefits and refreshing aroma, mint is a kitchen essential.",
    32: "Ginger & Garlic Powder is a dynamic duo that forms the foundation of countless recipes. This convenient blend combines the warming heat of ginger with the pungent depth of garlic, saving you prep time while delivering authentic flavor to your cooking.",
    33: "Aromatic Cinnamon Powder brings sweet warmth to both sweet and savory dishes. Rich in antioxidants and anti-inflammatory compounds, this beloved spice is perfect for baking, beverages, curries, and desserts. A sprinkle adds comfort and complexity to any recipe.",
    34: "Ginseng Powder is a revered adaptogenic herb known for boosting energy, mental clarity, and overall vitality. This premium root powder has been used in traditional medicine for centuries. Add to teas, smoothies, or tonics for natural wellness support.",
    35: "Maca Root Powder is a Peruvian superfood that supports energy, stamina, and hormonal balance. This nutty-flavored powder is rich in vitamins and minerals. Perfect for adding to smoothies, oatmeal, or energy balls for a natural performance boost.",
    36: "Garlic Powder delivers the essential flavor of garlic in convenient powdered form. This versatile seasoning adds savory depth to marinades, rubs, sauces, and virtually any savory dish. A pantry staple that brings bold flavor without the prep work.",
    37: "Wellnest Pap is a nutritious traditional breakfast blend enhanced with superfoods and premium ingredients. This wholesome pap provides sustained energy and essential nutrients to start your day right. Simply mix with hot water for a nourishing, comforting meal.",
    38: "Nutty Pap elevates traditional pap with a rich blend of nuts and grains. This premium breakfast option is packed with protein, healthy fats, and fiber. Enjoy the creamy, nutty flavor while fueling your body with wholesome nutrition.",
    39: "Stevia is a natural, zero-calorie sweetener derived from the stevia plant. Perfect for those managing blood sugar or reducing sugar intake, this plant-based alternative provides sweetness without the calories. Use in beverages, baking, or anywhere you need a healthy sweet touch.",
    40: "Premium Almonds are nutritional powerhouses packed with protein, healthy fats, vitamin E, and minerals. These crunchy nuts make a perfect snack, can be ground into almond butter, or added to both sweet and savory dishes for added nutrition and texture.",
    41: "Baobab Powder is an African superfruit rich in vitamin C, fiber, and antioxidants. This tangy powder supports digestive health and immune function. Mix into smoothies, yogurt, or water for a nutritious tropical twist with incredible health benefits.",
    42: "Pure Castor Oil is a versatile natural oil with countless uses. Rich in ricinoleic acid, this thick oil is excellent for hair growth, skin moisturizing, and traditional wellness practices. A multi-purpose addition to your natural care routine.",
    43: "Vitex Powder, also known as Chasteberry, is traditionally used to support women's hormonal health and wellness. This herbal supplement has been trusted for centuries. Consult with healthcare providers for proper use and dosage recommendations.",
    44: "Beetroot Extract is a concentrated superfood packed with nitrates, antioxidants, and essential nutrients. This vibrant extract supports cardiovascular health, athletic performance, and overall vitality. Add to smoothies or water for a powerful nutritional boost.",
    45: "Fenugreek Oil is a potent natural oil derived from fenugreek seeds. Known for its benefits for hair growth, skin health, and traditional wellness uses. This aromatic oil has been valued in Ayurvedic and traditional medicine for generations.",
    46: "White Pepper provides a sharp, earthy heat with a distinct flavor profile different from black pepper. Perfect for light-colored sauces, soups, and dishes where you want peppery flavor without dark specks. A must-have for sophisticated cooking.",
    47: "Black Pepper is the king of spices, adding pungent heat and complex flavor to virtually every savory dish. Freshly ground black pepper enhances bioavailability of nutrients and adds depth to your cooking. An essential spice in every kitchen.",
    48: "Green Coffee is unroasted coffee beans packed with chlorogenic acid and antioxidants. This health beverage supports metabolism, weight management, and overall wellness. Enjoy the unique flavor while reaping the benefits of this superfood drink.",
    49: "Red Clovers is a traditional herbal tea known for its gentle, slightly sweet flavor and wellness properties. Rich in isoflavones and nutrients, this soothing tea has been used in traditional medicine for women's health. Enjoy as a calming, beneficial beverage.",
    50: "Anise Star brings a distinctive licorice-like flavor to both sweet and savory dishes. This beautiful star-shaped spice is essential in Asian cuisine and perfect for brewing teas, flavoring baked goods, or adding aromatic depth to braised meats and soups.",
    51: "Sunflower Seeds are crunchy, nutritious snacks loaded with vitamin E, selenium, and healthy fats. These versatile seeds support heart health and provide sustained energy. Enjoy them raw, roasted, or sprinkled over salads and baked goods.",
    52: "Lemon Balm is a calming herb with a gentle lemon flavor and soothing properties. This relaxing tea helps reduce stress, supports digestion, and promotes restful sleep. Brew a cup to unwind and enjoy its delicate, refreshing taste.",
    53: "Aloe Vera Powder is made from pure aloe vera gel, known for its soothing and healing properties. Rich in vitamins, minerals, and antioxidants, this powder supports digestive health and overall wellness. Mix into smoothies or water for internal benefits.",
    54: "Fried Rice Spices is a perfectly balanced blend designed to bring authentic Asian flavors to your fried rice. This aromatic mix saves time while delivering restaurant-quality taste. Transform simple rice into a flavorful masterpiece with this essential seasoning.",
    55: "Flaxseed is a nutritional superstar packed with omega-3 fatty acids, fiber, and lignans. These tiny seeds support heart health, digestion, and hormone balance. Grind fresh and add to smoothies, oatmeal, or baked goods for maximum nutritional benefit.",
    56: "Fenugreek seeds have a unique maple-like flavor and are rich in fiber and beneficial compounds. Used in Indian cuisine and traditional medicine, these seeds support digestion, lactation, and overall wellness. Add to curries, teas, or sprouting.",
    57: "Fennel seeds offer a sweet, licorice-like flavor that aids digestion and freshens breath. These aromatic seeds are perfect for brewing tea, seasoning fish and pork, or adding to baked goods. A staple in Mediterranean and Indian cooking.",
    58: "Dandelion Root is a traditional wellness tea known for its detoxifying properties and earthy flavor. Rich in antioxidants and beneficial compounds, this roasted root supports liver health, digestion, and overall vitality. A caffeine-free coffee alternative.",
    59: "Dandelion Mix is a premium blend combining dandelion root with complementary herbs for enhanced flavor and wellness benefits. This comprehensive formula supports detoxification, digestion, and energy. Enjoy as a nourishing daily tonic tea.",
    60: "Cloves are intensely aromatic spices with warm, sweet, and slightly bitter notes. Essential for baking, mulled drinks, and savory dishes, these powerful buds also offer antimicrobial and digestive benefits. A little goes a long way in flavor and wellness.",
    61: "Chamomile is a classic calming tea renowned for promoting relaxation and restful sleep. This gentle herb with apple-like sweetness soothes digestive discomfort and reduces stress. Perfect for your bedtime routine or any moment you need tranquility.",
    62: "Cardamom is an exotic spice with complex sweet, spicy, and citrusy notes. Known as the 'Queen of Spices,' it's essential in chai, desserts, and Middle Eastern cuisine. This premium spice aids digestion and adds sophisticated flavor to both sweet and savory dishes.",
    63: "Calendula is a vibrant herbal tea with gentle, slightly bitter notes and numerous wellness benefits. This golden flower tea supports skin health, immune function, and overall wellness. Enjoy its soothing properties internally or use cooled tea for topical applications.",
    64: "Blackseed, also known as black cumin, is a powerful superfood used for centuries in traditional medicine. These tiny seeds are rich in thymoquinone and antioxidants, supporting immune health, digestion, and overall wellness. Use whole or ground in cooking.",
    65: "Blackseed Oil is cold-pressed from black cumin seeds, creating a potent wellness oil. Known as 'the seed of blessing,' this oil supports immune function, skin health, and overall vitality. Take internally or apply topically for its numerous benefits.",
    66: "Beetroot Powder is a vibrant superfood concentrate packed with nitrates, antioxidants, and essential nutrients. This earthy powder supports athletic performance, cardiovascular health, and energy levels. Add to smoothies, juices, or baking for a nutritional and colorful boost.",
    67: "Tiger Nut Powder is made from nutrient-dense tiger nuts (actually tubers), rich in fiber, healthy fats, and minerals. This naturally sweet powder is perfect for making horchata, adding to smoothies, or using in baking. A prebiotic powerhouse for digestive health.",
    68: "Wormwood is a traditional bitter herb tea known for its digestive benefits and historical medicinal uses. This potent herb has a strong, bitter flavor and should be consumed in moderation. Often used in traditional wellness practices and herbal bitters.",
    69: "Slippery Elm is a soothing herb known for coating and calming the digestive tract. The inner bark powder forms a gel-like substance that supports gut health, soothes inflammation, and promotes healing. Mix with water for a comforting wellness drink.",
    70: "Cumin Seeds are warm, earthy spices essential in Indian, Middle Eastern, and Mexican cuisines. These aromatic seeds aid digestion, add depth to curries and chilis, and can be toasted for enhanced flavor. A versatile spice with both culinary and wellness benefits.",
    71: "Yaji Spices is a traditional Nigerian suya spice blend with bold, nutty, and spicy flavors. This authentic West African seasoning is perfect for grilling meats, seasoning vegetables, or adding exciting heat to any dish. Bring the taste of Nigerian street food to your kitchen.",
    72: "Spearmint Powder offers a sweeter, gentler mint flavor compared to peppermint. This refreshing herb is perfect for teas, smoothies, and culinary applications. Known for its digestive benefits and cooling properties, spearmint adds fresh flavor and wellness support.",
    73: "Milk Thistle is a powerful liver-supporting herb rich in silymarin. This traditional wellness supplement has been used for centuries to support liver health, detoxification, and overall vitality. A trusted herb for maintaining optimal liver function.",
    74: "Black Tea is a classic, robust tea with bold flavor and moderate caffeine content. Rich in antioxidants and theaflavins, this energizing beverage supports heart health, mental alertness, and overall wellness. Enjoy plain or with milk and sweetener.",
    75: "Gum Arabic is a natural fiber from acacia trees with numerous culinary and wellness uses. This soluble fiber supports digestive health, acts as a prebiotic, and helps with hydration. Mix into beverages for a smooth texture and health benefits.",
    76: "Walnuts are brain-shaped nuts packed with omega-3 fatty acids, antioxidants, and protein. These premium nuts support cognitive function, heart health, and overall wellness. Enjoy as a snack, add to salads, or use in baking for nutritious crunch.",
    77: "Goji Berry is a Himalayan superfruit packed with antioxidants, vitamins, and amino acids. These sweet-tart berries support immune function, eye health, and longevity. Enjoy them as a snack, in trail mix, or soaked in teas and smoothies.",
    78: "Matcha is premium Japanese green tea stone-ground into a vibrant powder. This ceremonial-grade tea is rich in L-theanine and antioxidants, providing calm energy and mental clarity. Whisk into hot water or add to lattes and smoothies for sustained focus.",
    79: "Acha Grain, also known as fonio, is an ancient African superfood grain that's gluten-free and nutrient-dense. This quick-cooking grain has a light, nutty flavor and is rich in amino acids and minerals. Perfect for porridge, side dishes, or as a couscous alternative.",
    80: "Ashwagandha is a revered adaptogenic herb that helps the body manage stress and anxiety. This ancient Ayurvedic root powder supports energy, focus, hormonal balance, and overall resilience. Add to warm milk, smoothies, or take as a daily wellness supplement.",
    81: "Tigernut Milk Powder is a dairy-free, nut-free milk alternative made from tiger nuts. This naturally sweet powder is rich in fiber, healthy fats, and minerals. Simply mix with water for a creamy, nutritious beverage that's perfect for those with allergies."
};

        // Rating system
        let ratings = {
            5: 0, 4: 0, 3: 0, 2: 0, 1: 0
        };

// Initialize
function init() {
    loadExchangeRates();
    restoreCurrencyPreference();
    renderCategories();
    renderProducts();
    renderCartPage();
    renderAccountPage();
    updateCartBadges();
    lucide.createIcons();

    // Show account picker if user soft-logged-out
    const softLoggedOut = localStorage.getItem('an_soft_logged_out') === 'true';
    const remembered = JSON.parse(localStorage.getItem('an_remembered_accounts') || '[]');
    if (softLoggedOut && remembered.length > 0) {
        showAccountPicker();
    }
}

function switchPage(page) {
    currentPage = page;
    
    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    
    // Show selected page
    document.getElementById(`${page}-page`).classList.add('active');
    
    // Update nav tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.dataset.page === page) {
            tab.classList.add('active');
        }
    });
    
    // Refresh page content
    if (page === 'home') {
        renderCategories();
    } else if (page === 'cart') {
        renderCartPage();
    } else if (page === 'account') {
        renderAccountPage();
    } else if (page === 'search') {
        // Search page is handled separately
    }
    
    lucide.createIcons();
}

        // Render Categories
        function renderCategories() {
            const container = document.getElementById('category-buttons');
            container.innerHTML = categories.map(cat => `
                <button class="category-btn ${cat === selectedCategory ? 'active' : ''}" 
                        onclick="selectCategory('${cat}')">
                    ${cat}
                </button>
            `).join('');
        }

// Select Category
function selectCategory(category) {
    selectedCategory = category;
    currentProductPage = 1; // Reset to first page
    renderCategories();
    renderProducts();
}

// Render Products with Pagination and Search
function renderProducts() {
    // Filter by category first
    let filteredProducts = selectedCategory === 'General' 
        ? products 
        : products.filter(p => p.category === selectedCategory);
    
    // Then filter by search query
    if (searchQuery) {
        filteredProducts = filteredProducts.filter(p => 
            p.name.toLowerCase().includes(searchQuery) ||
            (p.category && p.category.toLowerCase().includes(searchQuery))
        );
    }
    
    const container = document.getElementById('products-grid');
    
    // Show loading animation with Font Awesome icons
    container.innerHTML = `
        <div style="grid-column: 1 / -1;">
            <div class="loader-container">
                <div class="loader">
                    <div class="dot">
                        <i class="fa fa-seedling"></i>
                    </div>
                    <div class="dot">
                        <i class="fa fa-carrot"></i>
                    </div>
                    <div class="dot">
                        <i class="fa fa-leaf"></i>
                    </div>
                    <div class="dot">
                        <i class="fa fa-fish"></i>
                    </div>
                </div>
            </div>
            <div class="loading-text">Loading products...</div>
        </div>
    `;
    
    // Simulate loading delay
    setTimeout(() => {
        // Check if no results
        if (filteredProducts.length === 0) {
            container.innerHTML = `
                <div class="no-results">
                    <div class="no-results-icon">🔍</div>
                    <h2>No products found</h2>
                    <p>We couldn't find any products matching "${searchQuery || selectedCategory}"</p>
                    <button class="clear-search-btn" onclick="clearSearch(); selectedCategory='General'; selectCategory('General');">
                        View All Products
                    </button>
                </div>
            `;
            lucide.createIcons();
            return;
        }
        
        const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
        
        // Ensure current page is valid
        if (currentProductPage > totalPages) {
            currentProductPage = totalPages;
        }
        
        const startIndex = (currentProductPage - 1) * productsPerPage;
        const endIndex = startIndex + productsPerPage;
        const productsToShow = filteredProducts.slice(startIndex, endIndex);
        
        container.innerHTML = productsToShow.map(product => {
            // Use placeholder if no image
            const imageUrl = product.image || 'assets/placeholder.png';
            
            if (product.hasVariants) {
                return `
                    <div class="product-card">
                        <img src="${imageUrl}" alt="${product.name}" class="product-image">
                        <div class="product-info">
                            <h3 class="product-name">${product.name}</h3>
                            <div class="product-footer" style="flex-direction: column; gap: 0.4rem;">
                                <button class="add-btn" onclick="openProductDetails(${product.id})" style="width: 100%;">See Options</button>
                                <button class="bulk-btn" onclick="openBulkVariantModal(${product.id})"><i data-lucide="package" style="width:14px;height:14px;display:inline-block;vertical-align:middle;margin-right:4px;"></i>Bulk Buy (5% off)</button>
                                <button class="add-btn details-btn" onclick="openDetailPage(${product.id})" style="width: 100%;">Details</button>
                            </div>
                        </div>
                    </div>
                `;
} else {
    return `
        <div class="product-card">
            <img src="${imageUrl}" alt="${product.name}" class="product-image">
            <div class="product-info">
                <h3 class="product-name">${product.name}</h3>
                <div class="product-footer">
                    <p class="product-price">${formatPriceWithCurrency(product.price)}</p>
                    <button class="add-btn" onclick="addToCart(${product.id})">Add</button>
                </div>
                <button class="bulk-btn" onclick="openBulkModal(${product.id})"><i data-lucide="package" style="width:14px;height:14px;display:inline-block;vertical-align:middle;margin-right:4px;"></i>Bulk Buy (5% off)</button>
                <button class="add-btn details-btn" onclick="openDetailPage(${product.id})" style="width: 100%; margin-top: 0.4rem;">Details</button>
            </div>
        </div>
    `;
            }
        }).join('');
        
        // Add pagination controls if there are multiple pages
        if (totalPages > 1) {
            container.innerHTML += `
                <div style="grid-column: 1 / -1;">
                    <div class="pagination-controls">
                        <button class="pagination-btn" onclick="changePage(-1)" ${currentProductPage === 1 ? 'disabled' : ''}>
                            Previous
                        </button>
                        <span class="pagination-info">Page ${currentProductPage} of ${totalPages} </span>
                        <button class="pagination-btn" onclick="changePage(1)" ${currentProductPage === totalPages ? 'disabled' : ''}>
                            Next
                        </button>
                    </div>
                </div>
            `;
        } else if (filteredProducts.length > 0) {
            // Show count even on single page
            container.innerHTML += `
                <div style="grid-column: 1 / -1;">
                    <div class="pagination-controls">
                        <span class="pagination-info">${filteredProducts.length} product${filteredProducts.length !== 1 ? 's' : ''} found</span>
                    </div>
                </div>
            `;
        }
        
        lucide.createIcons();
        
        // Scroll to top of products
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 3000);
}
// Change Page
function changePage(direction) {
    currentProductPage += direction;
    renderProducts();
}

        // Render Cart Page
        function renderCartPage() {
            const container = document.getElementById('cart-items-container');
            
            if (cart.length === 0) {
                container.innerHTML = `
                    <div class="empty-cart">
                        <div class="empty-cart-icon">🛒</div>
                        <h2>Your cart is empty</h2>
                        <p>Add some products to get started!</p>
                    </div>
                `;
            } else {
                const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
                
                container.innerHTML = `
                    <div class="cart-items">
                        ${cart.map(item => `
                            <div class="cart-item">
                                <button class="remove-btn" onclick="removeFromCart('${item.id}')">
                                    <i data-lucide="x" style="width: 16px; height: 16px;"></i>
                                </button>
                                <img src="${item.image}" alt="${item.name}" class="cart-item-image">
                                <div class="cart-item-info">
                                    <h3 class="cart-item-name">
                                        ${item.name}
                                        ${item.isBulk ? '<span class="cart-bulk-badge">5% OFF</span>' : ''}
                                    </h3>
                                    ${item.isBulk ? `<p class="cart-original-price">${formatPriceWithCurrency(item.originalPrice)} each</p>` : ''}
                                    <p class="cart-item-price">${formatPriceWithCurrency(item.price)} each</p>
                                    <div class="quantity-controls">
                                        <button class="quantity-btn" onclick="updateQuantity('${item.id}', -1)" ${item.isBulk && item.quantity <= 4 ? 'disabled' : ''}>
                                            <i data-lucide="minus" style="width: 16px; height: 16px;"></i>
                                        </button>
                                        <span class="quantity">${item.quantity}</span>
                                        <button class="quantity-btn" onclick="updateQuantity('${item.id}', 1)">
                                            <i data-lucide="plus" style="width: 16px; height: 16px;"></i>
                                        </button>
                                    </div>
                                    ${item.isBulk ? `<p style="font-size:0.7rem;color:#16a34a;margin-top:3px;">Min. 4 items for bulk</p>` : ''}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                    
                    <div class="cart-summary">
                        <div class="cart-total">
                            <span>Total:</span>
                            <span class="total-price">${formatPriceWithCurrency(total)}</span>
                        </div>
                        <button class="checkout-btn" onclick="handleCheckout()">Checkout via WhatsApp</button>
                    </div>
                `;
            }
            
            lucide.createIcons();
        }

// Render Account Page
function renderAccountPage() {
    const container = document.getElementById('account-content');
    
    if (isAuthenticated && currentUser) {
        const initials = currentUser.name.charAt(0).toUpperCase();
        const photoURL = currentUser.photoURL;
        
        container.innerHTML = `
            <div class="account-header">
                <div class="account-avatar" onclick="showEditProfile()" style="cursor: pointer; position: relative;">
                    ${photoURL ? `<img src="${photoURL}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover; position: absolute; top: 0; left: 0;">` : initials}
                </div>
                <h2 class="account-name">${currentUser.name}</h2>
                <p class="account-email">${currentUser.email}</p>
                ${currentUser.address ? `<p style="font-size: 0.875rem; color: #6b7280; margin-top: 0.5rem;">📍 ${currentUser.address}</p>` : ''}
            </div>
            
            <div class="account-options">
                <div class="account-option" onclick="showEditProfile()">
                    <div class="account-option-label">
                        <i data-lucide="edit" class="account-option-icon"></i>
                        <span>Edit Profile</span>
                    </div>
                    <i data-lucide="chevron-right"></i>
                </div>
                
                <div class="account-option" onclick="toggleDarkMode()">
                    <div class="account-option-label">
                        <i data-lucide="${darkMode ? 'moon' : 'sun'}" class="account-option-icon"></i>
                        <span>Theme</span>
                    </div>
                    <span>${darkMode ? 'Dark' : 'Light'}</span>
                </div>
                
                <div class="account-option" onclick="switchPage('cart')">
                    <div class="account-option-label">
                        <i data-lucide="shopping-cart" class="account-option-icon"></i>
                        <span>My Cart</span>
                    </div>
                    <i data-lucide="chevron-right"></i>
                </div>
            </div>
            
            <button class="logout-btn" onclick="logout()">Logout</button>
            <button class="delete-account-btn" onclick="deleteAccount()">Delete Account</button>
        `;
    } else {
        container.innerHTML = `
            <div class="login-prompt">
                <div class="login-prompt-icon">
                    <i data-lucide="user-circle" style="width: 80px; height: 80px;"></i>
                </div>
                <h2>Welcome to Awesome Naturals</h2>
                <p>Login or create an account to access your profile and track your orders</p>
                <button class="login-btn" onclick="showAuthScreen()">Login / Sign Up</button>
            </div>
        `;
    }
    
    lucide.createIcons();
}

// Variable to store selected photo
let selectedPhotoFile = null;

// Show edit profile modal
function showEditProfile() {
    const modal = document.getElementById('edit-profile-modal');
    const content = document.getElementById('edit-profile-content');
    
    const photoURL = currentUser.photoURL || '';
    const displayInitial = currentUser.name.charAt(0).toUpperCase();
    const savedAddress = localStorage.getItem(`user_address_${currentUser.uid}`) || '';
    
    content.innerHTML = `
        <div class="edit-profile-modal">
            <h2 style="font-size: 1.5rem; font-weight: bold; color: #16a34a; margin-bottom: 1.5rem;">Edit Profile</h2>
            
            <div class="profile-photo-upload">
                <div class="profile-photo-preview" id="photo-preview" onclick="document.getElementById('photo-input').click()">
                    ${photoURL ? `<img src="${photoURL}" alt="Profile" id="preview-img">` : `<span>${displayInitial}</span>`}
                </div>
                <input type="file" id="photo-input" accept="image/*" style="display: none;" onchange="handlePhotoUpload(event)">
                <button class="upload-btn" onclick="document.getElementById('photo-input').click()">
                    <i data-lucide="camera" style="width: 16px; height: 16px; display: inline-block; vertical-align: middle;"></i> 
                    Change Photo
                </button>
            </div>
            
            <div class="form-group">
                <label class="form-label">Full Name</label>
                <input type="text" id="edit-name" class="form-input" value="${currentUser.name}" placeholder="Enter your name">
            </div>
            
            <div class="form-group">
                <label class="form-label">Email Address</label>
                <input type="email" class="form-input" value="${currentUser.email}" disabled style="opacity: 0.6; cursor: not-allowed;">
                <p style="font-size: 0.75rem; color: #6b7280; margin-top: 0.25rem;">Email cannot be changed</p>
            </div>
            
            <div class="form-group">
                <label class="form-label">Delivery Address</label>
                <textarea id="edit-address" class="form-input" rows="3" placeholder="Enter your delivery address">${savedAddress}</textarea>
            </div>
            
            <button class="save-profile-btn" onclick="saveProfile()">Save Changes</button>
        </div>
    `;
    
    modal.classList.remove('hidden');
    lucide.createIcons();
}

// Close edit profile modal
function closeEditProfile() {
const modal = document.getElementById('edit-profile-modal');
modal.classList.add('hidden');
selectedPhotoFile = null;
}
// Handle photo upload
function handlePhotoUpload(event) {
const file = event.target.files[0];
if (!file) return;
// Validate file type
if (!file.type.startsWith('image/')) {
    alert('Please select an image file');
    return;
}

// Validate file size (max 5MB)
if (file.size > 5 * 1024 * 1024) {
    alert('Image size should be less than 5MB');
    return;
}

selectedPhotoFile = file;

// Preview the image
const reader = new FileReader();
reader.onload = (e) => {
    const preview = document.getElementById('photo-preview');
    const existingImg = preview.querySelector('img');
    
    if (existingImg) {
        existingImg.src = e.target.result;
    } else {
        preview.innerHTML = `<img src="${e.target.result}" alt="Preview" id="preview-img">`;
    }
};
reader.readAsDataURL(file);
}
// Upload profile photo to Imgur (Free)
async function uploadProfilePhoto(file) {
try {
const formData = new FormData();
formData.append('image', file);
const response = await fetch('https://api.imgur.com/3/image', {
        method: 'POST',
        headers: {
            'Authorization': 'Client-ID 546c25a59c58ad7' // Free Imgur Client ID
        },
        body: formData
    });
    
    const data = await response.json();
    
    if (data.success) {
        return data.data.link;
    } else {
        throw new Error('Imgur upload failed');
    }
} catch (error) {
    console.error('Photo upload error:', error);
    throw new Error('Failed to upload photo');
}
}
// Save profile changes
async function saveProfile() {
const newName = document.getElementById('edit-name').value.trim();
const newAddress = document.getElementById('edit-address').value.trim();
const saveBtn = document.querySelector('.save-profile-btn');
if (!newName) {
    alert('Name cannot be empty');
    return;
}

// Disable button during save
saveBtn.disabled = true;
saveBtn.textContent = 'Saving...';

try {
    const user = auth.currentUser;
    
    if (!user) {
        throw new Error('No user logged in');
    }
    
    console.log('Updating profile for user:', user.uid);
    
    const updates = {
        displayName: newName
    };
    
    // Upload photo if selected
    if (selectedPhotoFile) {
        console.log('Uploading photo to Imgur...');
        try {
            const photoURL = await uploadProfilePhoto(selectedPhotoFile);
            updates.photoURL = photoURL;
            currentUser.photoURL = photoURL;
            console.log('Photo uploaded successfully:', photoURL);
        } catch (photoError) {
            console.error('Photo upload failed:', photoError);
            // Continue with name update even if photo fails
            alert('Photo upload failed, but name will still be updated. Error: ' + photoError.message);
        }
    }
    
    // Update Firebase profile
    console.log('Updating Firebase profile with:', updates);
    await user.updateProfile(updates);
    console.log('Firebase profile updated successfully');
    
    // Force refresh the user
    await user.reload();
    
    // Update local currentUser object
    currentUser.name = newName;
    
    // Save address to localStorage
    localStorage.setItem(`user_address_${user.uid}`, newAddress);
    currentUser.address = newAddress;
    
    console.log('Profile update complete');
    alert('✅ Profile updated successfully!');
    closeEditProfile();
    renderAccountPage();
    selectedPhotoFile = null;
    
} catch (error) {
    console.error('Profile update error:', error);
    console.error('Error code:', error.code);
    console.error('Error message:', error.message);
    alert('❌ Failed to update profile: ' + error.message + '\n\nPlease try again or contact support.');
} finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Changes';
}
}

        // Open Product Details Modal
        function openProductDetails(productId) {
            const product = products.find(p => p.id === productId);
            if (!product || !product.hasVariants) return;

            const modal = document.getElementById('product-details-modal');
            const detailsContent = document.getElementById('product-details-content');
            
            detailsContent.innerHTML = `
                <div class="product-details-header">
                    <img src="${product.image}" alt="${product.name}" class="product-details-image">
                    <h2 class="product-details-title">${product.name}</h2>
                </div>
                <div class="product-variants">
                    ${product.variants.map(variant => `
                        <div class="variant-option">
                            <div class="variant-info">
                                <h3 class="variant-name">${variant.name}</h3>
                                <p class="variant-price">${formatPriceWithCurrency(variant.price)}</p>
                            </div>
                            <button class="add-btn" onclick="addVariantToCart(${product.id}, '${variant.id}')">Add</button>
                        </div>
                    `).join('')}
                </div>
            `;
            
            modal.classList.remove('hidden');
            lucide.createIcons();
        }

        // Close Product Details Modal
        function closeProductDetails() {
            const modal = document.getElementById('product-details-modal');
            modal.classList.add('hidden');
        }

        // Add Variant to Cart
        function addVariantToCart(productId, variantId) {
            const product = products.find(p => p.id === productId);
            const variant = product.variants.find(v => v.id === variantId);
            
            const cartProduct = {
                id: variantId,
                name: variant.name,
                price: variant.price,
                image: product.image
            };
            
            const existing = cart.find(item => item.id === variantId);
            
            if (existing) {
                existing.quantity++;
            } else {
                cart.push({ ...cartProduct, quantity: 1 });
            }
            
            updateCartBadges();
            renderCartPage();
            closeProductDetails();
        }

// Format Price
function formatPrice(price) {
    return formatPriceWithCurrency(price).replace(currentCurrencySymbol, '');
}

        // Add to Cart
        function addToCart(productId) {
            const product = products.find(p => p.id === productId);
            const existing = cart.find(item => item.id === productId);
            
            if (existing) {
                existing.quantity++;
            } else {
                cart.push({ ...product, quantity: 1 });
            }
            
            updateCartBadges();
            renderCartPage();
        }

        // Update Cart Badges
        function updateCartBadges() {
            const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
            const badge = document.getElementById('floating-cart-badge');
            if (badge) {
                badge.textContent = totalItems;
                badge.classList.toggle('hidden', totalItems === 0);
            }
        }

        // Update Quantity
        function updateQuantity(itemId, delta) {
            const item = cart.find(i => i.id == itemId);
            if (item) {
                item.quantity = Math.max(0, item.quantity + delta);
                if (item.quantity === 0) {
                    cart = cart.filter(i => i.id != itemId);
                }
                updateCartBadges();
                renderCartPage();
            }
        }

        // Remove from Cart
        function removeFromCart(itemId) {
            cart = cart.filter(item => item.id != itemId);
            updateCartBadges();
            renderCartPage();
        }

        // Toggle Dark Mode
        function toggleDarkMode() {
            darkMode = !darkMode;
            document.body.classList.toggle('dark-mode');
            renderSidebarProfile();
            lucide.createIcons();
        }

// Handle Checkout - Requires Authentication
function handleCheckout() {
    // Check if user is authenticated
    if (!isAuthenticated) {
        alert('Please login or create an account to checkout');
        showAuthScreen();
        return;
    }
    
    if (cart.length === 0) {
        alert("Your cart is empty");
        return;
    }

    let message = `Hello Awesome Naturals, I would like to order:\n\n`;
    message += `Customer: ${currentUser.name}\n`;
    message += `Email: ${currentUser.email}\n`;
    if (currentUser.address) message += `Delivery Location: ${currentUser.address}\n`;
    message += `Currency: ${currentCurrency}\n\n`;
    message += `Order Details:\n`;

    cart.forEach(item => {
        if (item.isBulk) {
            message += `${item.name} [BULK - 5% OFF]\nQty: ${item.quantity}\nUnit Price: ${formatPriceWithCurrency(item.price)}\nSubtotal: ${formatPriceWithCurrency(item.price * item.quantity)}\n\n`;
        } else {
            message += `${item.name}\nQty: ${item.quantity}\nPrice: ${formatPriceWithCurrency(item.price * item.quantity)}\n\n`;
        }
    });

    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    message += `Total: ${formatPriceWithCurrency(total)}\n\n`;
    const phoneNumber = "2348063399227";
    const encodedMessage = encodeURIComponent(message);

    const whatsappLink = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;
    window.open(whatsappLink, "_blank");
}

        // Open product detail page
        function openDetailPage(productId) {
            const product = products.find(p => p.id === productId);
            if (!product) return;

            const page = document.getElementById('product-detail-page');
            const content = document.getElementById('detail-content');
            
            const description = productDescriptions[productId] || "Experience the quality and authenticity of our premium natural products. Carefully sourced and processed to bring you the best nature has to offer.";
            
            let priceSection = '';
            let addToCartButton = '';
            
            if (product.hasVariants) {
    priceSection = '';
    addToCartButton = `
        <button class="detail-add-cart" onclick="openProductDetails(${productId})">See Options</button>
        <button class="detail-bulk-btn" onclick="openBulkVariantModal(${productId})"><i data-lucide="package" style="width:14px;height:14px;display:inline-block;vertical-align:middle;margin-right:4px;"></i>Bulk Buy — Min. 4 items (5% off)</button>
    `;
} else {
    priceSection = `<p class="detail-price">${formatPriceWithCurrency(product.price)}</p>`;
    addToCartButton = `
        <button class="detail-add-cart" onclick="addToCartFromDetail(${productId})">Add to Cart</button>
        <button class="detail-bulk-btn" onclick="openBulkModal(${productId})"><i data-lucide="package" style="width:14px;height:14px;display:inline-block;vertical-align:middle;margin-right:4px;"></i>Bulk Buy — Min. 4 items (5% off)</button>
    `;
}

            content.innerHTML = `
                <div class="detail-image-container">
                    <img src="${product.image}" alt="${product.name}" class="detail-image">
                </div>
                
                <div class="detail-info">
                    <h2 class="detail-name">${product.name}</h2>
                    ${priceSection}
                </div>
                
                <div class="detail-description">
                    <h3>Description</h3>
                    <p>${description}</p>
                </div>
                
                ${addToCartButton}
                
                ${renderSimilarItems(product)}
            `;
            
            page.classList.add('active');
            lucide.createIcons();
            document.body.style.overflow = 'hidden';
        }

        // Add rating
        function addRating(stars) {
            ratings[stars]++;
            const productId = getCurrentProductId();
            if (productId) {
                openDetailPage(productId);
            }
        }

        // Get current product ID from detail page
        function getCurrentProductId() {
            const page = document.getElementById('product-detail-page');
            if (page.classList.contains('active')) {
                const name = document.querySelector('.detail-name')?.textContent;
                const product = products.find(p => p.name === name);
                return product?.id;
            }
            return null;
        }

        // Close detail page
        function closeDetailPage() {
            const page = document.getElementById('product-detail-page');
            page.classList.remove('active');
            document.body.style.overflow = 'auto';
        }

        // Add to cart from detail page
        function addToCartFromDetail(productId) {
            addToCart(productId);
            showToast('Added to cart!', 'success');
        }
        
        // Recent searches storage
let recentSearches = JSON.parse(localStorage.getItem('recentSearches')) || [];
let searchPageCategory = 'All';

// Open Search Page
function openSearchPage() {
    switchPage('search');
    document.getElementById('search-page-input').focus();
    renderSearchPrompt();
}

// Close Search Page
function closeSearchPage() {
    switchPage('home');
    document.getElementById('search-page-input').value = '';
    searchPageCategory = 'All';
}

// Render Search Prompt (before user types)
function renderSearchPrompt() {
    const container = document.getElementById('search-results-container');
    
    container.innerHTML = `
        <div class="search-prompt">
            <div class="search-prompt-icon">🔍</div>
            <h2>Search for products</h2>
            <p>Find natural, healthy products from our collection</p>
            
            ${recentSearches.length > 0 ? `
                <div class="recent-searches">
                    <h3>Recent Searches</h3>
                    ${recentSearches.slice(0, 5).map(search => `
                        <div class="recent-search-item" onclick="performRecentSearch('${search}')">
                            <i data-lucide="clock" class="recent-search-icon"></i>
                            <span>${search}</span>
                        </div>
                    `).join('')}
                </div>
            ` : ''}
        </div>
    `;
    
    lucide.createIcons();
}

// Handle Search Page Input
function handleSearchPageInput() {
    const query = document.getElementById('search-page-input').value.toLowerCase().trim();
    
    if (query === '') {
        renderSearchPrompt();
        return;
    }
    
    performSearch(query);
}

// Perform Search
function performSearch(query) {
    const container = document.getElementById('search-results-container');
    
    // Save to recent searches
    if (query && !recentSearches.includes(query)) {
        recentSearches.unshift(query);
        if (recentSearches.length > 10) {
            recentSearches = recentSearches.slice(0, 10);
        }
        localStorage.setItem('recentSearches', JSON.stringify(recentSearches));
    }
    
    // Show loading
    container.innerHTML = `
        <div style="text-align: center;">
            <div class="loader-container">
                <div class="loader">
                    <div class="dot"><i class="fa fa-seedling"></i></div>
                    <div class="dot"><i class="fa fa-carrot"></i></div>
                    <div class="dot"><i class="fa fa-leaf"></i></div>
                    <div class="dot"><i class="fa fa-fish"></i></div>
                </div>
            </div>
            <div class="loading-text">Searching...</div>
        </div>
    `;
    
    setTimeout(() => {
        // Filter products
        let filteredProducts = products.filter(p => 
            p.name.toLowerCase().includes(query) ||
            (p.category && p.category.toLowerCase().includes(query))
        );
        
        // Apply category filter if not "All"
        if (searchPageCategory !== 'All') {
            filteredProducts = filteredProducts.filter(p => p.category === searchPageCategory);
        }
        
        // Render results
        if (filteredProducts.length === 0) {
            container.innerHTML = `
                <div class="no-results">
                    <div class="no-results-icon">😔</div>
                    <h2>No products found</h2>
                    <p>We couldn't find any products matching "${query}"</p>
                    <p style="margin-top: 1rem; font-size: 0.875rem;">Try searching with different keywords</p>
                </div>
            `;
        } else {
            container.innerHTML = `
                <div class="search-category-filters">
                    <button class="search-category-filter-btn ${searchPageCategory === 'All' ? 'active' : ''}" onclick="filterSearchByCategory('All')">
                        All (${products.filter(p => p.name.toLowerCase().includes(query) || (p.category && p.category.toLowerCase().includes(query))).length})
                    </button>
                    ${categories.filter(cat => cat !== 'General').map(cat => {
                        const count = products.filter(p => 
                            p.category === cat && 
                            (p.name.toLowerCase().includes(query) || (p.category && p.category.toLowerCase().includes(query)))
                        ).length;
                        return count > 0 ? `
                            <button class="search-category-filter-btn ${searchPageCategory === cat ? 'active' : ''}" onclick="filterSearchByCategory('${cat}')">
                                ${cat} (${count})
                            </button>
                        ` : '';
                    }).join('')}
                </div>
                
                <div class="search-results-count">
                    Found ${filteredProducts.length} product${filteredProducts.length !== 1 ? 's' : ''}
                </div>
                
                <div class="search-results-grid">
                    ${filteredProducts.map(product => {
                        imageUrl = product.image || 'assets/20260124_133948.png';
                        
                        if (product.hasVariants) {
                            return `
                                <div class="product-card">
                                    <img src="${imageUrl}" alt="${product.name}" class="product-image">
                                    <div class="product-info">
                                        <h3 class="product-name">${product.name}</h3>
                                        <div class="product-footer" style="flex-direction: column; gap: 0.5rem;">
                                            <button class="add-btn" onclick="openProductDetails(${product.id})" style="width: 100%;">See Options</button>
                                            <button class="add-btn details-btn" onclick="openDetailPage(${product.id})" style="width: 100%;">Details</button>
                                        </div>
                                    </div>
                                </div>
                            `;
                        } else {
                            return `
                                <div class="product-card">
                                    <img src="${imageUrl}" alt="${product.name}" class="product-image">
                                    <div class="product-info">
                                        <h3 class="product-name">${product.name}</h3>
                                        <div class="product-footer">
                                            <p class="product-price">${formatPriceWithCurrency(product.price)}</p>
                                            <button class="add-btn" onclick="addToCart(${product.id})">Add</button>
                                        </div>
                                        <button class="add-btn details-btn" onclick="openDetailPage(${product.id})" style="width: 100%; margin-top: 0.5rem;">Details</button>
                                    </div>
                                </div>
                            `;
                        }
                    }).join('')}
                </div>
            `;
        }
        
        lucide.createIcons();
    }, 800);
}

// Perform Recent Search
function performRecentSearch(query) {
    document.getElementById('search-page-input').value = query;
    performSearch(query);
}

// Filter Search by Category
function filterSearchByCategory(category) {
    searchPageCategory = category;
    const query = document.getElementById('search-page-input').value.toLowerCase().trim();
    performSearch(query);
}



        // Initialize app
        window.onload = init;
// ═══════════════════════════════════════════════
// SIMILAR ITEMS
// ═══════════════════════════════════════════════
function renderSimilarItems(product) {
    const similar = products.filter(p => 
        p.id !== product.id && p.category === product.category
    ).slice(0, 4);

    if (similar.length === 0) return '';

    return `
        <div class="similar-items-section">
            <h3>See Similar Items</h3>
            <div class="similar-items-grid">
                ${similar.map(p => {
                    const price = p.hasVariants
                        ? `From ${formatPriceWithCurrency(p.variants[0].price)}`
                        : formatPriceWithCurrency(p.price);
                    return `
                        <div class="similar-item-card" onclick="openDetailPage(${p.id})">
                            <img src="${p.image}" alt="${p.name}">
                            <div class="similar-item-info">
                                <div class="similar-item-name">${p.name}</div>
                                <div class="similar-item-price">${price}</div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}


// ═══════════════════════════════════════════════
// SIDEBAR SYSTEM
// ═══════════════════════════════════════════════

let sidebarOpen = false;
let dataSaverMode = localStorage.getItem('an_data_saver') === 'true';

// Apply data saver on boot
if (dataSaverMode) document.body.classList.add('data-saver');

// All currencies
const ALL_CURRENCIES = [
    { code: 'NGN', flag: '🇳🇬', name: 'Nigerian Naira' },
    { code: 'USD', flag: '🇺🇸', name: 'US Dollar' },
    { code: 'EUR', flag: '🇪🇺', name: 'Euro' },
    { code: 'GBP', flag: '🇬🇧', name: 'British Pound' },
    { code: 'CAD', flag: '🇨🇦', name: 'Canadian Dollar' },
    { code: 'AUD', flag: '🇦🇺', name: 'Australian Dollar' },
    { code: 'CNY', flag: '🇨🇳', name: 'Chinese Yuan' },
    { code: 'INR', flag: '🇮🇳', name: 'Indian Rupee' },
    { code: 'JPY', flag: '🇯🇵', name: 'Japanese Yen' },
    { code: 'ZAR', flag: '🇿🇦', name: 'South African Rand' },
    { code: 'GHS', flag: '🇬🇭', name: 'Ghanaian Cedi' },
    { code: 'XAF', flag: '🇨🇲', name: 'CFA Franc (Cameroon)' },
    { code: 'KES', flag: '🇰🇪', name: 'Kenyan Shilling' },
    { code: 'EGP', flag: '🇪🇬', name: 'Egyptian Pound' },
    { code: 'MAD', flag: '🇲🇦', name: 'Moroccan Dirham' },
    { code: 'AED', flag: '🇦🇪', name: 'UAE Dirham' },
    { code: 'SAR', flag: '🇸🇦', name: 'Saudi Riyal' },
    { code: 'BRL', flag: '🇧🇷', name: 'Brazilian Real' },
    { code: 'MXN', flag: '🇲🇽', name: 'Mexican Peso' },
    { code: 'SGD', flag: '🇸🇬', name: 'Singapore Dollar' },
    { code: 'CHF', flag: '🇨🇭', name: 'Swiss Franc' },
];

// alias so avatar button onclick still works
function toggleAccountPanel() { toggleSidebar(); }

function toggleSidebar() {
    sidebarOpen ? closeSidebar() : openSidebar();
}

function openSidebar() {
    renderSidebarProfile();
    renderSidebarFooter();
    renderCurrencyList();

    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    sidebar.classList.remove('hidden');
    overlay.classList.remove('hidden');
    requestAnimationFrame(() => requestAnimationFrame(() => {
        sidebar.classList.add('open');
        overlay.classList.add('visible');
    }));
    sidebarOpen = true;

    // Sync toggle states
    const tLight = document.getElementById('toggle-light');
    const tDark = document.getElementById('toggle-dark');
    const tDS = document.getElementById('toggle-datasaver');
    if (tLight) tLight.checked = !darkMode;
    if (tDark) tDark.checked = darkMode;
    if (tDS) tDS.checked = dataSaverMode;
}

function closeSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    sidebar.classList.remove('open');
    overlay.classList.remove('visible');
    setTimeout(() => {
        sidebar.classList.add('hidden');
        overlay.classList.add('hidden');
    }, 350);
    sidebarOpen = false;
    // Clear any open forms
    const form = document.getElementById('sb-account-form');
    if (form) form.innerHTML = '';
}

function renderSidebarProfile() {
    const avatarEl = document.getElementById('sidebar-avatar');
    const nameEl = document.getElementById('sidebar-user-name');
    const emailEl = document.getElementById('sidebar-user-email');
    if (!avatarEl) return;

    if (isAuthenticated && currentUser) {
        const initial = currentUser.name.charAt(0).toUpperCase();
        if (currentUser.photoURL) {
            avatarEl.innerHTML = `<img src="${currentUser.photoURL}" alt="${initial}">`;
        } else {
            avatarEl.innerHTML = `<div class="sidebar-avatar-initials">${initial}</div>`;
        }
        nameEl.textContent = currentUser.name;
        emailEl.textContent = currentUser.email;
    } else {
        avatarEl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" class="sb-default-avatar"><circle cx="12" cy="12" r="12" fill="#d1d5db"/><circle cx="12" cy="9" r="4" fill="#9ca3af"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" fill="#9ca3af"/></svg>`;
        nameEl.textContent = 'Guest';
        emailEl.textContent = 'Not signed in';
    }

    // update header avatar too
    updateHeaderAvatar();
}

function renderSidebarFooter() {
    const footer = document.getElementById('sidebar-footer');
    if (!footer) return;
    if (isAuthenticated && currentUser) {
        footer.innerHTML = `
            <button class="sb-logout-btn" onclick="closeSidebar(); logout()">Logout</button>
        `;
    } else {
        footer.innerHTML = `
            <button class="sb-login-btn" onclick="closeSidebar(); showAuthScreen()">Login / Sign Up</button>
        `;
    }
}

// ── Accordion toggle ──
function toggleAccordion(id) {
    const body = document.getElementById(`body-${id}`);
    const chevron = document.getElementById(`chevron-${id}`);
    const isOpen = !body.classList.contains('hidden');
    body.classList.toggle('hidden', isOpen);
    chevron.classList.toggle('rotated', !isOpen);
}

function toggleSubAccordion(id) {
    const body = document.getElementById(`subbody-${id}`);
    const chevron = document.getElementById(`chevron-${id}`);
    const isOpen = !body.classList.contains('hidden');
    body.classList.toggle('hidden', isOpen);
    chevron.classList.toggle('rotated', !isOpen);
}

// ── ACCOUNT accordion actions ──
function sbEditName() {
    if (!isAuthenticated) { showToast('Please log in first.', 'error'); return; }
    const form = document.getElementById('sb-account-form');
    form.innerHTML = `
        <div class="sb-form-group">
            <label class="sb-form-label">New Name</label>
            <input type="text" id="sb-name-input" class="sb-form-input" value="${currentUser.name}" placeholder="Enter new name">
        </div>
        <button class="sb-form-save-btn" onclick="sbSaveName()">Save Name</button>
    `;
    document.getElementById('sb-name-input').focus();
}

async function sbSaveName() {
    const input = document.getElementById('sb-name-input');
    const newName = input ? input.value.trim() : '';
    if (!newName) { showToast('Name cannot be empty.', 'error'); return; }
    try {
        await auth.currentUser.updateProfile({ displayName: newName });
        currentUser.name = newName;
        localStorage.setItem('an_logged_user', JSON.stringify({ uid: currentUser.uid, name: newName, email: currentUser.email, photoURL: currentUser.photoURL }));
        showToast('Name updated!', 'success');
        document.getElementById('sb-account-form').innerHTML = '';
        renderSidebarProfile();
        renderAccountPage();
    } catch (e) {
        showToast('Failed to update name.', 'error');
    }
}

function sbChangePhoto() {
    if (!isAuthenticated) { showToast('Please log in first.', 'error'); return; }
    document.getElementById('sb-photo-input').click();
}

async function sbHandlePhotoUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { showToast('Please select an image.', 'error'); return; }
    if (file.size > 5 * 1024 * 1024) { showToast('Image must be under 5MB.', 'error'); return; }
    showToast('Uploading photo...', 'success');
    try {
        const formData = new FormData();
        formData.append('image', file);
        const res = await fetch('https://api.imgur.com/3/image', {
            method: 'POST',
            headers: { 'Authorization': 'Client-ID 546c25a59c58ad7' },
            body: formData
        });
        const data = await res.json();
        if (!data.success) throw new Error('Upload failed');
        const photoURL = data.data.link;
        await auth.currentUser.updateProfile({ photoURL });
        currentUser.photoURL = photoURL;
        localStorage.setItem('an_logged_user', JSON.stringify({ uid: currentUser.uid, name: currentUser.name, email: currentUser.email, photoURL }));
        showToast('Photo updated!', 'success');
        renderSidebarProfile();
        renderAccountPage();
    } catch (e) {
        showToast('Photo upload failed.', 'error');
    }
    event.target.value = '';
}

function sbEditLocation() {
    if (!isAuthenticated) { showToast('Please log in first.', 'error'); return; }
    const saved = localStorage.getItem(`user_address_${currentUser.uid}`) || '';
    const form = document.getElementById('sb-account-form');
    form.innerHTML = `
        <div class="sb-form-group">
            <label class="sb-form-label">Delivery Location</label>
            <input type="text" id="sb-location-input" class="sb-form-input" value="${saved}" placeholder="e.g. 12 Murtala Rd, Kano">
        </div>
        <button class="sb-form-save-btn" onclick="sbSaveLocation()">Save Location</button>
    `;
    document.getElementById('sb-location-input').focus();
}

function sbSaveLocation() {
    const input = document.getElementById('sb-location-input');
    const loc = input ? input.value.trim() : '';
    localStorage.setItem(`user_address_${currentUser.uid}`, loc);
    currentUser.address = loc;
    showToast('Location saved!', 'success');
    document.getElementById('sb-account-form').innerHTML = '';
}

// ── SETTINGS: Theme ──
function setTheme(mode) {
    const tLight = document.getElementById('toggle-light');
    const tDark = document.getElementById('toggle-dark');
    if (mode === 'light') {
        darkMode = false;
        document.body.classList.remove('dark-mode');
        if (tLight) tLight.checked = true;
        if (tDark) tDark.checked = false;
    } else {
        darkMode = true;
        document.body.classList.add('dark-mode');
        if (tLight) tLight.checked = false;
        if (tDark) tDark.checked = true;
    }
    lucide.createIcons();
}

// ── SETTINGS: Currency ──
function renderCurrencyList() {
    const container = document.getElementById('sb-currency-list');
    if (!container) return;
    container.innerHTML = ALL_CURRENCIES.map(c => `
        <div class="sb-currency-item" onclick="sidebarChangeCurrency('${c.code}','${c.flag}','${c.name}')">
            <span class="sb-currency-flag">${c.flag}</span>
            <div class="sb-currency-label">
                <span class="sb-currency-code">${c.code}</span>
                <span class="sb-currency-name">${c.name}</span>
            </div>
            <div class="sb-radio ${currentCurrency === c.code ? 'selected' : ''}" id="radio-${c.code}"></div>
        </div>
    `).join('');
}

function sidebarChangeCurrency(code, flag, name) {
    currentCurrency = code;
    currentCurrencyFlag = flag;
    currentCurrencySymbol = currencySymbols[code] || code;
    localStorage.setItem('selectedCurrency', code);
    localStorage.setItem('selectedCurrencyFlag', flag);
    // Update radio buttons
    document.querySelectorAll('.sb-radio').forEach(r => r.classList.remove('selected'));
    const radio = document.getElementById(`radio-${code}`);
    if (radio) radio.classList.add('selected');
    // Refresh prices
    renderProducts();
    renderCartPage();
    showToast(`Currency set to ${name}`, 'success');
}

// ── SETTINGS: Data Saver ──
function toggleDataSaver() {
    dataSaverMode = !dataSaverMode;
    document.body.classList.toggle('data-saver', dataSaverMode);
    localStorage.setItem('an_data_saver', dataSaverMode);
    showToast(dataSaverMode ? 'Data Saver ON' : 'Data Saver OFF', 'success');
}

// ── Header avatar update ──
function updateHeaderAvatar() {
    const initials = document.getElementById('header-avatar-initials');
    const img = document.getElementById('header-avatar-img');
    if (!initials) return;
    if (isAuthenticated && currentUser) {
        if (currentUser.photoURL) {
            img.src = currentUser.photoURL;
            img.style.display = 'block';
            initials.style.display = 'none';
        } else {
            img.style.display = 'none';
            initials.style.display = '';
            initials.textContent = currentUser.name.charAt(0).toUpperCase();
        }
    } else {
        img.style.display = 'none';
        initials.style.display = '';
        initials.textContent = '?';
    }
}

// ═══════════════════════════════════════════════
// REMEMBERED ACCOUNTS & ACCOUNT PICKER
// ═══════════════════════════════════════════════

function _getRememberedAccounts() {
    return JSON.parse(localStorage.getItem('an_remembered_accounts') || '[]');
}

function _addToRememberedAccounts(entry) {
    const accounts = _getRememberedAccounts();
    const idx = accounts.findIndex(a => a.uid === entry.uid);
    if (idx >= 0) {
        accounts[idx] = entry; // update existing
    } else {
        accounts.unshift(entry); // add to front
    }
    localStorage.setItem('an_remembered_accounts', JSON.stringify(accounts));
}

function removeRememberedAccount(uid) {
    const accounts = _getRememberedAccounts().filter(a => a.uid !== uid);
    localStorage.setItem('an_remembered_accounts', JSON.stringify(accounts));
    // If none left, go to full auth screen
    if (accounts.length === 0) {
        localStorage.removeItem('an_soft_logged_out');
        document.getElementById('account-picker-screen').classList.add('hidden');
        showAuthScreen();
    } else {
        renderAccountPicker();
    }
}

function showAccountPicker() {
    renderAccountPicker();
    const picker = document.getElementById('account-picker-screen');
    if (picker) picker.classList.remove('hidden');
    // Make sure auth screen is hidden
    const auth_screen = document.getElementById('auth-screen');
    if (auth_screen) auth_screen.classList.add('hidden');
}

function renderAccountPicker() {
    const container = document.getElementById('picker-accounts');
    if (!container) return;

    const accounts = _getRememberedAccounts();
    if (accounts.length === 0) {
        pickerUseAnotherAccount();
        return;
    }

    container.innerHTML = accounts.map(acc => {
        const initial = acc.name ? acc.name.charAt(0).toUpperCase() : '?';
        const avatarHTML = acc.photoURL
            ? `<img src="${acc.photoURL}" alt="${initial}" class="picker-account-img">`
            : `<div class="picker-account-initials">${initial}</div>`;
        return `
            <div class="picker-account-card" onclick="quickLogin('${acc.uid}', '${acc.email}')">
                <div class="picker-account-avatar">${avatarHTML}</div>
                <div class="picker-account-info">
                    <div class="picker-account-name">${acc.name}</div>
                    <div class="picker-account-email">${acc.email}</div>
                </div>
                <button class="picker-remove-btn" onclick="event.stopPropagation(); removeRememberedAccount('${acc.uid}')" title="Remove account">
                    <i data-lucide="x"></i>
                </button>
            </div>
        `;
    }).join('');

    lucide.createIcons();
}

async function quickLogin(uid, email) {
    // Check if Firebase session is still alive for this account
    const firebaseUser = auth.currentUser;

    if (firebaseUser && firebaseUser.uid === uid) {
        // ✅ Session intact — instant restore, no password needed
        localStorage.removeItem('an_soft_logged_out');

        const savedAddress = localStorage.getItem(`user_address_${firebaseUser.uid}`) || '';
        currentUser = {
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || firebaseUser.email.split('@')[0],
            email: firebaseUser.email,
            photoURL: firebaseUser.photoURL,
            address: savedAddress
        };
        isAuthenticated = true;

        localStorage.setItem('an_logged_user', JSON.stringify({
            uid: firebaseUser.uid,
            name: currentUser.name,
            email: firebaseUser.email,
            photoURL: firebaseUser.photoURL
        }));

        // Hide picker, show app
        document.getElementById('account-picker-screen').classList.add('hidden');
        switchPage('home');
        renderAccountPage();
        updateHeaderAvatar();
        showToast(`👋 Welcome back, ${currentUser.name}!`, 'success');

    } else {
        // ⚠️ Session expired — go to login with email pre-filled
        localStorage.removeItem('an_soft_logged_out');
        document.getElementById('account-picker-screen').classList.add('hidden');
        showAuthScreen();
        switchAuthTab('login');
        setTimeout(() => {
            const emailInput = document.getElementById('login-email');
            if (emailInput) emailInput.value = email;
            const pwInput = document.getElementById('login-password');
            if (pwInput) pwInput.focus();
        }, 120);
        showToast('Session expired. Please enter your password.', 'error');
    }
}

function pickerUseAnotherAccount() {
    localStorage.removeItem('an_soft_logged_out');
    const picker = document.getElementById('account-picker-screen');
    if (picker) picker.classList.add('hidden');
    showAuthScreen();
    switchAuthTab('signup');
}

// ═══════════════════════════════════════════════
// BULK PURCHASE SYSTEM
// ═══════════════════════════════════════════════

const BULK_MIN = 4;
const BULK_DISCOUNT = 0.05; // 5%

let _bulkState = {
    productId: null,
    variantId: null,
    quantity: BULK_MIN
};

function openBulkModal(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    _bulkState = { productId, variantId: null, quantity: BULK_MIN };

    const content = document.getElementById('bulk-modal-content');
    content.innerHTML = _renderBulkQtyStep(product, null);
    document.getElementById('bulk-modal').classList.remove('hidden');
    lucide.createIcons();
}

function openBulkVariantModal(productId) {
    const product = products.find(p => p.id === productId);
    if (!product || !product.hasVariants) return;

    _bulkState = { productId, variantId: null, quantity: BULK_MIN };

    const content = document.getElementById('bulk-modal-content');
    content.innerHTML = _renderBulkVariantStep(product);
    document.getElementById('bulk-modal').classList.remove('hidden');
    lucide.createIcons();
}

function closeBulkModal() {
    document.getElementById('bulk-modal').classList.add('hidden');
    _bulkState = { productId: null, variantId: null, quantity: BULK_MIN };
}

// ── Render variant selection step ──
function _renderBulkVariantStep(product) {
    return `
        <div class="bulk-product-header">
            <img src="${product.image}" alt="${product.name}" class="bulk-product-img">
            <div>
                <div class="bulk-product-title">${product.name}</div>
                <span class="bulk-badge-pill">Bulk Buy · 5% OFF</span>
            </div>
        </div>

        <p class="bulk-section-label">Step 1 — Pick a variant</p>
        <div class="bulk-variant-list" id="bulk-variant-list">
            ${product.variants.map(v => `
                <div class="bulk-variant-option" id="bvo-${v.id}" onclick="bulkSelectVariant(${product.id}, '${v.id}')">
                    <div>
                        <div class="bulk-variant-name">${v.name}</div>
                        <div class="bulk-variant-price">${formatPriceWithCurrency(v.price)} each</div>
                    </div>
                    <div style="width:20px;height:20px;border-radius:50%;border:2px solid #d1d5db;flex-shrink:0;" id="bvr-${v.id}"></div>
                </div>
            `).join('')}
        </div>

        <button class="bulk-add-cart-btn" id="bulk-next-btn" onclick="bulkVariantNext()" disabled>
            Next — Set Quantity →
        </button>
    `;
}

function bulkSelectVariant(productId, variantId) {
    _bulkState.variantId = variantId;
    // Update radio visuals
    document.querySelectorAll('[id^="bvo-"]').forEach(el => el.classList.remove('selected'));
    document.querySelectorAll('[id^="bvr-"]').forEach(el => {
        el.style.background = '';
        el.style.borderColor = '#d1d5db';
    });
    document.getElementById(`bvo-${variantId}`).classList.add('selected');
    const radio = document.getElementById(`bvr-${variantId}`);
    radio.style.borderColor = '#16a34a';
    radio.style.background = '#16a34a';
    // Enable next button
    const btn = document.getElementById('bulk-next-btn');
    if (btn) { btn.disabled = false; btn.textContent = 'Next — Set Quantity →'; }
}

function bulkVariantNext() {
    if (!_bulkState.variantId) return;
    const product = products.find(p => p.id === _bulkState.productId);
    const content = document.getElementById('bulk-modal-content');
    content.innerHTML = _renderBulkQtyStep(product, _bulkState.variantId);
    lucide.createIcons();
}

// ── Render quantity + price preview step ──
function _renderBulkQtyStep(product, variantId) {
    const variant = variantId ? product.variants.find(v => v.id === variantId) : null;
    const basePrice = variant ? variant.price : product.price;
    const itemName = variant ? variant.name : product.name;
    const qty = _bulkState.quantity;
    const discountedPrice = basePrice * (1 - BULK_DISCOUNT);
    const total = discountedPrice * qty;
    const saving = (basePrice - discountedPrice) * qty;

    return `
        <div class="bulk-product-header">
            <img src="${product.image}" alt="${product.name}" class="bulk-product-img">
            <div>
                <div class="bulk-product-title">${itemName}</div>
                <span class="bulk-badge-pill">Bulk Buy · 5% OFF</span>
            </div>
        </div>

        ${variantId ? `<p style="font-size:0.8rem;color:#6b7280;margin-bottom:12px;">← <span style="cursor:pointer;color:#16a34a;font-weight:600;" onclick="openBulkVariantModal(${product.id})">Change variant</span></p>` : ''}

        <p class="bulk-section-label">${variantId ? 'Step 2 — ' : ''}Set quantity (min. ${BULK_MIN})</p>

        <div class="bulk-qty-section">
            <div class="bulk-qty-stepper">
                <button class="bulk-qty-btn" id="bulk-minus-btn" onclick="bulkChangeQty(-1)" ${qty <= BULK_MIN ? 'disabled' : ''}>−</button>
                <div class="bulk-qty-value" id="bulk-qty-display">${qty}</div>
                <button class="bulk-qty-btn" onclick="bulkChangeQty(1)">+</button>
            </div>
            <p class="bulk-min-note">Minimum ${BULK_MIN} units for bulk pricing</p>
        </div>

        <div class="bulk-price-preview" id="bulk-price-preview">
            <div class="bulk-price-row">
                <span>Regular price</span>
                <span class="bulk-original-price">${formatPriceWithCurrency(basePrice)} × ${qty}</span>
            </div>
            <div class="bulk-price-row">
                <span>Bulk price (5% off)</span>
                <span class="bulk-discounted-price">${formatPriceWithCurrency(discountedPrice)} each</span>
            </div>
            <div class="bulk-price-row" style="border-top:1px solid #bbf7d0;padding-top:8px;margin-top:4px;">
                <span>Total</span>
                <span class="bulk-total">${formatPriceWithCurrency(total)}</span>
            </div>
            <div class="bulk-price-row">
                <span>You save</span>
                <span class="bulk-saving">🎉 ${formatPriceWithCurrency(saving)}</span>
            </div>
        </div>

        <button class="bulk-add-cart-btn" onclick="confirmBulkAddToCart(${product.id}, ${variantId ? `'${variantId}'` : 'null'})">
            Add ${qty} to Cart
        </button>
    `;
}

function bulkChangeQty(delta) {
    const newQty = _bulkState.quantity + delta;
    if (newQty < BULK_MIN) return;
    _bulkState.quantity = newQty;

    // Get product/variant price to refresh preview
    const product = products.find(p => p.id === _bulkState.productId);
    const variantId = _bulkState.variantId;
    const variant = variantId ? product.variants.find(v => v.id === variantId) : null;
    const basePrice = variant ? variant.price : product.price;
    const discountedPrice = basePrice * (1 - BULK_DISCOUNT);
    const qty = newQty;
    const total = discountedPrice * qty;
    const saving = (basePrice - discountedPrice) * qty;

    // Update display without full re-render
    const qtyDisplay = document.getElementById('bulk-qty-display');
    if (qtyDisplay) qtyDisplay.textContent = qty;

    const minusBtn = document.getElementById('bulk-minus-btn');
    if (minusBtn) minusBtn.disabled = qty <= BULK_MIN;

    const preview = document.getElementById('bulk-price-preview');
    if (preview) {
        preview.innerHTML = `
            <div class="bulk-price-row">
                <span>Regular price</span>
                <span class="bulk-original-price">${formatPriceWithCurrency(basePrice)} × ${qty}</span>
            </div>
            <div class="bulk-price-row">
                <span>Bulk price (5% off)</span>
                <span class="bulk-discounted-price">${formatPriceWithCurrency(discountedPrice)} each</span>
            </div>
            <div class="bulk-price-row" style="border-top:1px solid #bbf7d0;padding-top:8px;margin-top:4px;">
                <span>Total</span>
                <span class="bulk-total">${formatPriceWithCurrency(total)}</span>
            </div>
            <div class="bulk-price-row">
                <span>You save</span>
                <span class="bulk-saving">🎉 ${formatPriceWithCurrency(saving)}</span>
            </div>
        `;
    }

    // Update button text
    const addBtn = document.querySelector('.bulk-add-cart-btn');
    if (addBtn) addBtn.textContent = `Add ${qty} to Cart`;
}

function confirmBulkAddToCart(productId, variantId) {
    const product = products.find(p => p.id === productId);
    const qty = _bulkState.quantity;

    let cartId, name, price, originalPrice, image;

    if (variantId) {
        const variant = product.variants.find(v => v.id === variantId);
        cartId = `bulk_${variantId}`;
        name = variant.name;
        originalPrice = variant.price;
        price = Math.round(variant.price * (1 - BULK_DISCOUNT));
        image = product.image;
    } else {
        cartId = `bulk_${productId}`;
        name = product.name;
        originalPrice = product.price;
        price = Math.round(product.price * (1 - BULK_DISCOUNT));
        image = product.image;
    }

    const existing = cart.find(item => item.id === cartId);
    if (existing) {
        existing.quantity += qty;
    } else {
        cart.push({ id: cartId, name, price, originalPrice, image, quantity: qty, isBulk: true });
    }

    updateCartBadges();
    renderCartPage();
    closeBulkModal();
    showToast(`${qty} × ${name} added to cart!`, 'success');
}

// ═══════════════════════════════════════════════
// NETWORK DETECTION SYSTEM
// ═══════════════════════════════════════════════

(function initNetworkDetection() {

    // ── OFFLINE / ONLINE ─────────────────────────────────────────────
    function showOfflineScreen() {
        const screen = document.getElementById('offline-screen');
        if (!screen) return;
        screen.classList.remove('hidden');
        lucide.createIcons();
    }

    function hideOfflineScreen() {
        const screen = document.getElementById('offline-screen');
        if (!screen) return;
        screen.classList.add('hidden');
    }

    function offlineRetry() {
        if (navigator.onLine) {
            hideOfflineScreen();
            showToast('Connection restored!', 'success');
        } else {
            // Shake the icon to give feedback
            const icon = document.querySelector('.offline-icon-wrap');
            if (icon) {
                icon.style.animation = 'none';
                icon.style.transform = 'translateX(-8px)';
                setTimeout(() => { icon.style.transform = 'translateX(8px)'; }, 80);
                setTimeout(() => { icon.style.transform = 'translateX(-5px)'; }, 160);
                setTimeout(() => { icon.style.transform = 'translateX(0)'; icon.style.animation = ''; }, 240);
            }
            showToast('Still offline. Check your connection.', 'error');
        }
    }
    // Expose globally so the HTML button can call it
    window.offlineRetry = offlineRetry;

    // Check on boot
    if (!navigator.onLine) showOfflineScreen();

    // Listen for changes
    window.addEventListener('offline', () => {
        showOfflineScreen();
    });

    window.addEventListener('online', () => {
        hideOfflineScreen();
        // Short delay so the page feels like it's loading fresh
        setTimeout(() => showToast('You\'re back online! 🎉', 'success'), 300);
        // Dismiss unstable banner if it was showing
        hideUnstableBanner();
    });

    // ── UNSTABLE / POOR CONNECTION ────────────────────────────────────
    let _unstableBannerVisible = false;
    let _unstableDismissed = false;
    let _pingInterval = null;
    let _connectionCheckTimer = null;

    function showUnstableBanner() {
        if (_unstableDismissed || _unstableBannerVisible) return;
        if (!navigator.onLine) return; // don't show on top of offline screen
        const banner = document.getElementById('unstable-banner');
        if (!banner) return;
        banner.classList.remove('hidden');
        // Trigger slide-in on next frame
        requestAnimationFrame(() => requestAnimationFrame(() => {
            banner.classList.add('visible');
        }));
        _unstableBannerVisible = true;
        lucide.createIcons();
    }

    function hideUnstableBanner() {
        _unstableBannerVisible = false;
        const banner = document.getElementById('unstable-banner');
        if (!banner) return;
        banner.classList.remove('visible');
        setTimeout(() => banner.classList.add('hidden'), 360);
    }

    function dismissUnstableBanner() {
        _unstableDismissed = true;
        hideUnstableBanner();
        // Allow it to show again after 3 minutes if still poor
        setTimeout(() => { _unstableDismissed = false; }, 3 * 60 * 1000);
    }
    window.dismissUnstableBanner = dismissUnstableBanner;

    // ── Method 1: Network Information API (Chrome/Android) ──
    function watchNetworkInfo() {
        const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (!conn) return false;

        function checkQuality() {
            if (!navigator.onLine) return;
            const poor = conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g' || conn.rtt > 800;
            if (poor) {
                showUnstableBanner();
            } else {
                if (_unstableBannerVisible) hideUnstableBanner();
            }
        }

        conn.addEventListener('change', checkQuality);
        checkQuality(); // Run immediately
        return true;
    }

    // ── Method 2: Ping fallback (Safari / Firefox / others) ──
    function startPingFallback() {
        let failStreak = 0;
        let slowStreak = 0;
        const PING_URL = 'https://www.google.com/generate_204';
        const INTERVAL = 12000; // ping every 12 seconds
        const SLOW_THRESHOLD = 2500; // ms

        async function ping() {
            if (!navigator.onLine) return;
            const start = Date.now();
            try {
                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), 5000);
                await fetch(PING_URL, {
                    method: 'HEAD',
                    mode: 'no-cors',
                    cache: 'no-store',
                    signal: controller.signal
                });
                clearTimeout(timeout);
                const rtt = Date.now() - start;
                failStreak = 0;

                if (rtt > SLOW_THRESHOLD) {
                    slowStreak++;
                    if (slowStreak >= 2) showUnstableBanner();
                } else {
                    slowStreak = 0;
                    if (_unstableBannerVisible) hideUnstableBanner();
                }
            } catch (e) {
                slowStreak = 0;
                failStreak++;
                // 2+ consecutive failures while technically "online" = unstable
                if (failStreak >= 2) showUnstableBanner();
            }
        }

        _pingInterval = setInterval(ping, INTERVAL);
        // First ping after 5 seconds
        setTimeout(ping, 5000);
    }

    // Use Network Info API if available, fall back to ping
    const hasNetworkAPI = watchNetworkInfo();
    if (!hasNetworkAPI) startPingFallback();

})();
