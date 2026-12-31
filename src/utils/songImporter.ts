import { Midi } from '@tonejs/midi';
import JSZip from 'jszip';
import type { ParsedSongDraft, ParsedTrack, SongStep } from '../types';

const FIFTHS_TO_MAJOR_KEY: Record<number, string> = {
  [-7]: 'Cb Major',
  [-6]: 'Gb Major',
  [-5]: 'Db Major',
  [-4]: 'Ab Major',
  [-3]: 'Eb Major',
  [-2]: 'Bb Major',
  [-1]: 'F Major',
  0: 'C Major',
  1: 'G Major',
  2: 'D Major',
  3: 'A Major',
  4: 'E Major',
  5: 'B Major',
  6: 'F# Major',
  7: 'C# Major',
};

const STEP_TO_SEMITONE: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

function quantizeBeats(rawBeats: number): number {
  if (rawBeats >= 3.25) return 4;
  if (rawBeats >= 2.4) return 3;
  if (rawBeats >= 1.75) return 2;
  if (rawBeats >= 1.25) return 1.5;
  if (rawBeats >= 0.72) return 1;
  return 0.5;
}

function cleanTitleFromFilename(fileName: string): string {
  return fileName
    .replace(/\.(mid|midi|xml|musicxml|mxl)$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase()) || 'Imported Song';
}

function summarizeTrack(index: number, name: string, steps: SongStep[]): ParsedTrack {
  let noteCount = 0;
  let chordCount = 0;
  let minMidi = Infinity;
  let maxMidi = -Infinity;

  for (const step of steps) {
    noteCount += step.pitches.length;
    if (step.pitches.length > 1) chordCount++;
    for (const p of step.pitches) {
      if (p < minMidi) minMidi = p;
      if (p > maxMidi) maxMidi = p;
    }
  }

  return {
    index,
    name: name.trim() || `Track ${index + 1}`,
    noteCount,
    chordCount,
    minMidi: Number.isFinite(minMidi) ? minMidi : 60,
    maxMidi: Number.isFinite(maxMidi) ? maxMidi : 72,
    steps,
  };
}

function chooseDefaultMelodyTrack(tracks: ParsedTrack[]): number {
  if (tracks.length === 0) return 0;
  let bestIdx = 0;
  let bestScore = -Infinity;

  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i];
    const avgPitch = (t.minMidi + t.maxMidi) / 2;
    const singleNoteBonus = t.steps.length > 0 ? (1 - t.chordCount / t.steps.length) * 20 : 0;
    const pitchBonus = avgPitch >= 58 && avgPitch <= 80 ? 15 : 0;
    const lengthBonus = Math.min(25, t.steps.length * 0.4);
    const score = singleNoteBonus + pitchBonus + lengthBonus;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function groupMidiNotesToSteps(
  notes: Array<{ midi: number; ticks: number; durationTicks: number }>,
  ppq: number
): SongStep[] {
  const sorted = [...notes].sort((a, b) => a.ticks - b.ticks || a.midi - b.midi);
  const toleranceTicks = Math.max(12, Math.round(ppq * 0.08));
  const groups: Array<{ ticks: number; pitches: Set<number>; maxDurTicks: number }> = [];

  for (const n of sorted) {
    const last = groups[groups.length - 1];
    if (last && Math.abs(n.ticks - last.ticks) <= toleranceTicks) {
      last.pitches.add(n.midi);
      last.maxDurTicks = Math.max(last.maxDurTicks, n.durationTicks);
    } else {
      groups.push({
        ticks: n.ticks,
        pitches: new Set([n.midi]),
        maxDurTicks: n.durationTicks,
      });
    }
  }

  let beatCursor = 0;
  const steps: SongStep[] = [];
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const rawBeats =
      i + 1 < groups.length
        ? Math.min(4, Math.max(0.25, (groups[i + 1].ticks - g.ticks) / ppq))
        : g.maxDurTicks / ppq;
    const durationBeats = quantizeBeats(rawBeats);
    steps.push({
      pitches: Array.from(g.pitches).sort((a, b) => a - b),
      durationBeats,
      startBeat: beatCursor,
    });
    beatCursor += durationBeats;
  }
  return steps;
}

