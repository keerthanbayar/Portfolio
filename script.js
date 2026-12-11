document.addEventListener('DOMContentLoaded', function () {
    const hamburger = document.getElementById('hamburger');
    const nav = document.querySelector('.nav-menu');


    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();

 
    function closeMenu() {
        hamburger.classList.remove('active');
        nav.classList.remove('active');
        document.body.classList.remove('menu-open');
        hamburger.setAttribute('aria-expanded', 'false');
    }

    hamburger.addEventListener('click', function () {
        const open = hamburger.classList.toggle('active');
        nav.classList.toggle('active', open);
        document.body.classList.toggle('menu-open', open);
        hamburger.setAttribute('aria-expanded', String(open));
    });

    hamburger.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            hamburger.click();
        }
    });

    nav.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', closeMenu);
    });

    window.addEventListener('resize', function () {
        if (window.innerWidth > 768) closeMenu();
    });
    const slider = document.querySelector('.cert-slider');
    const track = document.querySelector('.cert-track');

    if (slider && track) {
        Array.from(track.children).forEach(function (card) {
            const clone = card.cloneNode(true);
            clone.setAttribute('aria-hidden', 'true');
            const img = clone.querySelector('img');
            if (img) img.alt = '';
            track.appendChild(clone);
        });
        slider.classList.add('is-animated');
    }
});
