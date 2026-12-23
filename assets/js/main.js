/*===== MENU SHOW =====*/ 
const showMenu = (toggleId, navId) =>{
    const toggle = document.getElementById(toggleId),
    nav = document.getElementById(navId)

    if(toggle && nav){
        const toggleMenu = () =>{
            const open = nav.classList.toggle('show')
            toggle.setAttribute('aria-expanded', open)
        }
        toggle.addEventListener('click', toggleMenu)
        toggle.addEventListener('keydown', e =>{
            if(e.key === 'Enter' || e.key === ' '){
                e.preventDefault()
                toggleMenu()
            }
        })
    }
}
showMenu('nav-toggle','nav-menu')

/*==================== REMOVE MENU MOBILE ====================*/
const navLink = document.querySelectorAll('.nav__link')

function linkAction(){
    const navMenu = document.getElementById('nav-menu')
    // When we click on each nav__link, we remove the show-menu class
    navMenu.classList.remove('show')
    document.getElementById('nav-toggle').setAttribute('aria-expanded', false)
}
navLink.forEach(n => n.addEventListener('click', linkAction))

/*==================== SCROLL SECTIONS ACTIVE LINK ====================*/
const sections = document.querySelectorAll('section[id]')

function scrollActive(){
    const scrollY = window.pageYOffset
    // The last section is too short to reach the top of the window
    const atBottom = window.innerHeight + scrollY >= document.documentElement.scrollHeight - 2
    const last = sections[sections.length - 1]

    sections.forEach(current =>{
        const sectionHeight = current.offsetHeight
        const sectionTop = current.offsetTop - 80;
        // Match the whole href, so that "projects" does not also match "selected-projects"
        const link = document.querySelector('.nav__menu a[href="#' + current.id + '"]')
        if(!link) return

        const inView = scrollY > sectionTop && scrollY <= sectionTop + sectionHeight
        link.classList.toggle('active', atBottom ? current === last : inView)
    })
}
window.addEventListener('scroll', scrollActive)

/*===== THEME =====*/
// Follows the system setting until the visitor picks the other theme with the toggle
const themeToggle = document.getElementById('theme-toggle')
const systemDark = window.matchMedia('(prefers-color-scheme: dark)')

function savedTheme(){
    try{ return localStorage.getItem('theme') }catch(err){ return null }
}

function applyTheme(theme){
    const dark = theme === 'dark'
    document.documentElement.dataset.theme = theme
    themeToggle.setAttribute('aria-pressed', dark)
    themeToggle.querySelector('i').className = dark ? 'bx bx-sun' : 'bx bx-moon'
}

const systemTheme = () => systemDark.matches ? 'dark' : 'light'

themeToggle.addEventListener('click', () =>{
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
    applyTheme(theme)
    try{
        // Picking the theme the system already uses goes back to following the system
        if(theme === systemTheme()) localStorage.removeItem('theme')
        else localStorage.setItem('theme', theme)
    }catch(err){ /* storage is blocked, so the choice lasts for this page only */ }
})
systemDark.addEventListener('change', () =>{
    if(!savedTheme()) applyTheme(systemTheme())
})
applyTheme(document.documentElement.dataset.theme)

/*===== PROJECT VIDEOS =====*/
// Visitors who prefer reduced motion start the videos themselves
if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    document.querySelectorAll('.project-image video').forEach(video =>{
        video.removeAttribute('autoplay')
        video.pause()
    })
}

/*===== SCROLL REVEAL ANIMATION =====*/
// Skipped when the library did not load or the visitor prefers reduced motion
if(window.ScrollReveal && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    const sr = ScrollReveal({
        origin: 'top',
        distance: '60px',
        duration: 2000,
        delay: 200,
    //     reset: true
    });

    sr.reveal('.home__data, .about__img, .skills__subtitle, .skills__text',{});
    sr.reveal('.home__img, .about__subtitle, .about__text, .skills__img',{delay: 400});
    sr.reveal('.home__social-icon',{});
    // Work and skill cards appear as soon as they scroll into view instead of queueing behind each other
    sr.reveal('.work__item, .skills__data',{distance: '20px', duration: 600, delay: 0});
}
