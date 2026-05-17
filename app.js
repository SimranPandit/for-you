const introScreen = document.querySelector("#intro-screen");
const giftScreen = document.querySelector("#gift-screen");
const openGiftButton = document.querySelector("#open-gift");
const slides = Array.from(document.querySelectorAll(".slide"));
const dotsContainer = document.querySelector("#carousel-dots");
const timerElement = document.querySelector("#timer");
const audioElement = document.querySelector("#gift-audio");
const musicToggle = document.querySelector("#music-toggle");

const loveStart = new Date(2024, 6, 15, 0, 0, 0);
let currentSlide = 0;
let carouselTimer;
let synthAudio;
let isMusicPlaying = false;

const dots = slides.map((_, index) => {
  const dot = document.createElement("span");
  if (index === 0) dot.classList.add("is-current");
  dotsContainer.appendChild(dot);
  return dot;
});

function showSlide(index) {
  slides[currentSlide].classList.remove("is-current");
  dots[currentSlide].classList.remove("is-current");
  currentSlide = index % slides.length;
  slides[currentSlide].classList.add("is-current");
  dots[currentSlide].classList.add("is-current");
}

function startCarousel() {
  clearInterval(carouselTimer);
  carouselTimer = setInterval(() => {
    showSlide(currentSlide + 1);
  }, 5000);
}

function getLoveDuration(fromDate, toDate) {
  let years = toDate.getFullYear() - fromDate.getFullYear();
  let months = toDate.getMonth() - fromDate.getMonth();
  let days = toDate.getDate() - fromDate.getDate();
  let hours = toDate.getHours() - fromDate.getHours();
  let minutes = toDate.getMinutes() - fromDate.getMinutes();
  let seconds = toDate.getSeconds() - fromDate.getSeconds();

  if (seconds < 0) {
    seconds += 60;
    minutes -= 1;
  }

  if (minutes < 0) {
    minutes += 60;
    hours -= 1;
  }

  if (hours < 0) {
    hours += 24;
    days -= 1;
  }

  if (days < 0) {
    const previousMonth = new Date(toDate.getFullYear(), toDate.getMonth(), 0);
    days += previousMonth.getDate();
    months -= 1;
  }

  if (months < 0) {
    months += 12;
    years -= 1;
  }

  return { years, months, days, hours, minutes, seconds };
}

function plural(value, label) {
  return `${value} ${label}${value === 1 ? "" : "s"}`;
}

function updateTimer() {
  const duration = getLoveDuration(loveStart, new Date());
  timerElement.textContent = [
    plural(duration.years, "year"),
    plural(duration.months, "month"),
    plural(duration.days, "day"),
    plural(duration.hours, "hour"),
    plural(duration.minutes, "min"),
    plural(duration.seconds, "second"),
  ].join(" : ");
}

function createSynthAudio() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;

  const context = new AudioContext();
  const master = context.createGain();
  master.gain.value = 0.035;
  master.connect(context.destination);

  const notes = [261.63, 329.63, 392, 523.25, 392, 329.63];
  let step = 0;
  let intervalId;

  function playNote() {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = notes[step % notes.length];
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(0.42, context.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 1.7);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start();
    oscillator.stop(context.currentTime + 1.8);
    step += 1;
  }

  return {
    async start() {
      if (context.state === "suspended") await context.resume();
      playNote();
      intervalId = setInterval(playNote, 1350);
    },
    stop() {
      clearInterval(intervalId);
      context.suspend();
    },
  };
}

async function startMusic() {
  try {
    await audioElement.play();
    isMusicPlaying = true;
  } catch {
    if (!synthAudio) synthAudio = createSynthAudio();
    if (synthAudio) {
      await synthAudio.start();
      isMusicPlaying = true;
    } else {
      isMusicPlaying = false;
    }
  }

  updateMusicButton();
}

function stopMusic() {
  audioElement.pause();
  if (synthAudio) synthAudio.stop();
  isMusicPlaying = false;
  updateMusicButton();
}

function updateMusicButton() {
  musicToggle.textContent = isMusicPlaying ? "Music on" : "Music off";
  musicToggle.setAttribute("aria-pressed", String(isMusicPlaying));
}

openGiftButton.addEventListener("click", async () => {
  openGiftButton.disabled = true;
  giftScreen.classList.add("is-revealed");
  introScreen.classList.add("is-opening");
  startMusic();
  updateTimer();
  setInterval(updateTimer, 1000);
  startCarousel();

  window.setTimeout(() => {
    introScreen.classList.remove("is-active");
    introScreen.classList.remove("is-opening");
    giftScreen.classList.add("is-active");
    giftScreen.classList.remove("is-revealed");
  }, 1650);
});

musicToggle.addEventListener("click", async () => {
  if (isMusicPlaying) {
    stopMusic();
  } else {
    await startMusic();
  }
});

updateTimer();
