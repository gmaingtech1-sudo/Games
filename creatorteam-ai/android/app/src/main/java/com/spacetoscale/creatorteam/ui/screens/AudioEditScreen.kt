package com.spacetoscale.creatorteam.ui.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.LibraryMusic
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RangeSlider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.spacetoscale.creatorteam.data.db.MediaAssetEntity
import com.spacetoscale.creatorteam.data.remote.userMessage
import com.spacetoscale.creatorteam.domain.MediaType
import com.spacetoscale.creatorteam.media.AudioEdit
import com.spacetoscale.creatorteam.media.AudioEditor
import com.spacetoscale.creatorteam.media.MixSettings
import com.spacetoscale.creatorteam.media.Pcm
import com.spacetoscale.creatorteam.media.WavIO
import com.spacetoscale.creatorteam.ui.LocalApp
import com.spacetoscale.creatorteam.ui.LocalNav
import com.spacetoscale.creatorteam.ui.MediaLabRoute
import com.spacetoscale.creatorteam.ui.components.BtnStyle
import com.spacetoscale.creatorteam.ui.components.BusyButton
import com.spacetoscale.creatorteam.ui.components.Dropdown
import com.spacetoscale.creatorteam.ui.components.EmptyState
import com.spacetoscale.creatorteam.ui.components.ErrorNote
import com.spacetoscale.creatorteam.ui.components.InfoNote
import com.spacetoscale.creatorteam.ui.components.LabelValue
import com.spacetoscale.creatorteam.ui.components.Muted
import com.spacetoscale.creatorteam.ui.components.ScreenScaffold
import com.spacetoscale.creatorteam.ui.components.SectionTitle
import com.spacetoscale.creatorteam.ui.components.SpaceCard
import com.spacetoscale.creatorteam.ui.components.contentWidth
import com.spacetoscale.creatorteam.ui.theme.SpaceColors
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import kotlin.math.abs
import kotlin.math.max

