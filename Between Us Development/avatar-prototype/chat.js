(() => {
  if (location.protocol === "file:") {
    location.replace("http://127.0.0.1:8765/");
    return;
  }
  const form = byId("chat-form");
  const message = byId("message");
  const send = form.querySelector("button");
  const voiceMenu = byId("voice");
  const play = byId("play-reply");
  const stop = byId("stop-reply");
  const note = byId("voice-note");
  const synth = window.speechSynthesis;
  let localVoices = [];
  let utterance = null;
  let pending = false;
  let reply = "";

  function addBubble(author, text, fromUser = false) {
    const bubble = document.createElement("div");
    bubble.className = fromUser ? "bubble from-user" : "bubble";
    const label = document.createElement("strong");
    label.textContent = author;
    const content = document.createElement("p");
    content.dir = "auto";
    content.textContent = text;
    bubble.append(label, content);
    byId("empty-chat").hidden = true;
    byId("messages").append(bubble);
    const log = bubble.closest(".transcript");
    log.scrollTop += bubble.getBoundingClientRect().top - log.getBoundingClientRect().top - 14;
    return bubble;
  }

  function updateButtons() {
    play.disabled = pending || !reply || !localVoices.length || !!utterance;
    stop.disabled = !utterance;
  }

  function loadVoices() {
    const previous = voiceMenu.value;
    localVoices = window.SpeechSynthesisUtterance && synth
      ? synth.getVoices().filter(voice => voice.localService) : [];
    voiceMenu.replaceChildren(...localVoices.map(voice =>
      new Option(voice.name + " (" + voice.lang + ")", voice.voiceURI)));
    voiceMenu.disabled = !localVoices.length;
    if (voiceMenu.disabled) {
      voiceMenu.add(new Option("No local voice available", ""));
      note.textContent = "Safari needs an installed local voice for playback.";
    } else {
      const preferred = localVoices.find(voice => voice.voiceURI === previous)
        || localVoices.find(voice => voice.lang === "en-GB")
        || localVoices.find(voice => voice.lang.startsWith("en")) || localVoices[0];
      voiceMenu.value = preferred.voiceURI;
      if (!utterance) note.textContent = "Replies stay silent until you choose Play reply.";
    }
    updateButtons();
  }

  function stopPlayback() {
    if (utterance) {
      utterance = null;
      synth.cancel();
      avatar.setState("resting");
      note.textContent = "Playback stopped.";
    }
    updateButtons();
  }

  play.addEventListener("click", () => {
    const voice = localVoices.find(item => item.voiceURI === voiceMenu.value);
    if (!voice || !reply || pending || utterance) return;
    const speech = new SpeechSynthesisUtterance(reply);
    speech.voice = voice;
    speech.lang = voice.lang;
    utterance = speech;
    updateButtons();
    note.textContent = "Starting voice…";
    speech.onstart = () => {
      if (utterance !== speech) return;
      avatar.setState("speaking");
      note.textContent = "Playing reply.";
    };
    function finish(status) {
      if (utterance !== speech) return;
      utterance = null;
      avatar.setState("resting");
      note.textContent = status;
      updateButtons();
    }
    speech.onend = () => finish("Playback finished.");
    speech.onerror = () => finish("Safari could not play this voice. Try another local voice.");
    try {
      synth.speak(speech);
    } catch {
      finish("Safari could not start playback. Try another local voice.");
    }
  });
  stop.addEventListener("click", stopPlayback);
  window.addEventListener("pagehide", stopPlayback);
  synth?.addEventListener("voiceschanged", loadVoices);
  loadVoices();

  const preview = new URLSearchParams(location.search).get("layout");
  if (preview === "a" || preview === "b") {
    const picker = byId("layout-picker");
    function showLayout(value) {
      document.body.dataset.layout = value;
      byId("preview-title").textContent = value === "a" ? "Your companion" : "Our conversation";
    }
    picker.querySelector('input[value="' + preview + '"]').checked = true;
    picker.hidden = false;
    showLayout(preview);
    picker.addEventListener("change", event => {
      const value = event.target.value;
      showLayout(value);
      history.replaceState(null, "", "?layout=" + value);
    });
    // The saved bookshelf exchange makes both layouts comparable before typing.
    addBubble("You", "I sorted my bookshelf by colour this afternoon.", true);
    reply = "That sounds like a satisfying way to spend an afternoon. There's something quietly meditative about organizing things by hue. Did you find the process easier than you expected, or did some of the books surprise you with their actual color?";
    addBubble("Between Us", reply);
    document.querySelector(".transcript").scrollTop = 0;
    byId("chat-status").textContent = "Showing a saved fictional exchange.";
    updateButtons();
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const text = message.value.trim();
    if (!text || pending) return;
    stopPlayback();
    pending = true;
    send.disabled = true;
    message.readOnly = true;
    const userBubble = addBubble("You", text, true);
    byId("chat-status").textContent = "Waiting for Qwen…";
    avatar.setState("listening");
    updateButtons();
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({message: text})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Qwen could not finish. Try Send again.");
      reply = data.reply;
      addBubble("Between Us", reply);
      message.value = "";
      byId("chat-status").textContent = "Reply ready.";
      loadVoices();
    } catch (error) {
      userBubble.remove();
      byId("empty-chat").hidden = byId("messages").childElementCount > 0;
      byId("chat-status").textContent = error instanceof TypeError || error instanceof SyntaxError
        ? "The local demo is unavailable. Open the launcher and try Send again." : error.message;
    } finally {
      pending = false;
      send.disabled = false;
      message.readOnly = false;
      avatar.setState("resting");
      updateButtons();
    }
  });
})();
