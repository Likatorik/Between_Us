const byId = id => document.getElementById(id);
const titleCase = word => word.charAt(0).toUpperCase() + word.slice(1);
const packSelect = byId("pack");
const blinkSelect = byId("blink-frame");
const frameList = byId("frames");
const pauseButton = byId("pause");
const blinkButton = byId("blink");

const avatar = new PortraitAvatar(byId("avatar"));
avatar.onChange = refresh;
portraitPacks.forEach((pack, index) => packSelect.add(new Option(pack.name, String(index))));

function populateFrames() {
  frameList.replaceChildren();
  blinkSelect.replaceChildren(new Option("Off", ""));
  const count = avatar.pack.rows * avatar.pack.columns;
  for (let index = 0; index < count; index++) {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", "Frame " + (index + 1));
    button.title = "Frame " + (index + 1);
    paintPortrait(button, avatar.pack, index);
    button.addEventListener("click", () => avatar.setFrame(index));
    frameList.append(button);
    if (count > 1) blinkSelect.add(new Option("Frame " + (index + 1), String(index)));
  }
  blinkSelect.disabled = count === 1;
  refresh();
}
function refresh() {
  const state = titleCase(avatar.state);
  byId("status").textContent = state + (avatar.still ? " · still" : "");
  byId("frames-title").textContent = state + " portrait";
  byId("states").querySelectorAll("button").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.state === avatar.state));
  });
  Array.from(frameList.children).forEach((button, index) => {
    button.setAttribute("aria-pressed", String(index === avatar.config.frames[avatar.state]));
  });
  blinkSelect.value = avatar.config.blink === null ? "" : String(avatar.config.blink);
  blinkButton.disabled = avatar.still || avatar.config.blink === null || !avatar.video.hidden;
  pauseButton.disabled = avatar.reduced.matches;
  pauseButton.textContent = avatar.reduced.matches ? "Reduced motion on" : avatar.paused ? "Resume motion" : "Pause motion";
  pauseButton.setAttribute("aria-pressed", String(avatar.paused || avatar.reduced.matches));
}
packSelect.addEventListener("change", () => {
  avatar.setPack(portraitPacks[Number(packSelect.value)]);
  populateFrames();
});
byId("states").addEventListener("click", event => {
  const button = event.target.closest("button[data-state]");
  if (button) avatar.setState(button.dataset.state);
});
blinkSelect.addEventListener("change", () => {
  avatar.setBlinkFrame(blinkSelect.value === "" ? null : Number(blinkSelect.value));
});
pauseButton.addEventListener("click", () => avatar.setPaused(!avatar.paused));
blinkButton.addEventListener("click", () => avatar.blink());
populateFrames();