/** Trim, level, fade and mix a narration (or any audio) on the phone. Results are saved as new WAV files. */
@Composable
fun AudioEditScreen(assetId: Long) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val asset by remember(assetId) { app.media.observeAsset(assetId) }.collectAsStateWithLifecycle(null)
    val assets by remember { app.media.observeAssets() }.collectAsStateWithLifecycle(emptyList())
    val running by app.work.running.collectAsStateWithLifecycle()
    val player by app.player.state.collectAsStateWithLifecycle()
    var pcm by remember { mutableStateOf<Pcm?>(null) }
    var peaks by remember { mutableStateOf<FloatArray?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    val a = asset
    LaunchedEffect(a?.filePath) {
        val path = a?.filePath ?: return@LaunchedEffect
        error = null
        runCatching {
            val p = AudioEditor.decode(File(path))
            p to withContext(Dispatchers.Default) { waveform(p, 400) }
        }.onSuccess { (p, w) -> pcm = p; peaks = w }
            .onFailure { error = if (it is OutOfMemoryError) "This file is too long to edit on this phone." else "Couldn't open this audio: ${it.userMessage}" }
    }
    DisposableEffect(Unit) { onDispose { app.player.release() } }

    var trim by remember { mutableStateOf(0f..1f) }
    var gain by rememberSaveable { mutableFloatStateOf(0f) }
    var fadeIn by rememberSaveable { mutableFloatStateOf(0f) }
    var fadeOut by rememberSaveable { mutableFloatStateOf(0f) }
    var normalise by rememberSaveable { mutableStateOf(false) }
    var musicId by rememberSaveable { mutableStateOf<Long?>(null) }
    var musicDb by rememberSaveable { mutableFloatStateOf(-18f) }
    var loop by rememberSaveable { mutableStateOf(true) }
    var duck by rememberSaveable { mutableStateOf(true) }
    var leadIn by rememberSaveable { mutableFloatStateOf(1500f) }
    var tail by rememberSaveable { mutableFloatStateOf(2500f) }

    ScreenScaffold(title = "Edit audio", subtitle = a?.title, onBack = { nav.back() }) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (a == null || a.type != MediaType.AUDIO) {
                    EmptyState(Icons.Outlined.GraphicEq, "Audio not found", "It may have been deleted.")
                    return@Column
                }
                error?.let { ErrorNote(it); return@Column }
                val p = pcm
                if (p == null) {
                    Row(verticalAlignment = Alignment.CenterVertically) { CircularProgressIndicator(Modifier.padding(end = 12.dp)); Text("Reading audio…") }
                    return@Column
                }
                val total = p.durationMs
                val startMs = (trim.start * total).toLong()
                val endMs = (trim.endInclusive * total).toLong()
                val edit = AudioEdit(startMs, endMs, gain, fadeIn.toLong(), fadeOut.toLong(), normalise)

                SpaceCard {
                    LabelValue("Length", clock(total.toInt()))
                    LabelValue("After trimming", clock((endMs - startMs).toInt()))
                    LabelValue("Format", "${p.sampleRate / 1000.0} kHz · ${if (p.channels == 1) "mono" else "stereo"}")
                    LabelValue("Loudest peak", "%.1f dB".format(AudioEditor.peakDb(p)))
                }
                peaks?.let { w -> Waveform(w, trim) }
                Text("Trim", style = MaterialTheme.typography.labelLarge, color = SpaceColors.TextMuted)
                RangeSlider(trim, { trim = it }, valueRange = 0f..1f, colors = SliderDefaults.colors(thumbColor = SpaceColors.Cyan, activeTrackColor = SpaceColors.Blue))
                Row { Muted("Start ${clock(startMs.toInt())}", Modifier.weight(1f)); Muted("End ${clock(endMs.toInt())}") }
                LabeledSlider("Volume", gain, -12f..12f, { "%+.1f dB".format(it) }) { gain = it }
                LabeledSlider("Fade in", fadeIn, 0f..5000f, { "%.1f s".format(it / 1000) }) { fadeIn = it }
                LabeledSlider("Fade out", fadeOut, 0f..8000f, { "%.1f s".format(it / 1000) }) { fadeOut = it }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text("Normalise", style = MaterialTheme.typography.bodyMedium)
                        Muted("Raise the level so the loudest moment peaks at −1 dB.")
                    }
                    Switch(normalise, { normalise = it })
                }
                val previewing = player.path?.contains("edit_preview") == true && (player.playing || player.loading)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    BusyButton(if (previewing) "Stop" else "Preview", running.containsKey("edit-preview"), {
                        if (previewing) app.player.release()
                        else app.work.launch("edit-preview", "Preparing preview", onSuccess = { f: File -> app.player.play(f.absolutePath) }) {
                            withContext(Dispatchers.Default) {
                                val out = File(app.exporter.cacheFile("edit_preview.wav", ByteArray(0)).path)
                                WavIO.write(out, AudioEditor.apply(p, edit)); out
                            }
                        }
                    }, icon = if (previewing) Icons.Filled.Stop else Icons.Filled.PlayArrow, style = BtnStyle.TONAL)
                    BusyButton("Save as new file", running.containsKey("edit-save"), {
                        app.work.launch("edit-save", "Saving edited audio", success = "Saved to your library as a new file") {
                            saveWav(app, a, "edited") { AudioEditor.apply(p, edit) }
                        }
                    }, icon = Icons.Filled.Save)
                }
                Muted("Your original stays as it is. Edits are saved as uncompressed WAV (about 5–10 MB a minute), which every video editor accepts.")

                SectionTitle("Add background music")
                val music = assets.filter { it.type == MediaType.AUDIO && it.id != a.id && File(it.filePath).exists() }
                if (music.isEmpty()) {
                    InfoNote("Make or import some music first: Voice & media → Music & SFX has free on-device ambience and ElevenLabs music.")
                    BusyButton("Go to Music & SFX", false, { nav.to(MediaLabRoute(1)) }, icon = Icons.Outlined.LibraryMusic, style = BtnStyle.TEXT)
                } else {
                    val selected = music.firstOrNull { it.id == musicId }
                    Dropdown("Music", listOf<MediaAssetEntity?>(null) + music, selected, { it?.title ?: "Choose music…" }, { musicId = it?.id })
                    if (selected != null) {
                        LabeledSlider("Music level", musicDb, -36f..-6f, { "%.0f dB".format(it) }) { musicDb = it }
                        Muted("Around −18 dB keeps music well under a voice.")
                        SwitchRow("Loop music to fill the narration", loop) { loop = it }
                        SwitchRow("Lower music while speaking (ducking)", duck) { duck = it }
                        LabeledSlider("Music before the voice starts", leadIn, 0f..8000f, { "%.1f s".format(it / 1000) }) { leadIn = it }
                        LabeledSlider("Music after the voice ends", tail, 0f..15000f, { "%.1f s".format(it / 1000) }) { tail = it }
                        val settings = MixSettings(musicDb, loop, leadIn.toLong(), tail.toLong(), musicFadeOutMs = minOf(3000L, tail.toLong().coerceAtLeast(500)), duckMusic = duck)
                        val mixPreviewing = player.path?.contains("mix_preview") == true && (player.playing || player.loading)
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            BusyButton(if (mixPreviewing) "Stop" else "Preview first 45 s", running.containsKey("mix-preview"), {
                                if (mixPreviewing) app.player.release()
                                else app.work.launch("mix-preview", "Mixing preview", onSuccess = { f: File -> app.player.play(f.absolutePath) }) {
                                    val m = AudioEditor.decode(File(selected.filePath))
                                    withContext(Dispatchers.Default) {
                                        val voice = AudioEditor.apply(p, edit)
                                        val short = AudioEditor.apply(voice, AudioEdit(trimEndMs = minOf(voice.durationMs, 45_000L)))
                                        val out = File(app.exporter.cacheFile("mix_preview.wav", ByteArray(0)).path)
                                        WavIO.write(out, AudioEditor.mix(short, m, settings.copy(tailMs = 0, musicFadeOutMs = 1000))); out
                                    }
                                }
                            }, icon = if (mixPreviewing) Icons.Filled.Stop else Icons.Filled.PlayArrow, style = BtnStyle.TONAL)
                            BusyButton("Mix and save", running.containsKey("mix-save"), {
                                app.work.launch("mix-save", "Mixing narration and music", success = "Mix saved to your library") {
                                    val m = AudioEditor.decode(File(selected.filePath))
                                    saveWav(app, a, "with music") { AudioEditor.mix(AudioEditor.apply(p, edit), m, settings) }
                                }
                            }, icon = Icons.Filled.Save)
                        }
                        Muted("Check that you're allowed to use the music in a monetised YouTube video.")
                    }
                }
            }
        }
    }
}

