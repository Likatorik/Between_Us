// Classic scripts also work when the page is opened directly from Finder.
const portraitPacks = [
  { name: "Expression sheet", file: "../../ChatGPT Image 11 Dec 2026, 19_28_32.png", columns: 4, rows: 2 },
  { name: "Portrait pair", file: "../../ChatGPT Image 11 Dec 2026, 19_28_19.png", columns: 2, rows: 1 },
  { name: "Robot", file: "../../between_us_project_backup/assets/robot.png", columns: 1, rows: 1 }
];
const avatarStates = ["resting", "listening", "speaking"];

function paintPortrait(element, pack, index) {
  const column = index % pack.columns;
  const row = Math.floor(index / pack.columns);
  const x = pack.columns === 1 ? 0 : 100 * column / (pack.columns - 1);
  const y = pack.rows === 1 ? 0 : 100 * row / (pack.rows - 1);
  element.style.backgroundImage = 'url("' + new URL(pack.file, document.baseURI).href + '")';
  element.style.backgroundSize = (pack.columns * 100) + "% " + (pack.rows * 100) + "%";
  element.style.backgroundPosition = x + "% " + y + "%";
  element.style.backgroundRepeat = "no-repeat";
}

class PortraitAvatar {
  constructor(element, onChange) {
    this.element = element;
    this.onChange = onChange;
    this.pack = portraitPacks[0];
    this.state = "resting";
    this.paused = false;
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)");
    this.settings = new Map(portraitPacks.map(pack => [pack, {
      frames: { resting: 0, listening: 0, speaking: 0 }, clips: {}, blink: null
    }]));
    this.layers = [document.createElement("div"), document.createElement("div")];
    this.layers.forEach(layer => layer.className = "layer");
    this.video = document.createElement("video");
    this.video.className = "clip";
    this.video.loop = true;
    this.video.muted = true;
    this.video.playsInline = true;
    this.video.hidden = true;
    this.video.setAttribute("aria-hidden", "true");
    this.active = 0;
    this.version = 0;
    this.element.append(...this.layers, this.video);
    this.reduced.addEventListener("change", () => this.render());
    document.addEventListener("visibilitychange", () => this.render());
    this.render();
  }
  get config() { return this.settings.get(this.pack); }
  get still() { return this.paused || this.reduced.matches || document.hidden; }
  setState(state) {
    if (!avatarStates.includes(state)) throw new RangeError("Unknown avatar state.");
    this.state = state;
    this.render();
  }
  setPack(pack) {
    if (!this.settings.has(pack)) throw new RangeError("Unknown artwork.");
    this.pack = pack;
    this.render();
  }
  checkFrame(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.pack.rows * this.pack.columns) {
      throw new RangeError("Frame outside the current portrait sheet.");
    }
  }
  setFrame(index) {
    this.checkFrame(index);
    this.config.frames[this.state] = index;
    this.render();
  }
  setBlinkFrame(index) {
    if (index !== null) this.checkFrame(index);
    this.config.blink = index;
    this.render();
  }
  setPaused(value) {
    this.paused = Boolean(value);
    this.render();
  }
  // Future local clips use the currently selected frame as a static fallback.
  setClip(state, path) {
    if (!avatarStates.includes(state)) throw new RangeError("Unknown avatar state.");
    if (path) {
      const url = new URL(path, document.baseURI);
      if (url.protocol !== location.protocol || url.host !== location.host) {
        throw new Error("Use a local clip alongside the prototype.");
      }
      this.config.clips[state] = url.href;
    } else {
      delete this.config.clips[state];
    }
    this.render();
  }
  showFrame(index) {
    const next = 1 - this.active;
    paintPortrait(this.layers[next], this.pack, index);
    this.layers[next].classList.add("shown");
    this.layers[this.active].classList.remove("shown");
    this.active = next;
  }
  blink() {
    if (this.still || this.config.blink === null || !this.video.hidden) return;
    clearTimeout(this.blinkEnd);
    this.element.classList.add("blinking");
    this.showFrame(this.config.blink);
    this.blinkEnd = setTimeout(() => {
      this.showFrame(this.config.frames[this.state]);
      this.element.classList.remove("blinking");
    }, 145);
  }
  scheduleBlink() {
    clearTimeout(this.blinkTimer);
    if (!this.still && this.config.blink !== null && this.video.hidden) {
      this.blinkTimer = setTimeout(() => {
        this.blink();
        this.scheduleBlink();
      }, 3800 + Math.random() * 2200);
    }
  }
  render() {
    const version = ++this.version;
    clearTimeout(this.blinkEnd);
    clearTimeout(this.blinkTimer);
    this.element.classList.remove("blinking", "playing-clip");
    this.element.classList.toggle("still", this.still);
    this.element.dataset.state = this.state;
    this.element.setAttribute("aria-label", this.pack.name + ", frame " +
      (this.config.frames[this.state] + 1) + ", " + this.state);
    this.video.pause();
    this.video.hidden = true;
    this.video.onerror = null;
    this.showFrame(this.config.frames[this.state]);
    const clip = this.config.clips[this.state];
    if (clip && !this.still) {
      const fallback = () => {
        if (version !== this.version) return;
        this.video.hidden = true;
        this.element.classList.remove("playing-clip");
        this.scheduleBlink();
        this.onChange?.();
      };
      this.video.onerror = fallback;
      if (this.video.src !== clip) this.video.src = clip;
      this.video.play().then(() => {
        if (version !== this.version) return;
        clearTimeout(this.blinkTimer);
        this.video.hidden = false;
        this.element.classList.add("playing-clip");
        this.onChange?.();
      }).catch(fallback);
    } else if (this.video.hasAttribute("src")) {
      this.video.removeAttribute("src");
      this.video.load();
    }
    this.scheduleBlink();
    this.onChange?.();
  }
}
