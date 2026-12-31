import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';

import { useLocalSearchParams, router } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { StatusBar } from 'expo-status-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { setMini } from '../lib/miniplayer';
import { useKeepAwake } from 'expo-keep-awake';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Brightness from 'expo-brightness';
import { File, Paths } from 'expo-file-system';
import { listFolderVideos } from '../lib/local';
import * as MediaLibrary from 'expo-media-library';
import type { LocalVideo } from '../lib/format';
import { colors } from '../lib/theme';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const FITS = [
  { mode: 'contain' as const, label: 'Fit' },
  { mode: 'cover' as const, label: 'Fill' },
  { mode: 'fill' as const, label: 'Stretch' },
];
const SKIP = 10;
const SLEEP_OPTIONS = [null, 15, 30, 60] as const;
const DOUBLE_TAP_MS = 280;
const POS_KEY = 'tooliva.pos.';

/** How far one full-width drag moves the video, in seconds. */
const DRAG_SECONDS_PER_SCREEN = 120;

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

/** Stitch landscape player. Plays a file already on the phone. Nothing is downloaded or streamed. */
export default function Player() {
  const insets = useSafeAreaInsets();
  const { uri, name, t, id } = useLocalSearchParams<{ uri: string; name?: string; t?: string; id?: string }>();

  const [playUri, setPlayUri] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Create the player first, with no file. The file is loaded below once its path is ready.
  const player = useVideoPlayer(null, (p) => {
    p.loop = false;
  });

  // Refs are declared right after the player so every function below can use them.
  const playerRef = useRef(player);
  playerRef.current = player;
  const pendingSeek = useRef<number | null>(null);

  const [speedIndex, setSpeedIndex] = useState(1);
  const [locked, setLocked] = useState(false);
  const [landscape, setLandscape] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [sheet, setSheet] = useState(false);
  const [now, setNow] = useState({ time: 0, duration: 0, playing: false });
  const [audioId, setAudioId] = useState<string | null>(null);
  const [subId, setSubId] = useState<string | null>(null);
  const [trackInfo, setTrackInfo] = useState({ audio: [] as { id: string; label: string }[], subs: [] as { id: string; label: string }[] });
  const [trackW, setTrackW] = useState(1);
  const [fitIndex, setFitIndex] = useState(0);
  const [repeat, setRepeat] = useState(false);
  const [ended, setEnded] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [viewW, setViewW] = useState(1);
  const [brightness, setBrightness] = useState(0.5);
  const [sleepMin, setSleepMin] = useState<number | null>(null);
  const [queue, setQueue] = useState<LocalVideo[] | null>(null);
  const sleepTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startBrightness = useRef(0.5);
  const startSide = useRef<'left' | 'right'>('right');
  const brightnessChanged = useRef(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTap = useRef<{ at: number; side: 'left' | 'right' } | null>(null);
  const dragStart = useRef({ time: 0, volume: 1, dx: 0 });
  const nowRef = useRef(now);
  nowRef.current = now;
  const viewWRef = useRef(1);
  const brightRef = useRef(0.5);
  viewWRef.current = viewW;

  // Keeps the screen on while the video plays.
  useKeepAwake();

  // Shows a short message such as "+10s" or "Volume 60%", then hides it.
  function showFlash(text: string) {
    setFlash(text);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 900);
  }

  // Jumps to a position once the file is ready. If it isn't ready yet, the jump waits.
  function seekWhenReady(seconds: number) {
    if (!(seconds > 0)) return;
    if (playerRef.current.status === 'readyToPlay') {
      playerRef.current.currentTime = seconds;
    } else {
      pendingSeek.current = seconds;
    }
  }

  // Step 1: work out the real file path. Phone-library videos come as content:// links.
  useEffect(() => {
    if (!uri) return;
    if (uri.startsWith('file:') || !id) { setPlayUri(uri); return; }
    MediaLibrary.getAssetInfoAsync(id)
      .then((info) => setPlayUri(info.localUri ?? uri))
      .catch(() => setPlayUri(uri));
  }, [uri, id]);

  // Step 2: load the file. content:// files are copied to one cache file per extension,
  // which is overwritten each time so storage doesn't fill up.
  useEffect(() => {
    if (!playUri) return;
    let cancelled = false;
    setLoadError(null);
    (async () => {
      let src = playUri;
      if (playUri.startsWith('content:')) {
        try {
          const ext = (name ?? '').split('.').pop()?.toLowerCase() || 'mp4';
          const dest = new File(Paths.cache, `tooliva-play.${ext}`);
          if (dest.exists) dest.delete();
          new File(playUri).copy(dest);
          src = dest.uri;
        } catch {
          if (!cancelled) setLoadError("Couldn't open this file from your phone.");
          return;
        }
      }
      if (cancelled) return;
      player.replace(src);
      player.play();
    })();
    return () => { cancelled = true; };
  }, [playUri, player]);

  // Step 3: when the file is ready, read its audio and subtitle tracks and apply any waiting jump.
  // If the phone can't play the file, show a message.
  useEffect(() => {
    const sub = player.addListener('statusChange', ({ status }) => {
      if (status === 'readyToPlay') {
        const audio = (player.availableAudioTracks ?? []).map((a, i) => ({ id: a.id ?? `a${i}`, label: a.label || a.language || `Audio ${i + 1}` }));
        const subs = (player.availableSubtitleTracks ?? []).map((s, i) => ({ id: s.id ?? `s${i}`, label: s.label || s.language || `Subtitle ${i + 1}` }));
        setTrackInfo({ audio, subs });
        if (pendingSeek.current !== null) {
          player.currentTime = pendingSeek.current;
          pendingSeek.current = null;
        }
      } else if (status === 'error') {
        setLoadError("This video can't be played on this phone.");
      }
    });
    return () => sub.remove();
  }, [player]);

  // Removes the cache copy when the player closes.
  useEffect(() => {
    return () => {
      try {
        const cached = new File(Paths.cache, 'tooliva-play.mp4');
        if (cached.exists) cached.delete();
      } catch {}
    };
  }, []);

  // Sleep timer: pauses the video when the time is up.
  useEffect(() => {
    if (sleepTimer.current) clearTimeout(sleepTimer.current);
    if (sleepMin === null) return;
    sleepTimer.current = setTimeout(() => {
      playerRef.current.pause();
      setSleepMin(null);
      showFlash('Sleep timer: paused');
    }, sleepMin * 60 * 1000);
    return () => { if (sleepTimer.current) clearTimeout(sleepTimer.current); };
  }, [sleepMin]);

  // Up next: the other videos in the download folder, loaded when the sheet opens.
  useEffect(() => {
    if (!sheet) return;
    listFolderVideos()
      .then((all) => setQueue(all.filter((v) => v.uri !== uri)))
      .catch(() => setQueue([]));
  }, [sheet, uri]);

  // Resume: start where the user stopped last time, unless a start time was given.
  useEffect(() => {
    if (!uri || t) return;
    AsyncStorage.getItem(POS_KEY + uri).then((raw) => {
      const saved = raw ? Number(raw) : 0;
      if (saved > 5) seekWhenReady(saved);
    }).catch(() => {});
  }, [uri, t]);

  // A start time given in the link is applied once the file is ready.
  useEffect(() => {
    if (t) seekWhenReady(Number(t) || 0);
  }, [t]);

  // Save the position every 5 seconds, and clear it once the video is nearly finished.
  useEffect(() => {
    if (!uri) return;
    const id = setInterval(() => {
      const { time, duration } = nowRef.current;
      if (!duration) return;
      const key = POS_KEY + uri;
      if (time > duration - 30) AsyncStorage.removeItem(key).catch(() => {});
      else AsyncStorage.setItem(key, String(Math.floor(time))).catch(() => {});
    }, 5000);
    return () => clearInterval(id);
  }, [uri]);

  // When the video reaches the end, show Replay, or start again when Repeat is on.
  useEffect(() => {
    const sub = player.addListener('playToEnd', () => {
      if (repeat) { player.currentTime = 0; player.play(); }
      else setEnded(true);
    });
    return () => sub.remove();
  }, [player, repeat]);

  useEffect(() => { player.loop = repeat; }, [player, repeat]);

  // Keeps the time, length and play state on screen up to date.
  useEffect(() => {
    const id = setInterval(() => {
      setNow({ time: player.currentTime, duration: player.duration, playing: player.playing });
    }, 250);
    return () => clearInterval(id);
  }, [player]);

  // Hides the controls after a short pause while the video plays.
  useEffect(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (showControls && now.playing && !sheet) {
      hideTimer.current = setTimeout(() => setShowControls(false), 3500);
    }
    return () => { if (hideTimer.current) clearTimeout(hideTimer.current); };
  }, [showControls, now.playing, sheet]);

  // Keeps the phone's own brightness available, and restores it when the player closes.
  useEffect(() => {
    Brightness.getBrightnessAsync().then((b) => {
      brightRef.current = b;
      setBrightness(b);
    }).catch(() => {});
    return () => {
      if (brightnessChanged.current) Brightness.restoreSystemBrightnessAsync().catch(() => {});
    };
  }, []);

  // Opens in landscape, and gives the rotation back when the player closes.
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {});
    return () => {
      ScreenOrientation.unlockAsync().catch(() => {});
    };
  }, []);

  const gestures = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 || Math.abs(g.dy) > 12,
    onPanResponderGrant: (e) => {
      dragStart.current = { time: playerRef.current.currentTime, volume: playerRef.current.volume, dx: 0 };
      startSide.current = e.nativeEvent.locationX < viewWRef.current / 2 ? 'left' : 'right';
      startBrightness.current = brightRef.current;
    },
    onPanResponderMove: (_, g) => {
      const p = playerRef.current;
      if (Math.abs(g.dx) > Math.abs(g.dy)) {
        // Sideways drag: seek. Full screen width covers DRAG_SECONDS_PER_SCREEN.
        const width = Math.max(1, viewWRef.current);
        const target = clamp(dragStart.current.time + (g.dx / width) * DRAG_SECONDS_PER_SCREEN, 0, nowRef.current.duration || 0);
        p.currentTime = target;
        showFlash(fmt(target));
      } else {
        const height = 300;
        if (startSide.current === 'left') {
          // Up or down drag on the left: brightness.
          const b = clamp(startBrightness.current - g.dy / height, 0, 1);
          brightRef.current = b;
          setBrightness(b);
          brightnessChanged.current = true;
          Brightness.setBrightnessAsync(b).catch(() => {});
          showFlash(`Brightness ${Math.round(b * 100)}%`);
        } else {
          // Up or down drag on the right: volume.
          const vol = clamp(dragStart.current.volume - g.dy / height, 0, 1);
          p.volume = vol;
          showFlash(`Volume ${Math.round(vol * 100)}%`);
        }
      }
    },
  }), []);

  // Single tap shows or hides the controls. Two taps on one side skip 10 seconds.
  function onVideoTap(x: number) {
    const side: 'left' | 'right' = x < viewWRef.current / 2 ? 'left' : 'right';
    const nowMs = Date.now();
    const prev = lastTap.current;
    if (prev && prev.side === side && nowMs - prev.at < DOUBLE_TAP_MS) {
      if (tapTimer.current) clearTimeout(tapTimer.current);
      lastTap.current = null;
      const delta = side === 'left' ? -SKIP : SKIP;
      player.seekBy(delta);
      showFlash(delta > 0 ? `+${SKIP}s` : `-${SKIP}s`);
      return;
    }
    lastTap.current = { at: nowMs, side };
    if (tapTimer.current) clearTimeout(tapTimer.current);
    tapTimer.current = setTimeout(() => setShowControls((v) => !v), DOUBLE_TAP_MS);
  }

  function pickSpeed(i: number) {
    setSpeedIndex(i);
    player.playbackRate = SPEEDS[i];
  }

  function cycleSpeed() {
    pickSpeed((speedIndex + 1) % SPEEDS.length);
  }

  function toggleRotate() {
    const next = !landscape;
    setLandscape(next);
    ScreenOrientation.lockAsync(next ? ScreenOrientation.OrientationLock.LANDSCAPE : ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
  }

  function togglePlay() {
    if (ended) { setEnded(false); player.currentTime = 0; player.play(); return; }
    if (player.playing) player.pause();
    else player.play();
  }

  function cycleFit() {
    setFitIndex((i) => (i + 1) % FITS.length);
  }

  function seekTo(fraction: number) {
    if (!now.duration) return;
    player.currentTime = Math.max(0, Math.min(now.duration, fraction * now.duration));
  }

  function pickAudio(id: string) {
    setAudioId(id);
    const track = player.availableAudioTracks?.find((a, i) => (a.id ?? `a${i}`) === id);
    if (track) player.audioTrack = track;
  }

  function pickSub(id: string | null) {
    setSubId(id);
    if (id === null) {
      player.subtitleTrack = null;
      return;
    }
    const track = player.availableSubtitleTracks?.find((s, i) => (s.id ?? `s${i}`) === id);
    if (track) player.subtitleTrack = track;
  }

  // Docks the video at the bottom so it keeps playing while the user browses.
  function minimise() {
    setMini({ uri: uri ?? '', name: name ?? 'Video', time: player.currentTime });
    router.back();
  }

  if (locked) {
    return (
      <Pressable style={styles.wrap} onPress={() => setLocked(false)} accessibilityRole="button" accessibilityLabel="Unlock controls">
        <StatusBar hidden />
        <VideoView player={player} style={styles.video} contentFit={FITS[fitIndex].mode} />
        <View style={styles.lockPill}>
          <MaterialIcons name="lock" size={16} color={colors.text} />
          <Text style={styles.lockText}>Tap to unlock</Text>
        </View>
      </Pressable>
    );
  }

  const progress = now.duration > 0 ? now.time / now.duration : 0;

  return (
    <View style={styles.wrap}>
      <StatusBar style="light" hidden={!showControls} />
      <View style={StyleSheet.absoluteFill} onLayout={(e) => setViewW(e.nativeEvent.layout.width)} {...gestures.panHandlers}>
        <Pressable style={StyleSheet.absoluteFill} onPress={(e) => onVideoTap(e.nativeEvent.locationX)} accessibilityLabel="Show or hide controls, double tap to skip">
          <VideoView player={player} style={styles.video} contentFit={FITS[fitIndex].mode} />
        </Pressable>
      </View>
      {flash && (
        <View style={styles.flash} pointerEvents="none">
          <Text style={styles.flashText}>{flash}</Text>
        </View>
      )}
      {loadError && (
        <View style={styles.endBox} pointerEvents="none">
          <Text style={styles.endText}>{loadError}</Text>
        </View>
      )}
      {ended && (
        <View style={styles.endBox}>
          <Text style={styles.endText}>Finished</Text>
          <Pressable style={styles.replay} onPress={togglePlay} accessibilityRole="button" accessibilityLabel="Replay">
            <MaterialIcons name="replay" size={18} color={colors.onAccent} />
            <Text style={styles.replayText}>Replay</Text>
          </Pressable>
        </View>
      )}

      {showControls && (
        <>
          <LinearGradient colors={['rgba(16,18,21,0.85)', 'rgba(16,18,21,0)']} style={styles.topShade} pointerEvents="none" />
          <LinearGradient colors={['rgba(16,18,21,0)', 'rgba(16,18,21,0.9)']} style={styles.bottomShade} pointerEvents="none" />

          {/* Top bar: back, file name, minimise and settings. */}
          <View style={[styles.top, { top: insets.top + 8, left: insets.left + 16, right: insets.right + 16 }]}>
            <Pressable style={styles.iconBtn} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close player">
              <MaterialIcons name="chevron-left" size={24} color={colors.text} />
            </Pressable>
            <Text style={styles.fileName} numberOfLines={1}>{name ?? 'Video'}</Text>
            <Pressable style={styles.iconBtn} onPress={minimise} accessibilityRole="button" accessibilityLabel="Minimise and keep playing">
              <MaterialIcons name="picture-in-picture-alt" size={20} color={colors.text} />
            </Pressable>
            <Pressable style={styles.iconBtn} onPress={() => setSheet(true)} accessibilityRole="button" accessibilityLabel="Audio and subtitles">
              <MaterialIcons name="settings" size={20} color={colors.text} />
            </Pressable>
          </View>

          {/* Centre: replay 10, play or pause, forward 10. */}
          <View style={styles.centre} pointerEvents="box-none">
            <Pressable style={styles.bigIcon} onPress={() => player.seekBy(-10)} accessibilityRole="button" accessibilityLabel="Back 10 seconds">
              <MaterialIcons name="replay-10" size={34} color={colors.text} />
            </Pressable>
            <Pressable style={styles.playBtn} onPress={togglePlay} accessibilityRole="button" accessibilityLabel={now.playing ? 'Pause' : 'Play'}>
              <MaterialIcons name={now.playing ? 'pause' : 'play-arrow'} size={40} color={colors.onAccent} />
            </Pressable>
            <Pressable style={styles.bigIcon} onPress={() => player.seekBy(10)} accessibilityRole="button" accessibilityLabel="Forward 10 seconds">
              <MaterialIcons name="forward-10" size={34} color={colors.text} />
            </Pressable>
          </View>

          {/* Bottom: time, tap-to-seek bar, and the control row. */}
          <View style={[styles.bottom, { bottom: insets.bottom + 12, left: insets.left + 20, right: insets.right + 20 }]}>
            <View style={styles.timeRow}>
              <Text style={styles.time}>{fmt(now.time)}</Text>
              <Text style={styles.time}>{fmt(now.duration)}</Text>
            </View>
            <Pressable
              style={styles.track}
              onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}
              onPress={(e) => seekTo(Math.max(0, Math.min(1, e.nativeEvent.locationX / Math.max(1, trackW))))}
              accessibilityRole="adjustable"
              accessibilityLabel="Seek"
            >
              <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
            </Pressable>
            <View style={styles.controls}>
              <Pressable style={styles.chip} onPress={() => setLocked(true)} accessibilityRole="button" accessibilityLabel="Lock controls">
                <MaterialIcons name="lock-open" size={16} color={colors.text} />
                <Text style={styles.chipText}>Tap to Lock</Text>
              </Pressable>
              <Pressable style={styles.chip} onPress={cycleFit} accessibilityRole="button" accessibilityLabel="Change picture size">
                <MaterialIcons name="crop-free" size={16} color={colors.text} />
                <Text style={styles.chipText}>{FITS[fitIndex].label}</Text>
              </Pressable>
              <Pressable style={[styles.chip, repeat && styles.chipOn]} onPress={() => setRepeat((r) => !r)} accessibilityRole="button" accessibilityLabel="Repeat this video">
                <MaterialIcons name="repeat" size={16} color={repeat ? colors.accent : colors.text} />
                <Text style={[styles.chipText, repeat && { color: colors.accent }]}>Repeat</Text>
              </Pressable>
              <Pressable style={styles.chip} onPress={() => setSheet(true)} accessibilityRole="button" accessibilityLabel="Language">
                <MaterialIcons name="subtitles" size={16} color={colors.text} />
                <Text style={styles.chipText}>Language</Text>
              </Pressable>
              <Pressable style={styles.chip} onPress={cycleSpeed} accessibilityRole="button" accessibilityLabel="Change playback speed">
                <MaterialIcons name="speed" size={16} color={colors.text} />
                <Text style={styles.chipText}>{SPEEDS[speedIndex]}x</Text>
              </Pressable>
              <Pressable style={styles.chip} onPress={toggleRotate} accessibilityRole="button" accessibilityLabel="Rotate">
                <MaterialIcons name="screen-rotation" size={16} color={colors.text} />
                <Text style={styles.chipText}>Rotate</Text>
              </Pressable>
            </View>
          </View>
        </>
      )}

      {/* Stitch Audio & Subtitles sheet. */}
      {sheet && (
        <Pressable style={styles.scrim} onPress={() => setSheet(false)} accessibilityLabel="Close settings">
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Audio & Subtitles</Text>
              <Pressable onPress={() => setSheet(false)} accessibilityRole="button" accessibilityLabel="Close">
                <MaterialIcons name="close" size={22} color={colors.muted} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ gap: 18, paddingBottom: 8 }}>
              <Group label="Audio">
                {trackInfo.audio.length === 0 && <Text style={styles.empty}>This file has one audio track.</Text>}
                {trackInfo.audio.map((a) => (
                  <Option key={a.id} label={a.label} on={(audioId ?? trackInfo.audio[0]?.id) === a.id} onPress={() => pickAudio(a.id)} />
                ))}
              </Group>
              <Group label="Subtitles">
                <Option label="Off" on={subId === null} onPress={() => pickSub(null)} />
                {trackInfo.subs.map((s) => (
                  <Option key={s.id} label={s.label} on={subId === s.id} onPress={() => pickSub(s.id)} />
                ))}
              </Group>
              <Group label="Sleep timer">
                <View style={styles.speedRow}>
                  {SLEEP_OPTIONS.map((m) => (
                    <Pressable key={String(m)} onPress={() => setSleepMin(m)} style={[styles.speedChip, sleepMin === m && styles.speedOn]} accessibilityRole="button">
                      <Text style={[styles.speedText, sleepMin === m && styles.speedTextOn]}>{m === null ? 'Off' : m === 60 ? '1 hour' : `${m} min`}</Text>
                    </Pressable>
                  ))}
                </View>
              </Group>
              <Group label="Up next">
                {queue === null && <Text style={styles.empty}>Loading…</Text>}
                {queue !== null && queue.length === 0 && <Text style={styles.empty}>No other videos in your download folder.</Text>}
                {(queue ?? []).slice(0, 20).map((v) => (
                  <Option key={v.id} label={v.filename} on={false} onPress={() => { setSheet(false); router.replace({ pathname: '/player', params: { uri: v.uri, name: v.filename, id: v.id.startsWith('folder:') ? '' : v.id } }); }} />
                ))}
              </Group>
              <Group label="Speed">
                <View style={styles.speedRow}>
                  {SPEEDS.map((s, i) => (
                    <Pressable key={s} onPress={() => pickSpeed(i)} style={[styles.speedChip, i === speedIndex && styles.speedOn]} accessibilityRole="button">
                      <Text style={[styles.speedText, i === speedIndex && styles.speedTextOn]}>{s}x</Text>
                    </Pressable>
                  ))}
                </View>
              </Group>
            </ScrollView>
          </Pressable>
        </Pressable>
      )}
    </View>
  );
}