private suspend fun saveWav(app: com.spacetoscale.creatorteam.AppContainer, source: MediaAssetEntity, suffix: String, make: () -> Pcm): Long {
    val out = app.media.newFile("edit", "wav")
    withContext(Dispatchers.Default) {
        try {
            WavIO.write(out, make())
        } catch (e: OutOfMemoryError) {
            out.delete()
            error("Not enough memory on this phone to process audio this long. Trim it into shorter parts first.")
        }
    }
    return app.media.addLocal(out, MediaType.AUDIO, "${source.title} ($suffix)", "Edited on phone", "audio/wav", source.prompt, source.projectId)
}

private fun waveform(p: Pcm, buckets: Int): FloatArray {
    val frames = p.frames
    if (frames == 0) return FloatArray(0)
    val per = max(1, frames / buckets)
    val out = FloatArray(minOf(buckets, frames))
    for (b in out.indices) {
        var peak = 0
        val from = b * per
        val to = minOf(frames, from + per)
        var f = from
        // Sampling every few frames keeps this fast for long files.
        val step = max(1, (to - from) / 2000)
        while (f < to) {
            for (c in 0 until p.channels) peak = max(peak, abs(p.samples[f * p.channels + c].toInt()))
            f += step
        }
        out[b] = peak / 32767f
    }
    return out
}

@Composable
private fun Waveform(peaks: FloatArray, trim: ClosedFloatingPointRange<Float>) {
    Canvas(Modifier.fillMaxWidth().height(96.dp)) {
        val w = size.width / peaks.size.coerceAtLeast(1)
        val mid = size.height / 2
        peaks.forEachIndexed { i, v ->
            val x = i * w
            val inside = (i.toFloat() / peaks.size) in trim
            val h = (v * size.height * 0.95f).coerceAtLeast(1f)
            drawRect(if (inside) SpaceColors.Cyan else SpaceColors.Outline, topLeft = Offset(x, mid - h / 2), size = Size(maxOf(1f, w * 0.7f), h))
        }
    }
}

@Composable
private fun SwitchRow(label: String, value: Boolean, onChange: (Boolean) -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(label, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
        Switch(value, onChange)
    }
}