function parseMidiBuffer(buffer: ArrayBuffer, fileName: string): ParsedSongDraft {
  const midi = new Midi(buffer);
  const header = midi.header;
  const ppq = header.ppq || 480;

  const firstTempo = header.tempos[0]?.bpm;
  const defaultBpm = firstTempo ? Math.round(Math.max(45, Math.min(145, firstTempo))) : 88;

  const firstSig = header.timeSignatures[0]?.timeSignature;
  const timeSignature = {
    beatsPerMeasure: firstSig?.[0] || 4,
    beatType: firstSig?.[1] || 4,
  };

  let keySignature = 'C Major';
  const rawKey = header.keySignatures[0];
  if (rawKey && rawKey.key) {
    const scaleLabel = rawKey.scale === 'minor' ? 'Minor' : 'Major';
    keySignature = `${rawKey.key} ${scaleLabel}`;
  }

  const parsedTracks: ParsedTrack[] = [];
  midi.tracks.forEach((track, idx) => {
    // Skip percussion channel (GM channel 10 = index 9)
    if (track.channel === 9 || track.notes.length === 0) return;
    const steps = groupMidiNotesToSteps(track.notes, ppq);
    if (steps.length > 0) {
      const label = track.name || track.instrument?.name || `Part ${idx + 1}`;
      parsedTracks.push(summarizeTrack(parsedTracks.length, label, steps));
    }
  });

  if (parsedTracks.length === 0) {
    throw new Error('This MIDI file does not contain any playable melody notes (only drums or empty tracks were found).');
  }

  const selectedTrackIndex = chooseDefaultMelodyTrack(parsedTracks);
  const selectedTrack = parsedTracks[selectedTrackIndex];
  const hasChords = selectedTrack.chordCount > 0;

  return {
    title: midi.name?.trim() || cleanTitleFromFilename(fileName),
    originalFormat: 'midi',
    keySignature,
    timeSignature,
    defaultBpm,
    tracks: parsedTracks,
    selectedTrackIndex,
    melodyOnly: hasChords,
  };
}

