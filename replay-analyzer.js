(function () {
  const replayVisualApiBaseUrl = new URL("https://desktop-0467j9q.tail41fd3a.ts.net/wzstats/api/v1/");
  const arcBattlefieldRelayUrl = "https://onit.lt/wzstats/arc-battlefield.php";
  const wzstatsPublishedUrl = new URL("stats/published/matches.json", document.baseURI);
  const replayFile = document.getElementById("replayFile");
  const replayFileName = document.getElementById("replayFileName");
  const replayUrl = document.getElementById("replayUrl");
  const replayUrlGo = document.getElementById("replayUrlGo");
  const status = document.getElementById("replayStatus");
  const demoButton = document.getElementById("replayDemo");
  const demoButtons = document.createElement("span");
  demoButtons.style.display = "inline-flex";
  demoButtons.style.gap = "8px";
  demoButtons.style.alignItems = "center";
  demoButton.before(demoButtons);
  demoButtons.append(demoButton);
  const demoButton2 = demoButton.cloneNode(true);
  demoButton2.id = "replayDemo2";
  demoButton2.textContent = "Test demo 2";
  demoButtons.append(demoButton2);
  const results = document.getElementById("replayResults");
  const summary = document.getElementById("replaySummary");
  const matchSummary = document.getElementById("replayMatchSummary");
  const playersTables = document.getElementById("replayPlayerTables");
  const playersBody = document.getElementById("replayPlayers");
  const playersBodyB = document.getElementById("replayPlayersB");
  const playersHead = document.getElementById("replayPlayersHeadA");
  const messagesBody = document.getElementById("replayMessages");
  const eventsBody = document.getElementById("replayEvents");
  const eventsNote = document.getElementById("replayEventsNote");
  const eventCategory = document.getElementById("replayEventCategory");
  const eventPlayer = document.getElementById("replayEventPlayer");
  const eventSearch = document.getElementById("replayEventSearch");
  const battlefieldPanel = document.getElementById("replayBattlefieldPanel");
  const battlefieldUnsupported = battlefieldPanel.querySelector(".replay-battlefield-unsupported span");
  const battlefieldMeta = document.getElementById("replayBattlefieldMeta");
  const battlefieldPlay = document.getElementById("replayBattlefieldPlay");
  const battlefieldSpeed = document.getElementById("replayBattlefieldSpeed");
  const battlefieldSpeedValue = document.getElementById("replayBattlefieldSpeedValue");
  const battlefieldDroids = document.getElementById("replayBattlefieldDroids");
  const battlefieldStructures = document.getElementById("replayBattlefieldStructures");
  const battlefieldBattleMarkers = document.getElementById("replayBattlefieldBattleMarkers");
  const battlefieldBackground = document.getElementById("replayBattlefieldBackground");
  const battlefieldBackgroundOption = battlefieldBackground.closest(".replay-battlefield-option");
  const battlefieldTiles = document.getElementById("replayBattlefieldTiles");
  const battlefieldTileQuality = document.getElementById("replayBattlefieldTileQuality");
  const battlefieldViewMode = document.getElementById("replayBattlefieldViewMode");
  const battlefieldRotateLeft = document.getElementById("replayBattlefieldRotateLeft");
  const battlefieldRotateRight = document.getElementById("replayBattlefieldRotateRight");
  const battlefieldZoomOut = document.getElementById("replayBattlefieldZoomOut");
  const battlefieldZoomIn = document.getElementById("replayBattlefieldZoomIn");
  const battlefieldZoomSlider = document.getElementById("replayBattlefieldZoomSlider");
  const battlefieldResetView = document.getElementById("replayBattlefieldResetView");
  const battlefieldFullscreen = document.getElementById("replayBattlefieldFullscreen");
  const battlefieldZoom = document.getElementById("replayBattlefieldZoom");
  const battlefieldCanvas = document.getElementById("replayBattlefieldCanvas");
  const battlefield3dCanvas = document.getElementById("replayBattlefield3dCanvas");
  const battlefieldStage = battlefieldCanvas.closest(".replay-battlefield-stage");
  const battlefieldMapControls = battlefieldPanel.querySelector(".replay-battlefield-map-controls");
  const battlefieldFooter = battlefieldPanel.querySelector(".replay-battlefield-footer");
  const battlefieldLoading = document.getElementById("replayBattlefieldLoading");
  const battlefieldMinimap = document.getElementById("replayBattlefieldMinimap");
  const battlefieldMinimapToggle = document.getElementById("replayBattlefieldMinimapToggle");
  const battlefieldLegend = document.getElementById("replayBattlefieldLegend");
  const battlefieldMomentum = document.getElementById("replayBattlefieldMomentum");
  const battlefieldMomentumChart = document.getElementById("replayBattlefieldMomentumChart");
  const battlefieldMomentumValue = document.getElementById("replayBattlefieldMomentumValue");
  const battlefieldMomentumTitle = document.getElementById("replayBattlefieldMomentumTitle");
  const battlefieldMomentumMetrics = document.getElementById("replayBattlefieldMomentumMetrics");
  const battlefieldRange = document.getElementById("replayBattlefieldRange");
  const battlefieldTime = document.getElementById("replayBattlefieldTime");
  const battlefieldDuration = document.getElementById("replayBattlefieldDuration");
  const battlefieldStatus = document.getElementById("replayBattlefieldStatus");
  const researchPanel = document.getElementById("replayResearchPanel");
  const researchMeta = document.getElementById("replayResearchMeta");
  const researchPlayer = document.getElementById("replayResearchPlayer");
  const researchSearch = document.getElementById("replayResearchSearch");
  const researchNote = document.getElementById("replayResearchNote");
  const researchEvents = document.getElementById("replayResearchEvents");
  const rawJson = document.getElementById("replayRawJson");
  const playerStoryPopup = document.createElement("div");
  playerStoryPopup.className = "replay-player-story-popup";
  playerStoryPopup.hidden = true;
  document.body.append(playerStoryPopup);
  const battlefieldPlayerTooltip = document.createElement("div");
  battlefieldPlayerTooltip.className = "replay-battlefield-player-tooltip";
  battlefieldPlayerTooltip.id = "replayBattlefieldPlayerTooltip";
  battlefieldPlayerTooltip.setAttribute("role", "tooltip");
  battlefieldPlayerTooltip.hidden = true;
  document.body.append(battlefieldPlayerTooltip);
  const fixedTooltipPopup = document.createElement("div");
  let fixedTooltipTarget = null;
  fixedTooltipPopup.className = "replay-fixed-tooltip-popup";
  fixedTooltipPopup.setAttribute("role", "tooltip");
  fixedTooltipPopup.hidden = true;
  document.body.append(fixedTooltipPopup);

  function setFixedTooltip(element, text) {
    if (!element) return;
    element.classList.add("replay-fixed-tooltip");
    element.dataset.tooltip = text;
    element.removeAttribute("title");
  }

  function positionFixedTooltip(target) {
    const targetRect = target.getBoundingClientRect();
    const popupRect = fixedTooltipPopup.getBoundingClientRect();
    const viewportPadding = 8;
    const { clientWidth, clientHeight } = document.documentElement;
    const centeredLeft = targetRect.left + (targetRect.width / 2) - (popupRect.width / 2);
    const left = Math.max(viewportPadding, Math.min(centeredLeft, clientWidth - popupRect.width - viewportPadding));
    const fitsAbove = targetRect.top >= popupRect.height + 10 + viewportPadding;
    const preferredTop = fitsAbove
      ? targetRect.top - popupRect.height - 10
      : targetRect.bottom + 10;
    const top = Math.max(viewportPadding, Math.min(preferredTop, clientHeight - popupRect.height - viewportPadding));
    const arrowLeft = Math.max(9, Math.min(targetRect.left + (targetRect.width / 2) - left, popupRect.width - 9));
    fixedTooltipPopup.classList.toggle("is-below", !fitsAbove);
    fixedTooltipPopup.style.left = `${left}px`;
    fixedTooltipPopup.style.top = `${top}px`;
    fixedTooltipPopup.style.setProperty("--tooltip-arrow-left", `${arrowLeft}px`);
  }

  function showFixedTooltip(target) {
    const text = target?.dataset.tooltip;
    if (!text) return;
    fixedTooltipTarget = target;
    fixedTooltipPopup.textContent = text;
    fixedTooltipPopup.hidden = false;
    positionFixedTooltip(target);
  }

  function hideFixedTooltip(target = null) {
    if (target && target !== fixedTooltipTarget) return;
    fixedTooltipTarget = null;
    fixedTooltipPopup.hidden = true;
  }

  document.addEventListener("pointerover", (event) => {
    const target = event.target.closest?.(".replay-fixed-tooltip[data-tooltip]");
    if (target && target !== fixedTooltipTarget) showFixedTooltip(target);
  });
  document.addEventListener("pointerout", (event) => {
    if (fixedTooltipTarget && !fixedTooltipTarget.contains(event.relatedTarget)) hideFixedTooltip(fixedTooltipTarget);
  });
  document.addEventListener("focusin", (event) => {
    const target = event.target.closest?.(".replay-fixed-tooltip[data-tooltip]");
    if (target) showFixedTooltip(target);
  });
  document.addEventListener("focusout", (event) => {
    if (fixedTooltipTarget && !fixedTooltipTarget.contains(event.relatedTarget)) hideFixedTooltip();
  });
  window.addEventListener("scroll", () => hideFixedTooltip(), true);
  window.addEventListener("resize", () => hideFixedTooltip());

  const textDecoder = new TextDecoder("utf-8", { fatal: true });
  const displayedEventLimit = 500;
  const displayedResearchLimit = 500;
  const messageTypeNames = Object.freeze({
    112: "GAME_DROIDINFO",
    113: "GAME_STRUCTUREINFO",
    114: "GAME_RESEARCHSTATUS",
    115: "GAME_TEMPLATE",
    116: "GAME_TEMPLATEDEST",
    117: "GAME_ALLIANCE",
    118: "GAME_GIFT",
    119: "GAME_LASSAT",
    120: "GAME_GAME_TIME",
    121: "GAME_PLAYER_LEFT",
    122: "GAME_DROIDDISEMBARK",
    123: "GAME_SYNC_REQUEST",
    124: "GAME_DEBUG_MODE",
    125: "GAME_DEBUG_ADD_DROID",
    126: "GAME_DEBUG_ADD_STRUCTURE",
    127: "GAME_DEBUG_ADD_FEATURE",
    128: "GAME_DEBUG_REMOVE_DROID",
    129: "GAME_DEBUG_REMOVE_STRUCTURE",
    130: "GAME_DEBUG_REMOVE_FEATURE",
    131: "GAME_DEBUG_FINISH_RESEARCH",
    132: "GAME_SYNC_OPT_CHANGE",
    255: "REPLAY_ENDED"
  });
  const droidOrderNames = Object.freeze({
    0: "None",
    1: "Stop",
    2: "Move",
    3: "Attack",
    4: "Build",
    5: "Help build",
    6: "Line build",
    7: "Demolish",
    8: "Repair structure",
    9: "Observe",
    10: "Fire support",
    13: "Return to base",
    14: "Return to repair",
    16: "Embark",
    17: "Disembark",
    18: "Attack target",
    19: "Commander support",
    20: "Build module",
    21: "Recycle",
    22: "Transport out",
    23: "Transport in",
    24: "Transport return",
    25: "Guard",
    26: "Repair droid",
    27: "Restore",
    28: "Scout",
    31: "Patrol",
    32: "Rearm",
    33: "Recover artifact",
    35: "Return to specified repair",
    40: "Circle",
    41: "Hold"
  });
  const structureActionNames = Object.freeze([
    "Manufacture",
    "Cancel production",
    "Hold production",
    "Release production",
    "Hold research",
    "Release research"
  ]);
  const giftTypeNames = Object.freeze({
    1: "Radar gift",
    2: "Droid gift",
    3: "Research gift",
    4: "Power gift",
    5: "Structure gift",
    6: "Autogame gift"
  });
  const varUintFactors = Object.freeze([78, 95, 32, 70, 0]);
  const varUintMultipliers = Object.freeze([1, 78, 7410, 237120, 16598400]);
  const playerColours = Object.freeze([
    { name: "Green", value: "#107010" },
    { name: "Orange", value: "#ffb035" },
    { name: "Grey", value: "#909090" },
    { name: "Black", value: "#202020" },
    { name: "Red", value: "#9b0f0f" },
    { name: "Blue", value: "#2731b9" },
    { name: "Pink", value: "#d010b0" },
    { name: "Cyan", value: "#20d0d0" },
    { name: "Yellow", value: "#f0e810" },
    { name: "Purple", value: "#700074" },
    { name: "White", value: "#e0e0e0" },
    { name: "Bright blue", value: "#2020ff" },
    { name: "Neon green", value: "#00a000" },
    { name: "Infrared", value: "#400000" },
    { name: "Ultraviolet", value: "#100040" },
    { name: "Brown", value: "#406000" }
  ]);
  let latestExtraction = null;
  let analysisRunning = false;
  let latestReplayId = "";
  let latestReplaySha256 = "";
  let battlefieldFrames = [];
  let battlefieldExtraction = null;
  let battlefieldCurrentTime = 0;
  let battlefieldPlaying = false;
  let battlefieldAnimationFrame = 0;
  let battlefieldLastTick = 0;
  let battlefieldLastDraw = 0;
  let battlefieldTerrain = null;
  const battlefieldTileImageCache = new Map();
  let battlefieldDroidDefinitions = new Map();
  let battlefieldStructureDefinitions = new Map();
  let battlefieldDestroyedAt = new Map();
  let battlefieldModelLibraryPromise = null;
  const battlefieldSpriteCache = new Map();
  let battlefieldSpriteBufferFrameIndex = 0;
  let battlefieldSpriteBufferTarget = 0;
  let battlefieldSpriteBufferScheduled = false;
  let battlefieldSpriteBufferGeneration = 0;
  const battlefieldTintedSpriteCache = new WeakMap();
  const battlefieldHiddenPlayers = new Set();
  const battlefieldPlayerStatElements = new Map();
  const battlefieldTeamStatElements = new Map();
  const battlefieldTeamColours = ["#ffffff", "#000000"];
  let battlefieldRenderedSnapshotTime = null;
  let battlefieldMomentumSeries = [];
  let battlefieldMomentumDuration = 0;
  let battlefieldMomentumMetric = "momentum";
  let battlefieldMomentumScaleMinimum = 0;
  let battlefieldMomentumScaleMaximum = 1;
  const battlefieldView = { scale: 1.5625, offsetX: 0, offsetY: 0, rotation: -Math.PI / 4 };
  let battlefieldPan = null;
  let battlefieldOwnersUsePositions = false;
  let battlefield3d = null;
  let battlefield3dInitPromise = null;
  let battlefield3dGeneration = 0;
  let battlefield3dLoading = false;
  let battlefield3dResumeAfterLoading = false;
  let battlefield3dLoadingStartedAt = 0;
  let battlefield3dLoadingHideTimer = 0;
  let battlefieldSelectedPlayer = null;
  let battlefieldEventMarkers = [];
  const battlefieldSettingsKey = "replayBattlefieldSettingsV1";

  function loadBattlefieldSettings() {
    try {
      return JSON.parse(localStorage.getItem(battlefieldSettingsKey) || "{}") || {};
    } catch (_) {
      return {};
    }
  }

  function saveBattlefieldSettings() {
    try {
      localStorage.setItem(battlefieldSettingsKey, JSON.stringify({
        view: battlefieldViewMode?.value || "3d",
        speed: Number(battlefieldSpeed?.value) || 0,
        quality: battlefieldTileQuality?.value || "medium",
        droids: Boolean(battlefieldDroids?.checked),
        structures: Boolean(battlefieldStructures?.checked),
        battleMarkers: Boolean(battlefieldBattleMarkers?.checked),
        background: Boolean(battlefieldBackground?.checked),
        tiles: Boolean(battlefieldTiles?.checked),
        minimapCollapsed: Boolean(battlefieldStage?.classList.contains("is-minimap-collapsed"))
      }));
    } catch (_) {
      // Storage may be unavailable in privacy modes; replay controls still work normally.
    }
  }

  function syncBattlefieldBackgroundOption() {
    battlefieldBackgroundOption.hidden = battlefieldTiles.checked;
  }

  const battlefieldSettings = loadBattlefieldSettings();
  battlefieldViewMode.value = ["2d", "3d"].includes(battlefieldSettings.view)
    ? battlefieldSettings.view
    : "3d";
  battlefieldSpeed.value = String(Math.max(0, Math.min(3, Number(battlefieldSettings.speed ?? 2))));
  battlefieldSpeedValue.value = `${battlefieldPlaybackSpeed()}×`;
  battlefieldTileQuality.value = ["low", "medium", "high", "ultra"].includes(battlefieldSettings.quality)
    ? battlefieldSettings.quality
    : "medium";
  battlefieldDroids.checked = battlefieldSettings.droids !== false;
  battlefieldStructures.checked = battlefieldSettings.structures !== false;
  battlefieldBattleMarkers.checked = battlefieldSettings.battleMarkers !== false;
  battlefieldBackground.checked = battlefieldSettings.background !== false;
  battlefieldTiles.checked = battlefieldSettings.tiles !== false;
  syncBattlefieldBackgroundOption();
  battlefieldStage.classList.toggle("is-minimap-collapsed", battlefieldSettings.minimapCollapsed === true);

  class ReplayMessageReader {
    constructor(bytes) {
      this.bytes = bytes;
      this.offset = 0;
    }

    ensure(length) {
      if (length < 0 || this.offset + length > this.bytes.length) {
        throw new Error("Message payload is truncated.");
      }
    }

    uint8() {
      this.ensure(1);
      return this.bytes[this.offset++];
    }

    int8() {
      const value = this.uint8();
      return value > 127 ? value - 256 : value;
    }

    uint16() {
      this.ensure(2);
      const value = this.bytes[this.offset] * 256 + this.bytes[this.offset + 1];
      this.offset += 2;
      return value;
    }

    uint32() {
      let value = 0;

      for (let index = 0; index < varUintFactors.length; index += 1) {
        const byte = this.uint8();
        const factor = varUintFactors[index];
        const multiplier = varUintMultipliers[index];
        const isLastByte = byte < 256 - factor;
        value += (isLastByte ? byte : 256 - factor + 255 - byte) * multiplier;

        if (isLastByte) {
          return value;
        }
      }

      throw new Error("Invalid compressed integer.");
    }

    int32() {
      const value = this.uint32();
      return value % 2 === 0 ? value / 2 : -((value + 1) / 2);
    }

    boolean() {
      return this.uint8() !== 0;
    }

    string() {
      const length = this.uint32();
      this.ensure(length);
      const value = textDecoder.decode(this.bytes.subarray(this.offset, this.offset + length));
      this.offset += length;
      return value;
    }

    done() {
      return this.offset === this.bytes.length;
    }
  }

  function assertRange(offset, length, totalLength, label) {
    if (offset < 0 || length < 0 || offset + length > totalLength) {
      throw new Error(`The replay is truncated while reading ${label}.`);
    }
  }

  function readJson(bytes, offset, length, label) {
    assertRange(offset, length, bytes.length, label);

    try {
      return JSON.parse(textDecoder.decode(bytes.subarray(offset, offset + length)));
    } catch (error) {
      throw new Error(`The replay contains invalid ${label} JSON.`);
    }
  }

  function extractReplayId(value) {
    const input = String(value || "");
    const match = input.match(/(?:^|\/)(\d{8}_\d{6}_\d+)(?:\.wzrp)?(?:[?#].*)?$/i)
      || input.match(/(\d{10,})(?:\.wzrp)?(?:[?#].*)?$/i);
    return match ? match[1] : "";
  }

  function extractReplaySha256(value) {
    const match = String(value || "").match(/\/replays\/([a-f0-9]{64})(?:[/?#]|$)/i);
    return match ? match[1].toLowerCase() : "";
  }

  async function calculateReplaySha256(arrayBuffer) {
    if (!globalThis.crypto?.subtle) {
      return "";
    }
    const digest = await globalThis.crypto.subtle.digest("SHA-256", arrayBuffer);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  async function decodeGzipBase64Json(value) {
    if (typeof DecompressionStream !== "function") {
      throw new Error("This browser cannot expand compressed replay telemetry.");
    }
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    return JSON.parse(await new Response(stream).text());
  }

  async function expandCompressedEngineAnalysis(engineAnalysis) {
    const extended = engineAnalysis?.extended;
    if (!extended) {
      return;
    }
    try {
      if (extended.telemetryEncoding === "gzip+base64"
          && typeof extended.telemetryGzipBase64 === "string") {
        extended.telemetry = await decodeGzipBase64Json(extended.telemetryGzipBase64);
        delete extended.telemetryGzipBase64;
      }
      if (extended.snapshotsEncoding === "gzip+base64"
          && typeof extended.snapshotsGzipBase64 === "string") {
        extended.snapshots = await decodeGzipBase64Json(extended.snapshotsGzipBase64);
        delete extended.snapshotsGzipBase64;
      }
      const tacticalReplay = extended.tacticalReplay;
      if (tacticalReplay?.positionFramesEncoding === "gzip+base64"
          && typeof tacticalReplay.positionFramesGzipBase64 === "string") {
        tacticalReplay.positionFrames = await decodeGzipBase64Json(tacticalReplay.positionFramesGzipBase64);
        delete tacticalReplay.positionFramesGzipBase64;
      }
    } catch (error) {
      console.warn("Unable to expand compressed replay telemetry.", error);
    }
  }

  function normalizeTacticalReplayPlayerOwners(engineAnalysis, players) {
    const tacticalReplay = engineAnalysis?.extended?.tacticalReplay;
    const positionFrames = tacticalReplay?.positionFrames;
    if (tacticalReplay?.ownersAreLobbyPositions
        || !Array.isArray(positionFrames) || !Array.isArray(players)) {
      return;
    }

    const positionByReplayIndex = new Map();
    players.forEach((player) => {
      let rawPlayer = {};
      try {
        rawPlayer = typeof player.raw_json === "string"
          ? JSON.parse(player.raw_json)
          : (player.raw_json || {});
      } catch (error) {
        rawPlayer = {};
      }

      const replayIndex = Number(player.index ?? rawPlayer.index);
      const lobbyPosition = Number(player.position ?? player.position_number ?? rawPlayer.position);
      if (Number.isInteger(replayIndex) && Number.isInteger(lobbyPosition)) {
        positionByReplayIndex.set(replayIndex, lobbyPosition);
      }
    });

    if (!positionByReplayIndex.size) {
      return;
    }

    if (![...positionByReplayIndex].some(([replayIndex, lobbyPosition]) => replayIndex !== lobbyPosition)) {
      tacticalReplay.ownersAreLobbyPositions = true;
      return;
    }

    // Position frames use analyzer player indexes; the UI identifies players by lobby position.
    positionFrames.forEach((frame) => {
      [frame?.droids, frame?.structures].forEach((objects) => {
        if (!Array.isArray(objects)) {
          return;
        }
        objects.forEach((object) => {
          if (!Array.isArray(object)) {
            return;
          }
          const lobbyPosition = positionByReplayIndex.get(Number(object[1]));
          if (lobbyPosition !== undefined) {
            object[1] = lobbyPosition;
          }
        });
      });
    });
    tacticalReplay.ownersAreLobbyPositions = true;
  }

  async function fetchBattlefieldTelemetry(url) {
    const retryDelays = [1000, 3000, 7000];
    for (let attempt = 0; ; attempt += 1) {
      const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(18000) });
      if (response.status !== 503 || attempt === retryDelays.length) return response;
      await response.body?.cancel();
      setStatus(`Battlefield telemetry is temporarily unavailable. Retrying… (${attempt + 1}/${retryDelays.length})`);
      await new Promise(resolve => setTimeout(resolve, retryDelays[attempt]));
    }
  }

  async function loadArcBattlefield(replaySha256) {
    const url = new URL(arcBattlefieldRelayUrl);
    url.searchParams.set("sha", replaySha256);
    const response = await fetchBattlefieldTelemetry(url);
    if (!response.ok) throw new Error(`Battlefield telemetry is unavailable (HTTP ${response.status}).`);
    const { replaySha256: reportedSha, engineAnalysis } = await response.json();
    if (reportedSha !== replaySha256) throw new Error("Replay battlefield identity mismatch.");
    await expandCompressedEngineAnalysis(engineAnalysis);
    const tacticalReplay = engineAnalysis?.extended?.tacticalReplay;
    if (tacticalReplay?.exactObjectPositions !== true || !tacticalReplay.positionFrames?.length) {
      throw new Error("No recorded battlefield positions are available.");
    }
    return engineAnalysis;
  }

  async function loadBohanMatchMetrics(match, includeBattlefield) {
    if (match.source !== "bohan" || !Number.isSafeInteger(match.id) || !/^[a-f0-9]{64}$/.test(match.replay_sha256)) return null;
    const url = new URL(arcBattlefieldRelayUrl);
    url.searchParams.set("research", match.id);
    url.searchParams.set("sha", match.replay_sha256);
    if (includeBattlefield) url.searchParams.set("battlefield", "1");
    const response = includeBattlefield
      ? await fetchBattlefieldTelemetry(url)
      : await fetch(url, { signal: AbortSignal.timeout(18000) });
    if (!response.ok) return null;
    const { replaySha256, researchActivity, powerTrades, engineAnalysis, winnerUnknown } = await response.json();
    if (replaySha256 !== match.replay_sha256) return null;
    const tacticalReplay = engineAnalysis?.extended?.tacticalReplay;
    if (includeBattlefield && tacticalReplay?.exactObjectPositions === true) {
      await expandCompressedEngineAnalysis(engineAnalysis);
    }
    const hasBattlefield = includeBattlefield && tacticalReplay?.exactObjectPositions === true
      && Array.isArray(tacticalReplay.positionFrames) && tacticalReplay.positionFrames.some(frame => !frame.eventsOnly);
    const validSlot = player => Number.isSafeInteger(player?.position) && player.position >= 0;
    const power = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
    return {
      winnerUnknown: winnerUnknown === true,
      researchActivity: Array.isArray(researchActivity) ? researchActivity.filter(player => validSlot(player)
        && Number.isFinite(player.percent) && player.percent >= 0 && player.percent <= 100) : [],
      powerTrades: Array.isArray(powerTrades) ? powerTrades.filter(validSlot).map(player => ({
        position: player.position, powerWon: power(player.powerWon), powerLost: power(player.powerLost)
      })) : [],
      engineAnalysis: hasBattlefield ? engineAnalysis : null
    };
  }

  async function loadLiveBohanMatch(replaySha256, replayId) {
    const identity = /^[a-f0-9]{64}$/.test(replaySha256 || "") ? replaySha256
      : /^\d{10,17}$/.test(String(replayId || "")) ? String(replayId) : null;
    if (!identity) return null;
    const url = new URL(arcBattlefieldRelayUrl);
    url.searchParams.set("match", identity);
    const response = await fetch(url, {cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(10000)});
    if (!response.ok) return null;
    const payload = await response.json();
    const match = payload.match;
    if (match?.source !== "bohan" || !Number.isSafeInteger(match.id) || match.id < 1 || !Array.isArray(match.players)
        || !/^[a-f0-9]{64}$/.test(payload.replaySha256 || "") || match.replay_sha256 !== payload.replaySha256
        || (replaySha256 ? payload.replaySha256 !== replaySha256 : String(match.source_match_id) !== String(replayId))) return null;
    return match;
  }

  async function loadWzstatsResult(replaySha256, replayId, includeBattlefield = true) {
    if (!replaySha256 && !replayId) {
      return null;
    }

    let match = null;
    let arcGame = null;
    let hasPublicArcBattlefield = false;
    const publishedArcIndex = new URL("stats/published/wavehoster.json", document.baseURI);
    const liveArcIndex = new URL(arcBattlefieldRelayUrl);
    liveArcIndex.searchParams.set("feed", "1");
    for (const indexUrl of [liveArcIndex, publishedArcIndex]) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const response = await fetch(indexUrl, {cache: "no-store", signal: controller.signal});
        if (response.ok) {
          const payload = await response.json();
          const game = payload.format === 1 && payload.source === "WaveHoster" && (payload.games || []).find(item => (
            replaySha256 ? item.replaySha256 === replaySha256 : replayId && item.id === String(replayId)
          ));
          if (game && Number.isSafeInteger(game.matchId) && game.matchId > 0 && /^[a-f0-9]{64}$/.test(game.replaySha256 || "")) {
            arcGame = game;
            const directUrl = /^\d{8}_\d{6}_\d+$/.test(game.id)
              ? `https://api.wavehoster.net/v1/replays/${game.id}`
              : `https://desktop-0467j9q.tail41fd3a.ts.net/wzstats/api/v1/replays/${game.replaySha256}`;
            hasPublicArcBattlefield = game.modsVerified === true && ["confirmed", "stats-only"].includes(game.status)
              && typeof game.id === "string" && game.id.trim().length > 0;
            match = {id: game.matchId, replay_sha256: game.replaySha256,
              started_at: game.startedAt, replay_url: directUrl, players: []};
          }
        }
      } catch (_) {
        // Saved results remain available when live hosting cannot be reached.
      } finally {
        clearTimeout(timeout);
      }
      if (match) break;
    }

    let engineAnalysis = null;
    if (includeBattlefield && arcGame?.modsVerified === true && arcGame.status === "unknown") {
      const observed = await loadArcBattlefield(match.replay_sha256).catch(() => null);
      if (observed?.extended?.tacticalReplay?.visualsOnly === true) {
        engineAnalysis = observed;
        hasPublicArcBattlefield = true;
      }
    }
    if (!match && /^\d{8}_\d{6}_\d+$/.test(replayId) && /^[a-f0-9]{64}$/.test(replaySha256)) {
      engineAnalysis = await loadArcBattlefield(replaySha256).catch(() => null);
      if (engineAnalysis) {
        hasPublicArcBattlefield = true;
        match = { replay_url: `https://api.wavehoster.net/v1/replays/${replayId}`, players: [] };
      }
    }

    if (!match) match = await loadLiveBohanMatch(replaySha256, replayId).catch(() => null);
    if (!match) {
      const matchesResponse = await fetch(wzstatsPublishedUrl, { cache: "no-store", signal: AbortSignal.timeout(10000) });
      if (!matchesResponse.ok) {
        throw new Error(`Unable to load the published match index (${matchesResponse.status}).`);
      }

      const matchesPayload = await matchesResponse.json();
      match = (matchesPayload.matches || []).find((item) => (
        (replaySha256 && item.replay_sha256 === replaySha256)
        || (replayId && String(item.source_match_id) === String(replayId))
      ));
      if (!match) {
        return null;
      }
    }

    const matchMetrics = await loadBohanMatchMetrics(match, includeBattlefield).catch(() => null);
    let detailMatch = null;
    let detailError = "";
    if (hasPublicArcBattlefield) {
      try {
        engineAnalysis ||= await loadArcBattlefield(match.replay_sha256);
      } catch (error) {
        detailError = "Live battlefield telemetry is unavailable for this replay.";
      }
    } else if (matchMetrics?.engineAnalysis) {
      engineAnalysis = matchMetrics.engineAnalysis;
    } else try {
      const detailUrl = `https://desktop-0467j9q.tail41fd3a.ts.net/wzstats/api/v1/matches/${encodeURIComponent(match.id)}`;
      let detailResponse;
      try {
        detailResponse = await fetch(detailUrl, { cache: "no-store", signal: AbortSignal.timeout(8000) });
      } catch (error) {
        if (arcGame) throw error;
        // On the Tailscale host, MagicDNS resolves the public Funnel hostname to
        // its local 100.x address. Retry explicitly so Firefox can show its
        // Local Network Access permission prompt. Public Funnel clients keep
        // using the normal request above because their address is public.
        detailResponse = await fetch(detailUrl, {
          cache: "no-store",
          targetAddressSpace: "local",
          signal: AbortSignal.timeout(8000)
        });
      }
      if (detailResponse.ok) {
        const detailPayload = await detailResponse.json();
        detailMatch = detailPayload.match || null;
        if (detailMatch && match.replay_sha256 && detailMatch.replay_sha256 !== match.replay_sha256) {
          detailMatch = null;
          throw new Error("Replay analysis identity mismatch.");
        }
        await expandCompressedEngineAnalysis(detailMatch?.telemetry?.engineAnalysis);
        normalizeTacticalReplayPlayerOwners(
          detailMatch?.telemetry?.engineAnalysis,
          detailMatch?.players
        );
        engineAnalysis = detailMatch?.telemetry?.engineAnalysis || null;
      } else {
        detailError = `Battlefield telemetry is temporarily unavailable (HTTP ${detailResponse.status}).`;
      }
    } catch (error) {
      detailMatch = null;
      detailError = arcGame ? "Live battlefield telemetry is unavailable for this replay."
        : "Battlefield telemetry could not be loaded. If your browser asks for local network access, choose Allow, then reopen this analyzer.";
    }

    const players = Array.isArray(detailMatch?.players) ? detailMatch.players : (match.players || []);
    const snapshots = latestRecordedPlayerSnapshots(engineAnalysis);
    const matchDate = detailMatch?.ended_at || match.ended_at || detailMatch?.started_at || match.started_at;
    const arcPlayers = !detailMatch && arcGame?.modsVerified === true && Array.isArray(arcGame.participants)
      && ["confirmed", "stats-only"].includes(arcGame.status)
      ? arcGame.participants.filter(player => typeof player?.name === "string").map((player) => ({
          name: player.name,
          usertype: arcGame.status === "confirmed" && ["winner", "loser", "contender"].includes(player.result)
            ? player.result : null,
          score: Number.isSafeInteger(player.score) ? player.score : null,
          kills: Number.isSafeInteger(player.kills) && player.kills >= 0 ? player.kills : null,
          statsSource: "arc-publication"
        })) : [];

    return {
      replayUrl: match.replay_url,
      endDate: matchDate
        ? `${matchDate.replace(" ", "T")}${/Z$|[+-]\d{2}:\d{2}$/.test(matchDate) ? "" : "Z"}`
        : null,
      partialStats: true,
      winnerUnknown: match.winner_unknown === true || matchMetrics?.winnerUnknown === true
        || engineAnalysis?.extended?.tacticalReplay?.visualsOnly === true,
      usesPublicBattlefield: hasPublicArcBattlefield || Boolean(matchMetrics?.engineAnalysis),
      publicBattlefieldMatchId: hasPublicArcBattlefield ? null : match.id,
      engineAnalysis,
      detailError,
      researchActivity: matchMetrics?.researchActivity || [],
      powerTrades: matchMetrics?.powerTrades || [],
      playerData: hasPublicArcBattlefield || arcPlayers.length
        ? [...(hasPublicArcBattlefield ? arcRecordedPlayers(engineAnalysis, snapshots) : []), ...arcPlayers]
        : players.map((player) => {
        const hasReplayEngineStats = player.stats_source === "replay-engine";
        const position = player.position ?? player.position_number;
        if (!hasReplayEngineStats && snapshots.has(Number(position))) {
          return recordedSnapshotPlayerData(position, snapshots.get(Number(position)));
        }
        let rawPlayer = {};
        if (hasReplayEngineStats) {
          try {
            rawPlayer = typeof player.raw_json === "string"
              ? JSON.parse(player.raw_json)
              : (player.raw_json || {});
          } catch (error) {
            rawPlayer = {};
          }
        }

        return {
          position: player.position ?? player.position_number,
          usertype: hasReplayEngineStats ? player.result : null,
          kills: hasReplayEngineStats ? player.kills : null,
          droidsBuilt: hasReplayEngineStats ? player.droids_built : null,
          droidsLost: hasReplayEngineStats ? player.droids_lost : null,
          structuresBuilt: hasReplayEngineStats ? player.structures_built : null,
          structuresLost: hasReplayEngineStats ? player.structures_lost : null,
          structureKills: hasReplayEngineStats ? player.structures_destroyed : null,
          researchComplete: hasReplayEngineStats ? player.research_complete : null,
          score: hasReplayEngineStats ? player.score : null,
          powerWon: hasReplayEngineStats
            ? (rawPlayer.powerWon
              ?? rawPlayer.power_won
              ?? rawPlayer.powerDestroyed
              ?? rawPlayer.power_destroyed
              ?? rawPlayer.destroyedPower
              ?? rawPlayer.destroyed_power
              ?? null)
            : null,
          powerLost: hasReplayEngineStats
            ? (rawPlayer.powerLost
              ?? rawPlayer.power_lost
              ?? rawPlayer.lostPower
              ?? rawPlayer.lost_power
              ?? null)
            : null,
          power: hasReplayEngineStats ? player.power : null,
          oilRigs: hasReplayEngineStats ? player.oil_rigs : null,
          droids: hasReplayEngineStats ? player.remaining_droids : null,
          structs: hasReplayEngineStats ? player.remaining_structures : null,
          statsSource: hasReplayEngineStats ? player.stats_source : null,
          labResearchPerformance: rawPlayer.labResearchPerformance ?? rawPlayer.recentResearchPerformance,
          labResearchPotential: rawPlayer.labResearchPotential ?? rawPlayer.recentResearchPotential,
          playerLeftGameTime: rawPlayer.playerLeftGameTime
        };
      })
    };
  }

  function arcRecordedPlayers(engineAnalysis, snapshots) {
    const players = new Map([...snapshots].map(([position, snapshot]) => [
      position, recordedSnapshotPlayerData(position, snapshot)
    ]));
    const finals = Array.isArray(engineAnalysis?.players) ? engineAnalysis.players : [];
    for (const player of finals) {
      const position = player?.position;
      if (!Number.isSafeInteger(position) || position < 0 || position > 31) continue;
      const counter = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
      players.set(position, {
        ...recordedSnapshotPlayerData(position, player),
        statsSource: "replay-engine",
        usertype: ["winner", "loser", "contender"].includes(player.state) ? player.state : null,
        powerWon: counter(player.powerWon),
        powerLost: counter(player.powerLost)
      });
    }
    return [...players.values()];
  }

  function latestRecordedPlayerSnapshots(engineAnalysis) {
    const latest = new Map();
    const duration = engineAnalysis?.game?.elapsedMilliseconds;
    for (const snapshot of engineAnalysis?.extended?.snapshots || []) {
      const time = snapshot?.timeMilliseconds;
      if (!Number.isFinite(time) || time < 0 || (Number.isFinite(duration) && time > duration)
          || !Array.isArray(snapshot.players)) continue;
      for (const player of snapshot.players) {
        const position = player?.position;
        if (!Number.isSafeInteger(position) || position < 0 || position > 31) continue;
        if (!latest.has(position) || time > latest.get(position).timeMilliseconds) {
          latest.set(position, {...player, timeMilliseconds: time});
        }
      }
    }
    return latest;
  }

  function recordedSnapshotPlayerData(position, snapshot) {
    // A sampled counter is useful even without a final outcome. Keep it separate
    // from final engine results, awards and leaderboard/Elo publication.
    const stat = key => Number.isFinite(snapshot[key]) && (key === "score" || snapshot[key] >= 0)
      ? snapshot[key] : null;
    return {
      position, usertype: null, statsSource: "replay-snapshot",
      sampledAtMilliseconds: snapshot.timeMilliseconds,
      score: stat("score"), kills: stat("kills"),
      droidsBuilt: stat("droidsBuilt"), droidsLost: stat("droidsLost"), droids: stat("droidsAlive"),
      structuresBuilt: stat("structuresBuilt"), structuresLost: stat("structuresLost"),
      structureKills: stat("structureKills"), structs: stat("structuresAlive"),
      researchComplete: stat("researchComplete"), power: stat("power"), oilRigs: stat("oilRigs"),
      powerWon: null, powerLost: null,
      labResearchPerformance: stat("recentResearchPerformance"),
      labResearchPotential: stat("recentResearchPotential")
    };
  }

  function recordedSummaryNotice(extraction) {
    const visualNotice = extraction.engineAnalysis?.extended?.tacticalReplay?.visualsOnly === true
      ? "Visual playback only: this replay is marked as cheated. Match results remain unverified. " : "";
    const sampled = extraction.players.filter(player => player.summary?.statsSource === "replay-snapshot");
    if (!sampled.length) return visualNotice.trim();
    const times = sampled.map(player => player.summary.sampledAtMilliseconds);
    const first = Math.min(...times), last = Math.max(...times);
    const recordedAt = first === last ? formatDuration(last) : `${formatDuration(first)}–${formatDuration(last)}`;
    if (extraction.missionThree) return extraction.missionThree + " · Last recorded statistics at " + recordedAt + ".";
    const outcomeNote = extraction.publishedStats?.winnerUnknown ? "" : " Win/loss remains unknown unless a final result was verified.";
    return `${visualNotice}Statistics use the last recorded snapshots at ${recordedAt}, which may precede the replay end.${outcomeNote}`;
  }

  function attachPublishedPlayerStats(extraction, publishedResult) {
    const publishedPlayers = publishedResult && Array.isArray(publishedResult.playerData)
      ? publishedResult.playerData
      : [];
    const playersByPosition = new Map(
      publishedPlayers.filter((player) => player.position != null).map((player) => [Number(player.position), player])
    );
    const researchByPosition = new Map((publishedResult?.researchActivity || []).map(player => [player.position, player.percent]));
    const powerByPosition = new Map((publishedResult?.powerTrades || []).map(player => [player.position, player]));
    const humanNameCounts = new Map();
    for (const player of extraction.players) {
      if (!player.spectator && player.ai < 0) humanNameCounts.set(player.name, (humanNameCounts.get(player.name) || 0) + 1);
    }
    const summaryNames = new Map();
    for (const player of publishedPlayers) {
      if (player.statsSource === "arc-publication") {
        summaryNames.set(player.name, summaryNames.has(player.name) ? null : player);
      }
    }

    let playersMatched = 0;
    extraction.players.forEach((player) => {
      player.recordedResearchPercent = player.spectator ? null : (researchByPosition.get(Number(player.position)) ?? null);
      const recordedPower = player.spectator ? null : powerByPosition.get(Number(player.position));
      const uniqueHuman = !player.spectator && player.ai < 0 && humanNameCounts.get(player.name) === 1;
      const positioned = playersByPosition.get(Number(player.position));
      const named = uniqueHuman ? summaryNames.get(player.name) : null;
      const published = positioned?.statsSource === "replay-snapshot" && named
        ? { ...positioned, usertype: named.usertype, score: named.score ?? positioned.score, kills: named.kills ?? positioned.kills }
        : positioned || named;
      if (!published) {
        player.summary = null;
        return;
      }

      playersMatched += 1;
      player.summary = {
        partialStats: Boolean(publishedResult.partialStats),
        result: published.usertype || "",
        kills: published.kills,
        droidsBuilt: published.droidsBuilt,
        droidsLost: published.droidsLost,
        structuresBuilt: published.structuresBuilt,
        structuresLost: published.structuresLost,
        structuresDestroyed: published.structureKills,
        researchComplete: published.researchComplete,
        score: published.score,
        powerWon: published.powerWon ?? recordedPower?.powerWon ?? null,
        powerLost: published.powerLost ?? recordedPower?.powerLost ?? null,
        power: published.power,
        oilRigs: published.oilRigs,
        remainingDroids: published.droids,
        remainingStructures: published.structs,
        labResearchPerformance: published.labResearchPerformance,
        labResearchPotential: published.labResearchPotential,
        playerLeftGameTime: published.playerLeftGameTime,
        statsSource: published.statsSource,
        sampledAtMilliseconds: published.sampledAtMilliseconds
      };
    });

    extraction.publishedStats = publishedResult
      ? {
          replayUrl: publishedResult.replayUrl,
          endDate: publishedResult.endDate,
          partialStats: Boolean(publishedResult.partialStats),
          winnerUnknown: publishedResult.winnerUnknown === true,
          playersMatched
        }
      : null;
    extraction.engineAnalysis = publishedResult?.engineAnalysis || null;
    extraction.battlefieldPreviewError = publishedResult?.detailError || "";
  }

  function decodeGameTime(payload) {
    const reader = new ReplayMessageReader(payload);
    const event = {
      latencyTicks: reader.uint32(),
      gameTime: reader.uint32(),
      checksum: reader.uint16(),
      wantedLatency: reader.uint16()
    };

    if (!reader.done()) {
      throw new Error("Unexpected game-time payload data.");
    }

    return event;
  }

  function decodeResearch(payload) {
    const reader = new ReplayMessageReader(payload);
    const player = reader.uint8();
    const started = reader.boolean();
    const structureId = reader.uint32();
    const researchIndex = reader.uint32();

    if (!reader.done()) {
      throw new Error("Unexpected research payload data.");
    }

    return {
      player,
      category: "Research",
      action: started ? "Research started" : "Research stopped",
      details: `Topic #${researchIndex}${structureId ? ` in lab ${structureId}` : ""}`,
      data: { started, structureId, researchIndex }
    };
  }

  function decodeStructure(payload) {
    const reader = new ReplayMessageReader(payload);
    const player = reader.uint8();
    const structureId = reader.uint32();
    const actionCode = reader.uint8();
    const action = structureActionNames[actionCode] || `Structure action #${actionCode}`;
    const data = { structureId, actionCode };
    let details = `Structure ${structureId}`;

    if (actionCode === 0) {
      data.templateName = reader.string();
      data.templateId = reader.uint32();
      data.droidType = reader.int32();
      data.body = reader.uint8();
      data.brain = reader.uint8();
      data.propulsion = reader.uint8();
      data.repairUnit = reader.uint8();
      data.ecm = reader.uint8();
      data.sensor = reader.uint8();
      data.construct = reader.uint8();
      const weaponCount = reader.int8();
      data.weapons = [];

      if (weaponCount < 0 || weaponCount > 16) {
        throw new Error("Invalid manufactured-unit weapon count.");
      }

      for (let index = 0; index < weaponCount; index += 1) {
        data.weapons.push(reader.uint32());
      }

      details = `${data.templateName || `Template #${data.templateId}`} at factory ${structureId}`;
    }

    if (!reader.done()) {
      throw new Error("Unexpected structure payload data.");
    }

    return {
      player,
      category: "Production",
      action,
      details,
      data
    };
  }

  function decodeGift(payload) {
    const reader = new ReplayMessageReader(payload);
    const giftType = reader.uint8();
    const from = reader.uint8();
    const to = reader.uint8();
    const objectId = reader.uint32();

    if (!reader.done()) {
      throw new Error("Unexpected gift payload data.");
    }

    return {
      player: from,
      category: "Gift",
      action: giftTypeNames[giftType] || `Gift #${giftType}`,
      details: `Player ${from} → player ${to}${objectId ? `, object/value ${objectId}` : ""}`,
      data: { giftType, from, to, objectId }
    };
  }

  function decodeLasSat(payload) {
    const reader = new ReplayMessageReader(payload);
    const player = reader.uint8();
    const structureId = reader.uint32();
    const targetId = reader.uint32();
    const targetPlayer = reader.uint8();

    if (!reader.done()) {
      throw new Error("Unexpected laser-satellite payload data.");
    }

    return {
      player,
      category: "Combat",
      action: "Laser satellite fired",
      details: `Structure ${structureId} → player ${targetPlayer}, object ${targetId}`,
      data: { structureId, targetId, targetPlayer }
    };
  }

  function decodePlayerLeft(payload) {
    const reader = new ReplayMessageReader(payload);
    const player = reader.uint32();

    if (!reader.done()) {
      throw new Error("Unexpected player-left payload data.");
    }

    return {
      player,
      category: "Player",
      action: "Player left",
      details: `Player ${player} left the game`,
      data: { player }
    };
  }

  function decodeDroidOrder(payload) {
    const reader = new ReplayMessageReader(payload);
    const player = reader.uint8();
    const subType = reader.uint32();
    const data = { subType, droidIds: [] };
    let action = "Secondary droid order";
    let details = "";

    if (subType === 0 || subType === 1) {
      data.order = reader.uint32();
      action = droidOrderNames[data.order] || `Droid order #${data.order}`;

      if (subType === 0) {
        data.targetId = reader.uint32();
        data.targetType = reader.uint32();
      } else {
        data.x = reader.int32();
        data.y = reader.int32();
      }

      if (data.order === 4 || data.order === 6) {
        data.structureRef = reader.uint32();
        data.direction = reader.uint16();
      }

      if (data.order === 6) {
        data.x2 = reader.int32();
        data.y2 = reader.int32();
      }

      if (data.order === 20) {
        data.moduleIndex = reader.uint32();
      }

      data.add = reader.boolean();
    } else if (subType === 2) {
      data.secondaryOrder = reader.uint32();
      data.secondaryState = reader.uint32();
      action = `Secondary order #${data.secondaryOrder}`;
    } else {
      throw new Error(`Unknown droid-order subtype ${subType}.`);
    }

    const droidCount = reader.uint32();
    let droidId = 0;

    if (droidCount > 10000) {
      throw new Error("Invalid droid-order count.");
    }

    for (let index = 0; index < droidCount; index += 1) {
      droidId += reader.uint32();
      data.droidIds.push(droidId);
    }

    if (!reader.done()) {
      throw new Error("Unexpected droid-order payload data.");
    }

    if (subType === 0) {
      details = `${droidCount} droid${droidCount === 1 ? "" : "s"} → object ${data.targetId}`;
    } else if (subType === 1) {
      details = `${droidCount} droid${droidCount === 1 ? "" : "s"} at ${data.x}, ${data.y}`;
      if (data.structureRef) {
        details += `, structure ref ${data.structureRef}`;
      }
    } else {
      details = `${droidCount} droid${droidCount === 1 ? "" : "s"}, state ${data.secondaryState}`;
    }

    return {
      player,
      category: "Droid order",
      action,
      details,
      data
    };
  }

  function decodeEvent(type, payload) {
    switch (type) {
    case 112:
      return decodeDroidOrder(payload);
    case 113:
      return decodeStructure(payload);
    case 114:
      return decodeResearch(payload);
    case 118:
      return decodeGift(payload);
    case 119:
      return decodeLasSat(payload);
    case 121:
      return decodePlayerLeft(payload);
    case 255:
      return {
        player: null,
        category: "Replay",
        action: "Replay ended",
        details: "End-of-replay marker",
        data: {}
      };
    default:
      return null;
    }
  }

  function parseReplay(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);

    if (bytes.length < 16) {
      throw new Error("This file is too small to be a Warzone replay.");
    }

    if (view.getUint32(0, false) !== 0x575a7270) {
      throw new Error("Invalid replay header. Expected a WZrp file.");
    }

    const headerLength = view.getUint32(4, false);
    const headerOffset = 8;
    const header = readJson(bytes, headerOffset, headerLength, "header");
    const replayFormat = Number(header.replayFormatVer || 0);
    let messageOffset = headerOffset + headerLength;
    let embeddedMapVersion = null;
    let embeddedMapBytes = 0;
    let embeddedMapArchive = null;

    if (replayFormat >= 2) {
      assertRange(messageOffset, 8, bytes.length, "embedded map header");
      embeddedMapVersion = view.getUint32(messageOffset, false);
      embeddedMapBytes = view.getUint32(messageOffset + 4, false);
      messageOffset += 8;
      assertRange(messageOffset, embeddedMapBytes, bytes.length, "embedded map");
      embeddedMapArchive = bytes.slice(messageOffset, messageOffset + embeddedMapBytes);
      messageOffset += embeddedMapBytes;
    }

    assertRange(bytes.length - 4, 4, bytes.length, "end marker");
    const endJsonLength = view.getUint32(bytes.length - 4, false);
    const endJsonOffset = bytes.length - 4 - endJsonLength;
    assertRange(endJsonOffset - 4, endJsonLength + 8, bytes.length, "end information");

    if (view.getUint32(endJsonOffset - 4, false) !== endJsonLength) {
      throw new Error("The replay end information is malformed.");
    }

    const endInfo = readJson(bytes, endJsonOffset, endJsonLength, "end information");
    const messageEnd = endJsonOffset - 4;
    const messageTypes = new Map();
    const queueTimes = new Map();
    const decodedEvents = [];
    const decodeErrors = new Map();
    let messageCount = 0;
    let cursor = messageOffset;

    while (cursor < messageEnd) {
      assertRange(cursor, 4, messageEnd, "network message header");
      const player = view.getUint8(cursor);
      const type = view.getUint8(cursor + 1);
      const payloadLength = view.getUint16(cursor + 2, false);
      cursor += 4;
      assertRange(cursor, payloadLength, messageEnd, `network message type ${type}`);
      const payload = bytes.subarray(cursor, cursor + payloadLength);

      if (!messageTypes.has(type)) {
        messageTypes.set(type, {
          type,
          name: messageTypeNames[type] || "UNKNOWN",
          count: 0,
          payloadBytes: 0,
          players: new Set(),
          decodedEvents: 0
        });
      }

      const item = messageTypes.get(type);
      item.count += 1;
      item.payloadBytes += payloadLength;
      item.players.add(player);
      messageCount += 1;

      try {
        if (type === 120) {
          const gameTime = decodeGameTime(payload);
          queueTimes.set(player, gameTime.gameTime);
        } else {
          const event = decodeEvent(type, payload);
          if (event) {
            event.time = queueTimes.has(player) ? queueTimes.get(player) : null;
            event.queuePlayer = player;
            event.messageType = type;
            decodedEvents.push(event);
            item.decodedEvents += 1;
          }
        }
      } catch (error) {
        decodeErrors.set(type, (decodeErrors.get(type) || 0) + 1);
      }

      cursor += payloadLength;
    }

    if (cursor !== messageEnd) {
      throw new Error("The network message stream does not end cleanly.");
    }

    const gameOptions = header.gameOptions || {};
    const allPlayers = Array.isArray(gameOptions["netplay.players"])
      ? gameOptions["netplay.players"]
      : [];
    const activePlayers = allPlayers
      .map((player, index) => ({ player, index }))
      .filter(({ player }) => player && (player.allocated || player.name));
    const game = gameOptions.game || {};
    const decodedCategoryCounts = decodedEvents.reduce((counts, event) => {
      counts[event.category] = (counts[event.category] || 0) + 1;
      return counts;
    }, {});

    const extraction = {
      format: {
        magic: "WZrp",
        replayFormat,
        netcodeMajor: header.major,
        netcodeMinor: header.minor,
        gameVersion: gameOptions.versionString || "Unknown"
      },
      file: {
        bytes: bytes.length,
        headerBytes: headerLength,
        embeddedMapVersion,
        embeddedMapBytes,
        networkMessageBytes: messageEnd - messageOffset
      },
      match: {
        name: game.name || "",
        map: game.map || "Unknown",
        mapHash: typeof game.hash === "string" ? game.hash.toLowerCase() : "",
        modHashes: Array.isArray(game.modHashes) ? game.modHashes.map((hash) => String(hash).toLowerCase()) : [],
        isMapMod: typeof game.isMapMod === "boolean" ? game.isMapMod : null,
        maxPlayers: game.maxPlayers,
        type: game.type,
        alliance: game.alliance,
        base: game.base,
        power: game.power,
        scavengers: game.scavengers,
        techLevel: game.techLevel,
        timeLimitMinutes: game.gameTimeLimitMinutes,
        elapsedMilliseconds: endInfo.gameTimeElapsed
      },
      players: activePlayers.map(({ player, index }) => ({
        index,
        name: player.name || "Unnamed",
        position: player.position,
        team: player.team,
        colour: player.colour,
        faction: player.faction,
        ai: player.ai,
        spectator: Boolean(player.isSpectator),
        admin: Boolean(player.isAdmin)
      })),
      messages: {
        count: messageCount,
        types: Array.from(messageTypes.values())
          .map((item) => ({
            type: item.type,
            name: item.name,
            count: item.count,
            payloadBytes: item.payloadBytes,
            players: Array.from(item.players).sort((left, right) => left - right),
            decodedEvents: item.decodedEvents,
            decodeErrors: decodeErrors.get(item.type) || 0
          }))
          .sort((left, right) => left.type - right.type)
      },
      events: {
        count: decodedEvents.length,
        categoryCounts: decodedCategoryCounts,
        records: decodedEvents
      },
      header,
      endInfo
    };
    Object.defineProperty(extraction, "embeddedMapArchive", {
      value: embeddedMapArchive,
      enumerable: false
    });
    return extraction;
  }

  async function decompressZipEntry(compressed, method, expectedSize) {
    if (method === 0) {
      return compressed;
    }
    if (method !== 8 || typeof DecompressionStream !== "function") {
      throw new Error("This browser cannot decompress the embedded map.");
    }

    const stream = new Blob([compressed])
      .stream()
      .pipeThrough(new DecompressionStream("deflate-raw"));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    if (expectedSize && bytes.length !== expectedSize) {
      throw new Error("The embedded map contains a damaged ZIP entry.");
    }
    return bytes;
  }

  async function readEmbeddedZipEntries(archive, requestedNames) {
    if (!(archive instanceof Uint8Array) || archive.length < 22) {
      return new Map();
    }

    const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
    const minimumOffset = Math.max(0, archive.length - 65557);
    let endOffset = -1;
    for (let offset = archive.length - 22; offset >= minimumOffset; offset -= 1) {
      if (view.getUint32(offset, true) === 0x06054b50) {
        endOffset = offset;
        break;
      }
    }
    if (endOffset < 0) {
      throw new Error("The embedded map ZIP directory is missing.");
    }

    const entryCount = view.getUint16(endOffset + 10, true);
    let offset = view.getUint32(endOffset + 16, true);
    const requested = new Set([...requestedNames].map((name) => name.toLowerCase()));
    const entries = new Map();
    if (entryCount > 2048 || offset >= archive.length) {
      throw new Error("The embedded map ZIP directory is invalid.");
    }

    for (let index = 0; index < entryCount && requested.size; index += 1) {
      if (offset + 46 > archive.length || view.getUint32(offset, true) !== 0x02014b50) {
        throw new Error("The embedded map ZIP entry is invalid.");
      }
      const flags = view.getUint16(offset + 8, true);
      const method = view.getUint16(offset + 10, true);
      const compressedSize = view.getUint32(offset + 20, true);
      const uncompressedSize = view.getUint32(offset + 24, true);
      const nameLength = view.getUint16(offset + 28, true);
      const extraLength = view.getUint16(offset + 30, true);
      const commentLength = view.getUint16(offset + 32, true);
      const localOffset = view.getUint32(offset + 42, true);
      const nameStart = offset + 46;
      const nameEnd = nameStart + nameLength;
      if (nameEnd > archive.length || uncompressedSize > 8 * 1024 * 1024 || flags & 1) {
        throw new Error("The embedded map ZIP entry is unsupported.");
      }
      const name = textDecoder.decode(archive.subarray(nameStart, nameEnd)).toLowerCase();
      const normalizedName = name.split("/").pop();
      const entryName = normalizedName.endsWith(".lev") && requested.has(".lev") ? ".lev" : normalizedName;
      if (requested.has(entryName)) {
        if (localOffset + 30 > archive.length || view.getUint32(localOffset, true) !== 0x04034b50) {
          throw new Error("The embedded map ZIP local entry is invalid.");
        }
        const localNameLength = view.getUint16(localOffset + 26, true);
        const localExtraLength = view.getUint16(localOffset + 28, true);
        const dataStart = localOffset + 30 + localNameLength + localExtraLength;
        const dataEnd = dataStart + compressedSize;
        if (dataEnd > archive.length) {
          throw new Error("The embedded map ZIP data is truncated.");
        }
        entries.set(
          entryName,
          await decompressZipEntry(archive.slice(dataStart, dataEnd), method, uncompressedSize)
        );
        requested.delete(entryName);
      }
      offset = nameEnd + extraLength + commentLength;
    }
    return entries;
  }

  function parseEmbeddedMapTerrain(entries) {
    const mapBytes = entries.get("game.map");
    const terrainBytes = entries.get("ttypes.ttp");
    if (!mapBytes || !terrainBytes || mapBytes.length < 16 || terrainBytes.length < 12) {
      return null;
    }

    const mapView = new DataView(mapBytes.buffer, mapBytes.byteOffset, mapBytes.byteLength);
    const terrainView = new DataView(terrainBytes.buffer, terrainBytes.byteOffset, terrainBytes.byteLength);
    if (mapBytes[0] !== 109 || mapBytes[1] !== 97 || mapBytes[2] !== 112
        || terrainBytes[0] !== 116 || terrainBytes[1] !== 116
        || terrainBytes[2] !== 121 || terrainBytes[3] !== 112) {
      return null;
    }

    const version = mapView.getUint32(4, true);
    const width = mapView.getUint32(8, true);
    const height = mapView.getUint32(12, true);
    const tileBytes = version >= 39 ? 4 : 3;
    const tileCount = width * height;
    if (version <= 9 || version > 40 || width <= 1 || height <= 1
        || width > 256 || height > 256 || 16 + tileCount * tileBytes > mapBytes.length) {
      return null;
    }

    const terrainCount = Math.min(terrainView.getUint32(8, true), 511);
    if (12 + terrainCount * 2 > terrainBytes.length) {
      return null;
    }
    const textureTerrain = new Uint8Array(terrainCount);
    for (let index = 0; index < terrainCount; index += 1) {
      textureTerrain[index] = Math.min(11, terrainView.getUint16(12 + index * 2, true));
    }

    const heights = new Uint16Array(tileCount);
    const terrainTypes = new Uint8Array(tileCount);
    const tileIds = new Uint16Array(tileCount);
    const tileRotations = new Uint8Array(tileCount);
    const tileXFlips = new Uint8Array(tileCount);
    const tileYFlips = new Uint8Array(tileCount);
    let minimumHeight = Number.MAX_SAFE_INTEGER;
    let maximumHeight = 0;
    let offset = 16;
    for (let index = 0; index < tileCount; index += 1) {
      const tile = mapView.getUint16(offset, true);
      const texture = tile & 0x01ff;
      const tileHeight = version >= 39
        ? mapView.getUint16(offset + 2, true)
        : mapView.getUint8(offset + 2) * 2;
      heights[index] = tileHeight;
      terrainTypes[index] = textureTerrain[texture] || 0;
      tileIds[index] = texture;
      tileRotations[index] = (tile & 0x3000) >> 12;
      tileXFlips[index] = (tile & 0x8000) ? 1 : 0;
      tileYFlips[index] = (tile & 0x4000) ? 1 : 0;
      minimumHeight = Math.min(minimumHeight, tileHeight);
      maximumHeight = Math.max(maximumHeight, tileHeight);
      offset += tileBytes;
    }

    const tilesetCode = terrainBytes.length >= 14
      ? (terrainBytes[12] << 8) | terrainBytes[13]
      : 0x0100;
    let tileset = tilesetCode === 0x0200
      ? "urban"
      : tilesetCode === 0x0000 ? "rockies" : "arizona";
    const levelBytes = entries.get("level.json");
    if (levelBytes) {
      try {
        tileset = String(JSON.parse(textDecoder.decode(levelBytes)).tileset || tileset).toLowerCase();
      } catch (error) {
        tileset = "arizona";
      }
    } else if (entries.has(".lev")) {
      // Older maps declare their campaign tileset in the level dataset.
      const legacyLevel = textDecoder.decode(entries.get(".lev"));
      const campaign = /^[ \t]*dataset[ \t]+MULTI_(?:CAM_|T\d+_C)([123])(?=\s|$)/im.exec(legacyLevel)?.[1];
      if (campaign) tileset = ["arizona", "urban", "rockies"][Number(campaign) - 1];
    }
    if (tileset.includes("urban")) tileset = "urban";
    else if (tileset.includes("rock")) tileset = "rockies";
    else tileset = "arizona";
    return {
      width,
      height,
      heights,
      terrainTypes,
      tileIds,
      tileRotations,
      tileXFlips,
      tileYFlips,
      minimumHeight,
      maximumHeight,
      tileset
    };
  }

  function parseMapOilSites(entries, scenery = []) {
    const sites = [];
    const add = (id, name, position, rotation = 0) => {
      if (typeof name !== "string" || !name || !Array.isArray(position)) return;
      const x = Number(position[0]) / 128, y = Number(position[1]) / 128;
      if (!(x >= 0 && y >= 0 && x < 65536 && y < 65536)) return;
      if (name.toLowerCase() === "oilresource") {
        sites.push([String(id), x, y]);
      } else {
        const angle = Number(Array.isArray(rotation) ? rotation[0] : rotation);
        scenery.push({ name, x, y, angle: Number.isFinite(angle) ? angle * Math.PI / 32768 : 0 });
      }
    };
    if (entries.has("feature.json")) {
      const data = JSON.parse(textDecoder.decode(entries.get("feature.json")));
      for (const [key, feature] of Object.entries(data.features ?? data)) {
        if (feature) add(feature.id ?? key, feature.name, feature.position, feature.rotation);
      }
    } else if (entries.has("feature.ini")) {
      const text = textDecoder.decode(entries.get("feature.ini"));
      for (const section of text.split(/^\s*\[/m).slice(1)) {
        const name = /^name\s*=\s*(.*?)\s*$/im.exec(section)?.[1];
        const position = /^position\s*=\s*([^\r\n]+)/im.exec(section)?.[1]?.split(",");
        const rotation = /^rotation\s*=\s*(\d+)/im.exec(section)?.[1];
        add(section.split("]")[0], name, position, rotation);
      }
    } else if (entries.has("feat.bjo")) {
      const bytes = entries.get("feat.bjo");
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      if (bytes.length >= 12 && textDecoder.decode(bytes.subarray(0, 4)) === "feat"
          && view.getUint32(4, true) === 8) {
        const count = view.getUint32(8, true);
        if (count > 65536 || 12 + count * 76 !== bytes.length) return [];
        for (let i = 0; i < count; i++) {
          const offset = 12 + i * 76;
          add(view.getUint32(offset + 40, true),
            textDecoder.decode(bytes.subarray(offset, offset + 40)).split("\0")[0],
            [view.getUint32(offset + 44, true), view.getUint32(offset + 48, true)],
            view.getUint32(offset + 56, true) * 65536 / 360);
        }
      }
    }
    return sites;
  }

  function battlefieldOilSites(frame) {
    // Recorded live features take precedence, including an explicitly empty list.
    const sites = Array.isArray(frame.oilSites) ? frame.oilSites : battlefieldExtraction?.mapOilSites || [];
    return sites.filter(site => !(frame.structures || []).some(structure =>
      Math.abs(Number(structure[2]) - site[1]) < 0.75
      && Math.abs(Number(structure[3]) - site[2]) < 0.75));
  }

  async function loadEmbeddedMapTerrain(extraction) {
    if (!extraction.embeddedMapArchive) {
      return;
    }
    const entries = await readEmbeddedZipEntries(
      extraction.embeddedMapArchive,
      new Set(["game.map", "ttypes.ttp", "level.json", ".lev", "feature.json", "feature.ini", "feat.bjo"])
    );
    const scenery = [];
    extraction.mapOilSites = parseMapOilSites(entries, scenery);
    Object.defineProperty(extraction, "mapScenery", { value: scenery, configurable: true });
    const terrain = parseEmbeddedMapTerrain(entries);
    if (terrain) {
      Object.defineProperty(extraction, "mapTerrain", {
        value: terrain,
        enumerable: false
      });
    }
  }

  function replayMapArchiveDescriptor(extraction) {
    const map = String(extraction?.match?.map || "");
    const hash = String(extraction?.match?.mapHash || "").toLowerCase();
    // Terrain from the GPL-2.0-or-later Ng-TooBad map. The original level file is included for attribution.
    if (map === "Ng-TooBad" && hash === "74895578e14eb0e49774b6b1eb029a859c5d3fb969b97fa0bd494c5475e84ef1") {
      return {
        path: "stats/maps/ng-too-bad-terrain-74895578.wz",
        sha256: "0c5d21833e96482f0f38cfbf8dc67248d219831fb62e69246d153522cc5859c9"
      };
    }
    // Match exact replay identities. v158 changed the terrain; older matches
    // must retain their original layout rather than inherit the newest map.
    if (map !== "Wave-Defense") return null;
    if (hash === "2e9aac0518ce74632eb55a40ec66f6207142b49e98b48647a3dab62358f6a86a" || hash === "e9fcd3b099b9e7833dde4771bfa9c3c39af86b17bb4253c04eebf50136c04a0f" || hash === "e398b6a3802b7000e707c5edf56a7245c528ca89e1f798ed253e8e567027e8a6") {
      return {
        path: "stats/maps/wave-defense-terrain-8c08b592a32d.wz",
        sha256: "8c08b592a32d9920c6035cd3ff0588da4ef6d13bfdc025d540c8ef38ce36a216"
      };
    }
    const originalTerrainHashes = new Set([
      "bafefe8477794d5edf9d9dc5addb7f0a5254f0e9987a6a3e486599e06f9f8f39",
      "d95d5cffff30deefac74e664c798a60554feea15f7828fb45774019a5a379130",
      "fbb11b9ea17a26f961e8129bd40106809b2e6d6c931f0b8e6fda4ca1e3d07e38"
    ]);
    return originalTerrainHashes.has(hash) ? {
      path: "stats/maps/wave-defense-terrain-47f0828cc091.wz",
      sha256: "47f0828cc091cd39d58aaf56ae27418852fe3f53e992b342020ed6f57b992d40"
    } : null;
  }

  async function loadRecoveredMapTerrain(extraction) {
    if (extraction.mapTerrain) return true;
    const descriptor = replayMapArchiveDescriptor(extraction);
    if (!descriptor) return false;

    const archiveUrl = new URL(descriptor.path, document.baseURI);
    if (archiveUrl.origin !== window.location.origin) {
      throw new Error("The verified map archive must use the analyzer's origin.");
    }
    const response = await fetch(archiveUrl, { cache: "force-cache" });
    if (!response.ok) {
      throw new Error(`Verified map archive download failed with HTTP ${response.status}.`);
    }
    const contentLength = Number(response.headers.get("content-length") || 0);
    if (contentLength > 16 * 1024 * 1024) {
      throw new Error("The verified map archive is unexpectedly large.");
    }
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > 16 * 1024 * 1024) {
      throw new Error("The verified map archive is unexpectedly large.");
    }
    const digest = await calculateReplaySha256(buffer);
    if (digest !== descriptor.sha256) {
      throw new Error("The verified map archive checksum does not match.");
    }
    const entries = await readEmbeddedZipEntries(
      new Uint8Array(buffer),
      new Set(["game.map", "ttypes.ttp", "level.json", ".lev", "feature.json", "feature.ini", "feat.bjo"])
    );
    const scenery = [];
    extraction.mapOilSites = parseMapOilSites(entries, scenery);
    Object.defineProperty(extraction, "mapScenery", { value: scenery, configurable: true });
    const terrain = parseEmbeddedMapTerrain(entries);
    if (!terrain) {
      throw new Error("The verified map archive does not contain usable terrain.");
    }
    Object.defineProperty(extraction, "mapTerrain", {
      value: terrain,
      enumerable: false
    });
    Object.defineProperty(extraction, "mapTerrainSource", {
      value: "verified archive",
      enumerable: false
    });
    return true;
  }

  function formatBytes(value) {
    if (!Number.isFinite(value)) {
      return "Unknown";
    }

    const units = ["B", "KB", "MB", "GB"];
    let amount = value;
    let unit = units[0];

    for (let index = 1; index < units.length && amount >= 1024; index += 1) {
      amount /= 1024;
      unit = units[index];
    }

    return `${amount >= 10 || unit === "B" ? amount.toFixed(0) : amount.toFixed(1)} ${unit}`;
  }

  function formatDuration(milliseconds) {
    if (!Number.isFinite(milliseconds)) {
      return "Unknown";
    }

    const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return hours > 0
      ? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
      : `${minutes}:${String(seconds).padStart(2, "0")}`;
  }

  function formatReplayDate(value) {
    const timestamp = Number(value);
    const date = Number.isFinite(timestamp) && String(value).trim() !== ""
      ? new Date(timestamp < 1e12 ? timestamp * 1000 : timestamp)
      : new Date(value);
    return Number.isNaN(date.getTime())
      ? "Unknown"
      : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  }

  function replaceChildren(element, children) {
    element.replaceChildren(...children);
  }

  function createCell(value) {
    const cell = document.createElement("td");
    cell.textContent = value == null || value === "" ? "—" : String(value);
    return cell;
  }

  function createHeaderCell(label, options = {}) {
    const cell = document.createElement("th");
    cell.scope = options.scope || "col";
    cell.rowSpan = options.rowSpan || 1;
    cell.colSpan = options.colSpan || 1;
    if (options.className) {
      cell.className = options.className;
    }
    cell.textContent = label;
    return cell;
  }

  function createPlayerSlotCell(player, teamLabel) {
    const cell = document.createElement("td");
    const identity = document.createElement("span");
    identity.className = "replay-player-identity";

    const teamBadge = document.createElement("span");
    teamBadge.className = "replay-player-table-team-badge";
    teamBadge.textContent = teamLabel;
    setFixedTooltip(teamBadge, `Team ${teamLabel}`);
    teamBadge.setAttribute("aria-label", `Team ${teamLabel}`);
    identity.append(teamBadge);

    const slotNumber = document.createElement("span");
    slotNumber.className = "replay-player-table-slot-badge";
    slotNumber.textContent = player.position == null ? "—" : String(player.position);
    identity.append(slotNumber);

    const colourId = player.spectator ? 10 : Number(player.colour);
    const colour = playerColours[colourId];
    if (colour) {
      const marker = document.createElement("span");
      marker.className = "replay-player-colour";
      marker.style.backgroundColor = colour.value;
      setFixedTooltip(marker, player.spectator ? "Spectator" : `${colour.name} (colour ${colourId})`);
      marker.setAttribute("aria-label", player.spectator ? "Spectator" : colour.name);
      identity.append(marker);
    }
    cell.append(identity);
    return cell;
  }

  function formatStat(value) {
    if (value == null || value === "") {
      return null;
    }
    const number = Number(value);
    return Number.isFinite(number) ? number.toLocaleString() : null;
  }

  function formatPlayerResult(player) {
    if (player.spectator) {
      return "Spectator";
    }

    const result = player.summary && String(player.summary.result).toLowerCase();
    if (result === "winner") {
      return "Won";
    }
    if (result === "loser") {
      return "Lost";
    }
    if (result === "draw") {
      return "Draw";
    }
    return null;
  }

  function playerStat(player, key) {
    const value = player.summary && player.summary[key];
    if (value == null || value === "") {
      return null;
    }
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  const playerAwardGuide = [
    ["🏆", "Match MVP", "Highest recorded match score, including zero or negative scores. Ties share the award."],
    ["🎯", "Slayer", "Destroyed the most enemy units, based on recorded unit kills. Own unit losses and structures destroyed do not count. Ties share the award."],
    ["🔥", "Flawless Combat", "Most recorded kills with exactly zero recorded unit losses, minimum 25 kills."],
    ["💥", "Demolition Expert", "Most recorded structures destroyed."],
    ["⚙️", "War Factory", "Most recorded units built."],
    ["🏗️", "Master engineer", "Most recorded structures built."],
    ["🧪", "Mad scientist", "Highest recorded research-lab activity percentage, with at least 10 research topics completed. Requires replay-engine lab telemetry; ties share the award."],
    ["⚔️", "Combat veteran", "Best recorded kills-to-units-lost ratio, with at least 25 unit losses. Both statistics must be known."],
    ["🛡️", "Supreme Force", "Most recorded units remaining at the verified match end. Early leavers are excluded."],
    ["🏰", "Fortress Keeper", "Most structures remaining at the end."],
    ["🏭", "Production Powerhouse", "Most units and structures produced in total."],
    ["☄️", "Total Destruction", "Highest combined unit kills and structures destroyed."],
    ["⚡", "Power Hoarder", "Most power remaining at the end."],
    ["🩸", "Costly Victory", "Winning player who lost the most units."],
    ["🔥", "Last Stand", "Losing player with the most units and structures remaining."],
    ["💀", "Glass Cannon", "Highest combined kills and unit losses rating."],
    ["🧱", "Camper Hill", "Most structures lost. Counts destroyed buildings, not damage absorbed."],
    ["♻️", "Efficient Builder", "Best remaining-assets share among players who produced at least 50 assets."],
    ["🧹", "Rat Hunter", "Won with zero recorded structure losses and at least 25 structures built or remaining. Requires verified match-end participation."],
    ["🩹", "No Soldier Left Behind", "Highest remaining units / (remaining + lost units), with at least 25 total units and verified match-end participation. Both statistics must be known."],
    ["🏯", "Hold the Line", "Highest remaining structures / (remaining + lost structures), minimum 25 total structures. Requires known statistics and verified match-end participation."],
    ["🗡️", "Siege expert", "Best recorded structures-destroyed-to-units-lost ratio, with at least 25 unit losses. Both statistics must be known."],
    ["📈", "Score Efficiency", "Best score per produced asset among players with at least 50 produced assets."],
    ["⚖️", "Balanced Commander", "Strongest balance across combat, production, research, and survival."],
    ["🧨", "Gladiator", "Winning player with the most combined unit and structure losses."],
    ["💎", "Untouchable", "Fewest unit losses among the match's major combatants."],
    ["🚀", "Made in China", "Largest gap between total production and assets remaining."],
    ["🧠", "Research Efficiency", "Best research-to-structures-built ratio with at least 25 structures built."],
    ["⭐", "Team MVP", "Highest recorded score on a fixed team with at least two non-spectator players. Includes negative scores and shared ties; disabled for FFA and solo teams."],
    ["👑", "Team Carry", "Largest share of the team's total score."],
    ["🦅", "Team Slayer", "Largest share of the team's total kills."],
    ["🎁", "Brother in Arms", "Most valid recorded teammate gift commands. Excludes self-gifts, enemies, spectators, unknown recipients, empty asset/power gifts, and autogame commands. Fixed teams only."],
    ["🤝", "Team Support", "Most distinct teammates addressed by valid recorded gift commands. Fixed teams only."],
    ["🔬", "Research Sprinter", "First recorded research start across all non-spectator players, even without summary statistics. Withheld if research decoding or relevant timestamps are incomplete."],
    ["🏭", "Early Industrialist", "First recorded manufacturing order across all non-spectator players, even without summary statistics. Withheld if production decoding or relevant timestamps are incomplete."],
    ["⚔️", "First Mobilization", "Issued the first attack order."],
    ["🗺️", "Most Aggressive", "Issued the most attack orders."],
    ["🧱", "Defensive Commander", "Issued the most guard, hold, patrol, and repair orders."],
    ["⏱️", "Endurance Award", "No recorded departure through the end of a fully decoded match. Not awarded when departure history is incomplete."],
    ["🚪", "Last to Leave", "Latest recorded departure from the match."],
    ["📡", "Field Coordinator", "Most support gifts and coordination orders combined."]
  ];

  let playerAwardsGuideDialog = null;

  function openPlayerAwardsGuide() {
    if (!playerAwardsGuideDialog) {
      const dialog = document.createElement("dialog");
      dialog.className = "replay-awards-guide";
      dialog.setAttribute("aria-labelledby", "replayAwardsGuideTitle");

      const panel = document.createElement("div");
      panel.className = "replay-awards-guide-panel";

      const header = document.createElement("header");
      header.className = "replay-awards-guide-header";
      const title = document.createElement("h3");
      title.id = "replayAwardsGuideTitle";
      title.textContent = "Awards guide";
      const close = document.createElement("button");
      close.className = "replay-awards-guide-close";
      close.type = "button";
      close.textContent = "Close";
      close.addEventListener("click", () => dialog.close());
      header.append(title, close);

      const list = document.createElement("div");
      list.className = "replay-awards-guide-list";
      playerAwardGuide.forEach(([icon, label, description]) => {
        const item = document.createElement("article");
        item.className = "replay-awards-guide-item";
        const awardIcon = document.createElement("span");
        awardIcon.className = "replay-awards-guide-icon";
        awardIcon.textContent = icon;
        awardIcon.setAttribute("aria-hidden", "true");
        const copy = document.createElement("span");
        copy.className = "replay-awards-guide-copy";
        const name = document.createElement("strong");
        name.textContent = label;
        const explanation = document.createElement("small");
        explanation.textContent = description;
        copy.append(name, explanation);
        item.append(awardIcon, copy);
        list.append(item);
      });

      panel.append(header, list);
      dialog.append(panel);
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
      });
      document.body.append(dialog);
      playerAwardsGuideDialog = dialog;
    }

    if (!playerAwardsGuideDialog.open) playerAwardsGuideDialog.showModal();
  }

  function createPlayerAwardsHeader() {
    const header = createHeaderCell("Awards", { rowSpan: 2 });
    const help = document.createElement("button");
    help.className = "replay-awards-help";
    help.type = "button";
    help.textContent = "?";
    help.setAttribute("aria-label", "Show all awards and explanations");
    help.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      openPlayerAwardsGuide();
    });
    header.append(help);
    return header;
  }

  function hasCompletePlayerDepartureHistory(extraction) {
    const duration = extraction.match?.elapsedMilliseconds;
    const types = extraction.messages?.types;
    return Number.isFinite(duration) && duration > 0
      && Array.isArray(types)
      && types.every((message) => Number(message.type) !== 121 || (
        Number(message.decodeErrors) === 0
        && Number(message.decodedEvents) === Number(message.count)
      ));
  }

  function getPlayerDepartures(players, events) {
    const departures = new Map();
    const positionKey = (value) => value == null || value === "" ? null : Number(value);
    const playersByPosition = new Map(players
      .filter((player) => Number.isFinite(positionKey(player.position)))
      .map((player) => [positionKey(player.position), player]));
    players.forEach((player) => {
      const time = playerStat(player, "playerLeftGameTime");
      if (time != null && time >= 0) departures.set(player, time);
    });
    events.forEach((event) => {
      if (Number(event.messageType) !== 121
        && !(event.category === "Player" && event.action === "Player left")) return;
      const player = playersByPosition.get(positionKey(event.player));
      if (!player) return;
      const time = event.time == null || event.time === "" ? null : Number(event.time);
      const validTime = Number.isFinite(time) && time >= 0 ? time : null;
      // Even an untimed departure rules out Endurance. Keep the earliest known
      // departure if replay events are duplicated or summary data disagrees.
      const previous = departures.get(player);
      departures.set(player, previous == null ? validTime
        : validTime == null ? previous : Math.min(previous, validTime));
    });
    return departures;
  }

  function calculatePlayerAwards(players, events = [], departureHistoryComplete = false, match = {}, messageTypes = null) {
    const awardsByPlayer = new Map(players.map((player) => [player, []]));
    const competitors = players.filter((player) => (
      !player.spectator && player.summary && (
        !player.summary.partialStats || player.summary.statsSource === "replay-engine"
      )
    ));
    const number = (value) => Number(value).toLocaleString();
    const stat = (player, key) => playerStat(player, key) || 0;
    // Step-one awards require actual statistics; unknown is not a zero score,
    // a perfect survival record, or a valid ratio denominator.
    const recordedAwardStat = (player, key) => {
      const raw = player.summary?.[key];
      if ((typeof raw !== "number" && typeof raw !== "string")
        || String(raw).trim() === "") return null;
      const value = playerStat(player, key);
      if (value == null) return null;
      return key === "score" || (Number.isInteger(value) && value >= 0) ? value : null;
    };
    const awardTeam = (player) => {
      const raw = player.team;
      if ((typeof raw !== "number" && typeof raw !== "string")
        || String(raw).trim() === "") return null;
      const team = Number(raw);
      return Number.isInteger(team) && team >= 0 ? team : null;
    };
    const teamRoster = players.filter((player) => !player.spectator && awardTeam(player) != null);
    const fixedTeams = [2, 3].includes(Number(match?.alliance));
    const departures = getPlayerDepartures(competitors, events);
    const atMatchEnd = (player) => departureHistoryComplete && !departures.has(player);
    const isWinner = (player) => formatPlayerResult(player) === "Won";
    const isLoser = (player) => formatPlayerResult(player) === "Lost";
    const totalBuilt = (player) => stat(player, "droidsBuilt") + stat(player, "structuresBuilt");
    const totalRemaining = (player) => stat(player, "remainingDroids") + stat(player, "remainingStructures");
    const totalDestruction = (player) => stat(player, "kills") + stat(player, "structuresDestroyed");
    const totalLost = (player) => stat(player, "droidsLost") + stat(player, "structuresLost");

    const giveAward = (player, icon, label, details) => {
      awardsByPlayer.get(player).push({ icon, label, details });
    };

    const addTopAward = ({ icon, label, candidates = competitors, value, details, allowNonPositive = false }) => {
      const scored = candidates
        .map((player) => ({ player, value: value(player) }))
        .filter((entry) => entry.value != null && entry.value !== "")
        .map((entry) => ({ ...entry, value: Number(entry.value) }))
        .filter((entry) => Number.isFinite(entry.value));
      if (!scored.length) {
        return;
      }

      const bestValue = Math.max(...scored.map((entry) => entry.value));
      if (!allowNonPositive && bestValue <= 0) {
        return;
      }

      scored
        .filter((entry) => entry.value === bestValue)
        .forEach((entry) => {
          awardsByPlayer.get(entry.player).push({
            icon,
            label,
            details: details(entry.player, entry.value)
          });
        });
    };

    const addBottomAward = ({ icon, label, candidates = competitors, value, details }) => {
      const scored = candidates
        .map((player) => ({ player, value: Number(value(player)) }))
        .filter((entry) => Number.isFinite(entry.value) && entry.value >= 0);
      if (!scored.length) {
        return;
      }

      const bestValue = Math.min(...scored.map((entry) => entry.value));
      scored
        .filter((entry) => entry.value === bestValue)
        .forEach((entry) => giveAward(entry.player, icon, label, details(entry.player, entry.value)));
    };

    addTopAward({
      icon: "🏆",
      label: "Match MVP",
      value: (player) => recordedAwardStat(player, "score"),
      allowNonPositive: true,
      details: (player) => `Highest recorded score: ${number(recordedAwardStat(player, "score"))}`
    });
    addTopAward({
      icon: "🎯",
      label: "Slayer",
      value: (player) => recordedAwardStat(player, "kills"),
      details: (player) => `Most enemy units destroyed: ${number(recordedAwardStat(player, "kills"))}`
    });
    addTopAward({
      icon: "🔥",
      label: "Flawless Combat",
      candidates: competitors.filter((player) => (
        recordedAwardStat(player, "kills") >= 25 && recordedAwardStat(player, "droidsLost") === 0
      )),
      value: (player) => recordedAwardStat(player, "kills"),
      details: (player) => `${number(stat(player, "kills"))} kills without losing a unit`
    });
    addTopAward({
      icon: "💥",
      label: "Demolition Expert",
      value: (player) => recordedAwardStat(player, "structuresDestroyed"),
      details: (player) => `Most structures destroyed: ${number(stat(player, "structuresDestroyed"))}`
    });
    addTopAward({
      icon: "⚙️",
      label: "War Factory",
      value: (player) => recordedAwardStat(player, "droidsBuilt"),
      details: (player) => `Most units built: ${number(stat(player, "droidsBuilt"))}`
    });
    addTopAward({
      icon: "🏗️",
      label: "Master engineer",
      value: (player) => recordedAwardStat(player, "structuresBuilt"),
      details: (player) => `Most structures built: ${number(stat(player, "structuresBuilt"))}`
    });
    const researchActivity = calculateResearchActivity(competitors, events, match?.elapsedMilliseconds);
    addTopAward({
      icon: "🧪",
      label: "Mad scientist",
      candidates: competitors.filter((player) => recordedAwardStat(player, "researchComplete") >= 10),
      value: (player) => researchActivity.get(player),
      allowNonPositive: true,
      details: (player, value) => `Highest recorded research-lab activity: ${value.toFixed(2)}% (${number(recordedAwardStat(player, "researchComplete"))} topics completed; minimum 10)`
    });
    addTopAward({
      icon: "⚔️",
      label: "Combat veteran",
      candidates: competitors.filter((player) => recordedAwardStat(player, "kills") != null
        && recordedAwardStat(player, "droidsLost") >= 25),
      value: (player) => recordedAwardStat(player, "kills") / recordedAwardStat(player, "droidsLost"),
      details: (player, value) => `Best kills-to-units-lost ratio: ${value.toFixed(2)}`
    });
    addTopAward({
      icon: "🛡️",
      label: "Supreme Force",
      candidates: competitors.filter(atMatchEnd),
      value: (player) => recordedAwardStat(player, "remainingDroids"),
      details: (player) => `Most units remaining: ${number(stat(player, "remainingDroids"))}`
    });
    addTopAward({
      icon: "🏰",
      label: "Fortress Keeper",
      value: (player) => stat(player, "remainingStructures"),
      details: (player) => `Most structures remaining: ${number(stat(player, "remainingStructures"))}`
    });
    addTopAward({
      icon: "🏭",
      label: "Production Powerhouse",
      value: totalBuilt,
      details: (player) => `Most total production: ${number(totalBuilt(player))}`
    });
    addTopAward({
      icon: "☄️",
      label: "Total Destruction",
      value: totalDestruction,
      details: (player) => `Kills plus structures destroyed: ${number(totalDestruction(player))}`
    });
    addTopAward({
      icon: "⚡",
      label: "Power Hoarder",
      value: (player) => stat(player, "power"),
      details: (player) => `Most power remaining: ${number(stat(player, "power"))}`
    });
    addTopAward({
      icon: "🩸",
      label: "Costly Victory",
      candidates: competitors.filter(isWinner),
      value: (player) => stat(player, "droidsLost"),
      details: (player) => `Winner with most units lost: ${number(stat(player, "droidsLost"))}`
    });
    addTopAward({
      icon: "🔥",
      label: "Last Stand",
      candidates: competitors.filter(isLoser),
      value: totalRemaining,
      details: (player) => `Losing player with most assets remaining: ${number(totalRemaining(player))}`
    });
    addTopAward({
      icon: "💀",
      label: "Glass Cannon",
      value: (player) => stat(player, "kills") * stat(player, "droidsLost"),
      details: (player) => `${number(stat(player, "kills"))} kills with ${number(stat(player, "droidsLost"))} units lost`
    });
    addTopAward({
      icon: "🧱",
      label: "Camper Hill",
      value: (player) => stat(player, "structuresLost"),
      details: (player) => `Most structures lost: ${number(stat(player, "structuresLost"))}`
    });
    addTopAward({
      icon: "♻️",
      label: "Efficient Builder",
      candidates: competitors.filter((player) => totalBuilt(player) >= 50),
      value: (player) => totalRemaining(player) / totalBuilt(player),
      details: (player, value) => `Best remaining-assets-to-production ratio: ${(value * 100).toFixed(1)}%`
    });
    competitors
      .filter((player) => isWinner(player) && atMatchEnd(player)
        && recordedAwardStat(player, "structuresLost") === 0
        && (recordedAwardStat(player, "structuresBuilt") >= 25
          || recordedAwardStat(player, "remainingStructures") >= 25))
      .forEach((player) => giveAward(player, "🧹", "Rat Hunter", "Won with zero recorded structure losses and at least 25 structures built or remaining"));
    addTopAward({
      icon: "🩹",
      label: "No Soldier Left Behind",
      candidates: competitors.filter((player) => departureHistoryComplete && !departures.has(player)
        && recordedAwardStat(player, "remainingDroids") != null
        && recordedAwardStat(player, "droidsLost") != null
        && recordedAwardStat(player, "remainingDroids") + recordedAwardStat(player, "droidsLost") >= 25),
      value: (player) => recordedAwardStat(player, "remainingDroids") / (
        recordedAwardStat(player, "remainingDroids") + recordedAwardStat(player, "droidsLost")
      ),
      details: (player, value) => `Best unit survival share: ${(value * 100).toFixed(1)}%`
    });
    addTopAward({
      icon: "🏯",
      label: "Hold the Line",
      candidates: competitors.filter((player) => atMatchEnd(player)
        && recordedAwardStat(player, "remainingStructures") != null
        && recordedAwardStat(player, "structuresLost") != null
        && recordedAwardStat(player, "remainingStructures") + recordedAwardStat(player, "structuresLost") >= 25),
      value: (player) => recordedAwardStat(player, "remainingStructures") / (
        recordedAwardStat(player, "remainingStructures") + recordedAwardStat(player, "structuresLost")
      ),
      details: (player, value) => `Best structure survival share: ${(value * 100).toFixed(1)}%`
    });
    addTopAward({
      icon: "🗡️",
      label: "Siege expert",
      candidates: competitors.filter((player) => recordedAwardStat(player, "structuresDestroyed") != null
        && recordedAwardStat(player, "droidsLost") >= 25),
      value: (player) => recordedAwardStat(player, "structuresDestroyed") / recordedAwardStat(player, "droidsLost"),
      details: (player, value) => `Best structures-destroyed-to-units-lost ratio: ${value.toFixed(2)}`
    });
    addTopAward({
      icon: "📈",
      label: "Score Efficiency",
      candidates: competitors.filter((player) => totalBuilt(player) >= 50 && stat(player, "score") > 0),
      value: (player) => stat(player, "score") / totalBuilt(player),
      details: (player, value) => `Best score per produced asset: ${number(Math.round(value))}`
    });

    const balancedMaxima = {
      kills: Math.max(...competitors.map((player) => stat(player, "kills")), 1),
      production: Math.max(...competitors.map(totalBuilt), 1),
      research: Math.max(...competitors.map((player) => stat(player, "researchComplete")), 1),
      survival: Math.max(...competitors.map(totalRemaining), 1)
    };
    addTopAward({
      icon: "⚖️",
      label: "Balanced Commander",
      value: (player) => Math.min(
        stat(player, "kills") / balancedMaxima.kills,
        totalBuilt(player) / balancedMaxima.production,
        stat(player, "researchComplete") / balancedMaxima.research,
        totalRemaining(player) / balancedMaxima.survival
      ),
      details: (player, value) => `Strongest balanced combat, production, research, and survival rating: ${(value * 100).toFixed(1)}%`
    });
    addTopAward({
      icon: "🧨",
      label: "Gladiator",
      candidates: competitors.filter(isWinner),
      value: totalLost,
      details: (player) => `Winner with most combined losses: ${number(totalLost(player))}`
    });

    const meaningfulKillThreshold = Math.max(
      50,
      Math.ceil(Math.max(...competitors.map((player) => stat(player, "kills")), 0) * 0.25)
    );
    addBottomAward({
      icon: "💎",
      label: "Untouchable",
      candidates: competitors.filter((player) => stat(player, "kills") >= meaningfulKillThreshold),
      value: (player) => stat(player, "droidsLost"),
      details: (player) => `Fewest unit losses among major combatants: ${number(stat(player, "droidsLost"))}`
    });
    addTopAward({
      icon: "🚀",
      label: "Made in China",
      value: (player) => Math.max(0, totalBuilt(player) - totalRemaining(player)),
      details: (player) => `Production exceeded remaining assets by ${number(Math.max(0, totalBuilt(player) - totalRemaining(player)))}`
    });
    addTopAward({
      icon: "🧠",
      label: "Research Efficiency",
      candidates: competitors.filter((player) => stat(player, "structuresBuilt") >= 25),
      value: (player) => stat(player, "researchComplete") / stat(player, "structuresBuilt"),
      details: (player, value) => `Best research-to-structures-built ratio: ${value.toFixed(2)}`
    });

    const teams = new Map();
    competitors.forEach((player) => {
      const team = Number(player.team);
      if (!teams.has(team)) {
        teams.set(team, []);
      }
      teams.get(team).push(player);
    });
    teams.forEach((teamPlayers, team) => {
      const teamScore = teamPlayers.reduce((sum, player) => sum + Math.max(0, stat(player, "score")), 0);
      const teamKills = teamPlayers.reduce((sum, player) => sum + stat(player, "kills"), 0);
      if (fixedTeams && Number.isInteger(team) && team >= 0
        && teamRoster.filter((player) => awardTeam(player) === team).length >= 2) {
        addTopAward({
          icon: "⭐",
          label: "Team MVP",
          candidates: teamPlayers.filter((player) => awardTeam(player) === team),
          value: (player) => recordedAwardStat(player, "score"),
          allowNonPositive: true,
          details: (player) => `Highest recorded score on team ${team}: ${number(recordedAwardStat(player, "score"))}`
        });
      }
      addTopAward({
        icon: "👑",
        label: "Team Carry",
        candidates: teamPlayers,
        value: (player) => teamScore > 0 ? Math.max(0, stat(player, "score")) / teamScore : 0,
        details: (player, value) => `Largest share of team ${team}'s score: ${(value * 100).toFixed(1)}%`
      });
      addTopAward({
        icon: "🦅",
        label: "Team Slayer",
        candidates: teamPlayers,
        value: (player) => teamKills > 0 ? stat(player, "kills") / teamKills : 0,
        details: (player, value) => `Largest share of team ${team}'s kills: ${(value * 100).toFixed(1)}%`
      });
    });

    const eventIndex = (raw) => {
      if ((typeof raw !== "number" && typeof raw !== "string")
        || String(raw).trim() === "") return null;
      const value = Number(raw);
      return Number.isInteger(value) && value >= 0 ? value : null;
    };
    const eventTime = (event) => {
      const raw = event.time;
      if ((typeof raw !== "number" && typeof raw !== "string")
        || String(raw).trim() === "") return null;
      const value = Number(raw);
      return Number.isFinite(value) && value >= 0 ? value : null;
    };
    const allPlayersByPosition = new Map(players
      .filter((player) => eventIndex(player.position) != null)
      .map((player) => [eventIndex(player.position), player]));
    const eventPlayers = [...allPlayersByPosition.values()].filter((player) => !player.spectator);
    const playerForEvent = (event) => allPlayersByPosition.get(eventIndex(event.player));
    // Recorded commands remain countable without a timestamp or summary stats.
    // Time-based achievements use a separate, stricter validation path below.
    const countableEvents = events.filter((event) => {
      const player = playerForEvent(event);
      return player && !player.spectator;
    });
    const completeEventType = (type) => Number.isFinite(match?.elapsedMilliseconds)
      && match.elapsedMilliseconds > 0 && Array.isArray(messageTypes)
      && messageTypes.every((message) => Number(message.type) !== type || (
        Number(message.decodeErrors) === 0 && Number(message.decodedEvents) === Number(message.count)
      ));
    const countEvents = (predicate) => {
      const counts = new Map(eventPlayers.map((player) => [player, 0]));
      countableEvents.filter(predicate).forEach((event) => {
        const player = playerForEvent(event);
        counts.set(player, counts.get(player) + 1);
      });
      return counts;
    };
    const addCountAward = (icon, label, predicate, details) => {
      const counts = countEvents(predicate);
      addTopAward({
        icon,
        label,
        candidates: eventPlayers,
        value: (player) => counts.get(player) || 0,
        details: (player, value) => details(player, value)
      });
    };
    const addEarliestEventAward = (icon, label, predicate, details, messageType = null) => {
      if (messageType != null && !completeEventType(messageType)) return;
      const candidates = messageType == null ? countableEvents : events.filter((event) => (
        !playerForEvent(event)?.spectator
      ));
      const matching = candidates.filter(predicate);
      if (!matching.length) {
        return;
      }
      if (messageType != null && matching.some((event) => (
        !playerForEvent(event) || eventTime(event) == null
      ))) return;
      const timed = matching.filter((event) => eventTime(event) != null);
      if (!timed.length) return;
      const earliestTime = timed.reduce((earliest, event) => Math.min(earliest, eventTime(event)), Infinity);
      const awarded = new Set();
      timed
        .filter((event) => eventTime(event) === earliestTime)
        .forEach((event) => {
          const player = playerForEvent(event);
          if (!awarded.has(player)) {
            awarded.add(player);
            giveAward(player, icon, label, details(event, earliestTime));
          }
        });
    };

    const gifts = countableEvents.filter((event) => {
      if (!fixedTeams || event.category !== "Gift") return false;
      const sender = playerForEvent(event);
      const recipient = allPlayersByPosition.get(eventIndex(event.data?.to));
      const giftType = eventIndex(event.data?.giftType);
      if (!recipient || recipient.spectator || sender === recipient
        || eventIndex(event.data?.from) !== eventIndex(sender.position)
        || awardTeam(sender) == null || awardTeam(sender) !== awardTeam(recipient)
        || ![1, 2, 3, 4, 5].includes(giftType)) return false;
      // Asset and power gift messages must identify an object or positive value.
      return ![2, 4, 5].includes(giftType) || eventIndex(event.data?.objectId) > 0;
    });
    const validGifts = new Set(gifts);
    addCountAward(
      "🎁",
      "Brother in Arms",
      (event) => validGifts.has(event),
      (player, value) => `Most valid recorded teammate gifts: ${number(value)}`
    );
    const giftRecipients = new Map(eventPlayers.map((player) => [player, new Set()]));
    gifts.forEach((event) => {
      giftRecipients.get(playerForEvent(event)).add(Number(event.data && event.data.to));
    });
    addTopAward({
      icon: "🤝",
      label: "Team Support",
      candidates: eventPlayers,
      value: (player) => giftRecipients.get(player).size,
      details: (player, value) => `Helped the most distinct players: ${number(value)}`
    });
    addEarliestEventAward(
      "🔬",
      "Research Sprinter",
      (event) => event.category === "Research" && event.action === "Research started",
      (event, time) => `Started the match's first recorded research at ${formatDuration(time)}`,
      114
    );
    addEarliestEventAward(
      "🏭",
      "Early Industrialist",
      (event) => event.category === "Production" && event.action === "Manufacture",
      (event, time) => `Issued the first manufacturing order at ${formatDuration(time)}`,
      113
    );
    const attackActions = new Set(["Attack", "Attack target"]);
    addEarliestEventAward(
      "⚔️",
      "First Mobilization",
      (event) => event.category === "Droid order" && attackActions.has(event.action),
      (event, time) => `Issued the first attack order at ${formatDuration(time)}`
    );
    addCountAward(
      "🗺️",
      "Most Aggressive",
      (event) => event.category === "Droid order" && attackActions.has(event.action),
      (player, value) => `Most attack orders issued: ${number(value)}`
    );
    const defensiveActions = new Set([
      "Guard",
      "Hold",
      "Patrol",
      "Repair droid",
      "Repair structure",
      "Return to repair",
      "Return to specified repair"
    ]);
    addCountAward(
      "🧱",
      "Defensive Commander",
      (event) => event.category === "Droid order" && defensiveActions.has(event.action),
      (player, value) => `Most defensive orders issued: ${number(value)}`
    );
    competitors
      .filter((player) => departureHistoryComplete && !departures.has(player))
      .forEach((player) => giveAward(player, "⏱️", "Endurance Award", "No recorded departure through the end of the match"));
    addTopAward({
      icon: "🚪",
      label: "Last to Leave",
      candidates: competitors.filter((player) => departures.get(player) != null),
      value: (player) => departures.get(player),
      details: (player, value) => `Latest recorded departure: ${formatDuration(value)}`
    });
    const coordinationActions = new Set(["Help build", "Fire support", "Commander support", "Guard"]);
    addCountAward(
      "📡",
      "Field Coordinator",
      (event) => validGifts.has(event) || (
        event.category === "Droid order" && coordinationActions.has(event.action)
      ),
      (player, value) => `Most support gifts and coordination orders: ${number(value)}`
    );

    return awardsByPlayer;
  }

  function createPlayerAwardsCell(awards) {
    const cell = document.createElement("td");
    if (!awards || !awards.length) {
      cell.textContent = "—";
      return cell;
    }

    const list = document.createElement("span");
    list.className = "replay-player-awards";
    awards.forEach((award) => {
      const icon = document.createElement("span");
      icon.className = "replay-player-award";
      icon.textContent = award.icon;
      const description = `${award.label} — ${award.details}`;
      setFixedTooltip(icon, description);
      icon.setAttribute("aria-label", description);
      icon.tabIndex = 0;
      list.append(icon);
    });
    cell.append(list);
    return cell;
  }

  function createPlayerStory(player, players, events, researchActivity) {
    if (player.spectator) {
      return `${player.name} observed the match from slot ${player.position} and did not participate in the recorded combat.`;
    }

    const stats = player.summary || {};
    if (stats.statsSource === "replay-snapshot") {
      return `${player.name}: statistics recorded at ${formatDuration(stats.sampledAtMilliseconds)}. These are sampled counters, not verified final totals. The final outcome is unknown.`;
    }
    if (stats.statsSource === "arc-publication") {
      const facts = [stats.result ? formatPlayerResult(player) : "Result unavailable"];
      if (stats.score != null) facts.push(`Score: ${formatStat(stats.score)}`);
      if (stats.kills != null) facts.push(`Kills: ${formatStat(stats.kills)}`);
      return `${facts.join(" · ")}. From the published Arc Mod summary.`;
    }
    const partialStats = Boolean(stats.partialStats);
    const result = formatPlayerResult(player);
    const score = formatStat(stats.score) || "an unrecorded score";
    const variants = {
      Won: ["secured victory", "emerged victorious", "finished on the winning side"],
      Lost: ["fought on the defeated side", "continued the campaign despite defeat", "saw the campaign end in defeat"],
      Draw: ["finished the match in a draw"]
    };
    const outcomeOptions = variants[result] || ["completed the match"];
    const outcome = outcomeOptions[Math.abs(Number(player.position) || 0) % outcomeOptions.length];
    const kills = playerStat(player, "kills") || 0;
    const unitsBuilt = playerStat(player, "droidsBuilt") || 0;
    const unitsLost = playerStat(player, "droidsLost") || 0;
    const unitsAlive = playerStat(player, "remainingDroids") || 0;
    const structuresBuilt = playerStat(player, "structuresBuilt") || 0;
    const structuresLost = playerStat(player, "structuresLost") || 0;
    const structuresDestroyed = playerStat(player, "structuresDestroyed") || 0;
    const structuresAlive = playerStat(player, "remainingStructures") || 0;
    const research = playerStat(player, "researchComplete");
    const number = (value) => Number(value).toLocaleString();
    const competitors = players.filter((item) => !item.spectator && item.summary);
    const highestKills = Math.max(...competitors.map((item) => playerStat(item, "kills") || 0), 0);
    const highestProduction = Math.max(...competitors.map((item) => playerStat(item, "droidsBuilt") || 0), 0);
    const highestConstruction = Math.max(...competitors.map((item) => playerStat(item, "structuresBuilt") || 0), 0);
    const highestDemolition = Math.max(...competitors.map((item) => playerStat(item, "structuresDestroyed") || 0), 0);
    const story = [`${player.name} ${outcome} with a final score of ${score}.`];

    if (kills === highestKills && kills > 0) {
      story.push(
        `They led the battlefield with ${number(kills)} kills after building ${number(unitsBuilt)} units and losing ${number(unitsLost)}.`
      );
    } else if (unitsBuilt === highestProduction && unitsBuilt > 0) {
      story.push(
        `Their war machine produced a match-leading ${number(unitsBuilt)} units, converting them into ${number(kills)} kills at the cost of ${number(unitsLost)} losses.`
      );
    } else if (unitsLost > 0 && kills / unitsLost >= 2) {
      story.push(
        `They fought efficiently, recording ${number(kills)} kills from ${number(unitsBuilt)} produced units while losing ${number(unitsLost)}.`
      );
    } else if (unitsLost > 0) {
      story.push(
        `They fought a costly war of attrition, building ${number(unitsBuilt)} units, recording ${number(kills)} kills, and losing ${number(unitsLost)}.`
      );
    } else {
      story.push(`They built ${number(unitsBuilt)} units and recorded ${number(kills)} kills without a recorded unit loss.`);
    }

    if (partialStats) {
      story.push(
        `The source records ${number(structuresDestroyed)} enemy structures destroyed; final structure and surviving-unit totals are unavailable.`
      );
    } else if (structuresBuilt === highestConstruction && structuresBuilt > 0) {
      story.push(
        `Industrial expansion defined their campaign: ${number(structuresBuilt)} structures were built, ${number(structuresDestroyed)} were destroyed, and ${number(structuresAlive)} remained.`
      );
    } else if (structuresDestroyed === highestDemolition && structuresDestroyed > 0) {
      story.push(
        `Their siege campaign destroyed a match-leading ${number(structuresDestroyed)} structures; ${number(unitsAlive)} units and ${number(structuresAlive)} structures survived.`
      );
    } else if (structuresLost === 0 && structuresBuilt > 0) {
      story.push(
        `Their base remained intact, with all ${number(structuresAlive)} surviving structures supporting an army of ${number(unitsAlive)} units at the end.`
      );
    } else {
      story.push(
        `Their forces destroyed ${number(structuresDestroyed)} structures while their industry built ${number(structuresBuilt)}; ${number(unitsAlive)} units and ${number(structuresAlive)} structures remained at the end.`
      );
    }

    const attackActions = new Set(["Attack", "Attack target"]);
    const playerEvents = events.filter((event) => Number(event.player) === Number(player.position));
    const attackEvents = playerEvents.filter((event) => (
      event.category === "Droid order" && attackActions.has(event.action)
    ));
    const giftCount = playerEvents.filter((event) => event.category === "Gift").length;
    const activity = [];
    if (attackEvents.length) {
      const firstAttack = Math.min(...attackEvents.map((event) => Number(event.time)).filter(Number.isFinite));
      activity.push(
        Number.isFinite(firstAttack)
          ? `${number(attackEvents.length)} attack orders beginning at ${formatDuration(firstAttack)}`
          : `${number(attackEvents.length)} attack orders`
      );
    }
    if (giftCount) {
      activity.push(`${number(giftCount)} gifts to other players`);
    }
    if (activity.length) {
      story.push(`The replay records ${activity.join(" and ")}.`);
    }

    if (research != null && researchActivity != null) {
      story.push(`They completed ${number(research)} research topics with an estimated ${researchActivity.toFixed(2)}% research-lab activity.`);
    }

    return story.join(" ");
  }

  function createPlayerNameCell(player, story) {
    const cell = document.createElement("td");
    const name = document.createElement("span");
    name.className = "replay-player-story replay-tooltip";
    name.textContent = player.name;
    name.dataset.tooltip = story;
    name.setAttribute("aria-label", `${player.name}. ${story}`);
    name.tabIndex = 0;
    name.addEventListener("mouseenter", () => showPlayerStory(name));
    name.addEventListener("mouseleave", hidePlayerStory);
    name.addEventListener("focus", () => showPlayerStory(name));
    name.addEventListener("blur", hidePlayerStory);
    cell.append(name);
    return cell;
  }

  function showPlayerStory(target) {
    const row = target.closest("tr");
    const statsCell = row && row.cells[2];
    if (!row || !statsCell) {
      return;
    }

    playerStoryPopup.textContent = target.dataset.tooltip;
    playerStoryPopup.hidden = false;

    const rowRect = row.getBoundingClientRect();
    const statsRect = statsCell.getBoundingClientRect();
    const popupRect = playerStoryPopup.getBoundingClientRect();
    const left = Math.min(
      Math.max(16, statsRect.left),
      window.innerWidth - popupRect.width - 16
    );
    const top = Math.min(
      Math.max(16, rowRect.top + ((rowRect.height - popupRect.height) / 2)),
      window.innerHeight - popupRect.height - 16
    );

    playerStoryPopup.style.left = `${left}px`;
    playerStoryPopup.style.top = `${top}px`;
  }

  function hidePlayerStory() {
    playerStoryPopup.hidden = true;
  }

  function showBattlefieldPlayerTooltip(button, anchor) {
    battlefieldPlayerTooltip.textContent = button.dataset.tooltip || "";
    battlefieldPlayerTooltip.hidden = false;
    const anchorRect = anchor.getBoundingClientRect();
    const tooltipRect = battlefieldPlayerTooltip.getBoundingClientRect();
    const showBelow = anchorRect.top < tooltipRect.height + 14;
    const left = Math.min(
      Math.max(12, anchorRect.left + anchorRect.width / 2 - tooltipRect.width / 2),
      window.innerWidth - tooltipRect.width - 12
    );
    const top = showBelow
      ? anchorRect.bottom + 10
      : anchorRect.top - tooltipRect.height - 10;
    battlefieldPlayerTooltip.classList.toggle("is-below", showBelow);
    battlefieldPlayerTooltip.style.left = `${left}px`;
    battlefieldPlayerTooltip.style.top = `${top}px`;
  }

  function hideBattlefieldPlayerTooltip() {
    battlefieldPlayerTooltip.hidden = true;
  }

  window.addEventListener("scroll", hidePlayerStory, true);
  window.addEventListener("resize", hidePlayerStory);
  window.addEventListener("scroll", hideBattlefieldPlayerTooltip, true);
  window.addEventListener("resize", hideBattlefieldPlayerTooltip);

  function calculateResearchActivity(players, events, matchDuration) {
    return new Map(players.map((player) => {
      if (player.spectator) return [player, null];
      const recorded = player.recordedResearchPercent ?? null;
      if (!["replay-engine", "replay-snapshot"].includes(player.summary?.statsSource)) {
        return [player, recorded];
      }
      const hasRecordedValue = (key) => {
        const raw = player.summary[key];
        return (typeof raw === "number" || typeof raw === "string") && String(raw).trim() !== "";
      };
      if (!hasRecordedValue("labResearchPerformance") || !hasRecordedValue("labResearchPotential")) {
        return [player, recorded];
      }
      const performance = playerStat(player, "labResearchPerformance");
      const potential = playerStat(player, "labResearchPotential");
      if (performance != null && performance >= 0 && potential != null && potential > 0) {
        return [player, Math.max(0, Math.min(1, performance / potential)) * 100];
      }
      return [player, recorded];
    }));
  }

  function createResearchCell(researchActivity) {
    const cell = document.createElement("td");
    if (researchActivity == null) {
      cell.textContent = "—";
      return cell;
    }

    const content = document.createElement("span");
    content.className = "replay-research-stat";
    const activity = document.createElement("span");
    activity.className = "replay-research-idle replay-tooltip";
    activity.textContent = researchActivity.toFixed(2);
    activity.dataset.tooltip = "Recorded research-lab activity for this player.";
    activity.setAttribute("aria-label", `${activity.textContent} percent. ${activity.dataset.tooltip}`);
    activity.tabIndex = 0;
    content.append(activity);

    cell.append(content);
    return cell;
  }

  function playerKdValue(player) {
    if (player.spectator) {
      return null;
    }

    const kills = playerStat(player, "kills");
    const unitsLost = playerStat(player, "droidsLost");
    if (kills == null || unitsLost == null) {
      return null;
    }
    if (unitsLost === 0) {
      return kills > 0 ? Number.MAX_SAFE_INTEGER : 0;
    }
    return kills / unitsLost;
  }

  function formatPlayerKd(player) {
    return formatReplayRatio(playerKdValue(player));
  }

  function formatReplayRatio(value) {
    if (value == null) {
      return "\u2014";
    }
    return value === Number.MAX_SAFE_INTEGER ? "\u221e" : value.toFixed(2);
  }

  function totalKdValue(player) {
    if (player.spectator) {
      return null;
    }

    const unitKills = playerStat(player, "kills");
    const structureKills = playerStat(player, "structuresDestroyed");
    const unitsLost = playerStat(player, "droidsLost");
    const structuresLost = playerStat(player, "structuresLost");
    if ([unitKills, structureKills, unitsLost, structuresLost].some((value) => value == null)) {
      return null;
    }

    const totalKills = unitKills + structureKills;
    const totalLost = unitsLost + structuresLost;
    if (totalLost === 0) {
      return totalKills > 0 ? Number.MAX_SAFE_INTEGER : 0;
    }
    return totalKills / totalLost;
  }

  function formatTotalKd(player) {
    return formatReplayRatio(totalKdValue(player));
  }

  function structureKdValue(player) {
    if (player.spectator) {
      return null;
    }

    const kills = playerStat(player, "structuresDestroyed");
    const structuresLost = playerStat(player, "structuresLost");
    if (kills == null || structuresLost == null) {
      return null;
    }
    if (structuresLost === 0) {
      return kills > 0 ? Number.MAX_SAFE_INTEGER : 0;
    }
    return kills / structuresLost;
  }

  function formatStructureKd(player) {
    return formatReplayRatio(structureKdValue(player));
  }

  function powerRatioValue(player) {
    const won = playerStat(player, "powerWon");
    const lost = playerStat(player, "powerLost");
    if (player.spectator || won == null || lost == null || won < 0 || lost < 0) return null;
    if (lost === 0) return won > 0 ? Number.MAX_SAFE_INTEGER : null;
    return won / lost;
  }

  function replayResultValue(player, key) {
    if (key === "kd") {
      return playerKdValue(player);
    }
    if (key === "totalKd") {
      return totalKdValue(player);
    }
    if (key === "structureKd") {
      return structureKdValue(player);
    }
    if (key === "powerRatio") {
      return powerRatioValue(player);
    }
    if (key === "researchActivity") {
      return player.researchActivity;
    }
    return playerStat(player, key);
  }

  const expandedPlayerStatGroups = new Set();
  const replayResultColumns = [
    { key: "score" },
    { key: "researchActivity" },
    { key: "totalKd", format: formatTotalKd },
    { key: "droidsBuilt", label: "Built", group: "units" },
    { key: "droidsLost", label: "Lost", group: "units", loss: true },
    { key: "kills", label: "Kills", group: "units" },
    { key: "remainingDroids", label: "Alive", group: "units" },
    { key: "kd", label: "KD", accessibleLabel: "unit K/D", group: "units", summary: true, format: formatPlayerKd },
    { key: "structuresBuilt", label: "Built", group: "structures" },
    { key: "structuresLost", label: "Lost", group: "structures", loss: true },
    { key: "structuresDestroyed", label: "Kills", group: "structures" },
    { key: "remainingStructures", label: "Alive", group: "structures" },
    {
      key: "structureKd", label: "KD", accessibleLabel: "structure K/D", group: "structures",
      summary: true, format: formatStructureKd
    },
    { key: "powerWon", label: "W", accessibleLabel: "power won", group: "power" },
    { key: "powerLost", label: "L", accessibleLabel: "power lost", group: "power", loss: true },
    {
      key: "powerRatio", label: "Ratio", accessibleLabel: "power won divided by power lost",
      group: "power", summary: true, format: player => formatReplayRatio(powerRatioValue(player)),
      includeInOverall: false
    }
  ];

  function configureReplayStatCell(cell, { group, summary }) {
    if (!group) return;
    cell.dataset.playerStatGroup = group;
    if (summary) {
      cell.dataset.playerStatSummary = group;
    } else {
      cell.dataset.playerStatDetail = group;
      cell.hidden = !expandedPlayerStatGroups.has(group);
    }
  }

  function createReplayStatToggle(label, accessibleLabel) {
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "replay-stat-group-toggle";
    toggle.textContent = label;
    toggle.setAttribute("aria-label", accessibleLabel);
    return toggle;
  }

  function createReplayStatGroupHeader(label, group) {
    const columns = replayResultColumns.filter(column => column.group === group);
    const header = createHeaderCell("", { scope: "colgroup", className: "replay-stat-group" });
    header.dataset.playerStatGroup = group;
    const toggle = createReplayStatToggle(label, `${label} details`);
    header.append(toggle);

    const updateHeader = (expanded) => {
      toggle.setAttribute("aria-expanded", String(expanded));
      header.colSpan = expanded ? columns.length : 1;
      if (group === "power") {
        header.rowSpan = expanded ? 1 : 2;
        playersTables.classList.toggle("replay-show-power-details", expanded);
      }
    };
    updateHeader(expandedPlayerStatGroups.has(group));

    toggle.addEventListener("click", () => {
      const expanded = !expandedPlayerStatGroups.has(group);
      if (expanded) {
        expandedPlayerStatGroups.add(group);
      } else {
        expandedPlayerStatGroups.delete(group);
      }
      updateHeader(expanded);
      playersTables.querySelectorAll(`[data-player-stat-detail="${group}"]`).forEach(cell => {
        cell.hidden = !expanded;
      });
    });
    return header;
  }

  function replayResultBarScales(players) {
    return new Map(replayResultColumns.map(({ key, format, loss }) => {
      const values = players.map((player) => replayResultValue(player, key))
        .filter(Number.isFinite);
      const rankedValues = [...new Set(values)].sort((a, b) => loss ? b - a : a - b);
      const ranks = new Map(rankedValues.map((value, index) => [value,
        rankedValues.length > 1 ? index / (rankedValues.length - 1) : 0.5]));
      const finiteScale = format ? values.filter(value => value !== Number.MAX_SAFE_INTEGER) : values;
      const bounds = key === "researchActivity" ? { minimum: 0, maximum: 100 } : {
        minimum: finiteScale.length ? Math.min(...finiteScale) : 0,
        maximum: finiteScale.length ? Math.max(...finiteScale) : 0
      };
      return [key, { ...bounds, ranks }];
    }));
  }

  function applyReplayResultMeter(cell, ratio, rank) {
    // Place the midpoint at amber between the red and green ends of the scale.
    const hue = rank <= 0.5 ? rank * 90 : 45 + (rank - 0.5) * 150;
    cell.classList.add("replay-result-meter");
    cell.style.setProperty("--replay-result-fill", `${ratio * 100}%`);
    cell.style.setProperty("--replay-result-hue", String(Math.round(hue)));
  }

  function createReplayResultCell(player, column, scale) {
    const { key, format } = column;
    const value = replayResultValue(player, key);
    const cell = key === "researchActivity" ? createResearchCell(value)
      : createCell(format ? format(player) : formatStat(value));
    configureReplayStatCell(cell, column);
    if (!Number.isFinite(value)) return cell;

    // Infinite ratios fill their own bars without flattening the finite ratios in that column.
    const range = scale.maximum - scale.minimum;
    const ratio = format && value === Number.MAX_SAFE_INTEGER ? 1
      : range > 0 ? Math.max(0, Math.min(1, (value - scale.minimum) / range))
      : value === 0 ? 0 : 1;
    applyReplayResultMeter(cell, ratio, scale.ranks.get(value));
    return cell;
  }

  function createPlayerRow(player, players, events, awards, researchActivity, teamLabel, barScales) {
    const row = document.createElement("tr");
    const result = formatPlayerResult(player);
    if (result === "Won") {
      row.className = "replay-player-won";
    } else if (result === "Lost") {
      row.className = "replay-player-lost";
    }

    const ranks = replayResultColumns.filter(column => column.includeInOverall !== false)
      .map(({ key }) => barScales.get(key).ranks.get(replayResultValue(player, key)))
      .filter(Number.isFinite);
    const overall = ranks.length ? ranks.reduce((sum, rank) => sum + rank, 0) / ranks.length : null;
    const story = createPlayerStory(player, players, events, researchActivity);
    const gameplay = overall === null ? "" : `${Math.round(overall * 100)}% overall gameplay based on ${ranks.length} recorded ${ranks.length === 1 ? "stat" : "stats"}.`;
    const nickname = createPlayerNameCell(player, [gameplay, story].filter(Boolean).join(" "));
    if (overall !== null) applyReplayResultMeter(nickname, overall, overall);

    row.append(
      createPlayerSlotCell(player, teamLabel),
      nickname,
      ...replayResultColumns.map(column => createReplayResultCell(player, column, barScales.get(column.key))),
      createPlayerAwardsCell(awards)
    );
    return row;
  }

  function renderSummaryItem(label, value) {
    const card = document.createElement("article");
    card.className = "data-card replay-summary-card";

    const labelElement = document.createElement("span");
    labelElement.className = "replay-summary-label";
    labelElement.textContent = label;

    const valueElement = document.createElement("strong");
    valueElement.className = "replay-summary-value";
    valueElement.textContent = value;

    card.append(labelElement, valueElement);
    return card;
  }

  function getBestPlayer(players, value) {
    return players.reduce((best, player) => {
      const rawValue = value(player);
      if (rawValue == null || rawValue === "") {
        return best;
      }
      const playerValue = Number(rawValue);
      if (!Number.isFinite(playerValue)) {
        return best;
      }
      return !best || playerValue > best.value ? { player, value: playerValue } : best;
    }, null);
  }

  function renderCompactMatchSummary(extraction) {
    if (!matchSummary) {
      return;
    }

    const competitors = extraction.players.filter((player) => !player.spectator && player.summary);
    if (!competitors.length) {
      matchSummary.hidden = true;
      matchSummary.replaceChildren();
      return;
    }

    const winners = competitors.filter((player) => formatPlayerResult(player) === "Won");
    const mvpPool = winners.length ? winners : competitors;
    const mvp = getBestPlayer(mvpPool, (player) => playerStat(player, "score"));
    const mostKills = getBestPlayer(competitors, (player) => playerStat(player, "kills"));
    const bestKd = getBestPlayer(competitors, totalKdValue);
    const bestResearch = getBestPlayer(competitors, (player) => player.researchActivity);
    const totalKills = competitors.reduce((sum, player) => sum + Math.max(0, playerStat(player, "kills") || 0), 0);
    const durationMinutes = Number(extraction.match.elapsedMilliseconds) / 60000;
    const combatPace = durationMinutes > 0 ? totalKills / durationMinutes : null;
    const winningTeamKey = winners.length ? String(winners[0].team ?? winners[0].position) : null;
    const teamScores = new Map();
    competitors.forEach((player) => {
      const key = String(player.team ?? player.position);
      const team = teamScores.get(key) || { players: [], score: 0 };
      team.players.push(player);
      team.score += Math.max(0, playerStat(player, "score") || 0);
      teamScores.set(key, team);
    });
    const winningPower = winningTeamKey == null ? null : teamScores.get(winningTeamKey)?.score;
    const strongestOpponent = [...teamScores.entries()]
      .filter(([key]) => key !== winningTeamKey)
      .sort((left, right) => right[1].score - left[1].score)[0]?.[1] || null;
    const comparisonMaximum = Math.max(Number(winningPower || 0), Number(strongestOpponent?.score || 0));
    const teamPowerGap = strongestOpponent && Number.isFinite(winningPower) && comparisonMaximum > 0
      ? (Math.abs(winningPower - strongestOpponent.score) / comparisonMaximum) * 100
      : null;
    const upsetVictory = Number.isFinite(winningPower)
      && strongestOpponent
      && winningPower < strongestOpponent.score;

    const heading = document.createElement("div");
    heading.className = "replay-match-summary-heading";
    const title = document.createElement("h3");
    title.textContent = "Match summary";
    if (upsetVictory) {
      const star = document.createElement("span");
      const description = "Upset victory. The winning team finished with a lower combined replay score than the strongest opposing team.";
      star.className = "replay-upset-star";
      star.textContent = "★";
      star.tabIndex = 0;
      star.setAttribute("role", "img");
      star.setAttribute("aria-label", description);
      setFixedTooltip(star, description);
      heading.append(star);
    }
    heading.append(title);

    const grid = document.createElement("div");
    grid.className = "replay-match-summary-grid";
    const items = [
      ...(extraction.publishedStats?.winnerUnknown ? [["Winner", "Unknown"]] : []),
      ["MVP", mvp ? `${mvp.player.name} · ${mvp.value.toLocaleString()}` : "--"],
      ["Most kills", mostKills ? `${mostKills.player.name} · ${mostKills.value.toLocaleString()}` : "--"],
      ["Best KD", bestKd ? `${bestKd.player.name} · ${bestKd.value === Number.MAX_SAFE_INTEGER ? "∞" : bestKd.value.toFixed(2)}` : "--"],
      ["Best research", bestResearch ? `${bestResearch.player.name} · ${bestResearch.value.toFixed(2)}%` : "--"],
      ["Combat race", combatPace == null ? "--" : `${combatPace.toFixed(1)} kills/min`],
      ["Team power difference", teamPowerGap == null ? "--" : `${teamPowerGap.toFixed(1)}%`]
    ];
    items.forEach(([label, value]) => {
      const item = document.createElement("article");
      const itemLabel = document.createElement("span");
      const itemValue = document.createElement("strong");
      itemLabel.textContent = label;
      itemValue.textContent = value;
      if (label === "Combat race") {
        setFixedTooltip(item, `${totalKills.toLocaleString()} total kills across ${formatDuration(extraction.match.elapsedMilliseconds)}.`);
      } else if (label === "Team power difference") {
        setFixedTooltip(item, "Difference between the winning team and strongest opposing team by combined replay score.");
      }
      item.append(itemLabel, itemValue);
      grid.append(item);
    });

    matchSummary.hidden = false;
    matchSummary.replaceChildren(heading, grid);
  }

  function playerNameForPosition(extraction, position) {
    if (position == null) {
      return "—";
    }

    const player = extraction.players.find((item) => item.position === position);
    return player ? player.name : `Player ${position}`;
  }

  function battlefieldSnapshotAtTime(extraction, timeMilliseconds) {
    const snapshots = extraction.engineAnalysis?.extended?.snapshots || [];
    let selected = snapshots[0] || null;
    for (const snapshot of snapshots) {
      if (Number(snapshot.timeMilliseconds) > timeMilliseconds) {
        break;
      }
      selected = snapshot;
    }
    return selected;
  }

  function battlefieldDisplaySnapshotAtTime(extraction, timeMilliseconds) {
    const snapshots = extraction.engineAnalysis?.extended?.snapshots || [];
    const current = battlefieldSnapshotAtTime(extraction, timeMilliseconds);
    if (!current || snapshots.length < 2) {
      return { snapshot: current, transitionKey: "" };
    }
    if (timeMilliseconds >= Number(battlefieldRange.max)) {
      return { snapshot: current, transitionKey: "" };
    }

    const transitionBefore = 1000;
    const transitionAfter = 3000;
    const transitionDuration = transitionBefore + transitionAfter;
    const targetIndex = snapshots.findIndex((snapshot, index) => (
      index > 0
      && timeMilliseconds <= Number(snapshot.timeMilliseconds) + transitionAfter
    ));
    if (targetIndex < 1) {
      return { snapshot: current, transitionKey: "" };
    }

    const previous = snapshots[targetIndex - 1];
    const target = snapshots[targetIndex];
    const targetTime = Number(target.timeMilliseconds);
    const linearRatio = Math.max(
      0,
      Math.min(1, (timeMilliseconds - (targetTime - transitionBefore)) / transitionDuration)
    );
    if (linearRatio <= 0 || linearRatio >= 1) {
      return { snapshot: current, transitionKey: "" };
    }

    const ratio = linearRatio * linearRatio * (3 - 2 * linearRatio);
    const numericKeys = [
      "score", "kills", "droidsAlive", "droidsLost", "droidsBuilt",
      "structuresAlive", "structuresLost", "structuresBuilt", "power",
      "recentResearchPerformance", "recentResearchPotential"
    ];
    const currentPlayers = new Map(
      (current.players || []).map((player) => [Number(player.position), player])
    );
    const previousPlayers = new Map(
      (previous.players || []).map((player) => [Number(player.position), player])
    );
    const targetPlayers = new Map(
      (target.players || []).map((player) => [Number(player.position), player])
    );
    const positions = new Set([...previousPlayers.keys(), ...targetPlayers.keys()]);
    const players = [...positions].map((position) => {
      const displayed = {
        ...(currentPlayers.get(position) || previousPlayers.get(position) || targetPlayers.get(position))
      };
      const from = previousPlayers.get(position);
      const to = targetPlayers.get(position);
      numericKeys.forEach((key) => {
        const fromValue = Number(from?.[key]);
        const toValue = Number(to?.[key]);
        if (Number.isFinite(fromValue) && Number.isFinite(toValue)) {
          displayed[key] = fromValue + (toValue - fromValue) * ratio;
        }
      });
      return displayed;
    });
    return {
      snapshot: { ...current, players },
      transitionKey: `${targetIndex}:${Math.round(timeMilliseconds / 50)}`
    };
  }

  function battlefieldPlayerState(extraction, player, position, timeMilliseconds) {
    const engineAnalysis = extraction.engineAnalysis || {};
    const departures = engineAnalysis.extended?.recordedNetwork?.playerDepartures || [];
    const departure = departures.find((event) => (
      Number(event.player) === Number(position)
      && Number.isFinite(Number(event.timeMilliseconds))
      && Number(event.timeMilliseconds) <= timeMilliseconds
    ));
    if (departure) {
      return "LEFT";
    }

    const state = String(player?.state || "").toLowerCase();
    const matchEnd = Number(engineAnalysis.game?.elapsedMilliseconds ?? battlefieldRange.max);
    if (Number.isFinite(matchEnd) && timeMilliseconds >= matchEnd) {
      const finalPlayer = (engineAnalysis.players || []).find((item) => (
        Number(item.position) === Number(position)
      ));
      const finalState = String(finalPlayer?.state || state).toLowerCase();
      if (finalState === "winner") {
        return "WINNER";
      }
      if (finalState === "loser") {
        return "LOSER";
      }
    }

    if (state === "loser" || state === "defeated") {
      return "DEFEATED";
    }

    if (player?.droidsAlive != null
        && Number(player.droidsAlive) === 0
        && battlefieldPlayerHasFactory(position, timeMilliseconds) === false) {
      return "DEFEATED";
    }

    return "ACTIVE";
  }

  function battlefieldPlayerHasFactory(position, timeMilliseconds) {
    if (!battlefieldFrames.length) {
      return null;
    }
    const frame = battlefieldFramePair(timeMilliseconds).current;
    let hasIdentifiedStructure = false;
    const hasFactory = (frame.structures || []).some((structure) => {
      if (battlefieldPlayerPositionForOwner(structure[1]) !== Number(position)
          || battlefieldObjectWasDestroyed("structure", structure, timeMilliseconds)) {
        return false;
      }
      const definition = battlefieldStructureDefinitions.get(Number(structure[0]));
      const description = `${definition?.name || ""} ${definition?.statType ?? structure[5] ?? ""}`;
      hasIdentifiedStructure = hasIdentifiedStructure || Boolean(description.trim());
      return /factory/i.test(description) && !/module/i.test(description);
    });
    return hasFactory || (hasIdentifiedStructure ? false : null);
  }

  function createBattlefieldPlayerStat(label, key) {
    const wrapper = document.createElement("span");
    const value = document.createElement("strong");
    wrapper.className = "replay-battlefield-player-stat";
    wrapper.setAttribute("aria-label", label);
    setFixedTooltip(wrapper, label);
    value.textContent = "--";
    if (["score", "killDeathRatio", "kills", "researchActivity", "droidsAlive", "structuresAlive", "power"].includes(key)) {
      const bar = document.createElement("span");
      wrapper.classList.add(
        key === "score"
          ? "is-score"
          : key === "killDeathRatio"
            ? "is-kd"
          : key === "kills"
            ? "is-kills"
          : key === "researchActivity"
            ? "is-research"
            : key === "power" ? "is-power" : "is-alive"
      );
      bar.className = "replay-battlefield-score-bar";
      const averageMarker = document.createElement("span");
      if (averageMarker) {
        averageMarker.className = "replay-battlefield-average-marker";
        if (key === "researchActivity") {
          setFixedTooltip(averageMarker, "Opponent team research");
          averageMarker.hidden = true;
        } else {
          setFixedTooltip(averageMarker, "Current average");
        }
        averageMarker.setAttribute("aria-hidden", "true");
        wrapper.append(bar, averageMarker, value);
      } else {
        wrapper.append(bar, value);
      }
      return { wrapper, value, bar, averageMarker };
    }
    wrapper.append(value);
    return { wrapper, value, bar: null };
  }

  function formatBattlefieldPlayerStat(player, key) {
    if (key === "killDeathRatio") {
      const ratio = battlefieldKillDeathRatio(player);
      if (ratio == null) {
        return "--";
      }
      return ratio === Number.POSITIVE_INFINITY ? "∞" : ratio.toFixed(2);
    }
    if (key === "researchActivity") {
      const activity = battlefieldResearchActivity(player);
      if (activity == null) {
        return "--";
      }
      return `${activity.toFixed(2)}%`;
    }
    const value = Number(player?.[key]);
    return formatStat(Number.isFinite(value) ? Math.round(value) : player?.[key]) || "--";
  }

  function battlefieldScoreRatio(score, bestScore) {
    if (!Number.isFinite(score) || bestScore <= 0) {
      return 0;
    }
    return Math.min(1, Math.max(0, score / bestScore));
  }

  function battlefieldKillDeathRatio(player) {
    const kills = Number(player?.kills);
    const deaths = Number(player?.droidsLost);
    if (!Number.isFinite(kills) || !Number.isFinite(deaths)) {
      return null;
    }
    if (deaths <= 0) {
      return kills > 0 ? Number.POSITIVE_INFINITY : 0;
    }
    return kills / deaths;
  }

  function battlefieldGraphKillDeathRatio(player) {
    const deaths = Number(player?.droidsLost);
    // Ignore unstable opening ratios where one early loss can create a large visual spike.
    if (!Number.isFinite(deaths) || deaths < 5) {
      return 0;
    }
    return battlefieldKillDeathRatio(player) ?? 0;
  }

  function battlefieldKillDeathBarRatio(ratio, bestRatio) {
    if (ratio === Number.POSITIVE_INFINITY) {
      return 1;
    }
    if (!Number.isFinite(ratio)) {
      return 0;
    }
    return battlefieldScoreRatio(ratio, bestRatio);
  }

  function battlefieldResearchActivity(player) {
    const performance = player?.recentResearchPerformance;
    const potential = player?.recentResearchPotential;
    if (performance == null || potential == null || Number(potential) <= 0) {
      return null;
    }
    return Math.max(0, Math.min(1, Number(performance) / Number(potential))) * 100;
  }

  function battlefieldResearchRatio(activity, worstResearch, bestResearch) {
    if (!Number.isFinite(activity)) {
      return 0;
    }
    const range = bestResearch - worstResearch;
    if (!Number.isFinite(range) || range <= 0) {
      return bestResearch > 0 ? 1 : 0;
    }
    return Math.max(0, Math.min(1, (activity - worstResearch) / range));
  }

  function battlefieldAverage(values) {
    const finiteValues = values.filter(Number.isFinite);
    if (!finiteValues.length) {
      return 0;
    }
    return finiteValues.reduce((sum, value) => sum + value, 0) / finiteValues.length;
  }

  function battlefieldTeamMomentumAtSnapshot(snapshot) {
    const snapshotPlayers = new Map(
      (snapshot?.players || []).map((player) => [Number(player.position), player])
    );
    const teams = [...battlefieldTeamStatElements.entries()].map(([team, fields]) => ({
      team,
      value: aggregateBattlefieldTeam(
        fields.positions.map((position) => snapshotPlayers.get(position)).filter(Boolean)
      )
    }));
    if (teams.length !== 2) {
      return new Map();
    }

    const scores = teams.map(({ value }) => Number(value.score) || 0);
    const bestScore = Math.max(0, ...scores);
    const killDeathRatios = teams.map(({ value }) => battlefieldKillDeathRatio(value));
    const finiteKillDeathRatios = killDeathRatios.filter(Number.isFinite);
    const bestKillDeathRatio = finiteKillDeathRatios.length
      ? Math.max(...finiteKillDeathRatios)
      : 0;
    const bestUnitsAlive = Math.max(0, ...teams.map(({ value }) => Number(value.droidsAlive) || 0));
    const bestStructuresAlive = Math.max(
      0,
      ...teams.map(({ value }) => Number(value.structuresAlive) || 0)
    );
    const totalPower = teams.reduce(
      (sum, { value }) => sum + Math.max(0, Number(value.power) || 0),
      0
    );

    if (battlefieldMomentumMetric !== "momentum") {
      return new Map(teams.map(({ team, value }) => {
        let metricValue = 0;
        if (battlefieldMomentumMetric === "score") {
          metricValue = Number(value.score) || 0;
        } else if (battlefieldMomentumMetric === "kd") {
          metricValue = battlefieldGraphKillDeathRatio(value);
        } else if (battlefieldMomentumMetric === "kills") {
          metricValue = Number(value.kills) || 0;
        } else if (battlefieldMomentumMetric === "units") {
          metricValue = Number(value.droidsAlive) || 0;
        } else if (battlefieldMomentumMetric === "buildings") {
          metricValue = Number(value.structuresAlive) || 0;
        } else if (battlefieldMomentumMetric === "research") {
          metricValue = Math.max(0, Math.min(1, (battlefieldResearchActivity(value) || 0) / 100));
        } else if (battlefieldMomentumMetric === "power") {
          metricValue = battlefieldScoreRatio(Number(value.power), totalPower);
        }
        return [team, metricValue];
      }));
    }

    return new Map(teams.map(({ team, value }) => [team, battlefieldAverage([
      battlefieldScoreRatio(Number(value.score), bestScore),
      battlefieldKillDeathBarRatio(battlefieldKillDeathRatio(value), bestKillDeathRatio),
      battlefieldScoreRatio(Number(value.droidsAlive), bestUnitsAlive),
      battlefieldScoreRatio(Number(value.structuresAlive), bestStructuresAlive),
      battlefieldResearchRatio(battlefieldResearchActivity(value), 70, 100),
      battlefieldScoreRatio(Number(value.power), totalPower)
    ])]));
  }

  function battlefieldMomentumPointAtTime(points, timeMilliseconds) {
    if (!points.length) {
      return 0;
    }
    let previous = points[0];
    for (let index = 1; index < points.length; index += 1) {
      const next = points[index];
      if (next.time >= timeMilliseconds) {
        const duration = next.time - previous.time;
        const ratio = duration > 0
          ? Math.max(0, Math.min(1, (timeMilliseconds - previous.time) / duration))
          : 0;
        if (!Number.isFinite(previous.value) || !Number.isFinite(next.value)) {
          return ratio < 0.5 ? previous.value : next.value;
        }
        return previous.value + (next.value - previous.value) * ratio;
      }
      previous = next;
    }
    return previous.value;
  }

  function battlefieldMomentumUsesRawValues() {
    return ["score", "kd", "kills", "units", "buildings"].includes(battlefieldMomentumMetric);
  }

  function battlefieldMomentumPlotRatio(value) {
    if (value === Number.POSITIVE_INFINITY) return 1;
    if (!Number.isFinite(value)) return 0;
    const range = battlefieldMomentumScaleMaximum - battlefieldMomentumScaleMinimum;
    if (range <= 0) return 0;
    return Math.max(0, Math.min(1, (value - battlefieldMomentumScaleMinimum) / range));
  }

  function formatBattlefieldMomentumValue(value) {
    if (!battlefieldMomentumUsesRawValues()) {
      return `${Math.round(Math.max(0, Math.min(1, Number(value) || 0)) * 100)}%`;
    }
    if (value === Number.POSITIVE_INFINITY) return "∞";
    if (!Number.isFinite(value)) return "0";
    if (battlefieldMomentumMetric === "kd") return value.toFixed(2);
    return Math.round(value).toLocaleString();
  }

  function updateBattlefieldMomentumCursor() {
    if (!battlefieldMomentumSeries.length || battlefieldMomentumDuration <= 0) {
      return;
    }
    const left = 38;
    const right = 586;
    const top = 16;
    const bottom = 194;
    const timeRatio = Math.max(
      0,
      Math.min(1, battlefieldCurrentTime / battlefieldMomentumDuration)
    );
    const x = left + (right - left) * timeRatio;
    const cursor = battlefieldMomentumChart.querySelector(".replay-battlefield-momentum-cursor");
    if (cursor) {
      cursor.setAttribute("x1", String(x));
      cursor.setAttribute("x2", String(x));
    }
    const labels = [];
    battlefieldMomentumSeries.forEach((series) => {
      const value = battlefieldMomentumPointAtTime(series.points, battlefieldCurrentTime);
      const y = bottom - battlefieldMomentumPlotRatio(value) * (bottom - top);
      series.dot.setAttribute("cx", String(x));
      series.dot.setAttribute("cy", String(y));
      labels.push(`${series.label.replace("Team ", "")} ${formatBattlefieldMomentumValue(value)}`);
    });
    battlefieldMomentumValue.value = labels.join(" · ");
  }

  function alignBattlefieldMomentumToTimeline() {
    if (battlefieldMomentum.hidden) {
      return;
    }
    battlefieldMomentumChart.style.setProperty("--battlefield-momentum-timeline-inset", "0px");
    const chartRect = battlefieldMomentumChart.getBoundingClientRect();
    const rangeRect = battlefieldRange.getBoundingClientRect();
    if (chartRect.width <= 0 || rangeRect.width <= 0) {
      return;
    }
    const plotLeftRatio = 38 / 600;
    const inset = (rangeRect.left - chartRect.left - chartRect.width * plotLeftRatio)
      / (1 - plotLeftRatio);
    const maximumInset = chartRect.width * 0.4;
    battlefieldMomentumChart.style.setProperty(
      "--battlefield-momentum-timeline-inset",
      `${Math.max(0, Math.min(maximumInset, inset))}px`
    );
  }

  function renderBattlefieldMomentum(extraction) {
    const snapshots = extraction.engineAnalysis?.extended?.snapshots || [];
    const teams = [...battlefieldTeamStatElements.keys()];
    battlefieldMomentumSeries = [];
    battlefieldMomentumDuration = Number(battlefieldRange.max) || 0;
    battlefieldMomentumChart.replaceChildren();
    if (snapshots.length < 2 || teams.length !== 2 || battlefieldMomentumDuration <= 0) {
      battlefieldMomentum.hidden = true;
      return;
    }

    battlefieldMomentum.hidden = false;
    const svgNamespace = "http://www.w3.org/2000/svg";
    const left = 38;
    const right = 586;
    const top = 16;
    const bottom = 194;
    const createSvgElement = (name, attributes = {}) => {
      const element = document.createElementNS(svgNamespace, name);
      Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
      return element;
    };

    const seriesPoints = new Map(teams.map((team) => [team, []]));
    snapshots.forEach((snapshot) => {
      const time = Math.max(0, Number(snapshot.timeMilliseconds) || 0);
      const values = battlefieldTeamMomentumAtSnapshot(snapshot);
      teams.forEach((team) => {
        if (values.has(team)) {
          seriesPoints.get(team).push({ time, value: values.get(team) });
        }
      });
    });
    if (battlefieldMomentumUsesRawValues()) {
      const finiteValues = [...seriesPoints.values()]
        .flatMap((points) => points.map((point) => point.value))
        .filter(Number.isFinite);
      battlefieldMomentumScaleMinimum = battlefieldMomentumMetric === "score"
        ? Math.min(0, ...finiteValues)
        : 0;
      battlefieldMomentumScaleMaximum = Math.max(1, ...finiteValues);
    } else {
      battlefieldMomentumScaleMinimum = 0;
      battlefieldMomentumScaleMaximum = 1;
    }
    [0, 0.5, 1].forEach((value) => {
      const y = bottom - value * (bottom - top);
      const line = createSvgElement("line", {
        class: "replay-battlefield-momentum-grid",
        x1: left,
        x2: right,
        y1: y,
        y2: y
      });
      const label = createSvgElement("text", {
        class: "replay-battlefield-momentum-axis",
        x: 2,
        y: y + 4
      });
      const axisValue = battlefieldMomentumScaleMinimum
        + value * (battlefieldMomentumScaleMaximum - battlefieldMomentumScaleMinimum);
      label.textContent = formatBattlefieldMomentumValue(axisValue);
      battlefieldMomentumChart.append(line, label);
    });

    const colours = battlefieldTeamColours;
    teams.forEach((team, index) => {
      const points = seriesPoints.get(team);
      if (!points.length) {
        return;
      }
      if (points[0].time > 0) {
        points.unshift({ time: 0, value: points[0].value });
      }
      if (points[points.length - 1].time < battlefieldMomentumDuration) {
        points.push({
          time: battlefieldMomentumDuration,
          value: points[points.length - 1].value
        });
      }
      const coordinates = points.map((point) => ({
        x: left + Math.min(1, point.time / battlefieldMomentumDuration) * (right - left),
        y: bottom - battlefieldMomentumPlotRatio(point.value) * (bottom - top)
      }));
      const lineData = coordinates
        .map((point, pointIndex) => `${pointIndex ? "L" : "M"}${point.x},${point.y}`)
        .join(" ");
      const areaData = `${lineData} L${coordinates[coordinates.length - 1].x},${bottom}`
        + ` L${coordinates[0].x},${bottom} Z`;
      const area = createSvgElement("path", {
        class: "replay-battlefield-momentum-area",
        d: areaData,
        fill: colours[index]
      });
      area.style.opacity = colours[index] === "#000000" ? "0.48" : "0.22";
      const line = createSvgElement("path", {
        class: "replay-battlefield-momentum-line",
        d: lineData,
        stroke: colours[index]
      });
      if (colours[index] === "#000000") {
        line.style.filter = "drop-shadow(0 0 1px rgba(255, 255, 255, 0.95))";
      }
      const dot = createSvgElement("circle", {
        class: "replay-battlefield-momentum-dot",
        r: 5,
        fill: colours[index]
      });
      dot.style.stroke = colours[index] === "#000000" ? "#ffffff" : "#071016";
      battlefieldMomentumChart.append(area, line);
      battlefieldMomentumSeries.push({
        label: `Team ${String.fromCharCode(65 + index)}`,
        points,
        dot
      });
    });
    battlefieldMomentumChart.append(createSvgElement("line", {
      class: "replay-battlefield-momentum-cursor",
      x1: left,
      x2: left,
      y1: top,
      y2: bottom
    }));
    battlefieldMomentumSeries.forEach((series) => battlefieldMomentumChart.append(series.dot));
    updateBattlefieldMomentumCursor();
    requestAnimationFrame(alignBattlefieldMomentumToTimeline);
  }

  battlefieldMomentumMetrics?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-metric]");
    if (!button || !battlefieldMomentumMetrics.contains(button)) return;
    const metric = button.dataset.metric;
    if (!metric || metric === battlefieldMomentumMetric) return;
    battlefieldMomentumMetric = metric;
    battlefieldMomentumMetrics.querySelectorAll("[data-metric]").forEach((metricButton) => {
      metricButton.setAttribute("aria-pressed", String(metricButton === button));
    });
    if (battlefieldMomentumTitle) {
      const label = button.textContent.trim();
      battlefieldMomentumTitle.textContent = metric === "momentum" ? "Team momentum" : `Team ${label}`;
    }
    if (battlefieldExtraction) renderBattlefieldMomentum(battlefieldExtraction);
  });

  function updateBattlefieldAverageMarker(marker, ratio) {
    if (!marker) {
      return;
    }
    marker.style.left = `${Math.max(0, Math.min(1, Number(ratio) || 0)) * 100}%`;
  }

  function updateBattlefieldMetricMarker(marker, comparisonRatio, averageRatio) {
    if (!marker) {
      return false;
    }
    const normalizedComparison = Number(comparisonRatio);
    const normalizedAverage = Number(averageRatio);
    const hasComparison = comparisonRatio != null && Number.isFinite(normalizedComparison);
    const hasAverage = averageRatio != null && Number.isFinite(normalizedAverage);
    marker.hidden = !hasComparison && !hasAverage;
    marker.classList.toggle("is-opponent-comparison", hasComparison);
    setFixedTooltip(marker, hasComparison ? "Opponent team value" : "Current average");
    if (hasComparison || hasAverage) {
      updateBattlefieldAverageMarker(
        marker,
        hasComparison ? normalizedComparison : normalizedAverage
      );
    }
    return hasComparison;
  }

  function updateBattlefieldStatFields(
    fields,
    player,
    bestScore,
    bestKillDeathRatio,
    bestKills,
    worstResearch,
    bestResearch,
    bestUnitsAlive,
    bestStructuresAlive,
    totalPower,
    barContext = {},
    stateLabel = null
  ) {
    const displayedState = stateLabel || player?.state || "--";
    const performanceRatios = [];
    fields.state.textContent = displayedState;
    if (fields.button) {
      const normalizedState = String(displayedState).toUpperCase();
      fields.button.classList.toggle(
        "is-status-active",
        normalizedState === "ACTIVE" || normalizedState === "WINNER"
      );
      fields.button.classList.toggle(
        "is-status-inactive",
        normalizedState === "DEFEATED" || normalizedState === "LEFT" || normalizedState === "LOSER"
      );
    }
    fields.values.forEach(({ key, value, bar, averageMarker }) => {
      value.textContent = formatBattlefieldPlayerStat(player, key);
      if (key === "score" && bar) {
        const ratio = battlefieldScoreRatio(Number(player?.score), bestScore);
        performanceRatios.push(ratio);
        const visibleRatio = Math.max(0.04, ratio);
        bar.style.width = `${visibleRatio * 100}%`;
        bar.style.setProperty("--battlefield-score-hue", String(Math.round(ratio * 120)));
        value.parentElement.classList.toggle("is-metric-leader", ratio >= 0.999);
        updateBattlefieldMetricMarker(
          averageMarker,
          barContext.comparisonScoreRatio,
          barContext.averageScoreRatio
        );
        value.parentElement.setAttribute(
          "aria-label",
          `Score ${value.textContent}, ${Math.round(ratio * 100)}% of the leading score`
        );
      } else if (key === "killDeathRatio" && bar) {
        const ratio = battlefieldKillDeathBarRatio(
          battlefieldKillDeathRatio(player),
          bestKillDeathRatio
        );
        performanceRatios.push(ratio);
        const visibleRatio = Math.max(0.04, ratio);
        bar.style.width = `${visibleRatio * 100}%`;
        bar.style.setProperty("--battlefield-kd-hue", String(Math.round(ratio * 120)));
        value.parentElement.classList.toggle("is-metric-leader", ratio >= 0.999);
        updateBattlefieldMetricMarker(
          averageMarker,
          barContext.comparisonKillDeathRatio,
          barContext.averageKillDeathRatio
        );
        value.parentElement.setAttribute(
          "aria-label",
          `K/D ${value.textContent}, ${Math.round(ratio * 100)}% of the leading K/D`
        );
      } else if (key === "kills" && bar) {
        const ratio = battlefieldScoreRatio(Number(player?.kills), bestKills);
        performanceRatios.push(ratio);
        const visibleRatio = Math.max(0.04, ratio);
        bar.style.width = `${visibleRatio * 100}%`;
        bar.style.setProperty("--battlefield-kills-hue", String(Math.round(ratio * 120)));
        value.parentElement.classList.toggle("is-metric-leader", ratio >= 0.999);
        updateBattlefieldMetricMarker(
          averageMarker,
          barContext.comparisonKillsRatio,
          barContext.averageKillsRatio
        );
        value.parentElement.setAttribute(
          "aria-label",
          `Kills ${value.textContent}, ${Math.round(ratio * 100)}% of the leading kill count`
        );
      } else if (key === "researchActivity" && bar) {
        const research = battlefieldResearchActivity(player);
        const ratio = battlefieldResearchRatio(research, worstResearch, bestResearch);
        performanceRatios.push(ratio);
        const visibleRatio = Math.max(0.04, ratio);
        bar.style.width = `${visibleRatio * 100}%`;
        bar.style.setProperty("--battlefield-research-hue", String(Math.round(ratio * 120)));
        value.parentElement.classList.toggle("is-metric-leader", ratio >= 0.999);
        const comparisonRatio = Number(barContext.comparisonResearchRatio);
        const hasComparison = updateBattlefieldMetricMarker(
          averageMarker,
          barContext.comparisonResearchRatio,
          null
        );
        value.parentElement.setAttribute(
          "aria-label",
          `Research ${value.textContent}, ${Math.round(ratio * 100)}% of the match research range`
            + (hasComparison
              ? `; opponent marker at ${Math.round(comparisonRatio * 100)}%`
              : "")
        );
      } else if ((key === "droidsAlive" || key === "structuresAlive") && bar) {
        const bestAlive = key === "droidsAlive" ? bestUnitsAlive : bestStructuresAlive;
        const ratio = battlefieldScoreRatio(Number(player?.[key]), bestAlive);
        performanceRatios.push(ratio);
        bar.style.width = `${ratio * 100}%`;
        bar.style.setProperty("--battlefield-alive-hue", String(Math.round(ratio * 120)));
        value.parentElement.classList.toggle("is-metric-leader", ratio >= 0.999);
        updateBattlefieldMetricMarker(
          averageMarker,
          key === "droidsAlive"
            ? barContext.comparisonUnitsRatio
            : barContext.comparisonStructuresRatio,
          key === "droidsAlive"
            ? barContext.averageUnitsRatio
            : barContext.averageStructuresRatio
        );
        value.parentElement.setAttribute(
          "aria-label",
          `${key === "droidsAlive" ? "Units" : "Buildings"} alive ${value.textContent}, `
            + `${Math.round(ratio * 100)}% of the leading count`
        );
      } else if (key === "power" && bar) {
        const ratio = battlefieldScoreRatio(Number(player?.power), totalPower);
        performanceRatios.push(ratio);
        bar.style.width = `${ratio * 100}%`;
        bar.style.setProperty("--battlefield-power-hue", String(Math.round(ratio * 120)));
        value.parentElement.classList.toggle(
          "is-metric-leader",
          Number(player?.power) > 0 && Number(player?.power) >= Number(barContext.bestPower)
        );
        updateBattlefieldMetricMarker(
          averageMarker,
          barContext.comparisonPowerRatio,
          barContext.averagePowerRatio
        );
        value.parentElement.setAttribute(
          "aria-label",
          `Power ${value.textContent}, ${Math.round(ratio * 100)}% of all player power`
        );
      }
    });
    if (fields.overallBar) {
      const ratio = battlefieldAverage(performanceRatios);
      fields.overallBar.style.width = `${Math.max(0.04, ratio) * 100}%`;
      fields.overallBar.style.setProperty("--battlefield-overall-hue", String(Math.round(ratio * 120)));
      fields.overallBar.parentElement.setAttribute(
        "aria-label",
        `${fields.overallBar.parentElement.textContent.trim()}, ${Math.round(ratio * 100)}% overall performance`
      );
    }
  }

  function aggregateBattlefieldTeam(players) {
    const totalKeys = [
      "score", "kills", "droidsAlive", "droidsLost", "droidsBuilt",
      "structuresAlive", "structuresLost", "structuresBuilt", "power",
      "recentResearchPerformance", "recentResearchPotential"
    ];
    const team = { state: "team total" };
    totalKeys.forEach((key) => {
      team[key] = players.reduce((sum, player) => sum + (Number(player?.[key]) || 0), 0);
    });
    return team;
  }

  function battlefieldPlaybackSpeed() {
    return [1, 2, 4, 8][Number(battlefieldSpeed.value)] || 1;
  }

  function updateBattlefieldPlayerStats(force = false) {
    if (!battlefieldExtraction) {
      return;
    }
    battlefieldPanel.style.setProperty(
      "--battlefield-stat-transition-duration",
      battlefieldPlaying
        ? `${4000 / battlefieldPlaybackSpeed()}ms`
        : "180ms"
    );
    const displaySnapshot = battlefieldDisplaySnapshotAtTime(
      battlefieldExtraction,
      battlefieldCurrentTime
    );
    const snapshot = displaySnapshot.snapshot;
    const snapshotTime = Number(snapshot?.timeMilliseconds ?? -1);
    const frameTime = Number(battlefieldFramePair(battlefieldCurrentTime).current?.time ?? -1);
    const departureCount = (battlefieldExtraction.engineAnalysis?.extended?.recordedNetwork?.playerDepartures || [])
      .filter((event) => Number(event.timeMilliseconds) <= battlefieldCurrentTime).length;
    const renderKey = `${snapshotTime}:${frameTime}:${departureCount}:${displaySnapshot.transitionKey}:`
      + `${battlefieldCurrentTime >= Number(battlefieldRange.max)}`;
    if (!force && renderKey === battlefieldRenderedSnapshotTime) {
      return;
    }
    const players = snapshot?.players || [];
    const snapshotPlayers = new Map(players.map((player) => [Number(player.position), player]));
    const displayedPlayers = [...battlefieldPlayerStatElements.keys()]
      .map((position) => snapshotPlayers.get(position))
      .filter(Boolean);
    const scores = displayedPlayers
      .map((player) => Number(player.score))
      .filter(Number.isFinite);
    const bestScore = scores.length ? Math.max(...scores) : 0;
    const killDeathRatios = displayedPlayers
      .map(battlefieldKillDeathRatio)
      .filter((ratio) => ratio != null);
    const finiteKillDeathRatios = killDeathRatios.filter(Number.isFinite);
    const bestKillDeathRatio = finiteKillDeathRatios.length
      ? Math.max(...finiteKillDeathRatios)
      : 0;
    const kills = displayedPlayers.map((player) => Math.max(0, Number(player.kills) || 0));
    const bestKills = Math.max(0, ...kills);
    const researchValues = displayedPlayers
      .map(battlefieldResearchActivity)
      .filter(Number.isFinite);
    const worstResearch = researchValues.length ? Math.min(...researchValues) : 0;
    const bestResearch = researchValues.length ? Math.max(...researchValues) : 0;
    const bestUnitsAlive = Math.max(0, ...displayedPlayers.map((player) => Number(player.droidsAlive) || 0));
    const bestStructuresAlive = Math.max(
      0,
      ...displayedPlayers.map((player) => Number(player.structuresAlive) || 0)
    );
    const totalPower = displayedPlayers.reduce(
      (sum, player) => sum + Math.max(0, Number(player.power) || 0),
      0
    );
    const playerBarContext = {
      averageScoreRatio: battlefieldScoreRatio(battlefieldAverage(scores), bestScore),
      averageKillDeathRatio: battlefieldKillDeathBarRatio(
        battlefieldAverage(killDeathRatios),
        bestKillDeathRatio
      ),
      averageKillsRatio: battlefieldScoreRatio(battlefieldAverage(kills), bestKills),
      averageUnitsRatio: battlefieldScoreRatio(
        battlefieldAverage(displayedPlayers.map((player) => Number(player.droidsAlive) || 0)),
        bestUnitsAlive
      ),
      averageStructuresRatio: battlefieldScoreRatio(
        battlefieldAverage(displayedPlayers.map((player) => Number(player.structuresAlive) || 0)),
        bestStructuresAlive
      ),
      averagePowerRatio: battlefieldScoreRatio(
        battlefieldAverage(displayedPlayers.map((player) => Math.max(0, Number(player.power) || 0))),
        totalPower
      ),
      bestPower: Math.max(0, ...displayedPlayers.map((player) => Number(player.power) || 0))
    };
    battlefieldPlayerStatElements.forEach((fields, position) => {
      const player = snapshotPlayers.get(position);
      updateBattlefieldStatFields(
        fields,
        player,
        bestScore,
        bestKillDeathRatio,
        bestKills,
        worstResearch,
        bestResearch,
        bestUnitsAlive,
        bestStructuresAlive,
        totalPower,
        playerBarContext,
        battlefieldPlayerState(battlefieldExtraction, player, position, battlefieldCurrentTime)
      );
    });
    const teamSnapshots = new Map();
    battlefieldTeamStatElements.forEach((fields, team) => {
      const members = fields.positions.map((position) => snapshotPlayers.get(position)).filter(Boolean);
      teamSnapshots.set(team, aggregateBattlefieldTeam(members));
    });
    const teamScores = [...teamSnapshots.values()].map((team) => Number(team.score));
    const bestTeamScore = teamScores.length ? Math.max(...teamScores) : 0;
    const teamKillDeathRatios = [...teamSnapshots.values()]
      .map(battlefieldKillDeathRatio)
      .filter((ratio) => ratio != null);
    const finiteTeamKillDeathRatios = teamKillDeathRatios.filter(Number.isFinite);
    const bestTeamKillDeathRatio = finiteTeamKillDeathRatios.length
      ? Math.max(...finiteTeamKillDeathRatios)
      : 0;
    const teamKills = [...teamSnapshots.values()]
      .map((team) => Math.max(0, Number(team.kills) || 0));
    const bestTeamKills = Math.max(0, ...teamKills);
    const bestTeamUnitsAlive = Math.max(
      0,
      ...[...teamSnapshots.values()].map((team) => Number(team.droidsAlive) || 0)
    );
    const bestTeamStructuresAlive = Math.max(
      0,
      ...[...teamSnapshots.values()].map((team) => Number(team.structuresAlive) || 0)
    );
    const teamValues = [...teamSnapshots.values()];
    const teamBarContext = {
      averageScoreRatio: battlefieldScoreRatio(battlefieldAverage(teamScores), bestTeamScore),
      averageKillDeathRatio: battlefieldKillDeathBarRatio(
        battlefieldAverage(teamKillDeathRatios),
        bestTeamKillDeathRatio
      ),
      averageKillsRatio: battlefieldScoreRatio(
        battlefieldAverage(teamKills),
        bestTeamKills
      ),
      averageUnitsRatio: battlefieldScoreRatio(
        battlefieldAverage(teamValues.map((team) => Number(team.droidsAlive) || 0)),
        bestTeamUnitsAlive
      ),
      averageStructuresRatio: battlefieldScoreRatio(
        battlefieldAverage(teamValues.map((team) => Number(team.structuresAlive) || 0)),
        bestTeamStructuresAlive
      ),
      averagePowerRatio: battlefieldScoreRatio(
        battlefieldAverage(teamValues.map((team) => Math.max(0, Number(team.power) || 0))),
        totalPower
      ),
      bestPower: Math.max(0, ...teamValues.map((team) => Number(team.power) || 0))
    };
    battlefieldTeamStatElements.forEach((fields, team) => {
      const opponentTeam = [...teamSnapshots.entries()]
        .find(([opponent]) => opponent !== team)?.[1];
      updateBattlefieldStatFields(
        fields,
        teamSnapshots.get(team),
        bestTeamScore,
        bestTeamKillDeathRatio,
        bestTeamKills,
        70,
        100,
        bestTeamUnitsAlive,
        bestTeamStructuresAlive,
        totalPower,
        {
          ...teamBarContext,
          comparisonScoreRatio: opponentTeam
            ? battlefieldScoreRatio(Number(opponentTeam.score), bestTeamScore)
            : null,
          comparisonKillDeathRatio: opponentTeam
            ? battlefieldKillDeathBarRatio(
                battlefieldKillDeathRatio(opponentTeam),
                bestTeamKillDeathRatio
              )
            : null,
          comparisonKillsRatio: opponentTeam
            ? battlefieldScoreRatio(Number(opponentTeam.kills), bestTeamKills)
            : null,
          comparisonUnitsRatio: opponentTeam
            ? battlefieldScoreRatio(Number(opponentTeam.droidsAlive), bestTeamUnitsAlive)
            : null,
          comparisonStructuresRatio: opponentTeam
            ? battlefieldScoreRatio(Number(opponentTeam.structuresAlive), bestTeamStructuresAlive)
            : null,
          comparisonResearchRatio: opponentTeam
            ? battlefieldResearchRatio(battlefieldResearchActivity(opponentTeam), 70, 100)
            : null,
          comparisonPowerRatio: opponentTeam
            ? battlefieldScoreRatio(Number(opponentTeam.power), totalPower)
            : null
        }
      );
    });
    battlefieldRenderedSnapshotTime = renderKey;
  }

  function renderResearchTimeline(extraction) {
    const timeline = extraction.engineAnalysis?.extended?.researchTimeline || [];
    const selectedPlayer = researchPlayer.value;
    const search = researchSearch.value.trim().toLowerCase();
    const filtered = timeline.filter((event) => {
      if (selectedPlayer && Number(event.position) !== Number(selectedPlayer)) {
        return false;
      }
      return !search || String(event.research || "").toLowerCase().includes(search);
    });
    const displayed = filtered.slice(0, displayedResearchLimit);

    researchNote.textContent = filtered.length > displayed.length
      ? `Showing the first ${displayed.length.toLocaleString()} of ${filtered.length.toLocaleString()} matching events.`
      : `${filtered.length.toLocaleString()} matching research event${filtered.length === 1 ? "" : "s"}.`;
    replaceChildren(researchEvents, displayed.map((event) => {
      const row = document.createElement("tr");
      row.append(
        createCell(formatDuration(event.timeMilliseconds)),
        createCell(playerNameForPosition(extraction, Number(event.position))),
        createCell(event.research || "--")
      );
      return row;
    }));
  }

  function stopBattlefieldPlayback() {
    battlefieldPlaying = false;
    battlefieldPlay.classList.remove("is-playing");
    battlefieldPlay.setAttribute("aria-label", "Play replay");
    battlefieldPlay.dataset.tooltip = "Play replay";
    battlefieldLastTick = 0;
    if (battlefieldAnimationFrame) {
      cancelAnimationFrame(battlefieldAnimationFrame);
      battlefieldAnimationFrame = 0;
    }
  }

  function startBattlefieldPlayback() {
    if (!battlefieldFrames.length || battlefield3dLoading) return;
    if (battlefieldCurrentTime >= Number(battlefieldRange.max)) {
      battlefieldCurrentTime = 0;
    }
    battlefieldPlaying = true;
    battlefieldPlay.classList.add("is-playing");
    battlefieldPlay.setAttribute("aria-label", "Pause replay");
    battlefieldPlay.dataset.tooltip = "Pause replay";
    battlefieldLastTick = 0;
    battlefieldAnimationFrame = requestAnimationFrame(animateBattlefield);
  }

  function autoplayBattlefieldWhenReady() {
    if (!battlefieldFrames.length) return;
    if (battlefield3dLoading) {
      battlefield3dResumeAfterLoading = true;
      return;
    }
    startBattlefieldPlayback();
  }

  function setBattlefield3dLoading(isLoading) {
    const nextLoading = Boolean(isLoading);
    if (nextLoading) {
      if (battlefield3dLoadingHideTimer) {
        clearTimeout(battlefield3dLoadingHideTimer);
        battlefield3dLoadingHideTimer = 0;
      }
      if (!battlefield3dLoading) battlefield3dLoadingStartedAt = performance.now();
      battlefieldStage.setAttribute("aria-busy", "true");
      if (battlefieldLoading) battlefieldLoading.hidden = false;
      battlefieldPlay.disabled = true;
    } else if (battlefield3dLoading) {
      const remaining = battlefieldViewMode?.value === "3d"
        ? 1400 - (performance.now() - battlefield3dLoadingStartedAt)
        : 0;
      if (remaining > 0) {
        if (battlefield3dLoadingHideTimer) clearTimeout(battlefield3dLoadingHideTimer);
        battlefield3dLoadingHideTimer = window.setTimeout(() => {
          battlefield3dLoadingHideTimer = 0;
          setBattlefield3dLoading(false);
        }, remaining);
        return;
      }
    }
    const isViewSwitch = nextLoading && battlefieldViewMode?.value === "3d";
    if (battlefieldLoading) {
      battlefieldLoading.classList.toggle("is-view-switch", isViewSwitch);
      if (battlefieldLoading.parentElement !== battlefieldStage) {
        battlefieldStage.appendChild(battlefieldLoading);
      }
    }
    if (nextLoading === battlefield3dLoading) return;
    battlefield3dLoading = nextLoading;
    battlefieldStage.setAttribute("aria-busy", String(nextLoading));
    if (battlefieldLoading) battlefieldLoading.hidden = !nextLoading;
    battlefieldPlay.disabled = nextLoading;
    if (nextLoading) {
      if (battlefieldPlaying) battlefield3dResumeAfterLoading = true;
      stopBattlefieldPlayback();
      return;
    }
    if (battlefield3dResumeAfterLoading) {
      battlefield3dResumeAfterLoading = false;
      startBattlefieldPlayback();
    }
  }

  function battlefieldPlayerForOwner(owner) {
    const ownerNumber = Number(owner);
    const players = battlefieldExtraction?.players || [];
    if (battlefieldOwnersUsePositions) {
      return players.find((item) => Number(item.position) === ownerNumber) || null;
    }
    return players.find((item) => Number(item.index) === ownerNumber)
      || players.find((item) => Number(item.position) === ownerNumber)
      || null;
  }

  function battlefieldPlayerPositionForOwner(owner) {
    const player = battlefieldPlayerForOwner(owner);
    const position = Number(player?.position);
    return Number.isFinite(position) ? position : Number(owner);
  }

  function battlefieldOwnerIsHidden(owner) {
    return battlefieldHiddenPlayers.has(battlefieldPlayerPositionForOwner(owner));
  }

  function battlefieldPlayerColour(owner) {
    const player = battlefieldPlayerForOwner(owner);
    return playerColours[Number(player?.colour)]?.value
      || playerColours[Math.abs(Number(owner)) % playerColours.length].value;
  }

  function battlefieldFramePair(timeMilliseconds) {
    if (battlefieldFrames.length === 1 || timeMilliseconds <= Number(battlefieldFrames[0].time || 0)) {
      return { current: battlefieldFrames[0], next: battlefieldFrames[0], ratio: 0 };
    }

    let low = 0;
    let high = battlefieldFrames.length - 1;
    while (low < high - 1) {
      const middle = Math.floor((low + high) / 2);
      if (Number(battlefieldFrames[middle].time || 0) <= timeMilliseconds) {
        low = middle;
      } else {
        high = middle;
      }
    }

    const current = battlefieldFrames[low];
    const next = battlefieldFrames[high];
    const currentTime = Number(current.time || 0);
    const nextTime = Number(next.time || currentTime);
    return {
      current,
      next,
      ratio: nextTime > currentTime
        ? Math.max(0, Math.min(1, (timeMilliseconds - currentTime) / (nextTime - currentTime)))
        : 0
    };
  }

  function interpolateBattlefieldObjects(currentObjects, nextObjects, ratio) {
    const nextById = new Map(nextObjects.map((object) => [Number(object[0]), object]));
    const currentIds = new Set();
    const objects = currentObjects.map((object) => {
      const id = Number(object[0]);
      currentIds.add(id);
      const next = nextById.get(id);
      if (!next || Number(next[1]) !== Number(object[1])) {
        return object;
      }
      const interpolated = [...object];
      interpolated[2] = Number(object[2]) + (Number(next[2]) - Number(object[2])) * ratio;
      interpolated[3] = Number(object[3]) + (Number(next[3]) - Number(object[3])) * ratio;
      interpolated[4] = Number(object[4]) + (Number(next[4]) - Number(object[4])) * ratio;
      if (interpolated[7] === null || interpolated[7] === undefined) {
        const deltaX = Number(next[2]) - Number(object[2]);
        const deltaY = Number(next[3]) - Number(object[3]);
        if (deltaX || deltaY) interpolated[7] = Math.atan2(deltaX, -deltaY) * 180 / Math.PI;
      }
      return interpolated;
    });

    if (ratio >= 0.85) {
      nextObjects.forEach((object) => {
        if (!currentIds.has(Number(object[0]))) {
          objects.push(object);
        }
      });
    }
    return objects;
  }

  function collectBattlefieldObjectDefinitions(frames) {
    battlefieldDroidDefinitions = new Map();
    battlefieldStructureDefinitions = new Map();
    battlefieldDestroyedAt = new Map();
    battlefieldEventMarkers = [];
    frames.forEach((frame) => {
      (frame.droidDefinitions || []).forEach((definition) => {
        battlefieldDroidDefinitions.set(Number(definition[0]), {
          id: Number(definition[0]),
          name: definition[1] || "",
          body: definition[2] || "",
          propulsion: definition[3] || "",
          weapons: Array.isArray(definition[4]) ? definition[4].filter(Boolean) : [],
          droidType: definition[5]
        });
      });
      (frame.structureDefinitions || []).forEach((definition) => {
        battlefieldStructureDefinitions.set(Number(definition[0]), {
          id: Number(definition[0]),
          name: definition[1] || "",
          statType: definition[2]
        });
      });
      (frame.destroyed || []).forEach((event) => {
        const key = `${event[1]}:${Number(event[2])}`;
        const time = Number(event[0]);
        if (Number.isFinite(time) && (!battlefieldDestroyedAt.has(key) || time < battlefieldDestroyedAt.get(key))) {
          battlefieldDestroyedAt.set(key, time);
        }
        const x = Number(event[4]);
        const y = Number(event[5]);
        if (Number.isFinite(time) && Number.isFinite(x) && Number.isFinite(y)) {
          battlefieldEventMarkers.push({
            id: `destroyed:${event[1]}:${Number(event[2])}:${time}`,
            time,
            type: event[1] === "structure" ? "structure" : "kill",
            owner: battlefieldPlayerPositionForOwner(event[3]),
            x,
            y
          });
        }
      });
    });

    const researchTimeline = battlefieldExtraction?.engineAnalysis?.extended?.researchTimeline || [];
    researchTimeline.forEach((event, index) => {
      const time = Number(event.timeMilliseconds);
      if (!Number.isFinite(time)) return;
      let nearestFrame = frames.find((frame) => !frame.eventsOnly) || null;
      for (const frame of frames) {
        if (Number(frame.time || 0) > time) break;
        if (!frame.eventsOnly) nearestFrame = frame;
      }
      const structureId = Number(event.structureId);
      const structure = (nearestFrame?.structures || []).find((item) => (
        Number.isFinite(structureId) && Number(item[0]) === structureId
      ));
      const playerObjects = [
        ...(nearestFrame?.structures || []),
        ...(nearestFrame?.droids || [])
      ].filter((item) => (
        battlefieldPlayerPositionForOwner(item[1]) === Number(event.position)
      ));
      const x = structure
        ? Number(structure[2])
        : playerObjects.length ? battlefieldAverage(playerObjects.map((item) => Number(item[2]))) : NaN;
      const y = structure
        ? Number(structure[3])
        : playerObjects.length ? battlefieldAverage(playerObjects.map((item) => Number(item[3]))) : NaN;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      battlefieldEventMarkers.push({
        id: `research:${index}:${time}`,
        time,
        type: "research",
        owner: Number(event.position),
        x,
        y
      });
    });
    battlefieldEventMarkers.sort((left, right) => left.time - right.time);
  }

  function activeBattlefieldEventMarkers() {
    if (!battlefieldBattleMarkers.checked) return [];
    const lifetime = Math.max(4000, battlefieldPlaybackSpeed() * 3000);
    return battlefieldEventMarkers.filter((event) => (
      event.type !== "research"
      && event.time <= battlefieldCurrentTime
      && battlefieldCurrentTime - event.time <= lifetime
      && !battlefieldHiddenPlayers.has(Number(event.owner))
    )).map((event) => ({
      ...event,
      progress: Math.max(0, Math.min(1, (battlefieldCurrentTime - event.time) / lifetime))
    }));
  }

  function drawBattlefieldEventMarkers2d(context, projectX, projectY) {
    activeBattlefieldEventMarkers().forEach((event) => {
      const x = projectX(event.x);
      const y = projectY(event.y);
      const colour = event.type === "research"
        ? "#6de8ff"
        : event.type === "structure" ? "#ffb84d" : "#ff6262";
      const radius = 6 + event.progress * 10;
      context.save();
      context.globalAlpha = 1 - event.progress * 0.72;
      context.strokeStyle = colour;
      context.fillStyle = colour;
      context.lineWidth = 2 / Math.max(0.75, battlefieldView.scale);
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.arc(x, y, 2.4, 0, Math.PI * 2);
      context.fill();
      context.restore();
    });
  }

  function battlefieldObjectWasDestroyed(kind, object, timeMilliseconds) {
    const destroyedAt = battlefieldDestroyedAt.get(`${kind}:${Number(object[0])}`);
    return Number.isFinite(destroyedAt) && timeMilliseconds >= destroyedAt;
  }

  function normalizeBattlefieldModelName(value) {
    return String(value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
  }

  async function fetchBattlefieldJson(url) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Unable to load battlefield model data (${response.status}): ${url}`);
    }
    return response.json();
  }

  const battlefieldVisualAssetPromises = new Map();

  function replayModelAssetDescriptor(extraction) {
    const hashes = extraction?.match?.modHashes || [];
    const canmoreStack = [
      "38d4b90cb1636da0e445284e8d32102a4802a4ae6170fd72739485a0f2388bb1",
      "a4fc771cfdc9af10b289a9a438e524f7d1bf9c71ab3403d8b03940b52a2f9f36"
    ];
    if (extraction?.format?.gameVersion === "4.7.0" && extraction.match.isMapMod === false
        && hashes.length === canmoreStack.length && canmoreStack.every((hash, index) => hashes[index] === hash)) {
      return {
        path: "stats/models/more-fortress-canmore-structures-75befd9d3649.json",
        sha256: "75befd9d3649fed998bb955d7a4b9862e5ceb4c31c2cdda03a6958646c0af385",
        modHashes: canmoreStack
      };
    }
    const fortressStack = ["19d58e8d729387e11d431247fb6d5c24965b4814b7018a4bad3be3cc51b6b73b","ffc45b6b9eac5d902262f2c082a0062745d2f5d2165d06e607ea3b7628b7a37f"];
    if (hashes.length === 2 && fortressStack.every(hash => hashes.includes(hash))) return {
      path: "stats/models/more-fortress-survival-39b4f34a317b.json",
      sha256: "39b4f34a317bda574c24559e952a739cd88f6c9538363062362c5bc12e578680"
    };
    const audited = new Set(["a746cff7d52c762f78e46cff93ac4861398e4eca51d4214e57bfd007f18d456b","ef3d117975df2acdd650596b7b30e96af2fe9424cd8fb3370e8a554d7f22bf7a","e4568ef645926c5079bf3a1dd78d55cde55fd78918161a586eab5d6322ce1c70","603b093ee7bdc8357c569def1fad6a02266c1c7fa91a67aa28563b25f7543f31","1b8d56e83cd276ddd1476efbf1bfbf31195b5e892ef4fc361c3f57455aae4e30","63b5333af9cd97c5dd8b132733a693727c068c45f08e8f58e91bf3afcf065d97","d1e67949610119d8964808329c106f8eef789cc3fd4aefce470e2f03e21a289a","0a192b2209eb541aff24c8789e1fb7108c2e7890454f4b3a46eb02a4844e33ce"]);
    return hashes.length === 1 && audited.has(hashes[0]) ? {
      path: "stats/models/arc-mw-visuals-fccc5ecab427.json",
      sha256: "fccc5ecab427451d6ae718ae756be33f85705698e5f2c68d9fd38265c7b6eaa9",
      includesUnitModels: true
    } : null;
  }

  async function automaticReplayModelDescriptor(extraction) {
    if (!/^[a-f0-9]{64}$/.test(latestReplaySha256 || "")) return null;
    const url = new URL(`replays/${latestReplaySha256}/models`, replayVisualApiBaseUrl);
    let response;
    try {
      response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20000) });
    } catch (error) {
      response = await fetch(url, { cache: "no-store", targetAddressSpace: "local", signal: AbortSignal.timeout(20000) });
    }
    if (!response.ok) throw new Error("Exact replay mod visuals are not available yet (HTTP " + response.status + ").");
    const descriptor = await response.json();
    const hashes = extraction?.match?.modHashes || [];
    if (descriptor.profile !== "replay-visuals-v1" || !/^[a-f0-9]{64}$/.test(descriptor.sha256 || "")
        || descriptor.path !== "model-assets/" + descriptor.sha256
        || JSON.stringify(descriptor.modHashes) !== JSON.stringify(hashes)
        || descriptor.bytes > 32 * 1024 * 1024) throw new Error("Replay visual identity does not match.");
    return { ...descriptor, automatic: true };
  }

  async function publicReplayModelDescriptor(replaySha, matchId) {
    if (!/^[a-f0-9]{64}$/.test(replaySha || "")) return null;
    const url = new URL(arcBattlefieldRelayUrl);
    url.searchParams.set("models", "1");
    url.searchParams.set("sha", replaySha);
    if (matchId != null) url.searchParams.set("research", String(Number(matchId)));
    const response = await fetch(url, { cache: "force-cache", redirect: "error",
      signal: AbortSignal.timeout(50000), credentials: "omit" });
    if (!response.ok) throw new Error(`Replay structure models are unavailable (HTTP ${response.status}).`);
    const sha256 = response.headers.get("X-Replay-Model-SHA256");
    const size = Number(response.headers.get("Content-Length"));
    if (!/^[a-f0-9]{64}$/.test(sha256 || "") || !Number.isSafeInteger(size) || size < 0 || size > 32 * 1024 * 1024) {
      await response.body?.cancel();
      throw new Error("Invalid replay structure model receipt.");
    }
    return { sha256, response };
  }

  async function loadReplayVisualBundle(extraction, descriptor) {
    let pending = battlefieldVisualAssetPromises.get(descriptor.sha256);
    if (!pending) {
      pending = (async () => {
        let response = descriptor.response;
        if (!response) {
          const source = descriptor.automatic ? replayVisualApiBaseUrl : new URL(document.baseURI);
          const url = new URL(descriptor.path, source);
          if (url.origin !== source.origin) throw new Error("Unexpected replay model asset origin.");
          response = await fetch(url, { cache: "force-cache", signal: AbortSignal.timeout(20000) });
        }
        if (!response.ok) throw new Error("Custom model download failed (HTTP " + response.status + ").");
        const bytes = await response.arrayBuffer();
        if (bytes.byteLength > 32 * 1024 * 1024 || await calculateReplaySha256(bytes) !== descriptor.sha256) {
          throw new Error("Custom model asset checksum or size does not match.");
        }
        const visuals = JSON.parse(textDecoder.decode(bytes));
        if (visuals.schema !== 1 || !visuals.bodyDefs || !visuals.models) throw new Error("Invalid custom model data.");
        const assets = new Map([...Object.entries(visuals.models), ...Object.entries(visuals.textures || {})]);
        const { registerUnitPieModels } = await import("./mapmaker/js/pie.js");
        registerUnitPieModels(assets);
        return visuals;
      })();
      battlefieldVisualAssetPromises.set(descriptor.sha256, pending);
      pending.catch(() => battlefieldVisualAssetPromises.delete(descriptor.sha256));
    } else {
      await descriptor.response?.body?.cancel();
    }
    const visuals = await pending;
    if ((descriptor.response || descriptor.automatic || descriptor.modHashes)
        && JSON.stringify(visuals.modHashes) !== JSON.stringify(extraction?.match?.modHashes || [])) {
      throw new Error("Replay model stack does not match.");
    }
    if (descriptor.response && (visuals.gameVersion !== extraction?.format?.gameVersion || !visuals.structureDefs)) {
      throw new Error("Replay structure model version does not match.");
    }
    return visuals;
  }

  async function loadReplayModelAssets(extraction, publishedResult) {
    if (!extraction?.match?.modHashes?.length && extraction?.match?.isMapMod !== true) return false;
    const fallback = replayModelAssetDescriptor(extraction);
    let visuals;
    try {
      const descriptor = publishedResult.usesPublicBattlefield
        ? await publicReplayModelDescriptor(latestReplaySha256, publishedResult.publicBattlefieldMatchId)
        : await automaticReplayModelDescriptor(extraction);
      if (descriptor) visuals = await loadReplayVisualBundle(extraction, descriptor);
    } catch (error) {
      if (!fallback) throw error;
    }
    if (fallback && (!visuals || (publishedResult.usesPublicBattlefield && fallback.includesUnitModels))) {
      const existing = await loadReplayVisualBundle(extraction, fallback);
      visuals = visuals ? { ...existing, ...visuals, bodyDefs: existing.bodyDefs } : existing;
    }
    if (!visuals) return false;
    Object.defineProperty(extraction, "battlefieldVisuals", { value: visuals, enumerable: false });
    return true;
  }

  function battlefieldReplayModelLibrary(base) {
    const visuals = battlefieldExtraction?.battlefieldVisuals;
    if (!visuals) return base;
    if (!visuals.library) {
      const structureNames = new Map(base.structureNames || []);
      Object.values(visuals.structureDefs || {}).forEach(definition => {
        [definition.id, definition.name].filter(Boolean).forEach(name => {
          structureNames.set(normalizeBattlefieldModelName(name), definition);
        });
      });
      const templateNames = new Map(base.templateNames || []);
      Object.values(visuals.templateDefs || {}).forEach(definition => {
        [definition.id, definition.name].filter(Boolean).forEach(name => {
          templateNames.set(normalizeBattlefieldModelName(name), definition);
        });
      });
      Object.defineProperty(visuals, "library", { value: {
        ...base,
        bodyDefs: { ...base.bodyDefs, ...visuals.bodyDefs },
        propDefs: { ...base.propDefs, ...visuals.propDefs },
        weaponDefs: { ...base.weaponDefs, ...visuals.weaponDefs },
        structureDefs: { ...base.structureDefs, ...visuals.structureDefs },
        structureNames,
        templateDefs: { ...base.templateDefs, ...visuals.templateDefs }, templateNames,
        constructionDefs: { ...base.constructionDefs, ...visuals.constructionDefs },
        repairDefs: { ...base.repairDefs, ...visuals.repairDefs },
        sensorDefs: { ...base.sensorDefs, ...visuals.sensorDefs },
        brainDefs: { ...base.brainDefs, ...visuals.brainDefs },
        ecmDefs: { ...base.ecmDefs, ...visuals.ecmDefs }
      }, enumerable: false });
    }
    return visuals.library;
  }

  async function loadBattlefieldModelLibrary() {
    if (battlefieldModelLibraryPromise) {
      return battlefieldReplayModelLibrary(await battlefieldModelLibraryPromise);
    }
    battlefieldModelLibraryPromise = (async () => {
      window.PIES_BASE = new URL("mapmaker/pies/", window.location.href).href;
      window.TEX_BASE = new URL("mapmaker/classic/texpages/texpages/", window.location.href).href;
      const [THREE, droidModule, structureModule, bodyDefs, propDefs, weaponDefs, templateDefs,
        constructionDefs, repairDefs, sensorDefs, brainDefs, ecmDefs, structureDefs] = await Promise.all([
        import("./mapmaker/js/three.module.js"),
        import("./mapmaker/js/droidGroup.js?v=cloned-animation-connectors"),
        import("./mapmaker/js/structureGroup.js?v=automatic-replay-visuals"),
        fetchBattlefieldJson("mapmaker/pies/components/bodies/body.json"),
        fetchBattlefieldJson("mapmaker/pies/components/prop/propulsion.json"),
        fetchBattlefieldJson("mapmaker/pies/components/weapons/weapons.json"),
        fetchBattlefieldJson("mapmaker/pies/components/templates.json"),
        fetchBattlefieldJson("mapmaker/pies/components/construction.json"),
        fetchBattlefieldJson("mapmaker/pies/components/repair.json"),
        fetchBattlefieldJson("mapmaker/pies/components/sensor.json"),
        fetchBattlefieldJson("mapmaker/pies/components/brain.json"),
        fetchBattlefieldJson("mapmaker/pies/components/ecm.json"),
        fetchBattlefieldJson("mapmaker/structure.json")
      ]);
      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(1);
      renderer.setSize(192, 192, false);
      renderer.setClearColor(0x000000, 0);
      const structureNames = new Map();
      Object.values(structureDefs).forEach((definition) => {
        [definition.id, definition.name].filter(Boolean).forEach((name) => {
          structureNames.set(normalizeBattlefieldModelName(name), definition);
        });
      });
      const templateNames = new Map();
      Object.values(templateDefs).forEach((definition) => {
        [definition.id, definition.name].filter(Boolean).forEach((name) => {
          templateNames.set(normalizeBattlefieldModelName(name), definition);
        });
      });
      return {
        THREE, renderer, buildDroidGroup: droidModule.buildDroidGroup,
        updateDroidAnimations: droidModule.updateDroidAnimations,
        buildStructureGroup: structureModule.buildStructureGroup,
        bodyDefs, propDefs, weaponDefs, templateDefs, templateNames,
        constructionDefs, repairDefs, sensorDefs, brainDefs, ecmDefs,
        structureDefs, structureNames
      };
    })();
    try {
      return battlefieldReplayModelLibrary(await battlefieldModelLibraryPromise);
    } catch (error) {
      battlefieldModelLibraryPromise = null;
      throw error;
    }
  }

  function battlefieldPiePath(value, prefix = "") {
    let name = String(value || "");
    if (!name.toLowerCase().endsWith(".pie")) name += ".pie";
    return name.includes("/") ? name : `${prefix}${name}`;
  }

  // Older position frames omit support component IDs. Warzone prefixes
  // generated design names with the localized turret name (4.7 po/*.po).
  const battlefieldSupportNames = [
    ["RadarDetector", [
      "radardetector", "radar detector", "الرادار الكاشف", "detector de radars",
      "radardetektor", "εντοπιστής ραδιοεντοπιστών", "radar adv", "radari detektor",
      "détecteur de radar", "radar detektor", "radarérzékelő", "detektor radar",
      "rilevatore radar", "レーダー探知機", "레이더 감지기", "wykrywacz radaru",
      "detector de radar", "detector radar", "детектор радаров", "radarski zaznavalec",
      "radar tespit edici", "детектор радарів", "雷达检测器", "雷達探測器"
    ]],
    ["Sensor-WideSpec", [
      "sensor-widespec", "wide spectrum sensor", "مستشعرٌ واسع النطاق", "sensor d'ample espectre",
      "weitspektrumsensor", "αισθητήρας ευρέου φάσματος", "sensor de amplio espectro", "lai spektrisensor",
      "radar large bande", "širok spektrum senzora", "széles spektrumú érzékelő", "sensor spektrum lebar",
      "sensore ad ampio spettro", "ワイドスペクトラム センサー", "와이드(wide) 스펙트럼 센서", "wijdspectrum-sensor",
      "radar dużego zasięgu", "sensor de espectro largo", "sensor de grande espectro", "радар широкого спектра",
      "senzor s širokim spektrom", "geniş spektrum algılayıcı", "сенсор широкого спектру", "宽频谱雷达",
      "廣域雷達"
    ]],
    ["Sys-CBTurret01", [
      "sys-cbturret01", "cb turret", "cb radar turret", "counter-battery turret",
      "counter battery turret", "counter battery sensor", "رأس رادارٍ مضادٍ للمدفعية", "رأسٌ مضادٌ للمدفعية",
      "torreta radar cb", "torreta cb", "cb-sensorturm", "cb-turm",
      "πύργος αντιπυροβολικού ραδιοεντοπιστή", "αντιπυροβολικός πύργος", "cb torreta radar", "cb radartorn",
      "cb torn", "tourelle radar de contre-batterie", "cb kupola", "válaszüteg-radartorony",
      "válaszütegtorony", "turet radar cb", "turet cb", "torretta radar cb",
      "torretta cb", "cbレーダー タレット", "cbタレット", "카운터배터리 레이더 터릿",
      "카운터배터리 터릿", "cb radar koepel", "cb koepel", "wieżyczka cb",
      "torre de radar cb", "torreão cb", "torre radar ab", "torrete ab",
      "turelă radar ab", "turelă ab", "кб радар", "cb radarska kupola",
      "kb algılayıcı taret", "kb tareti", "башта з пб радаром", "пб башта",
      "反炮兵雷达", "反砲兵雷達"
    ]],
    ["HeavyRepair", [
      "heavyrepair", "heavy repair turret", "رأس صيانةٍ ثقيل", "torreta de reparació pesada",
      "schwerer reparaturarm", "βαρέως τύπου επισκευαστής", "torreta de reparación pesada", "raske remonditorn",
      "tourelle de réparation lourde", "napredna kupola za popravak", "nehéz javítótorony", "turet perbaikan berat",
      "torretta riparatrice pesante", "ヘビーリペア タレット", "대령 수리 터릿", "zwaare reparatie toren",
      "ciężka wieżyczka naprawiająca", "torreão de reparação pesado", "torrete móvel de reparos pesado", "turelă grea de reparații",
      "тяжёлая ремонтная турель", "kupola za težka popravila", "teška servisna kupola", "ağır tamir tareti",
      "важка ремонтна башта", "重型修理炮塔", "重型修理車"
    ]]
  ];

  function battlefieldSupportTool(name, type) {
    if (type !== 1 && type !== 8) return "";
    const label = String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
    for (const [id, aliases] of battlefieldSupportNames) {
      if ((type === 8) !== (id === "HeavyRepair")) continue;
      if (aliases.some(alias => label === alias || label.startsWith(alias + " "))) return id;
    }
    return "";
  }

  function battlefieldDroidParts(definition, library) {
    const template = library.templateNames.get(normalizeBattlefieldModelName(definition.name));
    // Warzone also records engineers and mechanics as ordinary constructors (3)
    // and repair units (8). Their names can be localized or match a vehicle.
    const type = Number(definition.droidType);
    const cyborg = definition.body === "CyborgLightBody" && definition.propulsion === "CyborgLegs";
    let design = template || definition;
    if (cyborg && !definition.weapons.length) {
      if (type === 3 || type === 10) {
        design = { type: "CYBORG_CONSTRUCT", construct: "CyborgSpade" };
      } else if (type === 8 || type === 11) {
        design = { type: "CYBORG_REPAIR", repair: "CyborgRepair" };
      }
    }
    const bodyId = definition.body || design.body;
    const propulsionId = definition.propulsion || design.propulsion;
    const weapons = definition.weapons.length ? definition.weapons : (design.weapons || []);
    const parts = [];
    const body = library.bodyDefs[bodyId];
    const propulsion = library.propDefs[propulsionId];
    parts.push({
      role: "meta",
      propulsionType: propulsion?.type,
      droidType: design.type || body?.droidType || (body?.class === "Cyborgs" ? "CYBORG" : "DROID")
    });
    if (bodyId) {
      parts.push({ role: "body", path: battlefieldPiePath(body?.model || bodyId, "components/bodies/") });
    }
    let bodySpecificPropulsion = false;
    const propulsionModels = body?.propulsionExtraModels?.[propulsionId];
    if (propulsionModels) {
      const left = typeof propulsionModels === "string" ? propulsionModels : propulsionModels.left;
      if (left) {
        parts.push({ role: "propulsion", path: battlefieldPiePath(left, "components/prop/"), side: "left" });
        // Modern left meshes contain both sides. Only an explicit right is separate.
        const right = propulsionModels.right;
        if (right && right !== left) {
          parts.push({ role: "propulsion", path: battlefieldPiePath(right, "components/prop/"), side: "right" });
        }
        bodySpecificPropulsion = true;
        const effect = propulsionModels.still || propulsionModels.moving;
        if (effect) parts.push({ role: "effect", path: battlefieldPiePath(effect, "components/prop/"), effectState: propulsionModels.still ? "still" : "moving" });
      }
    }
    // Native cyborg body PIEs already contain the legs. A custom Legged stat
    // without its own model must not be treated as a PIE filename.
    if (propulsionId && !bodySpecificPropulsion && (!propulsion || propulsion.model)) {
      parts.push({
        role: "propulsion",
        path: battlefieldPiePath(propulsion?.model || propulsionId, "components/prop/")
      });
    }
    const addTurret = (componentId, definitions, kind, slot = 0) => {
      if (!componentId) return;
      const component = definitions[componentId];
      const mount = component?.mountModel;
      const model = component?.model || component?.sensorModel || (!component ? componentId : null);
      // Each mount layer uses the same body connector. The last layer
      // supplies the connector for the barrels.
      if (mount && component.mountOverlay) {
        parts.push({ role: "mount", path: battlefieldPiePath(component.mountOverlay, "components/weapons/"), kind, slot });
      }
      if (mount) parts.push({ role: "mount", path: battlefieldPiePath(mount, "components/weapons/"), kind, slot });
      if (model && model !== mount) {
        parts.push({ role: "weapon", path: battlefieldPiePath(model, "components/weapons/"), kind, slot });
      }
    };
    weapons.forEach((weapon, index) => addTurret(weapon, library.weaponDefs, "weapon", index));
    if (!weapons.length) {
      const droidType = Number(definition.droidType);
      addTurret(design.construct || (droidType === 3 ? "Spade1Mk1" : droidType === 10 ? "CyborgSpade" : ""), library.constructionDefs, "construct");
      const support = battlefieldSupportTool(definition.name, droidType);
      addTurret(design.repair || (droidType === 8 ? support || "LightRepair1" : droidType === 11 ? "CyborgRepair" : ""), library.repairDefs, "repair");
      addTurret(design.sensor || (droidType === 1 ? support || "SensorTurret1Mk1" : ""), library.sensorDefs, "sensor");
      addTurret(design.ecm || (droidType === 2 ? "ECM1TurretMk1" : ""), library.ecmDefs, "ecm");
      const brainWeapon = library.brainDefs[design.brain]?.turret;
      if (brainWeapon) addTurret(brainWeapon, library.weaponDefs, "weapon");
      else addTurret(design.brain || (droidType === 7 ? "CommandBrain01" : ""), library.brainDefs, "brain");
    }
    return parts;
  }

  function disposeBattlefieldModel(group) {
    if (!group) return;
    group.traverse((item) => {
      item.geometry?.dispose?.();
      const materials = Array.isArray(item.material) ? item.material : [item.material];
      materials.filter(Boolean).forEach((material) => {
        new Set([
          material.map,
          material.userData?.teamColorMask,
          material.userData?.battlefieldTexture
        ].filter(Boolean)).forEach((texture) => texture.dispose?.());
        material.dispose?.();
      });
    });
  }

  async function waitForBattlefieldModelTextures(group, timeoutMilliseconds = 5000) {
    const textures = new Set();
    group.traverse((item) => {
      const materials = Array.isArray(item.material) ? item.material : [item.material];
      materials.filter(Boolean).forEach((material) => {
        if (material.map) textures.add(material.map);
        if (material.userData?.teamColorMask) textures.add(material.userData.teamColorMask);
      });
    });
    if (!textures.size) return true;

    const startedAt = performance.now();
    const textureReady = (texture) => {
      const image = texture.image || texture.source?.data;
      if (!image) return false;
      if (typeof image.complete === "boolean") {
        return image.complete && image.naturalWidth > 0;
      }
      return Boolean(image.width || image.videoWidth);
    };
    while ([...textures].some((texture) => !textureReady(texture))
        && performance.now() - startedAt < timeoutMilliseconds) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    return [...textures].every(textureReady);
  }

  function applyBattlefieldModelPlayerColour(group, colour, THREE) {
    const teamColour = new THREE.Color(colour);
    group.traverse((item) => {
      const materials = Array.isArray(item.material) ? item.material : [item.material];
      materials.filter(Boolean).forEach((material) => {
        if (material.userData?.teamColor) {
          material.userData.teamColor.copy(teamColour);
          material.needsUpdate = true;
        }
        if (material.userData?.classicFactoryTint) {
          material.color.copy(teamColour).lerp(new THREE.Color(0xffffff), 0.2);
        }
      });
    });
  }

  async function createBattlefieldModelGroup(kind, definition, colour, library = null) {
    const modelLibrary = library || await loadBattlefieldModelLibrary();
    const { THREE } = modelLibrary;
    let group;
    if (kind === "droid") {
      const parts = battlefieldDroidParts(definition, modelLibrary);
      if (parts.length <= 1) return null;
      group = await modelLibrary.buildDroidGroup(parts);
    } else {
      const structure = modelLibrary.structureNames.get(normalizeBattlefieldModelName(definition.name));
      if (!structure) return null;
      definition.width = Math.max(1, Number(structure.width) || 1);
      definition.breadth = Math.max(1, Number(structure.breadth) || 1);
      const models = Array.isArray(structure.structureModel)
        ? structure.structureModel
        : (structure.structureModel ? [structure.structureModel] : []);
      const nonModules = models.filter((model) => !/module/i.test(model));
      const mainModel = nonModules.find((model) => !/^tr/i.test(model));
      const turretPieces = nonModules.filter((model) => /^tr/i.test(model));
      const pies = [structure.baseModel, mainModel, ...turretPieces].filter(Boolean);
      group = await modelLibrary.buildStructureGroup({
        ...structure,
        pies,
        alignPiesByOrigin: Boolean(structure.baseModel),
        preserveModelOrigin: structure.type === "WALL" || structure.type === "GATE"
      }, 0, structure.width || 1, structure.breadth || 1);
    }
    // These walkers share painted armour without a team-colour mask.
    // Mark their bases so they remain distinguishable in the boss fight.
    if (kind === "droid" && (definition.body === "LR3Warden" || definition.body === "LR3Nemesis") && group.children.length) {
      const box = new THREE.Box3().setFromObject(group);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const radius = Math.max(size.x, size.z) * 0.56;
      const marker = new THREE.Mesh(
        new THREE.RingGeometry(radius - 0.065, radius, 64),
        new THREE.MeshBasicMaterial({ color: definition.body === "LR3Warden" ? 0x00eaff : 0xff4433 })
      );
      marker.rotation.x = -Math.PI / 2;
      marker.position.set(center.x, box.min.y + 0.045, center.z);
      group.add(marker);
      group.userData.missionWalker = true;
    }
    applyBattlefieldModelPlayerColour(group, colour, THREE);
    return group;
  }

  const battlefieldSpriteHalfSpan = 0.66;

  async function createBattlefieldModelSprite(kind, definition, colour) {
    const library = await loadBattlefieldModelLibrary();
    const { THREE, renderer } = library;
    const group = await createBattlefieldModelGroup(kind, definition, colour, library);
    if (!group) return null;
    await waitForBattlefieldModelTextures(group);
    group.traverse((item) => {
      const materials = Array.isArray(item.material) ? item.material : [item.material];
      materials.filter(Boolean).forEach((material) => {
        if (material.map && material.blending === THREE.NormalBlending) {
          material.transparent = true;
          material.alphaTest = Math.max(Number(material.alphaTest) || 0, 0.5);
          material.needsUpdate = true;
        }
      });
    });
    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const directional = new THREE.DirectionalLight(0xffffff, 0.6);
    directional.position.set(10, 20, 10);
    scene.add(directional, group);
    group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(group);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const span = Math.max(size.x, size.z, 0.5) * battlefieldSpriteHalfSpan;
    const camera = new THREE.OrthographicCamera(-span, span, span, -span, 0.1, 1000);
    camera.position.set(center.x, box.max.y + Math.max(size.x, size.z, 2) * 3, center.z + 0.001);
    camera.up.set(0, 0, -1);
    camera.lookAt(center);
    renderer.clear();
    renderer.render(scene, camera);
    const sprite = document.createElement("canvas");
    if (group.userData.missionWalker) sprite.walkerSpan = span * 2;
    sprite.width = 192;
    sprite.height = 192;
    const spriteContext = sprite.getContext("2d");
    spriteContext.imageSmoothingEnabled = true;
    spriteContext.imageSmoothingQuality = "high";
    spriteContext.drawImage(renderer.domElement, 0, 0);
    if (kind === "structure") {
      sprite.structureWidth = definition.width;
      sprite.structureBreadth = definition.breadth;
    }
    disposeBattlefieldModel(group);
    return sprite;
  }

  function battlefieldModelDefinition(kind, object) {
    const id = Number(object[0]);
    return kind === "droid"
      ? battlefieldDroidDefinitions.get(id)
      : battlefieldStructureDefinitions.get(id);
  }

  function battlefieldModelKey(kind, object, definition = battlefieldModelDefinition(kind, object)) {
    if (!definition) return null;
    const colour = battlefieldPlayerColour(Number(object[1]));
    return kind === "droid"
      ? `${kind}:${definition.body}:${definition.propulsion}:${definition.weapons.join(",")}:${definition.droidType}:${[1, 8].includes(Number(definition.droidType)) ? definition.name : ""}:${colour}`
      : `${kind}:${normalizeBattlefieldModelName(definition.name)}:${definition.statType}:${colour}`;
  }

  function battlefieldModelSprite(kind, object) {
    const definition = battlefieldModelDefinition(kind, object);
    if (!definition) return null;
    const colour = battlefieldPlayerColour(Number(object[1]));
    const key = battlefieldModelKey(kind, object, definition);
    if (!battlefieldSpriteCache.has(key)) {
      battlefieldSpriteCache.set(key, null);
      createBattlefieldModelSprite(kind, definition, colour)
        .then((sprite) => {
          battlefieldSpriteCache.set(key, sprite || false);
          drawBattlefield();
        })
        .catch(() => {
          battlefieldSpriteCache.set(key, false);
          drawBattlefield();
        });
    }
    return battlefieldSpriteCache.get(key);
  }

  function battlefieldModelSpriteIsPending(kind, object) {
    const key = battlefieldModelKey(kind, object);
    return key !== null && battlefieldSpriteCache.get(key) === null;
  }

  function updateBattlefieldTimelineProgress() {
    const duration = Number(battlefieldRange.max) || 0;
    const played = duration > 0
      ? Math.max(0, Math.min(100, battlefieldCurrentTime / duration * 100))
      : 0;
    const frameIndex = battlefield3dIsActive() && battlefield3d
      ? battlefield3d.bufferFrameIndex
      : battlefieldSpriteBufferFrameIndex;
    const bufferedTime = frameIndex >= battlefieldFrames.length
      ? duration
      : Number(battlefieldFrames[Math.max(0, frameIndex - 1)]?.time || 0);
    const buffered = duration > 0
      ? Math.max(played, Math.min(100, bufferedTime / duration * 100))
      : 0;
    battlefieldRange.style.setProperty("--battlefield-play-progress", `${played}%`);
    battlefieldRange.style.setProperty("--battlefield-buffer-progress", `${buffered}%`);
    battlefieldRange.setAttribute(
      "aria-valuetext",
      `${formatDuration(battlefieldCurrentTime)} of ${formatDuration(duration)}, buffered to ${formatDuration(bufferedTime)}`
    );
  }

  function bufferBattlefieldModelSprites(timeMilliseconds) {
    const lookAheadMilliseconds = 120000;
    const replayEnd = Number(battlefieldRange.max) || 0;
    battlefieldSpriteBufferTarget = Math.max(
      battlefieldSpriteBufferTarget,
      Math.min(replayEnd, timeMilliseconds + lookAheadMilliseconds)
    );
    if (battlefieldSpriteBufferScheduled) return;

    const generation = battlefieldSpriteBufferGeneration;
    const schedule = typeof window.requestIdleCallback === "function"
      ? (callback) => window.requestIdleCallback(callback, { timeout: 250 })
      : (callback) => setTimeout(callback, 16);
    battlefieldSpriteBufferScheduled = true;
    schedule(() => {
      if (generation !== battlefieldSpriteBufferGeneration) return;
      battlefieldSpriteBufferScheduled = false;
      while (battlefieldSpriteBufferFrameIndex < battlefieldFrames.length
          && Number(battlefieldFrames[battlefieldSpriteBufferFrameIndex].time || 0) < timeMilliseconds) {
        battlefieldSpriteBufferFrameIndex += 1;
      }

      let processedFrames = 0;
      while (battlefieldSpriteBufferFrameIndex < battlefieldFrames.length && processedFrames < 2) {
        const frame = battlefieldFrames[battlefieldSpriteBufferFrameIndex];
        if (Number(frame.time || 0) > battlefieldSpriteBufferTarget) break;
        (frame.structures || []).forEach((structure) => battlefieldModelSprite("structure", structure));
        (frame.droids || []).forEach((droid) => battlefieldModelSprite("droid", droid));
        battlefieldSpriteBufferFrameIndex += 1;
        processedFrames += 1;
      }
      updateBattlefieldTimelineProgress();

      if (battlefieldSpriteBufferFrameIndex < battlefieldFrames.length
          && Number(battlefieldFrames[battlefieldSpriteBufferFrameIndex].time || 0) <= battlefieldSpriteBufferTarget) {
        bufferBattlefieldModelSprites(timeMilliseconds);
      }
    });
  }

  function battlefieldPlayerSprite(sprite, colour) {
    let colourSprites = battlefieldTintedSpriteCache.get(sprite);
    if (!colourSprites) {
      colourSprites = new Map();
      battlefieldTintedSpriteCache.set(sprite, colourSprites);
    }
    if (!colourSprites.has(colour)) {
      const tinted = document.createElement("canvas");
      tinted.width = sprite.width;
      tinted.height = sprite.height;
      const tintedContext = tinted.getContext("2d");
      tintedContext.drawImage(sprite, 0, 0);
      tintedContext.globalCompositeOperation = "source-in";
      tintedContext.fillStyle = colour;
      tintedContext.fillRect(0, 0, tinted.width, tinted.height);
      tintedContext.globalCompositeOperation = "source-over";
      tintedContext.globalAlpha = 0.28;
      tintedContext.drawImage(sprite, 0, 0);
      colourSprites.set(colour, tinted);
    }
    return colourSprites.get(colour);
  }

  function drawBattlefieldPlayerSprite(context, sprite, x, y, size, rotation, player) {
    const colour = battlefieldPlayerColour(player);
    const tinted = sprite.walkerSpan ? sprite : battlefieldPlayerSprite(sprite, colour);
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.drawImage(tinted, -size / 2, -size / 2, size, size);
    context.restore();
  }

  function battlefieldDirectionRadians(value) {
    let direction = Number(value) || 0;
    if (Math.abs(direction) > 360) direction = direction * 360 / 65536;
    return direction * Math.PI / 180;
  }

  // Some replays give straight scavenger fences near-zero headings even on vertical runs.
  // Resolve the live neighbours after destruction filtering, including when seeking backwards.
  function battlefieldWallParts(structures, definitions = battlefieldStructureDefinitions) {
    const walls = structures.filter(([id]) =>
      /^(?:Scavenger Horizontal Wall|A0BaBaHorizontalWall)$/i.test(definitions.get(Number(id))?.name)
    );
    const tile = (owner, x, y) => owner + ":" + x + ":" + y;
    const occupied = new Set(walls.map(([, owner, x, y]) => tile(owner, x, y)));
    const parts = new Map();
    for (const wall of walls) {
      const [id, owner, x, y] = wall;
      const left = occupied.has(tile(owner, x - 1, y));
      const right = occupied.has(tile(owner, x + 1, y));
      const up = occupied.has(tile(owner, x, y - 1));
      const down = occupied.has(tile(owner, x, y + 1));
      const horizontal = left || right;
      const vertical = up || down;
      const segments = [];
      // At a bend or junction, stop each one-sided arm at the tile centre.
      if (horizontal) {
        const half = vertical && left !== right;
        segments.push({ x: half ? (left ? -0.25 : 0.25) : 0, y: 0, angle: 0, length: half ? 0.5 : 1 });
      }
      if (vertical) {
        const half = horizontal && up !== down;
        segments.push({ x: 0, y: half ? (up ? -0.25 : 0.25) : 0, angle: Math.PI / 2, length: half ? 0.5 : 1 });
      }
      if (!segments.length) {
        const heading = Number(wall[7]);
        const angle = heading === 1 || heading === 4 ? Math.PI / 2
          : heading === 3 ? 0 : battlefieldDirectionRadians(heading);
        segments.push({ x: 0, y: 0, angle, length: 1 });
      }
      parts.set(id, segments);
    }
    return parts;
  }

  function orientBattlefieldWall(THREE, root, parts) {
    root.rotation.y = 0;
    const model = root.userData.battlefieldModel;
    if (!model) return;
    // Keep the centred model intact. Only junctions need a second instance.
    const arms = root.userData.wallArms ||= [];
    parts.forEach((part, index) => {
      if (!arms[index]) {
        const arm = new THREE.Group();
        arm.add(index ? model.clone(true) : model);
        root.add(arm);
        arms.push(arm);
      }
      const arm = arms[index];
      arm.position.set(part.x, 0, part.y);
      arm.rotation.y = -part.angle;
      arm.scale.x = part.length;
    });
    if (arms[1]) arms[1].visible = parts.length === 2;
  }

  function battlefieldTerrainColour(tileset, terrainType) {
    const palettes = {
      arizona: {
        ground: [116, 88, 46], brush: [100, 76, 38], rock: [136, 91, 58],
        road: [112, 104, 87], water: [28, 87, 118], cliff: [76, 61, 44], rubble: [91, 76, 58]
      },
      urban: {
        ground: [72, 78, 75], brush: [61, 73, 66], rock: [92, 91, 86],
        road: [112, 112, 105], water: [31, 76, 99], cliff: [60, 62, 59], rubble: [83, 77, 70]
      },
      rockies: {
        ground: [76, 96, 75], brush: [62, 84, 62], rock: [104, 108, 101],
        road: [105, 105, 96], water: [35, 91, 122], cliff: [67, 72, 68], rubble: [88, 85, 75]
      }
    };
    const palette = palettes[tileset] || palettes.arizona;
    if (terrainType === 6) return palette.road;
    if (terrainType === 7) return palette.water;
    if (terrainType === 8) return palette.cliff;
    if (terrainType === 9) return palette.rubble;
    if (terrainType === 5 || terrainType === 2) return palette.rock;
    if (terrainType === 1 || terrainType === 3 || terrainType === 4) return palette.brush;
    if (terrainType === 10 || terrainType === 11) return [153, 167, 169];
    return palette.ground;
  }

  function createBattlefieldTerrain(terrain) {
    if (!terrain) {
      return null;
    }
    const canvas = document.createElement("canvas");
    canvas.width = terrain.width;
    canvas.height = terrain.height;
    const context = canvas.getContext("2d");
    if (!context) {
      return null;
    }
    const image = context.createImageData(terrain.width, terrain.height);
    const heightRange = Math.max(1, terrain.maximumHeight - terrain.minimumHeight);
    const heightAt = (x, y) => terrain.heights[
      Math.max(0, Math.min(terrain.height - 1, y)) * terrain.width
      + Math.max(0, Math.min(terrain.width - 1, x))
    ];

    for (let y = 0; y < terrain.height; y += 1) {
      for (let x = 0; x < terrain.width; x += 1) {
        const index = y * terrain.width + x;
        const terrainType = terrain.terrainTypes[index];
        const base = battlefieldTerrainColour(terrain.tileset, terrainType);
        const elevation = (terrain.heights[index] - terrain.minimumHeight) / heightRange;
        const slope = (
          heightAt(x - 1, y) - heightAt(x + 1, y)
          + heightAt(x, y - 1) - heightAt(x, y + 1)
        ) / Math.max(64, heightRange);
        const light = terrainType === 7
          ? 0.82
          : Math.max(0.48, Math.min(1.28, 0.66 + elevation * 0.42 + slope * 0.22));
        const pixel = index * 4;
        image.data[pixel] = Math.round(base[0] * light);
        image.data[pixel + 1] = Math.round(base[1] * light);
        image.data[pixel + 2] = Math.round(base[2] * light);
        image.data[pixel + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
    return { ...terrain, canvas, tileCanvas: null, combinedCanvas: null };
  }

  function battlefieldTerrainCanvas() {
    if (!battlefieldTerrain) return null;
    const showBackground = Boolean(battlefieldBackground.checked);
    const showTiles = Boolean(battlefieldTiles?.checked && battlefieldTerrain.tileCanvas);
    if (showBackground && showTiles) return battlefieldTerrain.combinedCanvas;
    if (showTiles) return battlefieldTerrain.tileCanvas;
    return showBackground ? battlefieldTerrain.canvas : null;
  }

  function battlefieldTileConfig(tileset) {
    if (tileset === "urban") {
      return { folder: "tertilesc2hw-128", count: 81 };
    }
    if (tileset === "rockies") {
      return { folder: "tertilesc3hw-128", count: 80 };
    }
    return { folder: "tertilesc1hw-128", count: 78 };
  }

  function loadBattlefieldTileImage(tileset, tileId) {
    const config = battlefieldTileConfig(tileset);
    if (tileId < 0 || tileId >= config.count) return Promise.resolve(null);
    const key = `${tileset}:${tileId}`;
    if (battlefieldTileImageCache.has(key)) {
      return battlefieldTileImageCache.get(key);
    }
    const promise = new Promise((resolve) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      const name = String(tileId).padStart(2, "0");
      image.src = new URL(
        `mapmaker/classic/texpages/${config.folder}/tile-${name}.png`,
        document.baseURI
      ).href;
    });
    battlefieldTileImageCache.set(key, promise);
    return promise;
  }

  function drawBattlefieldTileImage(context, image, x, y, size, rotation, xFlip, yFlip) {
    const corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const swap = (a, b) => {
      const value = corners[a];
      corners[a] = corners[b];
      corners[b] = value;
    };
    if (xFlip) {
      swap(0, 1);
      swap(2, 3);
    }
    if (yFlip) {
      swap(0, 3);
      swap(1, 2);
    }
    if ((rotation & 3) === 1) {
      const value = corners[0];
      corners[0] = corners[3];
      corners[3] = corners[2];
      corners[2] = corners[1];
      corners[1] = value;
    } else if ((rotation & 3) === 2) {
      swap(0, 2);
      swap(3, 1);
    } else if ((rotation & 3) === 3) {
      const value = corners[0];
      corners[0] = corners[1];
      corners[1] = corners[2];
      corners[2] = corners[3];
      corners[3] = value;
    }
    const destinations = [[x, y], [x + size, y], [x + size, y + size], [x, y + size]];
    const sourceToDestination = new Map();
    corners.forEach((source, index) => {
      sourceToDestination.set(`${source[0]},${source[1]}`, destinations[index]);
    });
    const origin = sourceToDestination.get("0,0");
    const right = sourceToDestination.get("1,0");
    const down = sourceToDestination.get("0,1");
    context.save();
    context.setTransform(
      (right[0] - origin[0]) / size,
      (right[1] - origin[1]) / size,
      (down[0] - origin[0]) / size,
      (down[1] - origin[1]) / size,
      origin[0],
      origin[1]
    );
    context.drawImage(image, 0, 0, size, size);
    context.restore();
  }

  async function loadBattlefieldTerrainTiles(terrain) {
    if (!terrain?.tileIds?.length) return null;
    const tileIds = [...new Set(terrain.tileIds)];
    const images = new Map(await Promise.all(tileIds.map(async (tileId) => [
      tileId,
      await loadBattlefieldTileImage(terrain.tileset, tileId)
    ])));
    if (![...images.values()].some(Boolean)) return null;

    const quality = battlefieldTileQuality?.value || "low";
    const qualitySettings = {
      low: { maximumTileSize: 16, maximumTextureSize: 2048 },
      medium: { maximumTileSize: 32, maximumTextureSize: 4096 },
      high: { maximumTileSize: 64, maximumTextureSize: 8192 },
      ultra: { maximumTileSize: 128, maximumTextureSize: 16384 }
    };
    const { maximumTileSize, maximumTextureSize } = qualitySettings[quality] || qualitySettings.low;
    const tileSize = Math.max(
      4,
      Math.min(maximumTileSize, Math.floor(maximumTextureSize / Math.max(terrain.width, terrain.height)))
    );
    const tileCanvas = document.createElement("canvas");
    tileCanvas.width = terrain.width * tileSize;
    tileCanvas.height = terrain.height * tileSize;
    const tileContext = tileCanvas.getContext("2d");
    const combinedCanvas = document.createElement("canvas");
    combinedCanvas.width = tileCanvas.width;
    combinedCanvas.height = tileCanvas.height;
    const combinedContext = combinedCanvas.getContext("2d");
    if (!tileContext || !combinedContext) return null;
    tileContext.imageSmoothingEnabled = true;
    tileContext.imageSmoothingQuality = "high";
    tileContext.fillStyle = "#18242b";
    tileContext.fillRect(0, 0, tileCanvas.width, tileCanvas.height);
    combinedContext.imageSmoothingEnabled = true;
    combinedContext.imageSmoothingQuality = "high";
    combinedContext.drawImage(terrain.canvas, 0, 0, combinedCanvas.width, combinedCanvas.height);
    for (let row = 0; row < terrain.height; row += 1) {
      for (let column = 0; column < terrain.width; column += 1) {
        const index = row * terrain.width + column;
        const image = images.get(terrain.tileIds[index]);
        if (!image) continue;
        drawBattlefieldTileImage(
          tileContext,
          image,
          column * tileSize,
          row * tileSize,
          tileSize,
          terrain.tileRotations[index],
          terrain.tileXFlips[index],
          terrain.tileYFlips[index]
        );
        drawBattlefieldTileImage(
          combinedContext,
          image,
          column * tileSize,
          row * tileSize,
          tileSize,
          terrain.tileRotations[index],
          terrain.tileXFlips[index],
          terrain.tileYFlips[index]
        );
      }
    }
    return { tileCanvas, combinedCanvas };
  }

  function refreshBattlefieldTerrain() {
    if (battlefield3dIsActive()) setBattlefield3dLoading(true);
    if (battlefield3d) battlefield3d.terrainSource = null;
    requestAnimationFrame(drawBattlefield);
  }

  function prepareBattlefieldTerrainTiles(terrain, preserveSelection = false) {
    if (!battlefieldTiles || !terrain?.tileIds?.length) return;
    const tilesWereChecked = battlefieldTiles.checked;
    if (!preserveSelection) battlefieldTiles.checked = true;
    battlefieldTiles.disabled = true;
    if (battlefieldTileQuality) battlefieldTileQuality.disabled = true;
    setFixedTooltip(battlefieldTiles.closest(".replay-battlefield-option"), "Loading map tiles");
    loadBattlefieldTerrainTiles(terrain)
      .then((canvases) => {
        if (battlefieldTerrain !== terrain) return;
        terrain.tileCanvas = canvases?.tileCanvas || null;
        terrain.combinedCanvas = canvases?.combinedCanvas || null;
        battlefieldTiles.disabled = !terrain.tileCanvas;
        battlefieldTiles.checked = Boolean(terrain.tileCanvas && (!preserveSelection || tilesWereChecked));
        if (battlefieldTileQuality) battlefieldTileQuality.disabled = !terrain.tileCanvas;
        setFixedTooltip(battlefieldTiles.closest(".replay-battlefield-option"), terrain.tileCanvas
          ? `Use ${terrain.tileset} map tiles`
          : "Map tiles are unavailable");
        refreshBattlefieldTerrain();
      })
      .catch(() => {
        if (battlefieldTerrain !== terrain) return;
        battlefieldTiles.checked = false;
        battlefieldTiles.disabled = true;
        if (battlefieldTileQuality) battlefieldTileQuality.disabled = true;
        setFixedTooltip(battlefieldTiles.closest(".replay-battlefield-option"), "Map tiles are unavailable");
      });
  }

  function battlefield3dIsActive() {
    return Boolean(
      battlefieldViewMode?.value === "3d"
      && battlefield3dCanvas
      && !battlefield3dCanvas.hidden
      && battlefield3d
    );
  }

  async function ensureBattlefield3d() {
    if (battlefield3d) {
      return battlefield3d;
    }
    if (!battlefield3dCanvas) {
      throw new Error("The 3D battlefield canvas is unavailable.");
    }
    if (battlefield3dInitPromise) {
      return battlefield3dInitPromise;
    }

    battlefield3dInitPromise = (async () => {
      const library = await loadBattlefieldModelLibrary();
      if (battlefield3d) return battlefield3d;
      const { THREE } = library;
      const renderer = new THREE.WebGLRenderer({
        canvas: battlefield3dCanvas,
        antialias: true
      });
      renderer.setClearColor(0x071016, 1);
      if ("outputColorSpace" in renderer && THREE.SRGBColorSpace) {
        renderer.outputColorSpace = THREE.SRGBColorSpace;
      }
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x071016);
      const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 5000);
      const terrainRoot = new THREE.Group();
      const objectRoot = new THREE.Group();
      const eventRoot = new THREE.Group();
      terrainRoot.name = "Replay terrain";
      objectRoot.name = "Replay objects";
      eventRoot.name = "Replay events";
      scene.add(terrainRoot, objectRoot, eventRoot);
      scene.add(new THREE.AmbientLight(0xffffff, 0.86));
      const keyLight = new THREE.DirectionalLight(0xffffff, 0.78);
      keyLight.position.set(90, 180, 120);
      scene.add(keyLight);
      const fillLight = new THREE.DirectionalLight(0x6de8ff, 0.24);
      fillLight.position.set(-100, 80, -70);
      scene.add(fillLight);

      const droidGeometry = new THREE.ConeGeometry(0.34, 0.76, 4);
      droidGeometry.rotateY(Math.PI / 4);
      const structureGeometry = new THREE.BoxGeometry(0.9, 0.64, 0.9);
      battlefield3d = {
        THREE,
        library,
        renderer,
        scene,
        camera,
        terrainRoot,
        objectRoot,
        eventRoot,
        eventMarkers: new Map(),
        selectionMarkers: new Map(),
        hasPresentedFrame: false,
        terrainSource: null,
        terrainMapWidth: 0,
        terrainMapHeight: 0,
        terrainMesh: null,
        objects: new Map(),
        prototypes: new Map(),
        prototypePromises: new Map(),
        bufferFrameIndex: 0,
        bufferTarget: 0,
        bufferScheduled: false,
        fallbackGeometries: { droid: droidGeometry, structure: structureGeometry },
        fallbackMaterials: new Map(),
        pixelRatio: 0,
        width: 0,
        height: 0
      };
      return battlefield3d;
    })();

    try {
      return await battlefield3dInitPromise;
    } catch (error) {
      battlefield3dInitPromise = null;
      throw error;
    }
  }

  function clearBattlefield3dRoot(root) {
    if (!root) return;
    while (root.children.length) {
      root.remove(root.children[root.children.length - 1]);
    }
  }

  function clearBattlefield3dEventRoot(root) {
    if (!root) return;
    root.children.slice().forEach((child) => {
      root.remove(child);
      child.geometry?.dispose?.();
      child.material?.dispose?.();
    });
  }

  function resetBattlefield3dReplay() {
    battlefield3dGeneration += 1;
    if (!battlefield3d) return;
    if (battlefield3d.scenery) {
      battlefield3d.scene.remove(battlefield3d.scenery);
      battlefield3d.scenery.children.forEach(mesh => {
        mesh.dispose();
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
      battlefield3d.scenery = null;
    }
    clearBattlefield3dRoot(battlefield3d.objectRoot);
    clearBattlefield3dEventRoot(battlefield3d.eventRoot);
    battlefield3d.eventMarkers.clear();
    battlefield3d.selectionMarkers.clear();
    battlefield3d.hasPresentedFrame = false;
    battlefield3d.objects.clear();
    battlefield3d.prototypePromises.clear();
    battlefield3d.bufferFrameIndex = 0;
    battlefield3d.bufferTarget = 0;
    battlefield3d.bufferScheduled = false;
    battlefield3d.prototypes.forEach((group) => disposeBattlefieldModel(group));
    battlefield3d.prototypes.clear();
    battlefield3d.terrainRoot.children.slice().forEach((child) => {
      battlefield3d.terrainRoot.remove(child);
      disposeBattlefieldModel(child);
    });
    battlefield3d.terrainSource = null;
    battlefield3d.terrainMapWidth = 0;
    battlefield3d.terrainMapHeight = 0;
    battlefield3d.terrainMesh = null;
    battlefield3d.renderer.renderLists?.dispose?.();
  }

  function battlefield3dMaterial(state, kind, colour) {
    const key = `${kind}:${colour}`;
    if (!state.fallbackMaterials.has(key)) {
      state.fallbackMaterials.set(key, new state.THREE.MeshLambertMaterial({
        color: new state.THREE.Color(colour)
      }));
    }
    return state.fallbackMaterials.get(key);
  }

  function createBattlefield3dFallback(state, kind, colour, definition) {
    const root = new state.THREE.Group();
    const geometry = kind === "droid"
      ? state.fallbackGeometries.droid
      : state.fallbackGeometries.structure;
    const mesh = new state.THREE.Mesh(geometry, battlefield3dMaterial(state, kind, colour));
    mesh.position.y = kind === "droid" ? 0.38 : 0.32;
    if (kind === "structure") {
      mesh.scale.set(
        Math.max(1, Number(definition?.width) || 1),
        1,
        Math.max(1, Number(definition?.breadth) || 1)
      );
    }
    root.add(mesh);
    return root;
  }

  function createBattlefield3dModelInstance(state, prototype, kind, colour, definition) {
    const root = new state.THREE.Group();
    const model = prototype.clone(true);
    model.updateMatrixWorld(true);
    const box = new state.THREE.Box3().setFromObject(model);
    if (!box.isEmpty()) {
      const center = box.getCenter(new state.THREE.Vector3());
      model.position.x -= center.x;
      model.position.y -= box.min.y;
      model.position.z -= center.z;
    }
    root.add(model);
    root.userData.battlefieldModel = model;
    return root;
  }

  function battlefield3dPrototypePromise(state, kind, object, definition, modelKey) {
    if (!definition || !modelKey || state.prototypes.has(modelKey)) return null;
    let promise = state.prototypePromises.get(modelKey);
    if (!promise) {
      const generation = battlefield3dGeneration;
      const colour = battlefieldPlayerColour(Number(object[1]));
      promise = createBattlefieldModelGroup(kind, definition, colour, state.library)
        .then(async (group) => {
          if (!group) return null;
          if (battlefield3d !== state || generation !== battlefield3dGeneration) {
            disposeBattlefieldModel(group);
            return null;
          }
          const texturesReady = await waitForBattlefieldModelTextures(group, 15000);
          if (battlefield3d !== state || generation !== battlefield3dGeneration) {
            disposeBattlefieldModel(group);
            return null;
          }
          if (!texturesReady) {
            disposeBattlefieldModel(group);
            return null;
          }
          state.prototypes.set(modelKey, group);
          return group;
        })
        .catch(() => {
          state.prototypePromises.delete(modelKey);
          return null;
        });
      state.prototypePromises.set(modelKey, promise);
    }
    return promise;
  }

  function battlefield3dRequestPrototype(state, entry, kind, object, definition, modelKey) {
    if (!definition || !modelKey || state.prototypes.has(modelKey)
        || entry.requestedModelKey === modelKey || entry.failedModelKey === modelKey) return;
    entry.requestedModelKey = modelKey;
    const promise = battlefield3dPrototypePromise(state, kind, object, definition, modelKey);
    if (!promise) return;
    promise.then((prototype) => {
      if (!prototype) {
        if (entry.requestedModelKey === modelKey) {
          entry.requestedModelKey = null;
          entry.failedModelKey = modelKey;
          drawBattlefield();
        }
        return;
      }
      if (battlefield3d !== state) return;
      const current = state.objects.get(entry.objectKey);
      if (current !== entry || entry.requestedModelKey !== modelKey) return;
      const colour = battlefieldPlayerColour(entry.owner);
      const replacement = createBattlefield3dModelInstance(
        state, prototype, kind, colour, definition
      );
      replacement.position.copy(entry.root.position);
      replacement.rotation.copy(entry.root.rotation);
      replacement.visible = entry.root.visible;
      state.objectRoot.remove(entry.root);
      state.objectRoot.add(replacement);
      entry.root = replacement;
      entry.loadedModelKey = modelKey;
      entry.requestedModelKey = null;
      drawBattlefield();
    });
  }

  function bufferBattlefield3dModels(state, timeMilliseconds) {
    const lookAheadMilliseconds = 120000;
    const replayEnd = Number(battlefieldRange.max) || 0;
    state.bufferTarget = Math.max(
      state.bufferTarget,
      Math.min(replayEnd, timeMilliseconds + lookAheadMilliseconds)
    );
    if (state.bufferScheduled) return;

    const generation = battlefield3dGeneration;
    const schedule = typeof window.requestIdleCallback === "function"
      ? (callback) => window.requestIdleCallback(callback, { timeout: 250 })
      : (callback) => setTimeout(callback, 16);
    state.bufferScheduled = true;
    schedule(() => {
      if (battlefield3d !== state || generation !== battlefield3dGeneration) return;
      state.bufferScheduled = false;
      while (state.bufferFrameIndex < battlefieldFrames.length
          && Number(battlefieldFrames[state.bufferFrameIndex].time || 0) < timeMilliseconds) {
        state.bufferFrameIndex += 1;
      }

      let processedFrames = 0;
      while (state.bufferFrameIndex < battlefieldFrames.length && processedFrames < 2) {
        const frame = battlefieldFrames[state.bufferFrameIndex];
        if (Number(frame.time || 0) > state.bufferTarget) break;
        [
          ["structure", frame.structures || []],
          ["droid", frame.droids || []]
        ].forEach(([kind, objects]) => {
          objects.forEach((object) => {
            const definition = battlefieldModelDefinition(kind, object);
            const modelKey = battlefieldModelKey(kind, object, definition);
            battlefield3dPrototypePromise(state, kind, object, definition, modelKey);
          });
        });
        state.bufferFrameIndex += 1;
        processedFrames += 1;
      }
      updateBattlefieldTimelineProgress();

      if (state.bufferFrameIndex < battlefieldFrames.length
          && Number(battlefieldFrames[state.bufferFrameIndex].time || 0) <= state.bufferTarget) {
        bufferBattlefield3dModels(state, timeMilliseconds);
      }
    });
  }

  function battlefield3dHeightAt(x, y) {
    if (!battlefieldTerrain?.heights?.length) return 0;
    const width = Number(battlefieldTerrain.width) || 1;
    const height = Number(battlefieldTerrain.height) || 1;
    const sampleX = Math.max(0, Math.min(width - 1, Number(x) || 0));
    const sampleY = Math.max(0, Math.min(height - 1, Number(y) || 0));
    const x0 = Math.floor(sampleX);
    const y0 = Math.floor(sampleY);
    const x1 = Math.min(width - 1, x0 + 1);
    const y1 = Math.min(height - 1, y0 + 1);
    const ratioX = sampleX - x0;
    const ratioY = sampleY - y0;
    const at = (sampleColumn, sampleRow) => Number(
      battlefieldTerrain.heights[sampleRow * width + sampleColumn]
    ) || 0;
    const north = at(x0, y0) + (at(x1, y0) - at(x0, y0)) * ratioX;
    const south = at(x0, y1) + (at(x1, y1) - at(x0, y1)) * ratioX;
    return (north + (south - north) * ratioY) * 0.015;
  }

  function updateBattlefield3dTerrainStyle(state) {
    const material = state.terrainMesh?.material;
    if (!material) return;
    const texture = material.userData?.battlefieldTexture || null;
    const showTexture = Boolean(texture);
    material.map = showTexture ? texture : null;
    material.color.setHex(showTexture ? 0xffffff : 0x18242b);
    material.needsUpdate = true;
    state.terrainMesh.visible = true;
  }

  function ensureBattlefield3dTerrain(state, map) {
    if (state.terrainSource === battlefieldTerrain
        && state.terrainMapWidth === map.width
        && state.terrainMapHeight === map.height) {
      updateBattlefield3dTerrainStyle(state);
      return;
    }

    state.terrainRoot.children.slice().forEach((child) => {
      state.terrainRoot.remove(child);
      disposeBattlefieldModel(child);
    });
    state.terrainSource = battlefieldTerrain;
    state.terrainMapWidth = map.width;
    state.terrainMapHeight = map.height;
    state.terrainMesh = null;
    const { THREE } = state;
    const width = Math.max(1, Math.round(map.width));
    const height = Math.max(1, Math.round(map.height));
    const groundGeometry = new THREE.PlaneGeometry(width, height);
    groundGeometry.rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(
      groundGeometry,
      new THREE.MeshLambertMaterial({ color: 0x18242b })
    );
    ground.position.set(width / 2, -0.025, height / 2);
    state.terrainRoot.add(ground);

    if (battlefieldTerrain?.heights?.length) {
      const positions = [];
      const uvs = [];
      const indices = [];
      const heightWidth = Number(battlefieldTerrain.width) || width;
      const heightHeight = Number(battlefieldTerrain.height) || height;
      const heightAt = (column, row) => {
        const sourceX = Math.max(0, Math.min(heightWidth - 1, column));
        const sourceY = Math.max(0, Math.min(heightHeight - 1, row));
        return (Number(battlefieldTerrain.heights[sourceY * heightWidth + sourceX]) || 0) * 0.015;
      };
      for (let row = 0; row <= height; row += 1) {
        for (let column = 0; column <= width; column += 1) {
          positions.push(column, heightAt(column, row), row);
          uvs.push(column / width, 1 - row / height);
        }
      }
      const rowWidth = width + 1;
      for (let row = 0; row < height; row += 1) {
        for (let column = 0; column < width; column += 1) {
          const northwest = row * rowWidth + column;
          const northeast = northwest + 1;
          const southwest = northwest + rowWidth;
          const southeast = southwest + 1;
          indices.push(northwest, southwest, northeast, northeast, southwest, southeast);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const terrainCanvas = battlefieldTerrainCanvas();
      const texture = terrainCanvas ? new THREE.CanvasTexture(terrainCanvas) : null;
      if (texture) {
        texture.magFilter = THREE.LinearFilter;
        texture.minFilter = THREE.LinearMipMapLinearFilter;
        if ("colorSpace" in texture && THREE.SRGBColorSpace) {
          texture.colorSpace = THREE.SRGBColorSpace;
        }
      }
      const material = new THREE.MeshLambertMaterial({ map: texture, side: THREE.DoubleSide });
      material.userData.battlefieldTexture = texture;
      state.terrainMesh = new THREE.Mesh(geometry, material);
      updateBattlefield3dTerrainStyle(state);
      state.terrainRoot.add(state.terrainMesh);
    }

    const grid = new THREE.GridHelper(
      Math.max(width, height), 10, 0x6de8ff, 0x26434c
    );
    grid.position.set(width / 2, 0.045, height / 2);
    grid.material.transparent = true;
    grid.material.opacity = battlefieldTerrain ? 0.16 : 0.3;
    grid.visible = !battlefieldBackground.checked && !battlefieldTiles.checked;
    state.terrainRoot.add(grid);
  }

  function updateBattlefield3dObject(state, kind, object) {
    const objectKey = `${kind}:${Number(object[0])}`;
    const definition = battlefieldModelDefinition(kind, object);
    const colour = battlefieldPlayerColour(Number(object[1]));
    const modelKey = battlefieldModelKey(kind, object, definition);
    const visualKey = modelKey || `${kind}:fallback:${colour}`;
    let entry = state.objects.get(objectKey);
    if (!entry || entry.visualKey !== visualKey) {
      if (entry) state.objectRoot.remove(entry.root);
      const prototype = modelKey ? state.prototypes.get(modelKey) : null;
      const root = prototype
        ? createBattlefield3dModelInstance(state, prototype, kind, colour, definition)
        : createBattlefield3dFallback(state, kind, colour, definition);
      entry = {
        objectKey,
        visualKey,
        modelKey,
        owner: Number(object[1]),
        root,
        requestedModelKey: null,
        loadedModelKey: prototype ? modelKey : null,
        failedModelKey: null
      };
      state.objects.set(objectKey, entry);
      state.objectRoot.add(root);
    }
    entry.owner = Number(object[1]);
    entry.root.visible = true;
    entry.root.position.set(
      Number(object[2]) || 0,
      battlefield3dHeightAt(object[2], object[3]) + (kind === "structure" ? 0.02 : 0),
      Number(object[3]) || 0
    );
    entry.root.rotation.y = -battlefieldDirectionRadians(object[7]);
    battlefield3dRequestPrototype(state, entry, kind, object, definition, modelKey);
    return entry;
  }

  function updateBattlefield3dCamera(state, map, rect) {
    const scale = Math.max(0.75, battlefieldView.scale);
    const targetX = map.width / 2
      - battlefieldView.offsetX / Math.max(1, rect.width * scale) * map.width;
    const targetZ = map.height / 2
      - battlefieldView.offsetY / Math.max(1, rect.height * scale) * map.height;
    const span = Math.max(map.width, map.height, 8);
    const isFullscreen = document.fullscreenElement === battlefieldStage;
    const distance = Math.max(8, span * (isFullscreen ? 1.55 : 1.9) / scale);
    const azimuth = Math.PI / 4 + battlefieldView.rotation;
    const elevation = Math.PI * 0.34;
    const horizontal = Math.cos(elevation) * distance;
    state.camera.position.set(
      targetX + Math.sin(azimuth) * horizontal,
      Math.sin(elevation) * distance,
      targetZ + Math.cos(azimuth) * horizontal
    );
    state.camera.near = Math.max(0.05, distance / 2000);
    state.camera.far = Math.max(1000, distance * 8);
    state.camera.aspect = rect.width / rect.height;
    state.camera.updateProjectionMatrix();
    state.camera.lookAt(targetX, 0, targetZ);
  }

  function battlefield3dGroundPoint(canvasX, canvasY, canvas = battlefield3dCanvas) {
    if (!battlefield3d || !canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const { THREE, camera } = battlefield3d;
    camera.updateMatrixWorld(true);
    const point = new THREE.Vector3(
      canvasX / rect.width * 2 - 1,
      -(canvasY / rect.height) * 2 + 1,
      0.5
    ).unproject(camera);
    const direction = point.sub(camera.position).normalize();
    if (Math.abs(direction.y) < 0.000001) return null;
    const distance = -camera.position.y / direction.y;
    if (distance < 0) return null;
    return camera.position.clone().add(direction.multiplyScalar(distance));
  }

  function moveBattlefield3dTarget(deltaX, deltaZ, rect, map) {
    if (!rect.width || !rect.height || !map.width || !map.height) return;
    battlefieldView.offsetX -= deltaX / map.width * rect.width * battlefieldView.scale;
    battlefieldView.offsetY -= deltaZ / map.height * rect.height * battlefieldView.scale;
  }

  async function loadBattlefieldScenery(state, root, features) {
    const { THREE, library } = state;
    const definitions = await fetchBattlefieldJson("mapmaker/features.json");
    const models = new Map(Object.values(definitions).map(def => [def.id.toLowerCase(), def]));
    const placements = new Map();
    for (const feature of features) {
      const def = models.get(feature.name.toLowerCase());
      if (!def?.model) continue;
      if (!placements.has(def)) placements.set(def, []);
      placements.get(def).push(feature);
    }
    // Batch repeated scenery by model so hundreds of walls and trees share draw calls.
    await Promise.all([...placements].map(async ([def, objects]) => {
      const group = await library.buildStructureGroup({ ...def, pies: [def.model] }, 0, def.width, def.breadth);
      await waitForBattlefieldModelTextures(group);
      group.updateMatrixWorld(true);
      group.traverse(part => {
        if (!part.isMesh) return;
        if (state.scenery !== root) {
          part.geometry.dispose();
          part.material.dispose();
          return;
        }
        const mesh = new THREE.InstancedMesh(part.geometry, part.material, objects.length);
        const transform = new THREE.Matrix4();
        objects.forEach(({ x, y, angle }, index) => {
          transform.makeRotationY(-angle);
          transform.setPosition(x, battlefield3dHeightAt(x, y) + 0.02, y);
          mesh.setMatrixAt(index, transform.multiply(part.matrixWorld));
        });
        root.add(mesh);
      });
    }));
    if (state.scenery === root) drawBattlefield();
  }

  function drawBattlefield3d() {
    if (!battlefield3d || !battlefieldFrames.length || !battlefieldExtraction
        || battlefieldPanel.hidden || !battlefield3dCanvas) {
      setBattlefield3dLoading(false);
      return;
    }
    const state = battlefield3d;
    const rect = battlefield3dCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const pair = battlefieldFramePair(battlefieldCurrentTime);
    const map = battlefieldMapSize(pair.current);
    const structures = battlefieldStructures.checked
      ? interpolateBattlefieldObjects(pair.current.structures || [], pair.next.structures || [], pair.ratio)
        .filter((structure) => !battlefieldObjectWasDestroyed("structure", structure, battlefieldCurrentTime))
      : [];
    const droids = battlefieldDroids.checked
      ? interpolateBattlefieldObjects(pair.current.droids || [], pair.next.droids || [], pair.ratio)
        .filter((droid) => !battlefieldObjectWasDestroyed("droid", droid, battlefieldCurrentTime))
      : [];
    ensureBattlefield3dTerrain(state, map);
    if (!state.scenery && battlefieldStructures.checked && battlefieldExtraction.mapScenery?.length) {
      state.scenery = new state.THREE.Group();
      state.scene.add(state.scenery);
      loadBattlefieldScenery(state, state.scenery, battlefieldExtraction.mapScenery)
        .catch(error => console.warn("Unable to load map scenery", error));
    }
    if (state.scenery) state.scenery.visible = battlefieldStructures.checked;
    const visibleObjectKeys = new Set();
    if (battlefieldStructures.checked) battlefieldOilSites(pair.current).forEach(site => {
      const key = `oil:${site[0]}`;
      visibleObjectKeys.add(key);
      let entry = state.objects.get(key);
      if (!entry) {
        const root = new state.THREE.Mesh(
          new state.THREE.RingGeometry(0.25, 0.55, 20),
          new state.THREE.MeshBasicMaterial({ color: 0xffcf58, side: state.THREE.DoubleSide, depthWrite: false, depthTest: false, transparent: true })
        );
        root.rotation.x = -Math.PI / 2;
        root.renderOrder = 5;
        entry = { root };
        state.objects.set(key, entry);
        state.objectRoot.add(root);
      }
      entry.root.position.set(site[1], battlefield3dHeightAt(site[1], site[2]) + 0.12, site[2]);
    });
    let pendingModels = 0;
    let visibleStructures = 0;
    let visibleDroids = 0;
    const walls = battlefieldWallParts(structures);
    structures.forEach((structure) => {
      if (battlefieldOwnerIsHidden(structure[1])) return;
      visibleStructures += 1;
      const entry = updateBattlefield3dObject(state, "structure", structure);
      const parts = walls.get(structure[0]);
      if (parts) orientBattlefieldWall(state.THREE, entry.root, parts);
      visibleObjectKeys.add(entry.objectKey);
      if (entry.modelKey && entry.loadedModelKey !== entry.modelKey
          && entry.failedModelKey !== entry.modelKey) pendingModels += 1;
    });
    droids.forEach((droid) => {
      if (battlefieldOwnerIsHidden(droid[1])) return;
      visibleDroids += 1;
      const entry = updateBattlefield3dObject(state, "droid", droid);
      visibleObjectKeys.add(entry.objectKey);
      if (entry.modelKey && entry.loadedModelKey !== entry.modelKey
          && entry.failedModelKey !== entry.modelKey) pendingModels += 1;
    });
    const activeSelectionKeys = new Set();
    if (battlefieldSelectedPlayer !== null) {
      droids.forEach((droid) => {
        if (battlefieldOwnerIsHidden(droid[1])
            || battlefieldPlayerPositionForOwner(droid[1]) !== battlefieldSelectedPlayer) return;
        const selectionKey = Number(droid[0]);
        activeSelectionKeys.add(selectionKey);
        let marker = state.selectionMarkers.get(selectionKey);
        if (!marker) {
          marker = new state.THREE.Mesh(
            new state.THREE.RingGeometry(0.48, 0.64, 24),
            new state.THREE.MeshBasicMaterial({
              color: 0x7df3ff,
              transparent: true,
              opacity: 0.92,
              side: state.THREE.DoubleSide,
              depthWrite: false,
              depthTest: false
            })
          );
          marker.rotation.x = -Math.PI / 2;
          marker.renderOrder = 10;
          state.selectionMarkers.set(selectionKey, marker);
          state.eventRoot.add(marker);
        }
        marker.position.set(
          Number(droid[2]),
          battlefield3dHeightAt(droid[2], droid[3]) + 0.16,
          Number(droid[3])
        );
      });
    }
    state.selectionMarkers.forEach((marker, selectionKey) => {
      if (activeSelectionKeys.has(selectionKey)) return;
      state.eventRoot.remove(marker);
      marker.geometry.dispose();
      marker.material.dispose();
      state.selectionMarkers.delete(selectionKey);
    });
    const activeEventKeys = new Set();
    activeBattlefieldEventMarkers().forEach((event) => {
      activeEventKeys.add(event.id);
      const colour = event.type === "research"
        ? 0x6de8ff
        : event.type === "structure" ? 0xffb84d : 0xff6262;
      let marker = state.eventMarkers.get(event.id);
      if (!marker) {
        marker = new state.THREE.Mesh(
          new state.THREE.RingGeometry(0.52, 0.68, 24),
          new state.THREE.MeshBasicMaterial({
            color: colour,
            transparent: true,
            side: state.THREE.DoubleSide,
            depthWrite: false
          })
        );
        marker.rotation.x = -Math.PI / 2;
        state.eventMarkers.set(event.id, marker);
        state.eventRoot.add(marker);
      }
      marker.material.opacity = 1 - event.progress * 0.72;
      marker.position.set(event.x, battlefield3dHeightAt(event.x, event.y) + 0.34, event.y);
      marker.scale.setScalar(1 + event.progress * 2.2);
    });
    state.eventMarkers.forEach((marker, eventId) => {
      if (activeEventKeys.has(eventId)) return;
      state.eventRoot.remove(marker);
      marker.geometry.dispose();
      marker.material.dispose();
      state.eventMarkers.delete(eventId);
    });
    state.objects.forEach((entry, objectKey) => {
      if (visibleObjectKeys.has(objectKey)) return;
      state.objectRoot.remove(entry.root);
      if (objectKey.startsWith("oil:")) disposeBattlefieldModel(entry.root);
      state.objects.delete(objectKey);
    });
    bufferBattlefield3dModels(state, battlefieldCurrentTime);

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (state.pixelRatio !== pixelRatio) {
      state.pixelRatio = pixelRatio;
      state.renderer.setPixelRatio(pixelRatio);
    }
    if (state.width !== Math.round(rect.width) || state.height !== Math.round(rect.height)) {
      state.width = Math.round(rect.width);
      state.height = Math.round(rect.height);
      state.renderer.setSize(state.width, state.height, false);
    }
    updateBattlefield3dCamera(state, map, rect);
    state.library.updateDroidAnimations?.(state.objectRoot, battlefieldCurrentTime);
    state.renderer.render(state.scene, state.camera);
    const waitingForFirstFrame = !state.hasPresentedFrame;
    state.hasPresentedFrame = true;
    const waitingForTiles = Boolean(
      battlefieldTiles.checked
      && battlefieldTiles.disabled
      && battlefieldTerrain?.tileIds?.length
    );
    setBattlefield3dLoading(waitingForFirstFrame || pendingModels > 0 || waitingForTiles);
    if (waitingForFirstFrame) {
      requestAnimationFrame(() => {
        if (battlefield3dIsActive()) drawBattlefield();
      });
    }

    const fieldWidth = Math.max(1, rect.width - 24);
    const fieldHeight = Math.max(1, rect.height - 24);
    drawBattlefieldMinimap(map, structures, droids, fieldWidth, fieldHeight);
    battlefieldTime.value = formatDuration(battlefieldCurrentTime);
    battlefieldRange.value = String(Math.round(battlefieldCurrentTime));
    updateBattlefieldTimelineProgress();
    updateBattlefieldMomentumCursor();
    updateBattlefieldPlayerStats();
    battlefieldZoom.value = `${Math.round(battlefieldView.scale * 100)}%`;
    battlefieldZoomSlider.value = String(Math.round(battlefieldView.scale * 100));
    battlefieldStatus.textContent = `${visibleDroids.toLocaleString()} units · ${visibleStructures.toLocaleString()} structures · 3D view`
      + (battlefieldExtraction?.modelAssetsError ? " · Custom models unavailable: the original mod files are needed." : "");
  }

  async function setBattlefieldViewMode(mode) {
    const use3d = mode === "3d";
    if (!use3d || !battlefield3dCanvas) {
      setBattlefield3dLoading(false);
      syncBattlefieldRotationControls(false);
      if (battlefieldViewMode && !battlefield3dCanvas) battlefieldViewMode.value = "2d";
      battlefieldCanvas.hidden = false;
      if (battlefield3dCanvas) battlefield3dCanvas.hidden = true;
      requestAnimationFrame(() => {
        drawBattlefield();
        requestAnimationFrame(() => {
          if (battlefieldViewMode?.value !== "3d") drawBattlefield();
        });
      });
      return;
    }

    battlefieldCanvas.hidden = false;
    battlefield3dCanvas.hidden = true;
    setBattlefield3dLoading(true);
    try {
      await new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });
      if (battlefieldViewMode?.value !== "3d") return;
      await ensureBattlefield3d();
      if (battlefieldViewMode?.value !== "3d") return;
      battlefieldCanvas.hidden = true;
      battlefield3dCanvas.hidden = false;
      syncBattlefieldRotationControls(true);
      if (battlefield3d) {
        battlefield3d.width = 0;
        battlefield3d.height = 0;
        battlefield3d.hasPresentedFrame = false;
      }
      requestAnimationFrame(() => {
        drawBattlefield();
        requestAnimationFrame(() => {
          if (battlefield3dIsActive()) drawBattlefield();
        });
      });
    } catch (error) {
      setBattlefield3dLoading(false);
      syncBattlefieldRotationControls(false);
      console.warn("Unable to start the 3D battlefield.", error);
      if (battlefieldViewMode) battlefieldViewMode.value = "2d";
      battlefieldCanvas.hidden = false;
      battlefield3dCanvas.hidden = true;
      battlefieldStatus.textContent = "3D view unavailable · showing 2D battlefield";
      requestAnimationFrame(drawBattlefield);
    }
  }

  function battlefieldMapSize(frame) {
    if (battlefieldTerrain) {
      return { width: battlefieldTerrain.width, height: battlefieldTerrain.height };
    }
    const firstMap = battlefieldFrames.find((item) => item.map)?.map;
    if (firstMap?.width > 0 && firstMap?.height > 0) {
      return { width: Number(firstMap.width), height: Number(firstMap.height) };
    }

    const objects = [...(frame.droids || []), ...(frame.structures || [])];
    return {
      width: Math.max(...objects.map((object) => Number(object[2]) || 0), 1),
      height: Math.max(...objects.map((object) => Number(object[3]) || 0), 1)
    };
  }

  function drawBattlefield2d() {
    if (!battlefieldFrames.length || !battlefieldExtraction || battlefieldPanel.hidden) {
      setBattlefield3dLoading(false);
      return;
    }

    const context = battlefieldCanvas.getContext("2d");
    if (!context) {
      return;
    }

    const pair = battlefieldFramePair(battlefieldCurrentTime);
    const map = battlefieldMapSize(pair.current);
    battlefieldCanvas.style.aspectRatio = `${map.width} / ${map.height}`;
    const rect = battlefieldCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const canvasWidth = Math.max(1, Math.round(rect.width * pixelRatio));
    const canvasHeight = Math.max(1, Math.round(rect.height * pixelRatio));
    if (battlefieldCanvas.width !== canvasWidth || battlefieldCanvas.height !== canvasHeight) {
      battlefieldCanvas.width = canvasWidth;
      battlefieldCanvas.height = canvasHeight;
    }

    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, rect.width, rect.height);
    context.fillStyle = "#071016";
    context.fillRect(0, 0, rect.width, rect.height);

    const margin = 12;
    const fieldWidth = Math.max(1, rect.width - margin * 2);
    const fieldHeight = Math.max(1, rect.height - margin * 2);
    const fieldCenterX = margin + fieldWidth / 2;
    const fieldCenterY = margin + fieldHeight / 2;
    context.save();
    context.beginPath();
    context.rect(margin, margin, fieldWidth, fieldHeight);
    context.clip();
    context.translate(fieldCenterX + battlefieldView.offsetX, fieldCenterY + battlefieldView.offsetY);
    context.scale(battlefieldView.scale, battlefieldView.scale);
    context.translate(-fieldCenterX, -fieldCenterY);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    const terrainCanvas = battlefieldTerrainCanvas();
    if (terrainCanvas) {
      context.globalAlpha = 0.9;
      context.drawImage(terrainCanvas, margin, margin, fieldWidth, fieldHeight);
      context.globalAlpha = 1;
      context.fillStyle = "rgba(2, 8, 13, 0.12)";
      context.fillRect(margin, margin, fieldWidth, fieldHeight);
    }
    if (!battlefieldBackground.checked && !battlefieldTiles.checked) {
      context.strokeStyle = "rgba(109, 232, 255, 0.11)";
      context.lineWidth = 1;
      for (let index = 0; index <= 10; index += 1) {
        const x = margin + fieldWidth * index / 10;
        const y = margin + fieldHeight * index / 10;
        context.beginPath();
        context.moveTo(x, margin);
        context.lineTo(x, margin + fieldHeight);
        context.stroke();
        context.beginPath();
        context.moveTo(margin, y);
        context.lineTo(margin + fieldWidth, y);
        context.stroke();
      }
    }
    context.strokeStyle = "rgba(109, 232, 255, 0.38)";
    context.strokeRect(margin, margin, fieldWidth, fieldHeight);

    const projectX = (x) => margin + Math.max(0, Math.min(map.width, Number(x))) / map.width * fieldWidth;
    const projectY = (y) => margin + Math.max(0, Math.min(map.height, Number(y))) / map.height * fieldHeight;
    if (battlefieldStructures.checked) {
      const size = Math.max(2, fieldWidth / map.width * 0.85);
      context.fillStyle = "rgba(45, 37, 28, 0.8)";
      for (const feature of battlefieldExtraction.mapScenery || []) {
        context.fillRect(projectX(feature.x) - size / 2, projectY(feature.y) - size / 2, size, size);
      }
    }
    if (battlefieldStructures.checked) battlefieldOilSites(pair.current).forEach(site => {
      context.beginPath();
      context.arc(projectX(site[1]), projectY(site[2]), Math.max(3, fieldWidth / map.width * 0.55), 0, Math.PI * 2);
      context.fillStyle = "#171b18";
      context.fill();
      context.strokeStyle = "#ffcf58";
      context.lineWidth = 1.5;
      context.stroke();
    });
    const structures = battlefieldStructures.checked
      ? interpolateBattlefieldObjects(pair.current.structures || [], pair.next.structures || [], pair.ratio)
        .filter((structure) => !battlefieldObjectWasDestroyed("structure", structure, battlefieldCurrentTime))
      : [];
    const droids = battlefieldDroids.checked
      ? interpolateBattlefieldObjects(pair.current.droids || [], pair.next.droids || [], pair.ratio)
        .filter((droid) => !battlefieldObjectWasDestroyed("droid", droid, battlefieldCurrentTime))
      : [];
    let visibleStructures = 0;
    let visibleDroids = 0;
    let pendingModels = 0;
    const showDetailedModels = true;
    const walls = battlefieldWallParts(structures);

    structures.forEach((structure) => {
      const player = Number(structure[1]);
      if (battlefieldOwnerIsHidden(player)) {
        return;
      }
      visibleStructures += 1;
      const health = Math.max(0, Math.min(100, Number(structure[4]) || 0));
      const sprite = showDetailedModels ? battlefieldModelSprite("structure", structure) : null;
      if (showDetailedModels && battlefieldModelSpriteIsPending("structure", structure)) {
        pendingModels += 1;
      }
      const footprint = sprite?.structureWidth
        ? Math.max(sprite.structureWidth, sprite.structureBreadth)
        : 3;
      const size = sprite?.structureWidth
        ? Math.max(3, Math.min(18, fieldWidth / map.width * footprint))
        : Math.max(7, Math.min(18, fieldWidth / map.width * footprint));
      const x = projectX(structure[2]);
      const y = projectY(structure[3]);
      context.globalAlpha = 0.35 + health / 155;
      const parts = walls.get(structure[0]);
      if (sprite && parts) {
        context.save();
        context.translate(x, y);
        context.scale(fieldWidth / map.width, fieldHeight / map.height);
        for (const part of parts) {
          context.save();
          context.translate(part.x, part.y);
          context.rotate(part.angle);
          context.scale(part.length, 1);
          // Match the orthographic sprite camera's padding in tile units.
          drawBattlefieldPlayerSprite(context, sprite, 0, 0, 2 * battlefieldSpriteHalfSpan, 0, player);
          context.restore();
        }
        context.restore();
      } else if (sprite) {
        drawBattlefieldPlayerSprite(
          context, sprite, x, y, size,
          battlefieldDirectionRadians(structure[7]), player
        );
      }
    });

    droids.forEach((droid) => {
      const player = Number(droid[1]);
      if (battlefieldOwnerIsHidden(player)) {
        return;
      }
      visibleDroids += 1;
      const health = Math.max(0, Math.min(100, Number(droid[4]) || 0));
      const sprite = showDetailedModels ? battlefieldModelSprite("droid", droid) : null;
      const size = sprite?.walkerSpan
        ? Math.max(6, fieldWidth / map.width * sprite.walkerSpan)
        : Math.max(3, Math.min(8, fieldWidth / map.width));
      if (showDetailedModels && battlefieldModelSpriteIsPending("droid", droid)) {
        pendingModels += 1;
      }
      const x = projectX(droid[2]);
      const y = projectY(droid[3]);
      context.globalAlpha = 0.4 + health / 150;
      if (sprite) {
        drawBattlefieldPlayerSprite(
          context, sprite, x, y, size,
          battlefieldDirectionRadians(droid[7]), player
        );
      }
    });
    if (battlefieldSelectedPlayer !== null) {
      context.save();
      context.globalAlpha = 0.94;
      context.strokeStyle = "#7df3ff";
      context.lineWidth = 2 / Math.max(0.75, battlefieldView.scale);
      context.shadowColor = "rgba(56, 220, 255, 0.82)";
      context.shadowBlur = 5 / Math.max(0.75, battlefieldView.scale);
      droids.forEach((droid) => {
        if (battlefieldOwnerIsHidden(droid[1])
            || battlefieldPlayerPositionForOwner(droid[1]) !== battlefieldSelectedPlayer) return;
        context.beginPath();
        context.arc(projectX(droid[2]), projectY(droid[3]), 5, 0, Math.PI * 2);
        context.stroke();
      });
      context.restore();
    }
    drawBattlefieldEventMarkers2d(context, projectX, projectY);
    context.globalAlpha = 1;
    context.restore();
    setBattlefield3dLoading(pendingModels > 0);
    bufferBattlefieldModelSprites(battlefieldCurrentTime);
    drawBattlefieldMinimap(map, structures, droids, fieldWidth, fieldHeight);

    battlefieldTime.value = formatDuration(battlefieldCurrentTime);
    battlefieldRange.value = String(Math.round(battlefieldCurrentTime));
    updateBattlefieldTimelineProgress();
    updateBattlefieldMomentumCursor();
    updateBattlefieldPlayerStats();
    battlefieldZoom.value = `${Math.round(battlefieldView.scale * 100)}%`;
    battlefieldZoomSlider.value = String(Math.round(battlefieldView.scale * 100));
    battlefieldStatus.textContent = `${visibleDroids.toLocaleString()} units · ${visibleStructures.toLocaleString()} structures · ${showDetailedModels ? "detailed" : "simplified"} view`
      + (battlefieldExtraction?.modelAssetsError ? " · Custom models unavailable: the original mod files are needed." : "");
  }

  function drawBattlefield() {
    syncReplayChat();
    if (battlefield3dIsActive()) {
      drawBattlefield3d();
      return;
    }
    drawBattlefield2d();
  }

  function positionBattlefieldMinimapToggle() {
    if (!battlefieldMinimapToggle || !battlefieldStage || !battlefieldMinimap) return;
    if (battlefieldStage.classList.contains("is-minimap-collapsed")) {
      battlefieldMinimapToggle.style.right = "14px";
      battlefieldMinimapToggle.style.bottom = "14px";
      return;
    }
    const stageRect = battlefieldStage.getBoundingClientRect();
    const minimapRect = battlefieldMinimap.getBoundingClientRect();
    if (!stageRect.width || !minimapRect.height) return;
    const inset = 7;
    battlefieldMinimapToggle.style.right = `${Math.max(0, stageRect.right - minimapRect.right + inset)}px`;
    battlefieldMinimapToggle.style.bottom = `${Math.max(
      0,
      stageRect.bottom - minimapRect.top - battlefieldMinimapToggle.offsetHeight - inset
    )}px`;
  }

  function drawBattlefieldMinimap(map, structures, droids, fieldWidth, fieldHeight) {
    const minimapHeight = Math.max(90, Math.min(240, Math.round(battlefieldMinimap.width * map.height / map.width)));
    if (battlefieldMinimap.height !== minimapHeight) {
      battlefieldMinimap.height = minimapHeight;
    }
    const context = battlefieldMinimap.getContext("2d");
    if (!context) return;
    const width = battlefieldMinimap.width;
    const height = battlefieldMinimap.height;
    const margin = 5;
    const mapWidth = width - margin * 2;
    const mapHeight = height - margin * 2;
    context.clearRect(0, 0, width, height);
    context.fillStyle = "#071016";
    context.fillRect(0, 0, width, height);
    const terrainCanvas = battlefieldTerrainCanvas();
    if (terrainCanvas) {
      context.globalAlpha = 0.78;
      context.drawImage(terrainCanvas, margin, margin, mapWidth, mapHeight);
      context.globalAlpha = 1;
    }
    const projectX = (x) => margin + Math.max(0, Math.min(map.width, Number(x))) / map.width * mapWidth;
    const projectY = (y) => margin + Math.max(0, Math.min(map.height, Number(y))) / map.height * mapHeight;
    structures.forEach((structure) => {
      const player = Number(structure[1]);
      if (battlefieldOwnerIsHidden(player)) return;
      context.fillStyle = battlefieldPlayerColour(player);
      context.fillRect(projectX(structure[2]) - 1.5, projectY(structure[3]) - 1.5, 3, 3);
    });
    droids.forEach((droid) => {
      const player = Number(droid[1]);
      if (battlefieldOwnerIsHidden(player)) return;
      context.fillStyle = battlefieldPlayerColour(player);
      context.fillRect(projectX(droid[2]) - 1, projectY(droid[3]) - 1, 2, 2);
      if (battlefieldSelectedPlayer !== null
          && battlefieldPlayerPositionForOwner(player) === battlefieldSelectedPlayer) {
        context.strokeStyle = "#7df3ff";
        context.lineWidth = 1.2;
        context.beginPath();
        context.arc(projectX(droid[2]), projectY(droid[3]), 3, 0, Math.PI * 2);
        context.stroke();
      }
    });
    activeBattlefieldEventMarkers().forEach((event) => {
      context.strokeStyle = event.type === "research"
        ? "#6de8ff"
        : event.type === "structure" ? "#ffb84d" : "#ff6262";
      context.globalAlpha = 1 - event.progress * 0.68;
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(projectX(event.x), projectY(event.y), 3 + event.progress * 3, 0, Math.PI * 2);
      context.stroke();
    });
    context.globalAlpha = 1;
    const scale = battlefieldView.scale;
    const visibleWidth = Math.min(1, 1 / scale);
    const visibleHeight = Math.min(1, 1 / scale);
    const active3dRect = battlefield3dIsActive()
      ? battlefield3dCanvas?.getBoundingClientRect()
      : null;
    const offsetWidth = active3dRect?.width || fieldWidth;
    const offsetHeight = active3dRect?.height || fieldHeight;
    const centerX = 0.5 - battlefieldView.offsetX / (offsetWidth * scale);
    const centerY = 0.5 - battlefieldView.offsetY / (offsetHeight * scale);
    const left = Math.max(0, Math.min(1 - visibleWidth, centerX - visibleWidth / 2));
    const top = Math.max(0, Math.min(1 - visibleHeight, centerY - visibleHeight / 2));
    context.strokeStyle = "#6de8ff";
    context.lineWidth = 2;
    context.strokeRect(
      margin + left * mapWidth,
      margin + top * mapHeight,
      visibleWidth * mapWidth,
      visibleHeight * mapHeight
    );
    positionBattlefieldMinimapToggle();
  }

  function setBattlefieldZoom(nextScale, anchorX = null, anchorY = null) {
    const previousScale = battlefieldView.scale;
    const scale = Math.max(0.75, Math.min(16, Number(nextScale) || 1));
    if (scale === previousScale) {
      return;
    }
    const activeCanvas = battlefield3dIsActive() ? battlefield3dCanvas : battlefieldCanvas;
    const rect = activeCanvas.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const x = anchorX == null ? centerX : anchorX;
    const y = anchorY == null ? centerY : anchorY;
    const use3d = battlefield3dIsActive();
    const groundBefore = use3d ? battlefield3dGroundPoint(x, y, activeCanvas) : null;
    if (!use3d) {
      battlefieldView.offsetX = x - centerX - (x - centerX - battlefieldView.offsetX) * scale / previousScale;
      battlefieldView.offsetY = y - centerY - (y - centerY - battlefieldView.offsetY) * scale / previousScale;
    }
    battlefieldView.scale = scale;
    if (groundBefore && battlefieldFrames.length) {
      const pair = battlefieldFramePair(battlefieldCurrentTime);
      const map = battlefieldMapSize(pair.current);
      updateBattlefield3dCamera(battlefield3d, map, rect);
      const groundAfter = battlefield3dGroundPoint(x, y, activeCanvas);
      if (groundAfter) {
        moveBattlefield3dTarget(
          groundBefore.x - groundAfter.x,
          groundBefore.z - groundAfter.z,
          rect,
          map
        );
      }
    }
    drawBattlefield();
  }

  function resetBattlefieldView() {
    battlefieldView.scale = 1.5625;
    battlefieldView.offsetX = 0;
    battlefieldView.offsetY = 0;
    battlefieldView.rotation = -Math.PI / 4;
    drawBattlefield();
  }

  function focusBattlefieldPlayer(position) {
    if (!battlefieldFrames.length) return;
    const pair = battlefieldFramePair(battlefieldCurrentTime);
    const playerPosition = Number(position);
    const playerObjects = (kind) => interpolateBattlefieldObjects(
      pair.current[kind] || [],
      pair.next[kind] || [],
      pair.ratio
    ).filter((object) => (
      battlefieldPlayerPositionForOwner(object[1]) === playerPosition
      && !battlefieldObjectWasDestroyed(
        kind === "droids" ? "droid" : "structure",
        object,
        battlefieldCurrentTime
      )
    ));
    const droids = playerObjects("droids");
    const objects = droids.length ? droids : playerObjects("structures");
    if (!objects.length) return;
    const map = battlefieldMapSize(pair.current);
    const armyCenter = (coordinateIndex) => {
      const coordinates = objects
        .map((object) => Number(object[coordinateIndex]))
        .filter(Number.isFinite)
        .sort((left, right) => left - right);
      const trim = coordinates.length >= 8 ? Math.floor(coordinates.length * 0.15) : 0;
      return battlefieldAverage(coordinates.slice(trim, coordinates.length - trim));
    };
    const centerX = armyCenter(2);
    const centerY = armyCenter(3);
    const activeCanvas = battlefield3dIsActive() ? battlefield3dCanvas : battlefieldCanvas;
    const rect = activeCanvas.getBoundingClientRect();
    const use3d = battlefield3dIsActive();
    const viewWidth = use3d ? rect.width : Math.max(1, rect.width - 24);
    const viewHeight = use3d ? rect.height : Math.max(1, rect.height - 24);
    battlefieldView.scale = 2;
    battlefieldView.offsetX = (0.5 - centerX / map.width) * viewWidth * battlefieldView.scale;
    battlefieldView.offsetY = (0.5 - centerY / map.height) * viewHeight * battlefieldView.scale;
    battlefieldSelectedPlayer = playerPosition;
    battlefieldPlayerStatElements.forEach(({ button }, playerPosition) => {
      button.classList.toggle("is-selected", Number(playerPosition) === battlefieldSelectedPlayer);
    });
    drawBattlefield();
  }

  function rotateBattlefield(direction) {
    const fullTurn = Math.PI * 2;
    battlefieldView.rotation = (
      battlefieldView.rotation + direction * Math.PI / 4 + fullTurn
    ) % fullTurn;
    drawBattlefield();
  }

  function syncBattlefieldRotationControls(use3d = battlefieldViewMode?.value === "3d") {
    if (battlefieldRotateLeft) battlefieldRotateLeft.disabled = !use3d;
    if (battlefieldRotateRight) battlefieldRotateRight.disabled = !use3d;
  }

  function animateBattlefield(timestamp) {
    if (!battlefieldPlaying) {
      return;
    }
    if (!battlefieldLastTick) {
      battlefieldLastTick = timestamp;
    }
    const elapsed = Math.min(250, timestamp - battlefieldLastTick);
    battlefieldLastTick = timestamp;
    battlefieldCurrentTime = Math.min(
      Number(battlefieldRange.max),
      battlefieldCurrentTime + elapsed * battlefieldPlaybackSpeed()
    );
    if (timestamp - battlefieldLastDraw >= 30 || battlefieldCurrentTime >= Number(battlefieldRange.max)) {
      battlefieldLastDraw = timestamp;
      drawBattlefield();
    }
    if (!battlefieldPlaying) return;
    if (battlefieldCurrentTime >= Number(battlefieldRange.max)) {
      stopBattlefieldPlayback();
      return;
    }
    battlefieldAnimationFrame = requestAnimationFrame(animateBattlefield);
  }

  function battlefieldTeamStartY(players) {
    const positions = new Set(players.map((player) => Number(player.position)));
    const firstFrame = battlefieldFrames[0] || {};
    const structures = (firstFrame.structures || [])
      .filter((structure) => positions.has(battlefieldPlayerPositionForOwner(structure[1])));
    const droids = (firstFrame.droids || [])
      .filter((droid) => positions.has(battlefieldPlayerPositionForOwner(droid[1])));
    const objects = structures.length ? structures : droids;
    const values = objects
      .map((object) => Number(object[3]))
      .filter(Number.isFinite)
      .sort((left, right) => left - right);
    if (!values.length) {
      return null;
    }
    const middle = Math.floor(values.length / 2);
    return values.length % 2
      ? values[middle]
      : (values[middle - 1] + values[middle]) / 2;
  }

  function syncBattlefieldVisibilityButtons() {
    battlefieldPlayerStatElements.forEach(({ button }, position) => {
      button.setAttribute(
        "aria-pressed",
        String(!battlefieldHiddenPlayers.has(Number(position)))
      );
    });
    battlefieldTeamStatElements.forEach(({ button, positions }) => {
      const hiddenPlayers = positions.filter((position) => (
        battlefieldHiddenPlayers.has(position)
      )).length;
      const state = hiddenPlayers === 0
        ? "true"
        : hiddenPlayers === positions.length
          ? "false"
          : "mixed";
      button.setAttribute("aria-pressed", state);
    });
  }

  function populateBattlefieldLegend(extraction) {
    battlefieldLegend.replaceChildren();
    battlefieldPlayerStatElements.clear();
    battlefieldTeamStatElements.clear();
    const statDefinitions = [
      ["score", "Score"],
      ["killDeathRatio", "K/D"],
      ["kills", "Kills"],
      ["droidsAlive", "Alive"],
      ["structuresAlive", "Alive"],
      ["researchActivity", "Research"],
      ["power", "Power"]
    ];
    const competitors = extraction.players
      .filter((player) => !player.spectator)
      .sort((left, right) => Number(left.position) - Number(right.position));
    const teams = new Map();
    competitors.forEach((player) => {
      const team = Number(player.team);
      if (!teams.has(team)) {
        teams.set(team, []);
      }
      teams.get(team).push(player);
    });
    const teamOrder = [...teams.keys()].sort((left, right) => {
      if (extraction.missionThree) return left - right;
      const leftY = battlefieldTeamStartY(teams.get(left));
      const rightY = battlefieldTeamStartY(teams.get(right));
      if (leftY != null && rightY != null && leftY !== rightY) {
        return leftY - rightY;
      }
      return left - right;
    });
    const showTeamRows = teamOrder.length === 2;
    const appendedTeams = new Set();
    const orderedCompetitors = showTeamRows
      ? teamOrder.flatMap((team) => teams.get(team))
      : competitors;
    orderedCompetitors
      .forEach((player) => {
        const team = Number(player.team);
        if (showTeamRows && !appendedTeams.has(team)) {
          const teamButton = document.createElement("button");
          const teamMarker = document.createElement("span");
          const teamIdentity = document.createElement("span");
          const teamOverallBar = document.createElement("span");
          const teamName = document.createElement("span");
          const teamState = document.createElement("span");
          const teamStats = document.createElement("span");
          const teamPlayers = teams.get(team);
          const teamIndex = teamOrder.indexOf(team);
          const teamLabel = `Team ${String.fromCharCode(65 + teamIndex)}`;
          const teamDisplayColour = battlefieldTeamColours[teamIndex % battlefieldTeamColours.length];
          const teamBarColour = teamDisplayColour === "#ffffff" ? "#000000" : "#ffffff";
          teamButton.type = "button";
          teamButton.className = "replay-battlefield-player is-team";
          teamButton.setAttribute("aria-pressed", "true");
          setFixedTooltip(teamButton, `Show or hide ${teamLabel}`);
          teamMarker.className = "replay-battlefield-player-marker";
          teamMarker.style.background = teamDisplayColour;
          teamIdentity.className = "replay-battlefield-player-identity";
          teamOverallBar.className = "replay-battlefield-player-overall-bar";
          teamOverallBar.setAttribute("aria-hidden", "true");
          teamOverallBar.style.background = `linear-gradient(90deg, ${teamBarColour}e6, ${teamBarColour}bf)`;
          teamOverallBar.style.borderRightColor = `${teamBarColour}e6`;
          teamName.className = "replay-battlefield-player-name";
          teamName.textContent = teamLabel;
          teamName.style.color = teamDisplayColour;
          teamName.style.textShadow = teamDisplayColour === "#000000"
            ? "0 0 2px #ffffff, 0 0 2px #ffffff"
            : "0 0 2px #000000, 0 0 2px #000000";
          teamState.className = "replay-battlefield-player-state";
          teamState.textContent = "team total";
          teamStats.className = "replay-battlefield-player-stats";
          const teamValues = statDefinitions.map(([key, label]) => {
            const field = createBattlefieldPlayerStat(label, key);
            teamStats.append(field.wrapper);
            return { key, value: field.value, bar: field.bar, averageMarker: field.averageMarker };
          });
          teamIdentity.append(teamOverallBar, teamMarker, teamName);
          teamButton.append(teamIdentity, teamState, teamStats);
          const positions = teamPlayers.map((item) => Number(item.position));
          battlefieldTeamStatElements.set(
            team,
            {
              button: teamButton,
              state: teamState,
              values: teamValues,
              positions,
              overallBar: teamOverallBar
            }
          );
          teamButton.addEventListener("click", () => {
            const teamHidden = positions.every((position) => battlefieldHiddenPlayers.has(position));
            positions.forEach((position) => {
              if (teamHidden) {
                battlefieldHiddenPlayers.delete(position);
              } else {
                battlefieldHiddenPlayers.add(position);
              }
            });
            syncBattlefieldVisibilityButtons();
            drawBattlefield();
          });
          battlefieldLegend.append(teamButton);
          appendedTeams.add(team);
        }
        const button = document.createElement("button");
        const marker = document.createElement("span");
        const identity = document.createElement("span");
        const overallBar = document.createElement("span");
        const teamBadge = document.createElement("span");
        const name = document.createElement("span");
        const state = document.createElement("span");
        const stats = document.createElement("span");
        button.type = "button";
        button.className = "replay-battlefield-player";
        button.setAttribute("aria-pressed", "true");
        button.dataset.tooltip = "Click to focus this army; click again to clear selection";
        button.setAttribute("aria-describedby", battlefieldPlayerTooltip.id);
        marker.className = "replay-battlefield-player-marker";
        marker.style.backgroundColor = playerColours[Number(player.colour)]?.value
          || playerColours[Math.abs(Number(player.position)) % playerColours.length].value;
        identity.className = "replay-battlefield-player-identity";
        overallBar.className = "replay-battlefield-player-overall-bar";
        overallBar.setAttribute("aria-hidden", "true");
        teamBadge.className = "replay-battlefield-team-badge";
        teamBadge.textContent = String.fromCharCode(65 + teamOrder.indexOf(team));
        teamBadge.setAttribute("aria-hidden", "true");
        name.className = "replay-battlefield-player-name";
        name.textContent = player.name;
        state.className = "replay-battlefield-player-state";
        state.textContent = "--";
        stats.className = "replay-battlefield-player-stats";
        const values = statDefinitions.map(([key, label]) => {
          const field = createBattlefieldPlayerStat(label, key);
          stats.append(field.wrapper);
          return { key, value: field.value, bar: field.bar, averageMarker: field.averageMarker };
        });
        identity.append(overallBar, teamBadge, marker, name);
        button.append(identity, state, stats);
        identity.addEventListener("mouseenter", () => showBattlefieldPlayerTooltip(button, identity));
        identity.addEventListener("mouseleave", hideBattlefieldPlayerTooltip);
        button.addEventListener("focus", () => showBattlefieldPlayerTooltip(button, identity));
        button.addEventListener("blur", hideBattlefieldPlayerTooltip);
        battlefieldPlayerStatElements.set(
          Number(player.position),
          { button, state, values, overallBar }
        );
        button.addEventListener("click", () => {
          const position = Number(player.position);
          if (battlefieldSelectedPlayer === position) {
            battlefieldSelectedPlayer = null;
            battlefieldPlayerStatElements.forEach(({ button: playerButton }) => {
              playerButton.classList.remove("is-selected");
            });
            drawBattlefield();
            return;
          }
          battlefieldHiddenPlayers.delete(position);
          syncBattlefieldVisibilityButtons();
          focusBattlefieldPlayer(position);
        });
        battlefieldLegend.append(button);
      });
    battlefieldRenderedSnapshotTime = null;
    updateBattlefieldPlayerStats(true);
  }

  function renderBattlefield(extraction, tacticalReplay, previewSupported) {
    stopBattlefieldPlayback();
    resetBattlefield3dReplay();
    const telemetryFrames = tacticalReplay.positionFrames;
    battlefieldFrames = telemetryFrames.filter((frame) => !frame.eventsOnly);
    battlefieldExtraction = extraction;
    battlefieldOwnersUsePositions = Boolean(tacticalReplay.ownersAreLobbyPositions);
    battlefieldTerrain = previewSupported ? createBattlefieldTerrain(extraction.mapTerrain) : null;
    if (previewSupported) {
      collectBattlefieldObjectDefinitions(telemetryFrames);
    } else {
      battlefieldDroidDefinitions = new Map();
      battlefieldStructureDefinitions = new Map();
      battlefieldDestroyedAt = new Map();
    }
    battlefieldSpriteCache.clear();
    battlefieldSpriteBufferFrameIndex = 0;
    battlefieldSpriteBufferTarget = 0;
    battlefieldSpriteBufferScheduled = false;
    battlefieldSpriteBufferGeneration += 1;
    battlefieldCurrentTime = 0;
    battlefieldRenderedSnapshotTime = null;
    battlefieldLastDraw = 0;
    battlefieldHiddenPlayers.clear();
    battlefieldSelectedPlayer = null;
    battlefieldView.scale = 1.5625;
    battlefieldView.offsetX = 0;
    battlefieldView.offsetY = 0;
    const lastFrameTime = Number(battlefieldFrames[battlefieldFrames.length - 1]?.time || 0);
    const duration = Math.max(lastFrameTime, Number(extraction.match.elapsedMilliseconds) || 0);
    const interval = Number(tacticalReplay.positionFrameIntervalSeconds) || 0;
    battlefieldRange.min = "0";
    battlefieldRange.max = String(duration);
    battlefieldRange.value = "0";
    updateBattlefieldTimelineProgress();
    battlefieldDuration.value = formatDuration(duration);
    if (previewSupported) {
      const modelDefinitionCount = battlefieldDroidDefinitions.size + battlefieldStructureDefinitions.size;
      battlefieldMeta.textContent = `${battlefieldFrames.length.toLocaleString()} frames · exact positions${interval ? ` every ${interval}s` : ""}${battlefieldTerrain ? (extraction.mapTerrainSource === "verified archive" ? " · recovered terrain" : " · embedded terrain") : ""}${modelDefinitionCount ? ` · ${modelDefinitionCount.toLocaleString()} model definitions` : ""}`;
      battlefieldBackground.checked = Boolean(battlefieldTerrain && battlefieldBackground.checked);
      battlefieldBackground.disabled = !battlefieldTerrain;
      battlefieldTiles.checked = Boolean(battlefieldTerrain?.tileIds?.length && battlefieldTiles.checked);
      battlefieldTiles.disabled = true;
      if (battlefieldTileQuality) battlefieldTileQuality.disabled = true;
      setFixedTooltip(battlefieldTiles.closest(".replay-battlefield-option"), battlefieldTerrain
        ? "Loading map tiles"
        : "Map tiles are unavailable");
      if (battlefieldTerrain) prepareBattlefieldTerrainTiles(battlefieldTerrain, true);
    } else {
      battlefieldMeta.textContent = `${battlefieldFrames.length.toLocaleString()} frames · battlefield preview not supported for uploaded replays`;
      battlefieldStatus.textContent = "Not Supported";
    }
    populateBattlefieldLegend(extraction);
    renderBattlefieldMomentum(extraction);
    if (previewSupported) setBattlefieldViewMode(battlefieldViewMode?.value || "3d");
  }

  function renderExtendedTelemetry(extraction) {
    const panel = document.getElementById("replayTelemetryPanel");
    const library = window.BohaReplayTelemetry;
    if (!panel || !library) return;
    const received = extraction.engineAnalysis?.extended?.telemetry;
    const duration = extraction.engineAnalysis?.game?.elapsedMilliseconds ?? extraction.match?.elapsedMilliseconds;
    const data = library.compile(received?.schemaVersion === 1 ? received.events : [], {
      complete: received?.complete === true, durationMilliseconds: duration,
      malformedRecords: received?.rejectedRecords || 0, nativeTelemetry: received?.native
    });
    const native = data.native?.complete ? data.native : null;
    panel.hidden = false;
    document.getElementById("replayTelemetryStatus").textContent = native
      ? (data.complete ? "Verified engine and event coverage" : "Verified engine coverage · partial event logs")
      : data.complete ? "Verified event coverage · v1"
      : data.observedRecords != null ? "Partial / unverified coverage"
      : extraction.engineAnalysis?.extended?.snapshots?.length ? "Battlefield snapshots recorded · extended events unavailable" : "Reanalysis needed";
    document.getElementById("replayTelemetryNote").textContent = native
      ? "Engine records include confirmed kill credit, actual damage, repairs, applied gifts and exact power changes. Uncredited deaths and script health edits stay separate. Unit value uses nominal build cost."
      : "Unavailable is not zero. Observed destructions are not confirmed enemy kills; ownership transfers are not necessarily donations. Completed-asset value is nominal build value, not exact power spent.";
    const metrics = [
      ["objectHistory", "Object-event history"], ["construction", "Completed construction"],
      ["research", "Research completions"], ["ownershipTransfers", "Ownership transfers"],
      ["armyValueHistory", "Sampled army value"], ["powerBalanceHistory", "Sampled power balance"],
      ["killHistory", "Confirmed kill history"], ["combatValue", "Enemy-unit value trades"],
      ["damage", "Exact damage"], ["repairs", "Attributed repairs"],
      ["donations", "Confirmed donations"], ["economy", "Exact economy flows"]
    ];
    replaceChildren(document.getElementById("replayTelemetryCoverage"), metrics.map(([key, name]) => {
      const state = data.availability[key];
      const row = document.createElement("tr"), status = createCell(state.available ? "Recorded" : "Unavailable");
      status.className = state.available ? "replay-telemetry-available" : "replay-telemetry-unavailable";
      row.append(createCell(name), status, createCell(state.reason || "Complete coverage of the instrumented callbacks; see event details."));
      return row;
    }));
    const playerName = index => {
      const player = extraction.players.find(player => Number(player.index) === index);
      return player ? player.name : `Engine player ${index}`;
    };
    const display = value => value == null ? "—" : Number(value).toLocaleString();
    const powerDisplay = value => {
      if (typeof value !== "string" || !/^-?\d+$/.test(value)) return "—";
      const amount = BigInt(value), absolute = amount < 0n ? -amount : amount, scale = 4294967296n;
      const fraction = ((absolute % scale) * 10000n / scale).toString().padStart(4, "0").replace(/0+$/, "");
      return `${amount < 0n ? "−" : ""}${(absolute / scale).toLocaleString()}${fraction ? `.${fraction}` : ""}`;
    };
    const playerRows = data.players.map(player => {
      const row = document.createElement("tr");
      row.append(createCell(playerName(player.player)), createCell(display(player.completedUnits)),
        createCell(display(player.completedStructures)), createCell(display(player.completedUnitValue)),
        createCell(display(player.observedDestroyedUnits)),
        createCell(`${display(player.ownershipTransfersIn)} / ${display(player.ownershipTransfersOut)}`),
        createCell(display(player.locallyCompletedResearch)), createCell(display(player.structuresReplaced)));
      return row;
    });
    if (!playerRows.length) {
      const row = document.createElement("tr");
      const hasBattlefieldSnapshots = extraction.engineAnalysis?.extended?.snapshots?.length;
      const cell = createCell(hasBattlefieldSnapshots
        ? "Battlefield snapshots are available. Extended event totals are unavailable."
        : "No verified extended player totals. Reanalyse this replay with telemetry v1.");
      cell.colSpan = 8; row.append(cell); playerRows.push(row);
    }
    replaceChildren(document.getElementById("replayTelemetryPlayers"), playerRows);
    let nativeSection = document.getElementById("replayNativeTelemetryDetails");
    if (!nativeSection) {
      nativeSection = document.createElement("section"); nativeSection.id = "replayNativeTelemetryDetails";
      document.getElementById("replayTelemetryPlayers").closest(".stats-table-wrap").after(nativeSection);
    }
    nativeSection.replaceChildren(); nativeSection.hidden = !native;
    if (native) {
      const activePlayers = native.players.filter(player => extraction.players.some(item => Number(item.index) === player.player));
      const heading = document.createElement("h3"); heading.textContent = "Combat, repairs and power"; nativeSection.append(heading);
      const table = (headings, rows) => {
        const wrap = document.createElement("div"), element = document.createElement("table"), head = document.createElement("thead"), headRow = document.createElement("tr"), body = document.createElement("tbody");
        wrap.className = "stats-table-wrap"; element.className = "replay-telemetry-table";
        headings.forEach(text => { const cell = document.createElement("th"); cell.textContent = text; headRow.append(cell); });
        head.append(headRow); rows.forEach(values => { const row = document.createElement("tr"); values.forEach(value => row.append(createCell(value))); body.append(row); });
        element.append(head, body); wrap.append(element); return wrap;
      };
      nativeSection.append(table(["Player", "Enemy unit kills", "Enemy structures", "Allied unit / structure kills", "Uncredited deaths", "HP damage dealt", "HP damage received", "Shield damage dealt", "Repair HP given", "Enemy unit value won / lost"],
        activePlayers.map(player => [playerName(player.player), display(player.enemyKills), display(player.enemyStructureKills), `${display(player.alliedKills)} / ${display(player.alliedStructureKills)}`, display(player.unattributedCombatDeaths), display(player.hitPointsDealt), display(player.hitPointsLost), display(player.shieldPointsDealt), display(player.repairPointsGiven), `${display(player.enemyUnitValueDestroyed)} / ${display(player.enemyUnitValueLost)}`])));
      nativeSection.append(table(["Player", "Power credits", "Power debits", "Power given / received", "Objects given / received", "Storage waste", "Final power"],
        activePlayers.map(player => [playerName(player.player), powerDisplay(player.powerCreditFixed), powerDisplay(player.powerDebitFixed), `${powerDisplay(player.donatedPowerDebitFixed)} / ${powerDisplay(player.receivedPowerCreditFixed)}`, `${display(player.donatedObjects)} / ${display(player.receivedObjects)}`, powerDisplay(player.wastedPowerFixed), powerDisplay(player.finalPowerFixed)])));
      const breakdown = document.createElement("details"), summary = document.createElement("summary"); summary.textContent = "Power breakdown"; breakdown.append(summary);
      const operationNames = { generated: "Generation", production: "Factory spending", construction: "Other construction", research: "Research-facility spending", "production-refund": "Production refund", "demolition-refund": "Demolition refund", "recycle-refund": "Recycling refund", "power-gift": "Power gift", "script-grant": "Script grant", "storage-cap": "Storage cap", set: "Power adjustment", reset: "Power reset", credit: "Other credit", debit: "Other debit" };
      const spendingNote = document.createElement("p"); spendingNote.textContent = "Factory and research-facility spending include construction and upgrades of those buildings."; breakdown.append(spendingNote);
      breakdown.append(table(["Player", "Operation", "Credited", "Debited", "Wasted", "Transactions"], activePlayers.flatMap(player => Object.entries(player.powerOperations || {}).map(([operation, totals]) => [playerName(player.player), operationNames[operation] || operation, powerDisplay(totals.creditFixed), powerDisplay(totals.debitFixed), powerDisplay(totals.wastedFixed), display(totals.transactions)]))));
      nativeSection.append(breakdown);
    }
    const eventNames = { unitBuilt: "Unit completed", unitSpawned: "Wave unit spawned", scriptResearchCompleted: "Script research completed", structureBuilt: "Structure completed", destroyed: "Destruction observed",
      demolitionStarted: "Demolition started", ownershipTransfer: "Ownership transfer", researchCompleted: "Research completed",
      attackNotice: "Attack notice (not a hit/kill counter)", sample: "Army / power sample", damage: "Exact combat damage",
      combatKill: "Combat death / kill credit", repair: "Repair performed", objectDonation: "Confirmed object gift",
      capture: "Confirmed capture", powerDonation: "Applied power gift", powerFlow: "Exact power flow", scriptHealth: "Script health change" };
    const events = [...data.events.filter(event => event.type !== "start"), ...(native?.events || [])].sort((a, b) => a.timeMilliseconds - b.timeMilliseconds);
    const filter = document.getElementById("replayTelemetryFilter"), more = document.getElementById("replayTelemetryMore");
    filter.replaceChildren(); appendOption(filter, "", "All events");
    [...new Set(events.map(event => event.type))].forEach(type => appendOption(filter, type, eventNames[type] || type));
    let limit = 50;
    const render = () => {
      const matching = events.filter(event => !filter.value || event.type === filter.value);
      const rows = matching.slice(0, limit).map(event => {
        const row = document.createElement("tr");
        let details = event.object ? `${event.object.name || event.object.kind} #${event.object.id}; nominal cost ${display(event.object.cost)}` : "";
        if (event.type === "destroyed") details += "; cause and killer unknown";
        if (event.type === "ownershipTransfer") details += `; ${playerName(event.from)} → ${playerName(event.to)}; gift/capture reason unknown`;
        if (event.type === "unitSpawned") details += `; wave ${event.wave}`;
        if (event.type === "scriptResearchCompleted") details = `${event.research}; scripted completion; ${event.powerSpent} power spent`;
        if (event.type === "researchCompleted") details = `${event.research}; ${event.locallyCompleted ? "completed in own lab" : "shared or unattributed lab"}`;
        if (event.type === "sample") details = event.players.map(player => `${playerName(player.player)}: army value ${display(player.unitValue)}, power balance ${display(player.powerBalance)}`).join(" · ");
        if (event.type === "damage") details = `${display(event.hitPoints)} HP + ${display(event.shieldPoints)} shield; target ${playerName(event.targetPlayer)}; ${event.allied == null ? "unattributed" : event.allied ? "allied fire" : "enemy fire"}`;
        if (event.type === "combatKill") details += `; ${event.credited ? `engine kill credit: ${playerName(event.source.player)}` : "no engine kill credit"}; ${event.allied == null ? "attacker unknown" : event.allied ? "allied fire" : "enemy fire"}`;
        if (event.type === "repair") details += `; restored ${display(event.hitPoints)} HP; ${event.repairer ? `${playerName(event.repairer.player)} / ${event.repairer.name} #${event.repairer.id}` : "repairer unknown"}; ${event.mechanism}`;
        if (event.type === "objectDonation" || event.type === "capture") details += `; ${playerName(event.from)} → ${playerName(event.to)}`;
        if (event.type === "powerDonation") details = `${playerName(event.from)} → ${playerName(event.to)}; ${powerDisplay(event.debitedFixed)} debited / ${powerDisplay(event.creditedFixed)} credited`;
        if (event.type === "powerFlow") details = `Balance ${powerDisplay(event.beforeFixed)} → ${powerDisplay(event.afterFixed)}; +${powerDisplay(event.creditFixed)} / −${powerDisplay(event.debitFixed)}; storage waste ${powerDisplay(event.wastedFixed)}; ${display(event.transactions)} transactions`;
        if (event.type === "scriptHealth") details += `; HP ${display(event.before)} → ${display(event.after)}; scripted adjustment`;
        if (["damage", "repair", "powerFlow"].includes(event.type) && Number.isFinite(event.windowStartMilliseconds) && Number.isFinite(event.windowEndMilliseconds)) details += `; exact totals for ${formatDuration(event.windowStartMilliseconds)}–${formatDuration(event.windowEndMilliseconds)}`;
        row.append(createCell(formatDuration(event.timeMilliseconds)), createCell(eventNames[event.type] || event.type),
          createCell(event.object ? playerName(event.object.player) : event.player != null ? playerName(event.player) : "—"), createCell(details));
        return row;
      });
      if (!rows.length) { const row = document.createElement("tr"), cell = createCell("No recorded events of this type."); cell.colSpan = 4; row.append(cell); rows.push(row); }
      replaceChildren(document.getElementById("replayTelemetryEvents"), rows);
      more.hidden = matching.length <= limit;
      more.textContent = `Show more events (${Math.min(limit, matching.length)} / ${matching.length})`;
    };
    filter.onchange = () => { limit = 50; render(); };
    more.onclick = () => { limit += 50; render(); };
    render();
  }

  function publicReplayMessages(extraction) {
    const records = extraction.endInfo?.bohaPublicChatV1;
    const duration = extraction.endInfo?.gameTimeElapsed;
    if (!Array.isArray(records) || records.length > 1000 || !Number.isSafeInteger(duration)) return [];
    const players = new Map(extraction.players.filter(p => !p.spectator).map(p => [p.index, p.name]));
    return records.filter(row => row && Object.keys(row).length === 3 &&
      Number.isSafeInteger(row.timeMs) && row.timeMs >= 0 && row.timeMs <= duration &&
      Number.isInteger(row.sender) && players.has(row.sender) &&
      typeof row.text === "string" && row.text.length <= 1024 && row.text.trim())
      .map(row => ({ timeMs: row.timeMs, name: players.get(row.sender), text: row.text }))
      .sort((a, b) => a.timeMs - b.timeMs);
  }

  let chatRows = [];
  let activeChatRow = -1;

  function syncReplayChat() {
    if (!chatRows.length) return;
    let next = activeChatRow;
    while (next >= 0 && chatRows[next].timeMs > battlefieldCurrentTime) next--;
    while (next + 1 < chatRows.length && chatRows[next + 1].timeMs <= battlefieldCurrentTime) next++;
    if (next === activeChatRow) return;
    chatRows[activeChatRow]?.element.removeAttribute("aria-current");
    activeChatRow = next;
    const row = chatRows[next]?.element;
    if (!row) return;
    row.setAttribute("aria-current", "time");
    const list = row.parentElement;
    if (list.clientHeight && !list.matches(":hover, :focus-within")) {
      list.scrollTop = row.offsetTop - list.clientHeight / 2;
    }
  }

  function renderReplayChat(extraction, canSeek) {
    const panel = document.getElementById("replayPublicChat");
    const list = panel.querySelector("ol");
    list.replaceChildren();
    const messages = publicReplayMessages(extraction);
    panel.hidden = !messages.length;
    panel.open = false;
    activeChatRow = -1;
    panel.querySelector("summary").textContent = "Public chat (" + messages.length + ")";
    chatRows = messages.map(({ timeMs, name, text }) => {
      const element = document.createElement("li");
      const seek = canSeek && timeMs <= Number(battlefieldRange.max);
      const stamp = document.createElement(seek ? "button" : "span");
      stamp.textContent = formatDuration(timeMs);
      if (seek) {
        stamp.type = "button";
        stamp.title = "Jump to " + stamp.textContent;
        stamp.addEventListener("click", () => {
          battlefieldRange.value = String(timeMs);
          battlefieldRange.dispatchEvent(new Event("input"));
          battlefieldStage.scrollIntoView({ block: "nearest" });
        });
      }
      const body = document.createElement("span");
      const author = document.createElement("bdi");
      author.textContent = name;
      body.append(author, "  ", text);
      element.append(stamp, body);
      list.append(element);
      return { timeMs, element };
    });
    panel.ontoggle = () => {
      const row = chatRows[activeChatRow]?.element;
      if (panel.open && row) list.scrollTop = row.offsetTop - list.clientHeight / 2;
    };
    if (canSeek) syncReplayChat();
  }

  function renderExtendedAnalysis(extraction) {
    renderExtendedTelemetry(extraction);
    const engineAnalysis = extraction.engineAnalysis;
    const extended = engineAnalysis?.extended;
    const timeline = Array.isArray(extended?.researchTimeline) ? extended.researchTimeline : [];
    const tacticalReplay = extended?.tacticalReplay;
    const positionFrames = Array.isArray(tacticalReplay?.positionFrames)
      ? tacticalReplay.positionFrames
      : [];
    const battlefieldPositionFrames = positionFrames.filter((frame) => !frame.eventsOnly);

    const previewRequested = Boolean(extraction.battlefieldPreviewSupported);
    const previewAvailable = previewRequested && battlefieldPositionFrames.length > 0;
    battlefieldPanel.classList.toggle("is-unsupported", !previewAvailable);
    battlefieldPanel.hidden = !previewRequested && battlefieldPositionFrames.length === 0;
    if (previewAvailable) {
      battlefieldUnsupported.textContent = "Not Supported";
      renderBattlefield(extraction, tacticalReplay, true);
    } else {
      stopBattlefieldPlayback();
      resetBattlefield3dReplay();
      battlefieldFrames = [];
      battlefieldExtraction = null;
      battlefieldOwnersUsePositions = false;
      battlefieldTerrain = null;
      battlefieldDroidDefinitions = new Map();
      battlefieldStructureDefinitions = new Map();
      battlefieldDestroyedAt = new Map();
      battlefieldMomentumSeries = [];
      battlefieldMomentumDuration = 0;
      battlefieldMomentum.hidden = true;
      battlefieldMomentumChart.replaceChildren();
      battlefieldSpriteCache.clear();
      battlefieldSpriteBufferGeneration += 1;
      battlefieldSpriteBufferScheduled = false;
      const unavailableMessage = extraction.battlefieldPreviewError
        || (previewRequested ? "Battlefield telemetry unavailable" : "Not Supported");
      battlefieldUnsupported.textContent = unavailableMessage;
      battlefieldMeta.textContent = extraction.battlefieldPreviewError || "";
      battlefieldStatus.textContent = unavailableMessage;
      if (battlefieldPositionFrames.length) {
        battlefieldMeta.textContent = "Battlefield preview is not supported for uploaded replays";
        battlefieldStatus.textContent = "Not Supported";
      }
    }

    renderReplayChat(extraction, previewAvailable);
    researchPanel.hidden = timeline.length === 0;
    if (timeline.length) {
      researchMeta.textContent = `${timeline.length.toLocaleString()} completed topics`;
      researchPlayer.replaceChildren();
      appendOption(researchPlayer, "", "All players");
      extraction.players
        .filter((player) => !player.spectator)
        .sort((left, right) => left.position - right.position)
        .forEach((player) => appendOption(researchPlayer, String(player.position), player.name));
      researchSearch.value = "";
      renderResearchTimeline(extraction);
    }
  }

  function appendOption(select, value, label) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.append(option);
  }

  function populateEventFilters(extraction) {
    eventCategory.replaceChildren();
    appendOption(eventCategory, "", "All categories");
    Object.entries(extraction.events.categoryCounts)
      .sort(([left], [right]) => left.localeCompare(right))
      .forEach(([category, count]) => {
        appendOption(eventCategory, category, `${category} (${count.toLocaleString()})`);
      });

    eventPlayer.replaceChildren();
    appendOption(eventPlayer, "", "All players");
    extraction.players
      .filter((player) => !player.spectator)
      .sort((left, right) => left.position - right.position)
      .forEach((player) => {
        appendOption(eventPlayer, String(player.position), player.name);
      });

    eventSearch.value = "";
  }

  function renderEventTimeline(extraction) {
    const category = eventCategory.value;
    const playerValue = eventPlayer.value;
    const search = eventSearch.value.trim().toLowerCase();
    const filteredEvents = extraction.events.records.filter((event) => {
      if (category && event.category !== category) {
        return false;
      }
      if (playerValue && event.player !== Number(playerValue)) {
        return false;
      }
      if (!search) {
        return true;
      }

      const playerName = playerNameForPosition(extraction, event.player);
      return `${event.category} ${event.action} ${event.details} ${playerName}`
        .toLowerCase()
        .includes(search);
    });
    const displayedEvents = filteredEvents.slice(0, displayedEventLimit);

    eventsNote.textContent = filteredEvents.length > displayedEventLimit
      ? `Showing the first ${displayedEventLimit.toLocaleString()} of ${filteredEvents.length.toLocaleString()} matching events. Download JSON contains all ${extraction.events.count.toLocaleString()} decoded events.`
      : `${filteredEvents.length.toLocaleString()} matching event${filteredEvents.length === 1 ? "" : "s"}.`;

    replaceChildren(eventsBody, displayedEvents.map((event) => {
      const row = document.createElement("tr");
      row.append(
        createCell(formatDuration(event.time)),
        createCell(playerNameForPosition(extraction, event.player)),
        createCell(event.action),
        createCell(event.details)
      );
      return row;
    }));

    return displayedEvents;
  }

  function renderExtraction(extraction) {
    const statsNotice = document.getElementById("replayStatsNotice");
    statsNotice.textContent = recordedSummaryNotice(extraction);
    statsNotice.hidden = !statsNotice.textContent;
    const playerCount = extraction.players.filter((player) => !player.spectator).length;
    const observerCount = extraction.players.length - playerCount;
    const hostPlayer = extraction.players.find((player) => player.admin);

    replaceChildren(summary, [
      renderSummaryItem("Map", extraction.match.map),
      renderSummaryItem("Duration", formatDuration(extraction.match.elapsedMilliseconds)),
      renderSummaryItem("Players / observers", `${playerCount} / ${observerCount}`),
      renderSummaryItem("Date", formatReplayDate(extraction.publishedStats?.endDate || latestReplayId)),
      renderSummaryItem("Host", hostPlayer ? hostPlayer.name : "Unknown")
    ]);

    const awardsByPlayer = calculatePlayerAwards(
      extraction.players,
      extraction.events.records,
      hasCompletePlayerDepartureHistory(extraction),
      extraction.match,
      extraction.messages.types
    );
    const researchActivityByPlayer = calculateResearchActivity(
      extraction.players,
      extraction.events.records,
      extraction.match.elapsedMilliseconds
    );
    extraction.players.forEach((player) => {
      player.researchActivity = researchActivityByPlayer.get(player);
    });
    renderCompactMatchSummary(extraction);
    renderExtendedAnalysis(extraction);
    const competitors = extraction.players.filter((player) => !player.spectator)
      .sort((left, right) => Number(left.position) - Number(right.position));
    const barScales = replayResultBarScales(competitors);
    const teamOrder = [...new Set(competitors.map((player) => Number(player.team)))].sort((left, right) => left - right);
    const firstTeam = teamOrder[0];
    const firstTeamPlayers = competitors.filter((player) => Number(player.team) === firstTeam);
    const secondTeamPlayers = competitors.filter((player) => Number(player.team) !== firstTeam);
    const createTeamRows = (players, teamLabel) => players.map(player => createPlayerRow(
      player,
      extraction.players,
      extraction.events.records,
      awardsByPlayer.get(player),
      player.researchActivity,
      teamLabel,
      barScales
    ));
    replaceChildren(playersBody, createTeamRows(firstTeamPlayers, "A"));
    replaceChildren(playersBodyB, createTeamRows(secondTeamPlayers, "B"));

    const createPlayerHeaders = () => {
      const kdHeader = createHeaderCell("", { rowSpan: 2 });
      const kdToggle = createReplayStatToggle("KD", "Show or hide Units and Structures");
      kdHeader.append(kdToggle);
      kdToggle.setAttribute("aria-expanded", String(playersTables.classList.contains("replay-show-kd-groups")));
      kdToggle.addEventListener("click", () => {
        const expanded = playersTables.classList.toggle("replay-show-kd-groups");
        kdToggle.setAttribute("aria-expanded", String(expanded));
      });

      const playerHeaderGroups = document.createElement("tr");
      playerHeaderGroups.append(
        createHeaderCell("Slot", { rowSpan: 2 }),
        createHeaderCell("Nick", { rowSpan: 2 }),
        createHeaderCell("Score", { rowSpan: 2 }),
        createHeaderCell("Res %", { rowSpan: 2 }),
        kdHeader,
        createReplayStatGroupHeader("Units", "units"),
        createReplayStatGroupHeader("Structures", "structures"),
        createReplayStatGroupHeader("Power", "power"),
        createPlayerAwardsHeader()
      );

      const playerHeaderDetails = document.createElement("tr");
      playerHeaderDetails.className = "replay-stat-details";
      playerHeaderDetails.append(...replayResultColumns.filter(column => column.group).map(column => {
        const { label, accessibleLabel } = column;
        const header = createHeaderCell(label);
        if (accessibleLabel) header.setAttribute("aria-label", accessibleLabel);
        configureReplayStatCell(header, column);
        return header;
      }));
      return [playerHeaderGroups, playerHeaderDetails];
    };
    replaceChildren(playersHead, createPlayerHeaders());

    replaceChildren(messagesBody, extraction.messages.types.map((message) => {
      const row = document.createElement("tr");
      row.append(
        createCell(message.type),
        createCell(message.name),
        createCell(message.count.toLocaleString()),
        createCell(message.payloadBytes.toLocaleString()),
        createCell(message.players.join(", "))
      );
      return row;
    }));

    populateEventFilters(extraction);
    const displayedEvents = renderEventTimeline(extraction);

    const rawPreview = {
      ...extraction,
      events: {
        ...extraction.events,
        records: displayedEvents,
        previewTruncated: extraction.events.count > displayedEventLimit
      }
    };
    // Avoid expanding megabytes of object positions into hidden DOM text.
    if (extraction.missionThree) {
      delete rawPreview.mapTerrain;
      rawPreview.engineAnalysis = {game:extraction.engineAnalysis.game,players:extraction.engineAnalysis.players};
    }
    rawJson.textContent = JSON.stringify(rawPreview, null, 2);
    results.hidden = false;
  }

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle("replay-status-error", isError);
  }

  async function loadReplay() {
    const file = replayFile.files[0];
    const urlValue = replayUrl.value.trim();
    latestReplayId = "";
    latestReplaySha256 = "";

    if (!file && !urlValue) {
      throw new Error("Choose a replay file or paste a replay URL first.");
    }

    if (file) {
      latestReplayId = extractReplayId(file.name);
      return file.arrayBuffer();
    }

    const url = new URL(urlValue);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error("Replay URLs must use HTTP or HTTPS.");
    }

    latestReplayId = extractReplayId(url.href);
    latestReplaySha256 = extractReplaySha256(url.href);
    setStatus("Downloading replay…");
    const {downloadReplay} = await import("./replay-download.mjs?v=20261203-live-match-lookup-1");
    const downloaded = await downloadReplay(url.href, {baseUrl: document.baseURI, onProgress: setStatus});
    latestReplaySha256 = downloaded.sha256;
    latestReplayId = downloaded.replayId || latestReplayId;
    return downloaded.bytes;
  }

  async function loadMissionThreeModels(extraction, build) {
    const visuals = await loadReplayVisualBundle(extraction, {
      path: "stats/models/lr3-warden-1f7ee67bceb8.json",
      sha256: "1f7ee67bceb865b8ea0be3409ed6f32164cb79d7d30555a15f446389f8ae5d5d"
    });
    // The first build used the single-texture torso for both walkers.
    // Leave the cached definitions untouched when switching between builds.
    const models = build === "604702b8eaad" ? {
      ...visuals, weaponDefs: { ...visuals.weaponDefs, LR3Rotary: {
        ...visuals.weaponDefs.LR3Rotary, mountModel: "lr3nemarm.pie", mountOverlay: null
      }}
    } : visuals;
    Object.defineProperty(extraction, "battlefieldVisuals", { value: models });
  }

  // Mission 3 is hosted in reserved rooms. Load the public, filtered positions
  // and counters directly, without requesting a private .wzrp file.
  async function loadMissionThree(runKey) {
    const feed = new URL("stats/published/last-refuge-m3.json", document.baseURI);
    const response = await fetch(feed, {cache:"no-cache", credentials:"omit"});
    if (!response.ok) throw Error("Mission 3 results unavailable.");
    const {runs} = await response.json();
    const run = runs.find(r => r.id + "-" + Date.parse(r.startedAt) === runKey);
    if (!run) throw Error("This Mission 3 game is no longer available.");
    const elapsedMilliseconds = run.seconds * 1000;
    let snapshots = (run.samples || []).map(([seconds, score, kills, structureKills, power]) => ({
      timeMilliseconds: seconds * 1000, players:[{position:0, score, kills, structureKills, power}]
    }));
    let positionFrames = [];
    let mapTerrain = null;
    let detailError = "Battlefield preview is being prepared.";
    if (/^[a-f0-9]{64}$/.test(run.preview)) {
      try {
        setStatus("Loading Mission 3 battlefield…");
        const asset = new URL("mission3/" + run.preview + ".json.gz", feed);
        const result = await fetch(asset, {credentials:"omit"});
        if (!result.ok) throw Error();
        const bytes = await result.arrayBuffer();
        if (await calculateReplaySha256(bytes) !== run.preview) throw Error();
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
        const preview = await new Response(stream).json();
        if (preview.version !== 1 || preview.end !== elapsedMilliseconds || !preview.positionFrames?.length ||
            !preview.snapshots?.length) throw Error();
        const entries = new Map(["game.map","ttypes.ttp"].map(name =>
          [name, Uint8Array.from(atob(preview.terrain[name]), c => c.charCodeAt(0))]));
        entries.set("level.json", new TextEncoder().encode(JSON.stringify({tileset:preview.terrain.tileset})));
        mapTerrain = parseEmbeddedMapTerrain(entries);
        positionFrames = preview.positionFrames;
        snapshots = preview.snapshots;
        detailError = "";
      } catch {
        detailError = "Mission 3 battlefield could not be loaded. Reopen Analyze to retry.";
      }
    }
    const names = [run.name, "Brotherhood Forces", "NEXUS Legion"];
    const players = (snapshots[0]?.players || [{position:0}]).map(p => ({
      name:names[p.position], position:p.position, index:p.index ?? p.position, colour:p.colour ?? 0,
      team:p.team ?? 0, spectator:false, ai:p.position === 0 ? -2 : 0
    }));
    const extraction = {
      format:{gameVersion:"4.7.0"}, match:{map:"LR3Front240",elapsedMilliseconds,modHashes:[]},
      players, mapTerrain, mapTerrainSource:"verified archive", battlefieldPreviewSupported:true,
      events:{records:[],count:0,categoryCounts:{}}, messages:{types:[]}
    };
    const analysis = {game:{elapsedMilliseconds}, extended:{snapshots,tacticalReplay:{
      positionFrames, ownersAreLobbyPositions:true, positionFrameIntervalSeconds:10, exactObjectPositions:!!positionFrames.length
    }}};
    const latest = latestRecordedPlayerSnapshots(analysis);
    const playerData = players.filter(p => latest.has(p.position)).map(p => {
      const row = recordedSnapshotPlayerData(p.position, latest.get(p.position));
      if (run.result !== "left" || p.position === 0) {
        row.usertype = (run.result === "won") === (p.team === players[0].team) ? "winner" : "loser";
      }
      return row;
    });
    analysis.players = playerData.map(p => ({position:p.position,state:p.usertype}));
    attachPublishedPlayerStats(extraction, {playerData, engineAnalysis:analysis, detailError,
      endDate:run.startedAt, partialStats:true, winnerUnknown:run.result === "left"});
    extraction.missionThree = run.result === "left" ? "Left game" : run.result === "won" ? "Victory" : "Defeated";
    if (positionFrames.length) {
      try {
        await loadMissionThreeModels(extraction, run.build);
      } catch {
        extraction.missionThree += " · Custom models unavailable. Reopen Analyze to retry";
      }
    }
    return extraction;
  }

  async function analyzeReplay(allowPublishedBattlefield = false) {
    if (analysisRunning) {
      return;
    }

    analysisRunning = true;
    document.body.classList.remove("replay-analysis-ready");
    stopBattlefieldPlayback();
    results.hidden = true;
    latestExtraction = null;
    setStatus("Reading replay…");

    try {
      const requested = allowPublishedBattlefield && !replayFile.files[0] ? new URL(replayUrl.value.trim(), document.baseURI) : null;
      const missionFeed = new URL("stats/published/last-refuge-m3.json", document.baseURI);
      if (requested && requested.origin === missionFeed.origin &&
          requested.pathname === missionFeed.pathname && /^[a-f0-9]{20}-[0-9]{13}$/.test(requested.searchParams.get("run"))) {
        latestReplaySha256 = latestReplayId = "";
        latestExtraction = await loadMissionThree(requested.searchParams.get("run"));
        renderExtraction(latestExtraction);
        document.body.classList.add("replay-analysis-ready");
        autoplayBattlefieldWhenReady();
        setStatus("");
        return;
      }
      const arrayBuffer = await loadReplay();
      if (!latestReplaySha256) {
        setStatus("Identifying replay…");
        latestReplaySha256 = await calculateReplaySha256(arrayBuffer);
      }
      setStatus("Parsing replay…");
      latestExtraction = parseReplay(arrayBuffer);
      let publishedResult = null;
      if (latestReplaySha256 || latestReplayId) {
        setStatus("Loading replay-engine player summary…");
        try {
          publishedResult = await loadWzstatsResult(latestReplaySha256, latestReplayId, allowPublishedBattlefield);
        } catch (error) {
          latestExtraction.publishedStatsError = error.message || "Replay-engine player summary could not be loaded.";
        }
      }
      const frames = publishedResult?.engineAnalysis?.extended?.tacticalReplay?.positionFrames;
      if (allowPublishedBattlefield && frames?.some(frame => !frame.eventsOnly)) {
        try {
          if (latestExtraction.embeddedMapArchive?.length) {
            setStatus("Reading embedded map terrain…");
            await loadEmbeddedMapTerrain(latestExtraction);
          }
          if (!latestExtraction.mapTerrain && replayMapArchiveDescriptor(latestExtraction)) {
            setStatus("Recovering verified map terrain…");
            await loadRecoveredMapTerrain(latestExtraction);
          }
        } catch (error) {
          latestExtraction.mapTerrainError = error.message || "Map terrain could not be loaded.";
        }
        try {
          if (latestExtraction.match.modHashes.length || latestExtraction.match.isMapMod) setStatus("Loading replay models…");
          await loadReplayModelAssets(latestExtraction, publishedResult);
        } catch (error) {
          latestExtraction.modelAssetsError = error.message || "Custom model assets could not be loaded.";
        }
      }
      attachPublishedPlayerStats(latestExtraction, publishedResult);
      latestExtraction.battlefieldPreviewSupported = Boolean(allowPublishedBattlefield && publishedResult);
      renderExtraction(latestExtraction);
      document.body.classList.add("replay-analysis-ready");
      autoplayBattlefieldWhenReady();
      setStatus("");
    } catch (error) {
      document.body.classList.remove("replay-analysis-ready");
      const corsHint = error instanceof TypeError
        ? " If your browser asks for local network access, choose Allow, then click Go again. You can also download the replay and choose the local file instead."
        : "";
      setStatus(`${error.message || "Replay analysis failed."}${corsHint}`, true);
    } finally {
      analysisRunning = false;
    }
  }

  replayFile.addEventListener("change", () => {
    if (replayFile.files.length) {
      replayFileName.textContent = replayFile.files[0].name;
      replayUrl.value = "";
      analyzeReplay();
    }
  });

  demoButton.addEventListener("click", () => {
    replayFile.value = "";
    replayFileName.textContent = "Demo replay";
    replayUrl.value = new URL("assets/demo-1784228315284.wzrp", document.baseURI).href;
    analyzeReplay();
  });

  demoButton2.addEventListener("click", () => {
    replayFile.value = "";
    replayFileName.textContent = "Demo replay 2";
    replayUrl.value = new URL("assets/demo-1784409240892.wzrp", document.baseURI).href;
    analyzeReplay();
  });

  function analyzeReplayUrl(allowPublishedBattlefield = false) {
    if (!replayUrl.value.trim()) {
      setStatus("Paste a direct replay URL first.", true);
      replayUrl.focus();
      return;
    }

    replayFile.value = "";
    replayFileName.textContent = "No file selected";
    analyzeReplay(allowPublishedBattlefield === true);
  }

  replayUrlGo.addEventListener("click", () => analyzeReplayUrl(true));

  replayUrl.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      replayUrl.blur();
      analyzeReplayUrl(true);
    }
  });

  const linkedReplayUrl = new URLSearchParams(window.location.search).get("replay");
  if (linkedReplayUrl) {
    replayUrl.value = linkedReplayUrl;
    analyzeReplayUrl(true);
  }

  eventCategory.addEventListener("change", () => {
    if (latestExtraction) {
      renderEventTimeline(latestExtraction);
    }
  });

  eventPlayer.addEventListener("change", () => {
    if (latestExtraction) {
      renderEventTimeline(latestExtraction);
    }
  });

  eventSearch.addEventListener("input", () => {
    if (latestExtraction) {
      renderEventTimeline(latestExtraction);
    }
  });

  battlefieldPlay.addEventListener("click", () => {
    if (!battlefieldFrames.length) {
      return;
    }
    if (battlefieldPlaying) {
      stopBattlefieldPlayback();
      return;
    }
    startBattlefieldPlayback();
  });

  battlefieldRange.addEventListener("input", () => {
    battlefieldCurrentTime = Number(battlefieldRange.value);
    battlefieldLastTick = 0;
    drawBattlefield();
  });

  battlefieldDroids.addEventListener("change", () => {
    saveBattlefieldSettings();
    drawBattlefield();
  });
  battlefieldStructures.addEventListener("change", () => {
    saveBattlefieldSettings();
    drawBattlefield();
  });
  battlefieldBattleMarkers.addEventListener("change", () => {
    saveBattlefieldSettings();
    drawBattlefield();
  });
  battlefieldSpeed.addEventListener("input", () => {
    battlefieldSpeedValue.value = `${battlefieldPlaybackSpeed()}×`;
    saveBattlefieldSettings();
  });
  battlefieldBackground.addEventListener("change", () => {
    saveBattlefieldSettings();
    refreshBattlefieldTerrain();
  });
  battlefieldTiles.addEventListener("change", () => {
    syncBattlefieldBackgroundOption();
    saveBattlefieldSettings();
    refreshBattlefieldTerrain();
  });
  battlefieldTileQuality?.addEventListener("change", () => {
    saveBattlefieldSettings();
    if (battlefieldTerrain) prepareBattlefieldTerrainTiles(battlefieldTerrain, true);
  });
  battlefieldMinimapToggle?.addEventListener("click", () => {
    const collapsed = battlefieldStage.classList.toggle("is-minimap-collapsed");
    battlefieldMinimapToggle.setAttribute("aria-pressed", String(collapsed));
    battlefieldMinimapToggle.setAttribute("aria-label", collapsed ? "Show minimap" : "Hide minimap");
    battlefieldMinimapToggle.dataset.tooltip = collapsed ? "Show minimap" : "Hide minimap";
    positionBattlefieldMinimapToggle();
    saveBattlefieldSettings();
  });
  if (battlefieldMinimapToggle) {
    const collapsed = battlefieldStage.classList.contains("is-minimap-collapsed");
    battlefieldMinimapToggle.setAttribute("aria-pressed", String(collapsed));
    battlefieldMinimapToggle.setAttribute("aria-label", collapsed ? "Show minimap" : "Hide minimap");
    battlefieldMinimapToggle.dataset.tooltip = collapsed ? "Show minimap" : "Hide minimap";
    positionBattlefieldMinimapToggle();
  }
  battlefieldZoomOut.addEventListener("click", () => setBattlefieldZoom(battlefieldView.scale / 1.25));
  battlefieldZoomIn.addEventListener("click", () => setBattlefieldZoom(battlefieldView.scale * 1.25));
  battlefieldZoomSlider.addEventListener("input", () => setBattlefieldZoom(Number(battlefieldZoomSlider.value) / 100));
  battlefieldRotateLeft?.addEventListener("click", () => rotateBattlefield(-1));
  battlefieldRotateRight?.addEventListener("click", () => rotateBattlefield(1));
  battlefieldResetView.addEventListener("click", resetBattlefieldView);
  let battlefieldFullscreenControlSlots = null;
  let battlefieldFullscreenStats = null;

  function mountBattlefieldFullscreenControls() {
    if (battlefieldFullscreenControlSlots || !battlefieldStage) return;
    battlefieldFullscreenControlSlots = [battlefieldFooter, battlefieldMapControls]
      .filter(Boolean)
      .map((element) => {
        const placeholder = document.createComment("battlefield fullscreen control");
        element.parentNode.insertBefore(placeholder, element);
        battlefieldStage.appendChild(element);
        return { element, placeholder };
      });
    const statElements = [
      battlefieldPanel.querySelector(".replay-battlefield-stat-groups"),
      battlefieldLegend
    ].filter(Boolean);
    const statsElement = document.createElement("section");
    statsElement.className = "replay-battlefield-fullscreen-stats";
    statsElement.setAttribute("aria-label", "Live player statistics");
    const slots = statElements.map((element) => {
      const placeholder = document.createComment("battlefield fullscreen stats");
      element.parentNode.insertBefore(placeholder, element);
      statsElement.appendChild(element);
      return { element, placeholder };
    });
    battlefieldStage.appendChild(statsElement);
    battlefieldFullscreenStats = { element: statsElement, slots };
  }

  function restoreBattlefieldFullscreenControls() {
    if (battlefieldFullscreenControlSlots) {
      battlefieldFullscreenControlSlots.forEach(({ element, placeholder }) => {
        if (placeholder.parentNode) {
          placeholder.parentNode.replaceChild(element, placeholder);
        }
      });
      battlefieldFullscreenControlSlots = null;
    }
    if (battlefieldFullscreenStats) {
      battlefieldFullscreenStats.slots.forEach(({ element, placeholder }) => {
        if (placeholder.parentNode) {
          placeholder.parentNode.replaceChild(element, placeholder);
        }
      });
      battlefieldFullscreenStats.element.remove();
      battlefieldFullscreenStats = null;
    }
  }

  battlefieldFullscreen.addEventListener("click", async () => {
    if (document.fullscreenElement === battlefieldStage) {
      await document.exitFullscreen();
    } else {
      mountBattlefieldFullscreenControls();
      try {
        await battlefieldStage.requestFullscreen();
      } catch (error) {
        restoreBattlefieldFullscreenControls();
        console.error("Unable to enter battlefield full screen.", error);
      }
    }
  });
  document.addEventListener("fullscreenchange", () => {
    const active = document.fullscreenElement === battlefieldStage;
    if (!active) restoreBattlefieldFullscreenControls();
    const fullscreenLabel = active ? "Exit full screen" : "Full screen";
    battlefieldFullscreen.setAttribute("aria-label", fullscreenLabel);
    battlefieldFullscreen.dataset.tooltip = fullscreenLabel;
    battlefieldFullscreen.setAttribute("aria-pressed", String(active));
    requestAnimationFrame(drawBattlefield);
  });
  document.addEventListener("fullscreenerror", restoreBattlefieldFullscreenControls);
  if (battlefieldViewMode) {
    syncBattlefieldRotationControls(false);
    battlefieldViewMode.addEventListener("change", () => {
      saveBattlefieldSettings();
      setBattlefieldViewMode(battlefieldViewMode.value);
    });
  }
  battlefieldCanvas.hidden = false;
  if (battlefield3dCanvas) battlefield3dCanvas.hidden = true;

  function bindBattlefieldCanvas(canvas) {
    if (!canvas) return;
    canvas.addEventListener("wheel", (event) => {
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      setBattlefieldZoom(
        battlefieldView.scale * (event.deltaY < 0 ? 1.15 : 1 / 1.15),
        event.clientX - rect.left,
        event.clientY - rect.top
      );
    }, { passive: false });
    canvas.addEventListener("pointerdown", (event) => {
      const rect = canvas.getBoundingClientRect();
      const groundAnchor = canvas === battlefield3dCanvas && battlefield3dIsActive()
        ? battlefield3dGroundPoint(event.clientX - rect.left, event.clientY - rect.top, canvas)
        : null;
      battlefieldPan = {
        canvas,
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        offsetX: battlefieldView.offsetX,
        offsetY: battlefieldView.offsetY,
        groundX: groundAnchor?.x,
        groundZ: groundAnchor?.z
      };
      canvas.setPointerCapture(event.pointerId);
      canvas.classList.add("is-panning");
    });
    canvas.addEventListener("pointermove", (event) => {
      if (!battlefieldPan || battlefieldPan.canvas !== canvas
          || battlefieldPan.pointerId !== event.pointerId) {
        return;
      }
      if (battlefieldPan.groundX !== undefined && battlefieldPan.groundZ !== undefined
          && battlefieldFrames.length) {
        const rect = canvas.getBoundingClientRect();
        const groundPoint = battlefield3dGroundPoint(
          event.clientX - rect.left,
          event.clientY - rect.top,
          canvas
        );
        if (groundPoint) {
          const pair = battlefieldFramePair(battlefieldCurrentTime);
          const map = battlefieldMapSize(pair.current);
          moveBattlefield3dTarget(
            battlefieldPan.groundX - groundPoint.x,
            battlefieldPan.groundZ - groundPoint.z,
            rect,
            map
          );
          drawBattlefield();
        }
        return;
      }
      battlefieldView.offsetX = battlefieldPan.offsetX + event.clientX - battlefieldPan.x;
      battlefieldView.offsetY = battlefieldPan.offsetY + event.clientY - battlefieldPan.y;
      drawBattlefield();
    });
    const stopPanning = (event) => {
      if (!battlefieldPan || battlefieldPan.canvas !== canvas
          || (event?.pointerId !== undefined && battlefieldPan.pointerId !== event.pointerId)) {
        return;
      }
      battlefieldPan = null;
      canvas.classList.remove("is-panning");
    };
    canvas.addEventListener("pointerup", stopPanning);
    canvas.addEventListener("pointercancel", stopPanning);
    canvas.addEventListener("dblclick", resetBattlefieldView);
  }

  bindBattlefieldCanvas(battlefieldCanvas);
  bindBattlefieldCanvas(battlefield3dCanvas);
  battlefieldStage.addEventListener("wheel", (event) => {
    event.preventDefault();
  }, { passive: false });
  window.addEventListener("wheel", (event) => {
    if (battlefieldStage.matches(":hover")) {
      event.preventDefault();
    }
  }, { capture: true, passive: false });
  battlefieldStage.addEventListener("pointerenter", () => {
    document.documentElement.classList.add("replay-battlefield-scroll-lock");
  });
  battlefieldStage.addEventListener("pointerleave", () => {
    document.documentElement.classList.remove("replay-battlefield-scroll-lock");
  });
  window.addEventListener("blur", () => {
    document.documentElement.classList.remove("replay-battlefield-scroll-lock");
  });
  battlefieldMinimap.style.pointerEvents = "auto";
  battlefieldMinimap.style.cursor = "crosshair";
  battlefieldMinimap.style.touchAction = "none";
  let battlefieldMinimapPointerId = null;

  battlefieldMinimap.addEventListener("wheel", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const minimapRect = battlefieldMinimap.getBoundingClientRect();
    const stageRect = battlefieldStage.getBoundingClientRect();
    const minimumWidth = 100;
    const maximumWidth = Math.max(minimumWidth, Math.min(420, stageRect.width * 0.55));
    const scale = event.deltaY < 0 ? 1.12 : 1 / 1.12;
    const nextWidth = Math.max(minimumWidth, Math.min(maximumWidth, minimapRect.width * scale));
    battlefieldMinimap.style.width = `${Math.round(nextWidth)}px`;
    positionBattlefieldMinimapToggle();
  }, { passive: false });

  const moveBattlefieldFromMinimap = (event) => {
    const minimapRect = battlefieldMinimap.getBoundingClientRect();
    const activeCanvas = battlefield3dIsActive() ? battlefield3dCanvas : battlefieldCanvas;
    const canvasRect = activeCanvas.getBoundingClientRect();
    const margin = 5;
    const x = (event.clientX - minimapRect.left) / minimapRect.width * battlefieldMinimap.width;
    const y = (event.clientY - minimapRect.top) / minimapRect.height * battlefieldMinimap.height;
    const mapX = Math.max(0, Math.min(1, (x - margin) / (battlefieldMinimap.width - margin * 2)));
    const mapY = Math.max(0, Math.min(1, (y - margin) / (battlefieldMinimap.height - margin * 2)));
    if (battlefield3dIsActive()) {
      battlefieldView.offsetX = (0.5 - mapX) * canvasRect.width * battlefieldView.scale;
      battlefieldView.offsetY = (0.5 - mapY) * canvasRect.height * battlefieldView.scale;
    } else {
      const fieldWidth = Math.max(1, canvasRect.width - 24);
      const fieldHeight = Math.max(1, canvasRect.height - 24);
      battlefieldView.offsetX = (0.5 - mapX) * fieldWidth * battlefieldView.scale;
      battlefieldView.offsetY = (0.5 - mapY) * fieldHeight * battlefieldView.scale;
    }
    drawBattlefield();
  };

  battlefieldMinimap.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    battlefieldMinimapPointerId = event.pointerId;
    battlefieldMinimap.setPointerCapture(event.pointerId);
    battlefieldMinimap.style.cursor = "grabbing";
    moveBattlefieldFromMinimap(event);
  });

  battlefieldMinimap.addEventListener("pointermove", (event) => {
    if (battlefieldMinimapPointerId !== event.pointerId || !(event.buttons & 1)) return;
    moveBattlefieldFromMinimap(event);
  });

  const stopBattlefieldMinimapDrag = (event) => {
    if (battlefieldMinimapPointerId !== event.pointerId) return;
    battlefieldMinimapPointerId = null;
    battlefieldMinimap.style.cursor = "crosshair";
  };
  battlefieldMinimap.addEventListener("pointerup", stopBattlefieldMinimapDrag);
  battlefieldMinimap.addEventListener("pointercancel", stopBattlefieldMinimapDrag);

  if (typeof ResizeObserver === "function") {
    const battlefieldResizeObserver = new ResizeObserver(() => drawBattlefield());
    battlefieldResizeObserver.observe(battlefieldStage);
  } else {
    window.addEventListener("resize", drawBattlefield);
  }
  window.addEventListener("resize", alignBattlefieldMomentumToTimeline);

  researchPlayer.addEventListener("change", () => {
    if (latestExtraction) {
      renderResearchTimeline(latestExtraction);
    }
  });

  researchSearch.addEventListener("input", () => {
    if (latestExtraction) {
      renderResearchTimeline(latestExtraction);
    }
  });
})();
