

let __history_initialized = false;

document.addEventListener("click", () => {

    if (__history_initialized) return;

    __history_initialized = true;

    history.pushState(
        { pageTracker: true },
        "",
        window.location.href
    );

}, { once: true });



// Revela os elementos suavemente conforme entram na área visível.
const revealElements = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.14 });

    revealElements.forEach((element) => revealObserver.observe(element));
} else {
    revealElements.forEach((element) => element.classList.add("is-visible"));
}



// Cole aqui a URL do Web App publicado no Google Apps Script.
const GOOGLE_SHEETS_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbwM-hWF1oduCnVoO9vlCLXofVGehOX_0LDNmBnww1cuD6UB0nPCKyBbZl0USEjg_OTk/exec";

// Identificador persistente do visitante e identificador único desta sessão/aba.
const getOrCreateId = (key) => {
    let id = null;
    try { id = localStorage.getItem(key) || sessionStorage.getItem(key); } catch (_) { }
    if (!id) {
        id = (crypto.randomUUID
            ? crypto.randomUUID()
            : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
                const r = Math.random() * 16 | 0;
                return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16);
            }));
        try {
            if (key === "site_visitor_id") localStorage.setItem(key, id);
            else sessionStorage.setItem(key, id);
        } catch (_) { }
    }
    return id;
};

const visitorId = getOrCreateId("site_visitor_id");
const sessionId = getOrCreateId("site_session_id");
const startedAt = Date.now();

let activeMs = 0;
let activeSince = document.hidden || !document.hasFocus() ? null : performance.now();
let maxScroll = 0;
let clickCount = 0;
let firstInteractionMs = null;
let videoWatchedMs = 0;
let videoPlayingSince = null;
let lastVideoTick = null;
let youtubePlayer = null;
let finalized = false;
const clickEvents = [];

const isActive = () => !document.hidden && document.hasFocus();

function syncActiveTime() {
    const now = performance.now();
    if (isActive()) {
        if (activeSince === null) activeSince = now;
    } else if (activeSince !== null) {
        activeMs += Math.max(0, now - activeSince);
        activeSince = null;
    }
}

function markInteraction() {
    if (firstInteractionMs === null) {
        firstInteractionMs = Math.round(performance.now());
    }
}

function updateScrollDepth() {
    const doc = document.documentElement;
    const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
    const percentage = Math.min(100, Math.round((window.scrollY / scrollable) * 100));
    maxScroll = Math.max(maxScroll, percentage);
}

function getDevice() {
    const ua = navigator.userAgent || "";
    if (/iPad|Tablet|PlayBook|Silk/i.test(ua) ||
        (navigator.userAgentData && navigator.userAgentData.mobile === false &&
            /Android/i.test(ua))) return "Tablet";
    if ((navigator.userAgentData && navigator.userAgentData.mobile) ||
        /Mobi|Android|iPhone|iPod|Windows Phone/i.test(ua)) return "Celular";
    return "Desktop";
}

