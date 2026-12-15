document.addEventListener('DOMContentLoaded', () => {
    const sidebar = document.querySelector('.sidebar');
    const toggle = document.getElementById('sidebarToggle');
    const mobile = window.matchMedia('(max-width: 760px)');

    function syncExpandedState() {
        toggle.setAttribute('aria-expanded', String(!sidebar.classList.contains('collapsed')));
    }

    function closeMobileMenu() {
        if (mobile.matches) {
            sidebar.classList.add('collapsed');
        }
        syncExpandedState();
    }

    closeMobileMenu();
    mobile.addEventListener('change', closeMobileMenu);
    new MutationObserver(syncExpandedState).observe(sidebar, {
        attributes: true,
        attributeFilter: ['class']
    });

    sidebar.querySelectorAll('a[onclick]:not([href])').forEach(link => {
        link.tabIndex = 0;
        link.setAttribute('role', 'button');
        link.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                link.click();
            }
        });
    });

    sidebar.addEventListener('click', event => {
        if (mobile.matches && event.target.closest('a[onclick^="switchSection"]')) {
            closeMobileMenu();
            toggle.focus();
        }
    });
});