function fmt(s: number) {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.groupLabel}>{label}</Text>
      {children}
    </View>
  );
}

function Option({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.option, on && styles.optionOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
      <Text style={[styles.optionText, on && { color: colors.accent, fontWeight: '700' }]}>{label}</Text>
      {on && <MaterialIcons name="check" size={18} color={colors.accent} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#000' },
  video: { flex: 1 },
  topShade: { position: 'absolute', top: 0, left: 0, right: 0, height: 110 },
  bottomShade: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 150 },
  top: { position: 'absolute', top: 14, left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  fileName: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '600' },
  iconBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(16,18,21,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  centre: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 36 },
  bigIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(16,18,21,0.5)' },
  playBtn: { width: 74, height: 74, borderRadius: 37, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  bottom: { position: 'absolute', bottom: 12, left: 20, right: 20, gap: 8 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { color: colors.text, fontSize: 12, fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.accent },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: 'rgba(34,38,44,0.85)', borderWidth: 1, borderColor: 'rgba(44,49,58,0.7)' },
  chipText: { color: colors.text, fontSize: 12, fontWeight: '600' },
  lockPill: { position: 'absolute', bottom: 24, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(16,18,21,0.7)', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
  lockText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'flex-end' },
  sheet: { width: 340, maxHeight: '92%', backgroundColor: colors.cardHigh, borderRadius: 22, padding: 18, gap: 14, borderWidth: 1, borderColor: colors.line, marginRight: 24 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { color: colors.text, fontSize: 17, fontWeight: '600' },
  groupLabel: { color: colors.muted, fontSize: 12, fontWeight: '600', textTransform: 'uppercase' },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 11, borderRadius: 12, backgroundColor: colors.cardLow },
  optionOn: { borderWidth: 1, borderColor: 'rgba(46,229,157,0.5)' },
  optionText: { color: colors.text, fontSize: 14 },
  empty: { color: colors.muted, fontSize: 13 },
  speedRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  speedChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.cardLow },
  speedOn: { backgroundColor: colors.accent },
  speedText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  speedTextOn: { color: colors.onAccent },
  chipOn: { borderColor: 'rgba(46,229,157,0.6)' },
  flash: { position: 'absolute', top: '42%', alignSelf: 'center', backgroundColor: 'rgba(16,18,21,0.75)', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 10 },
  flashText: { color: colors.text, fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  endBox: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: 'rgba(16,18,21,0.45)' },
  endText: { color: colors.text, fontSize: 18, fontWeight: '600' },
  replay: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 999, backgroundColor: colors.accent },
  replayText: { color: colors.onAccent, fontSize: 15, fontWeight: '700' },
});