function getBrowser() {
    const ua = navigator.userAgent || "";
    if (/Edg\//.test(ua)) return "Microsoft Edge";
    if (/OPR\/|Opera/.test(ua)) return "Opera";
    if (/SamsungBrowser/.test(ua)) return "Samsung Internet";
    if (/Firefox\//.test(ua)) return "Firefox";
    if (/CriOS\//.test(ua)) return "Chrome (iOS)";
    if (/Chrome\//.test(ua)) return "Chrome";
    if (/Safari\//.test(ua)) return "Safari";
    return "Não identificado";
}

function formatTime(ms) {
    const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");
}

function getActiveMs() {
    return activeMs + (activeSince !== null
        ? Math.max(0, performance.now() - activeSince) : 0);
}

function getVideoWatchedMs() {
    return videoWatchedMs + (videoPlayingSince !== null && isActive()
        ? Math.max(0, performance.now() - videoPlayingSince) : 0);
}

function elementDescription(element) {
    if (!(element instanceof Element)) return "elemento-desconhecido";
    const target = element.closest("a, button, input, select, textarea, [role='button']") || element;
    return {
        tag: target.tagName.toLowerCase(),
        id: target.id || null,
        classes: typeof target.className === "string"
            ? target.className.trim().split(/\s+/).filter(Boolean).slice(0, 4)
            : [],
        label: target.getAttribute("aria-label") || target.getAttribute("title") || null
    };
}

document.addEventListener("click", (event) => {
    markInteraction();
    clickCount += 1;
    if (clickEvents.length < 100) {
        clickEvents.push({
            elemento: elementDescription(event.target),
            momento: formatTime(performance.now())
        });
    }
}, true);

["scroll", "keydown", "touchstart", "pointerdown"].forEach(type => {
    window.addEventListener(type, markInteraction, { passive: true, once: type !== "scroll" });
});

window.addEventListener("scroll", updateScrollDepth, { passive: true });
window.addEventListener("resize", updateScrollDepth, { passive: true });

document.addEventListener("visibilitychange", () => {
    syncActiveTime();
    if (document.hidden && videoPlayingSince !== null) {
        videoWatchedMs += Math.max(0, performance.now() - videoPlayingSince);
        videoPlayingSince = null;
    } else if (!document.hidden && youtubePlayer && youtubePlayer.getPlayerState &&
        youtubePlayer.getPlayerState() === 1) {
        videoPlayingSince = performance.now();
    }
});





function finishTrackingOnce() {
    if (localStorage.getItem("trackingFinished") === "true") return;

    localStorage.setItem("trackingFinished", "true");
    finishTracking();
}

window.addEventListener("popstate", () => {
    finishTrackingOnce();
});

window.addEventListener("pagehide", () => {
    finishTrackingOnce();
});
function onYouTubeStateChange(event) {
    if (event.data === 1 && isActive()) {
        videoPlayingSince = performance.now();
    } else if (videoPlayingSince !== null) {
        videoWatchedMs += Math.max(0, performance.now() - videoPlayingSince);
        videoPlayingSince = null;
    }
}

// A API oficial permite medir o tempo real de reprodução do iframe do YouTube.
window.onYouTubeIframeAPIReady = function () {
    const iframe = document.getElementById("page-tracking-video");
    if (!iframe || !window.YT || !window.YT.Player) return;
    youtubePlayer = new YT.Player(iframe, {
        events: { onStateChange: onYouTubeStateChange }
    });
};

const youtubeScript = document.createElement("script");
youtubeScript.src = "https://www.youtube.com/iframe_api";
youtubeScript.async = true;
document.head.appendChild(youtubeScript);

// Atualiza o tempo assistido sem contar períodos em que a página está oculta.
setInterval(() => {
    if (videoPlayingSince !== null) {
        const now = performance.now();
        videoWatchedMs += Math.max(0, now - videoPlayingSince);
        videoPlayingSince = now;
    }
    syncActiveTime();
}, 1000);

function finishTracking() {
    if (finalized) return;
    finalized = true;
    syncActiveTime();

    if (videoPlayingSince !== null) {
        videoWatchedMs += Math.max(0, performance.now() - videoPlayingSince);
        videoPlayingSince = null;
    }

    const report = {
        tracking: "Resumo da sessão",
        visitor_id: visitorId,
        session_id: sessionId,
        inicio: new Date(startedAt).toISOString(),
        duracao_total: formatTime(Date.now() - startedAt),
        tempo_ativo: formatTime(getActiveMs()),
        profundidade_rolagem: maxScroll + "%",
        total_cliques: clickCount,
        cliques: clickEvents,
        tempo_ate_primeira_interacao: firstInteractionMs === null
            ? "Sem interação" : formatTime(firstInteractionMs),
        tempo_assistido_video: formatTime(videoWatchedMs),
        dispositivo: getDevice(),
        navegador: getBrowser()
    };

    console.log("%c[TRACKING] Resumo da sessão", "color:#c9a477;font-weight:bold;font-size:13px");
    console.log(report);

    // Envia com fetch (POST) quando o popstate é acionado.
    if (GOOGLE_SHEETS_WEB_APP_URL) {
        const payload = new URLSearchParams();
        payload.append("payload", JSON.stringify(report));

        fetch(GOOGLE_SHEETS_WEB_APP_URL, {
            method: "POST",
            mode: "cors",
            body: payload,
            keepalive: true
        })
            .then(() => {
                // Em no-cors, a resposta é opaca: não é possível ler o status HTTP.
                console.log(
                    "%c[TRACKING] Requisição fetch enviada ao Google Sheets",
                    "color:green;font-weight:bold"
                );
            })
            .catch((error) => {
                console.error("[TRACKING] Erro ao enviar para Google Sheets:", error);
            });
    } else {
        console.warn("[TRACKING] Configure a URL do Google Apps Script para enviar os dados.");
    }
}

updateScrollDepth();
console.log("%c[TRACKING] Sessão iniciada", "color:#c9a477;font-weight:bold", {
    visitor_id: visitorId,
    session_id: sessionId,
    dispositivo: getDevice(),
    navegador: getBrowser()
});





function createMoth(moth) {

    let animationFrame = null;
    let active = false;

    let x = 0;
    let y = 0;

    let direction = 1;
    let speed = 3;

    let targetY = 0;
    let time = 0;
    let previousTime = 0;
    let nextMovement = 0;

    function random(min, max) {
        return Math.random() * (max - min) + min;
    }

    function chooseMovement() {
        targetY = random(20, window.innerHeight - 20);
        speed = random(2.5, 5.5);
        nextMovement = time + random(150, 550);
    }

    function start() {

        if (active) return;

        active = true;

        moth.classList.add("active");

        x = direction === 1
            ? -30
            : window.innerWidth + 30;

        y = random(40, window.innerHeight - 40);

        time = 0;
        previousTime = 0;

        chooseMovement();

        function animate(timestamp) {

            if (!active) return;

            const delta = previousTime
                ? Math.min((timestamp - previousTime) / 16.67, 2)
                : 1;

            previousTime = timestamp;
            time += delta * 16.67;

            if (time > nextMovement) {
                chooseMovement();
            }

            // Movimento horizontal
            x += direction * speed * delta;

            // Movimento vertical irregular
            const difference = targetY - y;

            y += Math.sign(difference) * Math.min(
                Math.abs(difference),
                random(0.3, 2.8) * delta
            );

            y += Math.sin(time * 0.035) * 1.4 * delta;
            y += random(-1.5, 1.5) * delta;

            // Inclinação
            const tilt = Math.max(
                -35,
                Math.min(35, (targetY - y) * -2)
            );

            moth.style.transform =
                `translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg)`;

            // Reinicia ao sair da tela
            if (direction === 1 && x > window.innerWidth + 30) {
                x = -30;
                y = random(40, window.innerHeight - 40);
                chooseMovement();
            }

            if (direction === -1 && x < -30) {
                x = window.innerWidth + 30;
                y = random(40, window.innerHeight - 40);
                chooseMovement();
            }

            animationFrame = requestAnimationFrame(animate);
        }

        animationFrame = requestAnimationFrame(animate);
    }

    function pause() {

        active = false;

        cancelAnimationFrame(animationFrame);

        animationFrame = null;

        moth.classList.remove("active");
        moth.style.opacity = "0";
    }

    return {
        start,
        pause
    };
}


// Inicializa a mariposa
const fireflyBird = createMoth(
    document.querySelector(".firefly_moth")
);


// INICIAR
function __start_firefly_bird() {
    fireflyBird.start();
}


// PARAR
function __stop_firefly_bird() {
    fireflyBird.pause();
}


__start_firefly_bird()















const __overlay = document.querySelector("#_lead_overlay");
const __close = document.querySelector("#_lead_close");
const __form = document.querySelector("#_lead_form");

const __name = document.querySelector("#_lead_name");
const __email = document.querySelector("#_lead_email");

const __nameError = document.querySelector("#_lead_name_error");
const __emailError = document.querySelector("#_lead_email_error");

const __status = document.querySelector("#_lead_status");
const __submit = document.querySelector("#_lead_submit");
const __submitText = document.querySelector("#_lead_submit_text");

// URL DO GOOGLE APPS SCRIPT
const __google_sheets_url = "https://script.google.com/macros/s/AKfycbwINJOcTc85LXEKy5-s8cHeSGT7tW6O4SSuCDlopX77VK2SbatQusJVydcenHKjRl0t/exec";

// REGEX
const __nameRegex = /^[\p{L}]+(?:[ '-][\p{L}]+)*$/u;

const __emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;




// VALIDAÇÃO DO NOME
function __validateName() {

    const __value = __name.value.trim();

    let __error = "";

    if (!__value) {
        __error = "Por favor, informe seu nome.";
    } else if (__value.length < 2) {
        __error = "O nome precisa ter pelo menos 2 caracteres.";
    } else if (__value.length > 80) {
        __error = "O nome não pode ultrapassar 80 caracteres.";
    } else if (!__nameRegex.test(__value)) {
        __error = "Utilize apenas letras, espaços, hífen ou apóstrofo.";
    }

    __nameError.textContent = __error;
    __name.classList.toggle("invalid", !!__error);

    return !__error;
}

// VALIDAÇÃO DO EMAIL
function __validateEmail() {

    const __value = __email.value.trim();

    let __error = "";

    if (!__value) {
        __error = "Por favor, informe seu e-mail.";
    } else if (__value.length > 254) {
        __error = "O e-mail ultrapassa o limite permitido.";
    } else if (!__emailRegex.test(__value)) {
        __error = "Por favor, informe um e-mail válido.";
    }

    __emailError.textContent = __error;
    __email.classList.toggle("invalid", !!__error);

    return !__error;
}





__form.addEventListener("submit", async (event) => {

    event.preventDefault();

    const __validName = __validateName();
    const __validEmail = __validateEmail();

    if (!__validName || !__validEmail) return;


    const __data = {
        nome: __name.value.trim(),
        email: __email.value.trim(),

        // Informações do dispositivo
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language,

        // Informações adicionais
        screen: `${screen.width}x${screen.height}`,
        viewport: `${window.innerWidth}x${window.innerHeight}`
    };

    __submit.disabled = true;
    __submitText.textContent = "Enviando...";
    __status.textContent = "";
    __status.className = "lead-status";

    try {

        await fetch(__google_sheets_url, {
            method: "POST",
            mode: "no-cors",
            body: JSON.stringify(__data)
        });

        __status.textContent = "Cadastro enviado com sucesso!";
        __submitText.textContent = "Cadastro realizado";

        __name.value = "";
        __email.value = "";

        __name.classList.remove("invalid");
        __email.classList.remove("invalid");

        __nameError.textContent = "";
        __emailError.textContent = "";

        showSuccessPopup()

    } catch (__error) {

        console.error("[Google Sheets]", __error);

        __status.textContent = "Não foi possível enviar. Tente novamente.";
        __status.className = "lead-status error";

        __submit.disabled = false;
        __submitText.textContent = "Enviar cadastro";

    }

});



const __lead = document.querySelector("#__lead")
const _lead_close = document.querySelector("#_lead_close")


__lead.addEventListener("click", () => {
    window.location.href = '/Artigos/art_1.html'
})


_lead_close.addEventListener('click', () => {

    __overlay.classList.add("is-closing");

    setTimeout(() => {
        __overlay.classList.remove("is-closing");
        __overlay.classList.remove("active");
        document.body.style.overflow = 'auto'
    }, 1000);
})


const __successPopup = document.querySelector("#successPopup");

function showSuccessPopup() {
    __successPopup.classList.add("active");
}

function closeSuccessPopup() {
    __successPopup.classList.remove("active");
}


document.addEventListener("DOMContentLoaded", async () => {

    try {

        await fetch("/dom-loaded", {
            method: "POST"
        });

    } catch (error) {
        console.error("Erro ao registrar acesso:", error);
    }

});