function parseMusicXmlString(xmlText: string, fileName: string): ParsedSongDraft {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error('Could not read this MusicXML file because its XML formatting looks damaged.');
  }

  const title =
    doc.querySelector('work > work-title')?.textContent?.trim() ||
    doc.querySelector('movement-title')?.textContent?.trim() ||
    cleanTitleFromFilename(fileName);

  const tempoAttr = doc.querySelector('sound[tempo]')?.getAttribute('tempo');
  const perMinute = doc.querySelector('metronome > per-minute')?.textContent?.trim();
  const parsedTempo = Number(tempoAttr || perMinute);
  const defaultBpm = Number.isFinite(parsedTempo) && parsedTempo > 0
    ? Math.round(Math.max(45, Math.min(145, parsedTempo)))
    : 88;

  const fifthsText = doc.querySelector('attributes > key > fifths')?.textContent?.trim();
  const fifths = fifthsText !== undefined ? Number(fifthsText) : 0;
  const keySignature = FIFTHS_TO_MAJOR_KEY[fifths] || 'C Major';

  const beatsText = doc.querySelector('attributes > time > beats')?.textContent?.trim();
  const beatTypeText = doc.querySelector('attributes > time > beat-type')?.textContent?.trim();
  const timeSignature = {
    beatsPerMeasure: Math.max(1, Number(beatsText) || 4),
    beatType: Math.max(1, Number(beatTypeText) || 4),
  };

  // Build map of part IDs to readable part names
  const partNames = new Map<string, string>();
  doc.querySelectorAll('part-list > score-part').forEach((sp) => {
    const id = sp.getAttribute('id');
    const name = sp.querySelector('part-name')?.textContent?.trim();
    if (id && name) partNames.set(id, name);
  });

  const partElements = Array.from(doc.querySelectorAll('part'));
  if (partElements.length === 0) {
    throw new Error('No musical parts were found inside this MusicXML file.');
  }

  const parsedTracks: ParsedTrack[] = [];

  for (const part of partElements) {
    const partId = part.getAttribute('id') || '';
    const partName = partNames.get(partId) || `Part ${parsedTracks.length + 1}`;
    let divisions = 1;
    let beatCursor = 0;
    const steps: SongStep[] = [];

    const measures = Array.from(part.querySelectorAll('measure'));
    for (const measure of measures) {
      const divNode = measure.querySelector('attributes > divisions');
      if (divNode?.textContent) {
        const parsedDiv = Number(divNode.textContent);
        if (Number.isFinite(parsedDiv) && parsedDiv > 0) divisions = parsedDiv;
      }

      const notes = Array.from(measure.querySelectorAll('note'));
      for (const note of notes) {
        // Ignore grace notes & rests
        if (note.querySelector('grace') || note.querySelector('rest')) {
          const durText = note.querySelector('duration')?.textContent;
          const durVal = durText ? Number(durText) : 0;
          if (!note.querySelector('chord') && durVal > 0) {
            beatCursor += durVal / divisions;
          }
          continue;
        }

        const stepNode = note.querySelector('pitch > step')?.textContent?.trim().toUpperCase();
        const octaveNode = note.querySelector('pitch > octave')?.textContent?.trim();
        if (!stepNode || octaveNode === undefined || !(stepNode in STEP_TO_SEMITONE)) continue;

        const alterNode = note.querySelector('pitch > alter')?.textContent?.trim();
        const alter = alterNode ? Math.round(Number(alterNode)) : 0;
        const octave = Number(octaveNode);
        const midi = (octave + 1) * 12 + STEP_TO_SEMITONE[stepNode] + alter;

        // Skip tied continuation notes so beginners don't have to re-press a held tie
        const isTieStop =
          note.querySelector('tie[type="stop"]') !== null &&
          note.querySelector('tie[type="start"]') === null;

        const isChord = note.querySelector('chord') !== null;
        const durText = note.querySelector('duration')?.textContent;
        const rawBeats = durText ? Number(durText) / divisions : 1;
        const durationBeats = quantizeBeats(rawBeats > 0 ? rawBeats : 1);
        const lyric = note.querySelector('lyric > text')?.textContent?.trim() || undefined;

        if (isTieStop && !isChord) {
          // Extend the previous step's duration if it shares the same pitch
          const prev = steps[steps.length - 1];
          if (prev && prev.pitches.includes(midi)) {
            prev.durationBeats = quantizeBeats(prev.durationBeats + durationBeats);
            beatCursor += durationBeats;
          }
          continue;
        }

        if (isChord && steps.length > 0) {
          const prev = steps[steps.length - 1];
          if (!prev.pitches.includes(midi)) {
            prev.pitches.push(midi);
            prev.pitches.sort((a, b) => a - b);
          }
          if (!prev.lyric && lyric) prev.lyric = lyric;
        } else {
          steps.push({
            pitches: [midi],
            durationBeats,
            startBeat: beatCursor,
            lyric,
          });
          beatCursor += durationBeats;
        }
      }
    }

    if (steps.length > 0) {
      // Normalize startBeat values sequentially so sheet music spacing stays clean
      let normalized = 0;
      const cleanSteps = steps.map((s) => {
        const out = { ...s, startBeat: normalized };
        normalized += s.durationBeats;
        return out;
      });
      parsedTracks.push(summarizeTrack(parsedTracks.length, partName, cleanSteps));
    }
  }

  if (parsedTracks.length === 0) {
    throw new Error('This MusicXML file did not contain any playable pitched notes.');
  }

  const selectedTrackIndex = chooseDefaultMelodyTrack(parsedTracks);
  const selectedTrack = parsedTracks[selectedTrackIndex];
  const hasChords = selectedTrack.chordCount > 0;

  return {
    title,
    originalFormat: 'musicxml',
    keySignature,
    timeSignature,
    defaultBpm,
    tracks: parsedTracks,
    selectedTrackIndex,
    melodyOnly: hasChords,
  };
}

export async function parseSongFile(file: File): Promise<ParsedSongDraft> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.mid') || lower.endsWith('.midi')) {
    const buffer = await file.arrayBuffer();
    return parseMidiBuffer(buffer, file.name);
  }

  if (lower.endsWith('.xml') || lower.endsWith('.musicxml')) {
    const text = await file.text();
    return parseMusicXmlString(text, file.name);
  }

  if (lower.endsWith('.mxl')) {
    const buffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(buffer);
    let scorePath: string | null = null;

    const containerFile = zip.file('META-INF/container.xml');
    if (containerFile) {
      const containerXml = await containerFile.async('text');
      const containerDoc = new DOMParser().parseFromString(containerXml, 'application/xml');
      scorePath = containerDoc.querySelector('rootfile')?.getAttribute('full-path') || null;
    }

    if (!scorePath) {
      const candidate = Object.keys(zip.files).find(
        (name) => !name.startsWith('META-INF/') && /\.(xml|musicxml)$/i.test(name)
      );
      scorePath = candidate || null;
    }

    if (!scorePath || !zip.file(scorePath)) {
      throw new Error('Could not find the sheet music XML inside this compressed .mxl file.');
    }

    const xmlText = await zip.file(scorePath)!.async('text');
    return parseMusicXmlString(xmlText, file.name);
  }

  throw new Error('Unsupported file type. Please choose a MIDI (.mid, .midi) or MusicXML (.xml, .musicxml, .mxl) file.');
}
