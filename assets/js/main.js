// Custom Cursor
const cursor = document.querySelector('.cursor');

if (cursor) {
    document.addEventListener('mousemove', (e) => {
        cursor.style.left = e.clientX + 'px';
        cursor.style.top = e.clientY + 'px';
    });

    const links = document.querySelectorAll('a, button, .interactive');
    links.forEach(link => {
        link.addEventListener('mouseenter', () => cursor.classList.add('hovering'));
        link.addEventListener('mouseleave', () => cursor.classList.remove('hovering'));
    });
}

// Scroll to Top Button
const scrollTopBtn = document.querySelector('.scroll-top');
if (scrollTopBtn) {
    window.addEventListener('scroll', () => {
        if (window.scrollY > 300) {
            scrollTopBtn.classList.add('visible');
        } else {
            scrollTopBtn.classList.remove('visible');
        }
    });

    scrollTopBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

// GSAP Animations
document.addEventListener("DOMContentLoaded", (event) => {
    // Register ScrollTrigger
    gsap.registerPlugin(ScrollTrigger);

    // Hero Animations
    gsap.from(".hero-badge", { y: -20, opacity: 0, duration: 1, delay: 0.2 });
    gsap.from(".hero-title", { y: 30, opacity: 0, duration: 1, delay: 0.4 });
    gsap.from(".hero-desc", { y: 20, opacity: 0, duration: 1, delay: 0.6 });
    gsap.from(".hero-buttons", { y: 20, opacity: 0, duration: 1, delay: 0.8 });
    
    // Count up animation for stats
    const stats = document.querySelectorAll('.stat-num');
    stats.forEach(stat => {
        const target = parseInt(stat.getAttribute('data-target'));
        gsap.to(stat, {
            innerHTML: target,
            duration: 2,
            delay: 1,
            snap: { innerHTML: 1 },
            onUpdate: function() {
                stat.innerHTML = Math.ceil(this.targets()[0].innerHTML).toLocaleString();
            }
        });
    });

    // Scroll Animations
    gsap.utils.toArray('.section-title').forEach(title => {
        gsap.from(title, {
            scrollTrigger: {
                trigger: title,
                start: "top 80%",
            },
            y: 50,
            opacity: 0,
            duration: 1
        });
    });

    // Particles.js Init
    if (document.getElementById('particles-js')) {
        particlesJS("particles-js", {
            "particles": {
                "number": {
                    "value": 80,
                    "density": { "enable": true, "value_area": 800 }
                },
                "color": { "value": ["#ff003c", "#ffffff"] },
                "shape": { "type": "circle" },
                "opacity": {
                    "value": 0.5,
                    "random": true,
                    "anim": { "enable": true, "speed": 1, "opacity_min": 0.1, "sync": false }
                },
                "size": {
                    "value": 3,
                    "random": true,
                    "anim": { "enable": true, "speed": 2, "size_min": 0.1, "sync": false }
                },
                "line_linked": {
                    "enable": true,
                    "distance": 150,
                    "color": "#ff003c",
                    "opacity": 0.2,
                    "width": 1
                },
                "move": {
                    "enable": true,
                    "speed": 1,
                    "direction": "none",
                    "random": true,
                    "straight": false,
                    "out_mode": "out",
                    "bounce": false,
                }
            },
            "interactivity": {
                "detect_on": "canvas",
                "events": {
                    "onhover": { "enable": true, "mode": "grab" },
                    "onclick": { "enable": true, "mode": "push" },
                    "resize": true
                },
                "modes": {
                    "grab": { "distance": 140, "line_linked": { "opacity": 0.5 } },
                    "push": { "particles_nb": 4 }
                }
            },
            "retina_detect": true
        });
    }

    // Fetch YouTube Videos if container exists (Home Page)
    const videoContainer = document.getElementById('youtube-videos-grid');
    if (videoContainer) {
        fetchLatestVideos(videoContainer, 3);
    }

    // Fetch YouTube Videos for Videos Page
    const allVideoContainer = document.getElementById('all-videos-grid');
    if (allVideoContainer) {
        fetchLatestVideos(allVideoContainer, 12);
    }
});

// YouTube API Fetch Function
async function fetchLatestVideos(container, maxResults = 6) {
    const API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY;
    const CHANNEL_ID = import.meta.env.VITE_CHANNEL_ID;
    
    if (!API_KEY || !CHANNEL_ID) {
        container.innerHTML = `<p style="text-align:center; width:100%; color:var(--primary-red);">API keys missing in .env</p>`;
        return;
    }

    const url = `https://www.googleapis.com/youtube/v3/search?key=${API_KEY}&channelId=${CHANNEL_ID}&part=snippet,id&order=date&maxResults=${maxResults}`;

    try {
        const response = await fetch(url);
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error("YouTube API Error Details:", errorData);
            const errorMessage = errorData.error?.message || `HTTP Error ${response.status}`;
            throw new Error(errorMessage);
        }
        
        const data = await response.json();
        
        // Clear container (remove loading state)
        container.innerHTML = '';
        
        data.items.forEach((item, index) => {
            if(item.id.kind !== 'youtube#video') return; // Skip non-video items
            
            const videoId = item.id.videoId;
            const snippet = item.snippet;
            
            const videoCard = document.createElement('div');
            videoCard.className = 'video-card';
            
            // Render HTML for card
            videoCard.innerHTML = `
                <a href="https://www.youtube.com/watch?v=${videoId}" target="_blank" class="interactive">
                    <div class="video-thumbnail">
                        <img src="${snippet.thumbnails.high.url}" alt="${snippet.title}">
                        <div class="play-icon"><i class="fa-solid fa-play"></i></div>
                    </div>
                    <div class="video-info">
                        <h3 class="video-title">${snippet.title}</h3>
                        <div class="video-meta">
                            <span>BF JOKER TAMIL</span>
                            <span>Watch on YouTube</span>
                        </div>
                    </div>
                </a>
            `;
            
            container.appendChild(videoCard);
            
            // Animate entry
            if(window.gsap) {
                gsap.from(videoCard, {
                    scrollTrigger: {
                        trigger: container,
                        start: "top 80%"
                    },
                    y: 50,
                    opacity: 0,
                    duration: 0.8,
                    delay: index * 0.2
                });
            }
        });
        
    } catch (error) {
        console.error('Error fetching YouTube videos:', error);
        // Show the exact error message on screen to help debug the mobile issue
        container.innerHTML = `<p style="text-align:center; width:100%; color:var(--primary-red); padding:20px; border:1px solid var(--primary-red); border-radius:10px;">
            <strong>API Error:</strong> ${error.message} <br><br>
            <span style="font-size:0.9rem; color:var(--text-white);">If it works on PC but fails on mobile, check your Google Cloud API Key 'HTTP referrers' restrictions. Ensure it allows http://192.168.*.*</span>
        </p>`;
    }
}


// Mobile Navigation
const hamburger = document.querySelector('.hamburger');
const navLinks = document.querySelector('.nav-links');
if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
        navLinks.classList.toggle('nav-active');
        if (navLinks.classList.contains('nav-active')) {
            hamburger.innerHTML = '<i class="fa-solid fa-times"></i>';
        } else {
            hamburger.innerHTML = '<i class="fa-solid fa-bars"></i>';
        }
    });
}
