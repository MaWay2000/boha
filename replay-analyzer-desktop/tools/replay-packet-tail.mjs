// Packet clocks describe the recording. Only a separate, sustained playback
// stall with no final report can turn this evidence into an incomplete result.
const CLOCK_GAP_MS = 17000; // one standard 15-second report period plus jitter
const cutoffs = [178, 161, 224, 186, 256];
const multipliers = [1, 78, 7410, 237120, 16598400];

function readInteger(buffer, packet) {
  let value = 0;
  for (let i = 0; i < cutoffs.length; i++) {
    if (packet.at >= packet.end) throw Error('short integer');
    const byte = buffer[packet.at++];
    if (byte < cutoffs[i]) return value + byte * multipliers[i];
    value += (cutoffs[i] + 255 - byte) * multipliers[i];
  }
  throw Error('bad integer');
}

export function replayPacketTail(b) {
  try {
    if (b.length < 20 || b.readUInt32BE(0) !== 0x575a7270) return null;
    let cursor = 8 + b.readUInt32BE(4);
    const header = JSON.parse(b.subarray(8, cursor));
    if (header.replayFormatVer >= 2) cursor += 8 + b.readUInt32BE(cursor + 4);
    const footerLength = b.readUInt32BE(b.length - 4);
    const end = b.length - 8 - footerLength;
    if (end <= cursor || b.readUInt32BE(end) !== footerLength) return null;
    const footer = JSON.parse(b.subarray(end + 4, b.length - 4));
    const elapsed = footer.gameTimeElapsed;
    if (!Number.isSafeInteger(elapsed) || elapsed <= 0 || elapsed > 0xffffffff) return null;
    let maximum = -1, packets = 0, ended = false;
    while (cursor < end) {
      if (cursor + 4 > end) return null;
      const type = b[cursor + 1], length = b.readUInt16BE(cursor + 2);
      cursor += 4;
      if (cursor + length > end) return null;
      if (type === 120) {
        const packet = {at: cursor, end: cursor + length};
        readInteger(b, packet);
        const time = readInteger(b, packet);
        if (packet.at + 4 !== packet.end) return null;
        maximum = Math.max(maximum, time);
      } else if (type === 255) {
        if (length !== 0 || cursor !== end) return null;
        ended = true;
      }
      cursor += length;
      packets++;
    }
    if (!ended || maximum <= 0 || elapsed - maximum <= CLOCK_GAP_MS) return null;
    return {profile:'recorded-packet-tail-v1', reason:'packet_stream_ends_before_footer',
      lastPacketTimeMilliseconds:maximum, footerTimeMilliseconds:elapsed, packets};
  } catch {
    return null;
  }
}

export function stalledAtPacketTail(proof, time, intervalSeconds = 15, duration = null) {
  if (!proof || !Number.isFinite(time) || time <= 0) return false;
  if (duration != null && Math.abs(duration - proof.footerTimeMilliseconds) > 2000) return false;
  const remaining = proof.lastPacketTimeMilliseconds - time;
  // The engine can report the next simulation tick after consuming the
  // final network clock (e.g. 465102 ms for a final clock of 465002 ms).
  return remaining === -100 || (remaining >= 0 && remaining <= intervalSeconds * 1000 + 2000);
}
