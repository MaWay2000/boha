const endpoint = "https://onit.lt/wzstats/replay-votes.php";
const rows = new Set();
const pending = new Set();
const cache = new Map();
const thumb = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10H3v11h4zm0 0c3-2 5-5 5-8 3 0 4 2 3 6l-.3 1H20q2 0 1.6 2l-1.8 8q-.4 2-2.6 2H10l-3-1"/></svg>';

function paint(id, error = false) {
  const state = cache.get(id);
  for (const row of rows) {
    if (row.dataset.replay !== id) continue;
    for (const button of row.querySelectorAll("button")) {
      const yes = button.value === "1";
      const chosen = state?.mine === Number(button.value);
      const count = state?.[yes ? "yes" : "no"];
      const label = yes ? "Yes" : "No";
      const hint = error ? "Could not sync votes. Click to refresh." :
        chosen ? "Click again to cancel your " + label + " vote" : "Liked this replay? " + label;
      button.title = hint;
      button.setAttribute("aria-label", label + " (" + (count ?? "unavailable") + "). " + hint);
      button.setAttribute("aria-pressed", String(chosen));
      button.disabled = pending.has(id);
      button.lastElementChild.textContent = error ? "!" : count == null ? "–" :
        count < 1000 ? String(count) : Intl.NumberFormat("en", {notation:"compact",maximumFractionDigits:0}).format(count);
    }
  }
}

async function sync(ids, vote) {
  for (const id of ids) pending.add(id);
  if (vote !== undefined) paint(ids[0]);
  let error = false;
  try {
    const response = await fetch(endpoint, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({ids, vote}), credentials:"omit", cache:"no-store",
      signal:AbortSignal.timeout(10000)
    });
    if (!response.ok) throw Error();
    const result = await response.json();
    for (const id of ids) {
      const state = result[id];
      if (!Number.isSafeInteger(state?.yes) || !Number.isSafeInteger(state.no) ||
          ![-1,0,1].includes(state.mine)) throw Error();
      cache.set(id, state);
    }
  } catch {
    error = true;
    for (const id of ids) cache.delete(id);
  } finally {
    for (const id of ids) {
      pending.delete(id);
      paint(id,error);
    }
  }
}

let scheduled = false;
function refresh(force = false) {
  const ids = [...new Set([...rows].map(row => row.dataset.replay))]
    .filter(id => !pending.has(id) && (force || !cache.has(id)));
  for (let i=0; i<ids.length; i+=100) void sync(ids.slice(i,i+100));
}

class ReplayVote extends HTMLElement {
  connectedCallback() {
    const id = this.dataset.replay;
    if (!this.querySelector("button")) {
      for (const value of [1,-1]) {
        const button = document.createElement("button");
        button.type = "button";
        button.value = String(value);
        button.innerHTML = thumb + "<span></span>";
        button.addEventListener("click", event => {
          event.stopPropagation();
          if (pending.has(id)) return;
          const state = cache.get(id);
          if (!state) return void sync([id]);
          void sync([id], state.mine === value ? 0 : value);
        });
        if (value === 1) this.prepend(button);
        else this.append(button);
      }
    }
    rows.add(this);
    paint(id);
    if (!scheduled) {
      scheduled = true;
      queueMicrotask(() => { scheduled = false; refresh(); });
    }
  }
  disconnectedCallback() { rows.delete(this); }
}
customElements.define("replay-vote", ReplayVote);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(true); });
setInterval(() => { if (!document.hidden) refresh(true); }, 60000);

