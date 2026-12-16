package com.spacetoscale.creatorteam.ui.screens

import android.content.Intent
import android.provider.OpenableColumns
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Audiotrack
import androidx.compose.material.icons.outlined.Collections
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material.icons.outlined.Movie
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.UploadFile
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.PrimaryScrollableTabRow
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.spacetoscale.creatorteam.data.db.GenerationJobEntity
import com.spacetoscale.creatorteam.data.db.MediaAssetEntity
import com.spacetoscale.creatorteam.data.remote.VoiceDto
import com.spacetoscale.creatorteam.data.remote.userMessage
import com.spacetoscale.creatorteam.data.settings.AppSettings
import com.spacetoscale.creatorteam.domain.MediaType
import com.spacetoscale.creatorteam.domain.TextTools
import com.spacetoscale.creatorteam.domain.duration
import com.spacetoscale.creatorteam.media.AmbientGenerator
import com.spacetoscale.creatorteam.media.WavIO
import com.spacetoscale.creatorteam.thumbnail.BackgroundKind
import com.spacetoscale.creatorteam.thumbnail.ThumbBackground
import com.spacetoscale.creatorteam.thumbnail.ThumbDoc
import com.spacetoscale.creatorteam.ui.AudioEditRoute
import com.spacetoscale.creatorteam.ui.LocalApp
import com.spacetoscale.creatorteam.ui.LocalNav
import com.spacetoscale.creatorteam.ui.SetupGuideRoute
import com.spacetoscale.creatorteam.ui.ThumbnailEditorRoute
import com.spacetoscale.creatorteam.ui.components.BtnStyle
import com.spacetoscale.creatorteam.ui.components.BusyButton
import com.spacetoscale.creatorteam.ui.components.ChoiceChips
import com.spacetoscale.creatorteam.ui.components.ConfirmDialog
import com.spacetoscale.creatorteam.ui.components.Dropdown
import com.spacetoscale.creatorteam.ui.components.EmptyState
import com.spacetoscale.creatorteam.ui.components.ErrorNote
import com.spacetoscale.creatorteam.ui.components.Field
import com.spacetoscale.creatorteam.ui.components.InfoNote
import com.spacetoscale.creatorteam.ui.components.Muted
import com.spacetoscale.creatorteam.ui.components.NeedsSetupCard
import com.spacetoscale.creatorteam.ui.components.Pill
import com.spacetoscale.creatorteam.ui.components.RemoteImage
import com.spacetoscale.creatorteam.ui.components.ScreenScaffold
import com.spacetoscale.creatorteam.ui.components.SectionTitle
import com.spacetoscale.creatorteam.ui.components.ServiceStatus
import com.spacetoscale.creatorteam.ui.components.SpaceCard
import com.spacetoscale.creatorteam.ui.components.TextInputDialog
import com.spacetoscale.creatorteam.ui.components.contentWidth
import com.spacetoscale.creatorteam.ui.components.relativeTime
import com.spacetoscale.creatorteam.ui.theme.SpaceColors
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.util.Locale

private val mediaTabs = listOf("Narration", "Music & SFX", "Images", "Video", "Library")

@Composable
fun MediaLabScreen(tab: Int) {
    val app = LocalApp.current
    val nav = LocalNav.current
    var current by rememberSaveable { mutableIntStateOf(tab.coerceIn(0, mediaTabs.lastIndex)) }
    val player by app.player.state.collectAsStateWithLifecycle()
    val assets by remember { app.media.observeAssets() }.collectAsStateWithLifecycle(emptyList())
    DisposableEffect(Unit) { onDispose { app.player.release(); app.deviceTts.stop() } }
    ScreenScaffold(
        title = "Voice & media", subtitle = "Narration, music, images and video", onBack = { nav.back() },
        bottomBar = {
            val path = player.path
            if (path != null) PlayerBar(path, assets.firstOrNull { it.filePath == path }?.title ?: "Preview")
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding), horizontalAlignment = Alignment.CenterHorizontally) {
            PrimaryScrollableTabRow(selectedTabIndex = current, containerColor = Color.Transparent, edgePadding = 12.dp) {
                mediaTabs.forEachIndexed { i, t -> Tab(selected = current == i, onClick = { current = i }, text = { Text(t, maxLines = 1, softWrap = false) }) }
            }
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    when (current) {
                        0 -> NarrationTab(onOpenLibrary = { current = 4 })
                        1 -> MusicTab(onOpenLibrary = { current = 4 })
                        2 -> ImagesTab()
                        3 -> VideoTab(onOpenLibrary = { current = 4 })
                        else -> LibraryTab(assets)
                    }
                }
            }
        }
    }
}

@Composable
private fun PlayerBar(path: String, title: String) {
    val app = LocalApp.current
    val st by app.player.state.collectAsStateWithLifecycle()
    Surface(color = SpaceColors.SurfaceHigh, tonalElevation = 4.dp) {
        Column(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 6.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                if (st.loading) CircularProgressIndicator(Modifier.size(24.dp).padding(2.dp), strokeWidth = 2.dp)
                else IconButton(onClick = { app.player.toggle(path) }) { Icon(if (st.playing) Icons.Filled.Pause else Icons.Filled.PlayArrow, if (st.playing) "Pause" else "Play") }
                Column(Modifier.weight(1f).padding(horizontal = 6.dp)) {
                    Text(title, style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Muted(st.error ?: if (st.loading) "Loading…" else "${clock(st.positionMs)} / ${clock(st.durationMs)}")
                }
                IconButton(onClick = { app.player.release() }) { Icon(Icons.Filled.Stop, "Stop") }
            }
            if (st.durationMs > 0) Slider(
                value = st.positionMs.toFloat().coerceIn(0f, st.durationMs.toFloat()), onValueChange = { app.player.seek(it.toInt()) },
                valueRange = 0f..st.durationMs.toFloat(), modifier = Modifier.height(28.dp),
                colors = SliderDefaults.colors(thumbColor = SpaceColors.Cyan, activeTrackColor = SpaceColors.Blue),
            )
        }
    }
}

internal fun clock(ms: Int): String {
    val s = ms / 1000
    return "%d:%02d".format(s / 60, s % 60)
}

// ---------------------------------------------------------------------------
// Narration

private enum class Engine(val label: String) { PHONE("Phone voice · free"), ELEVENLABS("ElevenLabs"), OPENAI("OpenAI") }

@Composable
private fun NarrationTab(onOpenLibrary: () -> Unit) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val running by app.work.running.collectAsStateWithLifecycle()
    var text by rememberSaveable { mutableStateOf("") }
    var engine by rememberSaveable { mutableStateOf(Engine.PHONE) }
    var progress by remember { mutableStateOf<Pair<Int, Int>?>(null) }
    var lastAsset by remember { mutableStateOf<Long?>(null) }
    LaunchedEffect(Unit) {
        app.narrationHandoff.value?.let { text = it; app.narrationHandoff.value = null }
    }
    val words = TextTools.wordCount(text)
    val busy = running.keys.any { it.startsWith("narrate-") }

    InfoNote("Paste or write your narration. Scripts sent here from the studio arrive automatically. Stage directions in [brackets] are read aloud, so remove them first.")
    Field(text, { text = it }, "Narration text", singleLine = false, minLines = 6, maxLines = 30,
        supporting = "$words words · about ${duration(TextTools.spokenSeconds(text))} spoken · ${"%,d".format(text.length)} characters")
    Text("Voice engine", style = MaterialTheme.typography.labelLarge)
    ChoiceChips(Engine.entries.toList(), engine, { it.label }, { engine = it })

    fun done(id: Long) { lastAsset = id; progress = null }
    when (engine) {
        Engine.PHONE -> PhoneVoice(text, busy, onProgress = { progress = it }, onDone = ::done)
        Engine.ELEVENLABS -> if (!conn.signedIn || !conn.elevenLabsReady) NeedsSetupCard(
            "ElevenLabs is not connected",
            "ElevenLabs voices need your own ElevenLabs account and API key, added to your backend. Usage counts against your ElevenLabs plan (billed by character).",
            "How to set it up", { nav.to(SetupGuideRoute) },
        ) else ElevenLabsVoice(text, busy, onProgress = { progress = it }, onDone = ::done)
        Engine.OPENAI -> if (!conn.signedIn || !conn.chatGptReady) NeedsSetupCard(
            "OpenAI is not connected",
            "OpenAI voices need an OpenAI API key with billing on your backend. A ChatGPT Plus subscription does not include API access.",
            "How to set it up", { nav.to(SetupGuideRoute) },
        ) else OpenAiVoice(text, busy, onProgress = { progress = it }, onDone = ::done)
    }
    progress?.let { (i, n) ->
        if (busy) {
            Muted(if (n > 1) "Recording part ${(i + 1).coerceAtMost(n)} of $n…" else "Recording…")
            LinearProgressIndicator(progress = { if (n == 0) 0f else i.toFloat() / n }, modifier = Modifier.fillMaxWidth(), color = SpaceColors.Cyan)
        }
    }
    lastAsset?.let { id ->
        val asset by remember(id) { app.media.observeAsset(id) }.collectAsStateWithLifecycle(null)
        asset?.let { a ->
            SectionTitle("Just made")
            AssetRow(a)
            BusyButton("Open library", false, onOpenLibrary, icon = Icons.Outlined.Collections, style = BtnStyle.TEXT)
        }
    }
}

@Composable
private fun PhoneVoice(text: String, busy: Boolean, onProgress: (Pair<Int, Int>) -> Unit, onDone: (Long) -> Unit) {
    val app = LocalApp.current
    val st by app.deviceTts.state.collectAsStateWithLifecycle()
    LaunchedEffect(Unit) { app.deviceTts.start() }
    var voice by rememberSaveable { mutableStateOf<String?>(null) }
    var rate by rememberSaveable { mutableFloatStateOf(0.95f) }
    var pitch by rememberSaveable { mutableFloatStateOf(1f) }
    LaunchedEffect(st.voices) { if (voice == null || st.voices.none { it.name == voice }) voice = st.voices.firstOrNull()?.name }
    SpaceCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Phone voice", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
            Pill("Free", SpaceColors.Success)
        }
        Muted("Uses your phone's own text-to-speech engine. No account or internet needed once voices are downloaded. Quality depends on the phone; Android doesn't say whether a voice is male or female, so listen to each one.")
    }
    when {
        st.error != null -> ErrorNote(st.error ?: "")
        !st.ready -> Muted("Starting the speech engine…")
        st.voices.isEmpty() -> InfoNote(
            "No British English voices are installed. On your phone open Settings → System → Languages → Text-to-speech output (or Speech Services by Google) → Install voice data → English (United Kingdom), then come back.",
            color = SpaceColors.Warning,
        )
        else -> {
            Dropdown("British voice", st.voices, st.voices.firstOrNull { it.name == voice } ?: st.voices.first(),
                { v -> v.label + (if (v.needsNetwork) " · needs internet" else "") }, { voice = it.name })
            LabeledSlider("Speed", rate, 0.6f..1.4f, { "×%.2f".format(it) }) { rate = it }
            LabeledSlider("Pitch", pitch, 0.8f..1.2f, { "×%.2f".format(it) }) { pitch = it }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                BusyButton("Preview", false, {
                    app.player.release()
                    app.deviceTts.preview(text.ifBlank { "This is Space To Scale TV. Tonight, we travel to the edge of the observable universe." }.take(300), voice, rate, pitch)
                }, icon = Icons.Filled.PlayArrow, style = BtnStyle.TONAL)
                BusyButton("Stop", false, { app.deviceTts.stop() }, icon = Icons.Filled.Stop, style = BtnStyle.TEXT)
                BusyButton("Create narration file", busy, {
                    val v = st.voices.firstOrNull { it.name == voice }
                    app.work.launch("narrate-phone", "Recording narration", success = "Narration saved to your library", onSuccess = onDone) {
                        val out = app.media.newFile("narration", "wav")
                        app.deviceTts.synthesize(text, voice, rate, pitch, out) { i, n -> onProgress(i to n) }
                        app.media.addLocal(out, MediaType.AUDIO, "Narration — ${v?.label ?: "phone voice"}", "Phone voice", "audio/wav", prompt = text.take(500))
                    }
                }, enabled = text.isNotBlank())
            }
        }
    }
}

@Composable
private fun ElevenLabsVoice(text: String, busy: Boolean, onProgress: (Pair<Int, Int>) -> Unit, onDone: (Long) -> Unit) {
    val app = LocalApp.current
    val player by app.player.state.collectAsStateWithLifecycle()
    var voices by remember { mutableStateOf<List<VoiceDto>?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var reload by remember { mutableIntStateOf(0) }
    LaunchedEffect(reload) {
        error = null
        runCatching { app.media.voices("elevenlabs").voices }.onSuccess { voices = it }.onFailure { error = it.userMessage }
    }
    var britishOnly by rememberSaveable { mutableStateOf(true) }
    var gender by rememberSaveable { mutableStateOf("any") }
    var selected by rememberSaveable { mutableStateOf<String?>(null) }
    var stability by rememberSaveable { mutableFloatStateOf(0.5f) }
    var similarity by rememberSaveable { mutableFloatStateOf(0.75f) }
    var speed by rememberSaveable { mutableFloatStateOf(1f) }
    SpaceCard {
        Text("ElevenLabs", style = MaterialTheme.typography.titleSmall)
        Muted("Natural studio-quality voices. Each character counts against your ElevenLabs plan, so check the length above before recording a long script.")
    }
    error?.let { ErrorNote(it); BusyButton("Try again", false, { reload++ }, icon = Icons.Outlined.Refresh, style = BtnStyle.TEXT) }
    val all = voices
    if (all == null && error == null) Muted("Loading voices…")
    if (all != null) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("British accents only", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
            Switch(britishOnly, { britishOnly = it })
        }
        ChoiceChips(listOf("any", "male", "female"), gender, { it.replaceFirstChar { c -> c.uppercase() } }, { gender = it })
        val shown = all.filter { (!britishOnly || it.british) && (gender == "any" || it.gender?.lowercase() == gender) }
        if (shown.isEmpty()) Muted(if (britishOnly) "No British voices match. Turn off the filter, or add British voices to your ElevenLabs account from its Voice Library." else "No voices match.")
        shown.forEach { v ->
            val isSel = v.id == selected
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp))
                    .background(if (isSel) SpaceColors.Blue.copy(alpha = 0.18f) else SpaceColors.Surface)
                    .border(1.dp, if (isSel) SpaceColors.Cyan else Color.Transparent, RoundedCornerShape(12.dp))
                    .clickable { selected = v.id }
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(Modifier.weight(1f)) {
                    Text(v.name, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium)
                    Muted(listOfNotNull(v.gender?.replaceFirstChar { it.uppercase() }, v.accent?.replaceFirstChar { it.uppercase() }, v.age, v.useCase ?: v.description).joinToString(" · "), maxLines = 2)
                }
                v.previewUrl?.let { url ->
                    val playing = player.path == url && (player.playing || player.loading)
                    IconButton(onClick = { app.player.toggle(url) }) { Icon(if (playing) Icons.Filled.Pause else Icons.Filled.PlayArrow, "Play sample") }
                }
            }
        }
        LabeledSlider("Stability", stability, 0f..1f, { "%.2f".format(it) }) { stability = it }
        Muted("Lower = more expressive, higher = steadier. Around 0.5 suits documentary narration.")
        LabeledSlider("Clarity / similarity", similarity, 0f..1f, { "%.2f".format(it) }) { similarity = it }
        LabeledSlider("Speed", speed, 0.7f..1.2f, { "×%.2f".format(it) }) { speed = it }
        val voice = all.firstOrNull { it.id == selected }
        BusyButton("Record with ${voice?.name ?: "ElevenLabs"}", busy, {
            val v = voice ?: return@BusyButton
            app.work.launch("narrate-eleven", "Recording narration", success = "Narration saved to your library", onSuccess = onDone) {
                app.media.narrate("elevenlabs", v.id, v.name, text, stability, similarity, speed) { i, n -> onProgress(i to n) }
            }
        }, enabled = voice != null && text.isNotBlank(), modifier = Modifier.fillMaxWidth())
        if (voice == null) Muted("Choose a voice first.")
    }
}

@Composable
private fun OpenAiVoice(text: String, busy: Boolean, onProgress: (Pair<Int, Int>) -> Unit, onDone: (Long) -> Unit) {
    val app = LocalApp.current
    var voices by remember { mutableStateOf<List<VoiceDto>?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(Unit) { runCatching { app.media.voices("openai").voices }.onSuccess { voices = it }.onFailure { error = it.userMessage } }
    var voice by rememberSaveable { mutableStateOf("fable") }
    var speed by rememberSaveable { mutableFloatStateOf(1f) }
    var instructions by rememberSaveable { mutableStateOf("Calm, engaging documentary narration with clear pacing and a sense of wonder.") }
    SpaceCard {
        Text("OpenAI text-to-speech", style = MaterialTheme.typography.titleSmall)
        Muted("Billed to your OpenAI API account. OpenAI doesn't label its voices male or female, and the British accent comes from an instruction, so make a short test first.")
    }
    error?.let { ErrorNote(it) }
    voices?.let { list ->
        ChoiceChips(list.map { it.id }, voice, { id -> list.first { it.id == id }.name }, { voice = it })
    }
    Field(instructions, { instructions = it }, "Delivery (tone, pace, emotion)", singleLine = false)
    LabeledSlider("Speed", speed, 0.5f..2f, { "×%.2f".format(it) }) { speed = it }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        BusyButton("Short test", busy, {
            val sample = text.trim().ifBlank { "This is Space To Scale TV." }.split(Regex("(?<=[.!?])\\s+")).take(2).joinToString(" ").take(300)
            app.work.launch("narrate-openai-test", "Recording a test", onSuccess = onDone) {
                app.media.narrate("openai", voice, "$voice (test)", sample, speed = speed, instructions = instructions)
            }
        }, style = BtnStyle.TONAL)
        BusyButton("Record narration", busy, {
            app.work.launch("narrate-openai", "Recording narration", success = "Narration saved to your library", onSuccess = onDone) {
                app.media.narrate("openai", voice, voice.replaceFirstChar { it.uppercase() }, text, speed = speed, instructions = instructions) { i, n -> onProgress(i to n) }
            }
        }, enabled = text.isNotBlank())
    }
}

// ---------------------------------------------------------------------------
// Music & sound effects

private val musicIdeas = listOf(
    "Slow cinematic space ambient with deep synth pads and distant strings, awe-inspiring, no drums",
    "Epic orchestral build to a huge reveal, brass and choir, documentary trailer",
    "Mysterious minimal piano over dark drones, curious and slightly eerie",
    "Gentle hopeful electronic underscore for explaining science, soft pulse",
    "Fast energetic synthwave for a YouTube Short about space facts",
)

@Composable
private fun MusicTab(onOpenLibrary: () -> Unit) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val running by app.work.running.collectAsStateWithLifecycle()
    var lastAsset by remember { mutableStateOf<Long?>(null) }

    SectionTitle("Free space ambience")
    SpaceCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Made on your phone", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
            Pill("Free", SpaceColors.Success)
        }
        Muted("Simple synthesised beds for under narration. No account needed, and you own the result. Good for drafts and subtle backgrounds; use real music for finished videos.")
    }
    var preset by rememberSaveable { mutableStateOf(AmbientGenerator.Preset.DEEP_SPACE) }
    var ambSeconds by rememberSaveable { mutableFloatStateOf(90f) }
    ChoiceChips(AmbientGenerator.Preset.entries.toList(), preset, { it.label }, { preset = it })
    Muted(preset.description)
    LabeledSlider("Length", ambSeconds, 10f..600f, { duration(it.toInt()) }) { ambSeconds = (it / 5).toInt() * 5f }
    BusyButton("Create ambience", running.containsKey("ambient"), {
        val p = preset; val secs = ambSeconds.toInt()
        app.work.launch("ambient", "Creating ambience", success = "Ambience saved to your library", onSuccess = { id: Long -> lastAsset = id }) {
            val out = app.media.newFile("ambience", "wav")
            withContext(Dispatchers.Default) { WavIO.write(out, AmbientGenerator.generate(p, secs, seed = (1..9999).random())) }
            app.media.addLocal(out, MediaType.AUDIO, "Ambience — ${p.label}", "On-device generator", "audio/wav")
        }
    })

    SectionTitle("AI music (ElevenLabs)")
    if (!conn.signedIn || !conn.elevenLabsReady) {
        NeedsSetupCard("Needs an ElevenLabs API key", "AI music and sound effects use your ElevenLabs account through your backend. Music generation may need a paid ElevenLabs plan; check your plan's terms for using the music in monetised videos.", "How to set it up", { nav.to(SetupGuideRoute) })
    } else {
        var prompt by rememberSaveable { mutableStateOf("") }
        var seconds by rememberSaveable { mutableFloatStateOf(60f) }
        var instrumental by rememberSaveable { mutableStateOf(true) }
        Field(prompt, { prompt = it }, "Describe the music", singleLine = false, minLines = 2)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            musicIdeas.forEach { idea -> FilterChip(false, { prompt = idea }, { Text(idea.substringBefore(",").take(38)) }) }
        }
        LabeledSlider("Length", seconds, 10f..300f, { duration(it.toInt()) }) { seconds = (it / 5).toInt() * 5f }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Instrumental (no vocals)", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
            Switch(instrumental, { instrumental = it })
        }
        BusyButton("Compose music", running.containsKey("music"), {
            app.work.launch("music", "Composing music (can take a minute)", success = "Music saved to your library", onSuccess = { id: Long -> lastAsset = id }) {
                app.media.music(prompt.trim(), seconds.toInt(), instrumental)
            }
        }, enabled = prompt.isNotBlank(), icon = Icons.Outlined.AutoAwesome)

        SectionTitle("Sound effects (ElevenLabs)")
        var sfx by rememberSaveable { mutableStateOf("") }
        var sfxAuto by rememberSaveable { mutableStateOf(true) }
        var sfxSeconds by rememberSaveable { mutableFloatStateOf(4f) }
        Field(sfx, { sfx = it }, "Describe the sound", placeholder = "e.g. Deep cinematic whoosh as a planet flies past")
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Choose length automatically", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
            Switch(sfxAuto, { sfxAuto = it })
        }
        if (!sfxAuto) LabeledSlider("Length", sfxSeconds, 0.5f..22f, { "%.1f s".format(it) }) { sfxSeconds = it }
        BusyButton("Create sound effect", running.containsKey("sfx"), {
            app.work.launch("sfx", "Creating sound effect", success = "Sound effect saved to your library", onSuccess = { id: Long -> lastAsset = id }) {
                app.media.soundEffect(sfx.trim(), if (sfxAuto) null else sfxSeconds)
            }
        }, enabled = sfx.isNotBlank())
    }
    lastAsset?.let { id ->
        val asset by remember(id) { app.media.observeAsset(id) }.collectAsStateWithLifecycle(null)
        asset?.let { a -> SectionTitle("Just made"); AssetRow(a); BusyButton("Open library", false, onOpenLibrary, style = BtnStyle.TEXT) }
    }
}

// ---------------------------------------------------------------------------
// Images

@Composable
private fun ImagesTab() {
    val app = LocalApp.current
    val nav = LocalNav.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val running by app.work.running.collectAsStateWithLifecycle()
    val settings by app.settings.settings.collectAsStateWithLifecycle(AppSettings())
    var lastAsset by remember { mutableStateOf<Long?>(null) }
    if (!conn.signedIn || !conn.chatGptReady) {
        NeedsSetupCard("Needs an OpenAI API key", "Images are made with OpenAI's image model through your backend. This needs an OpenAI API account with billing; each image is charged to it. A ChatGPT Plus subscription does not cover API use.", "How to set it up", { nav.to(SetupGuideRoute) })
        Muted("Free alternative: the thumbnail editor's space templates are drawn on your phone and need no account.")
        return
    }
    var prompt by rememberSaveable { mutableStateOf("") }
    var size by rememberSaveable { mutableStateOf("1536x1024") }
    var quality by rememberSaveable { mutableStateOf("high") }
    var channelStyle by rememberSaveable { mutableStateOf(true) }
    Field(prompt, { prompt = it }, "Describe the image", singleLine = false, minLines = 3, placeholder = "e.g. Saturn's rings seen edge-on from a moon's surface at dawn")
    Text("Shape", style = MaterialTheme.typography.labelLarge)
    ChoiceChips(listOf("1536x1024", "1024x1024", "1024x1536"), size, { when (it) { "1536x1024" -> "Landscape"; "1024x1536" -> "Portrait (Shorts)"; else -> "Square" } }, { size = it })
    Text("Quality", style = MaterialTheme.typography.labelLarge)
    ChoiceChips(listOf("low", "medium", "high"), quality, { it.replaceFirstChar { c -> c.uppercase() } }, { quality = it })
    Muted("Higher quality costs more per image and takes longer.")
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text("Add the channel's visual style", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
        Switch(channelStyle, { channelStyle = it })
    }
    BusyButton("Generate image", running.containsKey("image"), {
        val full = if (channelStyle) "${prompt.trim()}. Cinematic, photorealistic space documentary style for the YouTube channel ${settings.channelName}: deep blacks, vivid blues, purples and cyans, dramatic lighting, scientifically plausible, no text or watermarks." else prompt.trim()
        app.work.launch("image", "Generating image", success = "Image saved to your library", onSuccess = { id: Long -> lastAsset = id }) { app.media.image(full, size, quality) }
    }, enabled = prompt.isNotBlank(), icon = Icons.Outlined.AutoAwesome, modifier = Modifier.fillMaxWidth())
    lastAsset?.let { id ->
        val asset by remember(id) { app.media.observeAsset(id) }.collectAsStateWithLifecycle(null)
        asset?.let { a ->
            RemoteImage(a.filePath, a.title, Modifier.fillMaxWidth().aspectRatio(if (size == "1024x1536") 2f / 3f else if (size == "1024x1024") 1f else 3f / 2f).clip(RoundedCornerShape(12.dp)))
            AssetRow(a)
        }
    }
}

// ---------------------------------------------------------------------------
// Video

@Composable
private fun VideoTab(onOpenLibrary: () -> Unit) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val context = LocalContext.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val running by app.work.running.collectAsStateWithLifecycle()
    val jobs by remember { app.media.observeJobs() }.collectAsStateWithLifecycle(emptyList())
    SpaceCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("AI video clips (Google Veo)", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
            ServiceStatus("Veo", conn.signedIn && conn.veoReady)
        }
        Muted("Short 4–8 second clips for b-roll, intros and Shorts. Generation usually takes a few minutes and keeps going if you leave this screen. Clips carry Google's invisible SynthID watermark.")
    }
    if (!conn.signedIn || !conn.veoReady) {
        NeedsSetupCard("Needs a Gemini API key with billing", "Veo runs through the Gemini API with a Google Cloud project that has billing turned on. Google charges per second of generated video, so keep clips short while testing.", "How to set it up", { nav.to(SetupGuideRoute) })
    } else {
        var prompt by rememberSaveable { mutableStateOf("") }
        var negative by rememberSaveable { mutableStateOf("text, captions, watermark, low quality") }
        var seconds by rememberSaveable { mutableIntStateOf(8) }
        var aspect by rememberSaveable { mutableStateOf("16:9") }
        var resolution by rememberSaveable { mutableStateOf("720p") }
        Field(prompt, { prompt = it }, "Describe the shot", singleLine = false, minLines = 3,
            placeholder = "e.g. Slow cinematic push-in towards a glowing blue planet with thin rings, stars drifting, soft lens flare")
        Muted("Describe one shot: subject, camera move, lighting and mood. Veo also generates matching sound.")
        Field(negative, { negative = it }, "Avoid")
        Text("Length", style = MaterialTheme.typography.labelLarge)
        ChoiceChips(listOf(4, 6, 8), seconds, { "$it s" }, { seconds = it; if (it != 8 && resolution == "1080p") resolution = "720p" })
        Text("Shape", style = MaterialTheme.typography.labelLarge)
        ChoiceChips(listOf("16:9", "9:16"), aspect, { if (it == "16:9") "Landscape 16:9" else "Vertical 9:16 (Shorts)" }, { aspect = it })
        Text("Resolution", style = MaterialTheme.typography.labelLarge)
        ChoiceChips(listOf("720p", "1080p"), resolution, { it }, { resolution = it; if (it == "1080p") seconds = 8 })
        if (resolution == "1080p") Muted("1080p is only available for 8-second clips.")
        BusyButton("Start video", running.containsKey("video-start"), {
            app.work.launch("video-start", "Starting video", success = "Video started. It will appear below when it's ready.") {
                app.media.startVideo(prompt.trim(), seconds, aspect, resolution, negative)
            }
        }, enabled = prompt.isNotBlank(), icon = Icons.Outlined.Movie, modifier = Modifier.fillMaxWidth())
    }
    if (jobs.isNotEmpty()) {
        SectionTitle("Video jobs", action = {
            BusyButton("Check now", running.containsKey("video-poll"), {
                app.work.launch("video-poll", "Checking videos", onSuccess = { n: Int -> app.work.message(if (n > 0) "$n video${if (n == 1) "" else "s"} ready" else "Still working on it") }) { app.media.pollJobs() }
            }, icon = Icons.Outlined.Refresh, style = BtnStyle.TEXT)
        })
        jobs.forEach { j -> JobCard(j, onOpen = { id ->
            app.work.launch("open-$id", onSuccess = { a: MediaAssetEntity? -> if (a != null) openExternally(context, app.exporter.uriFor(File(a.filePath)), a.mimeType) else app.work.message("That video file is no longer in the library.") }) { app.media.asset(id) }
        }) }
        BusyButton("Open library", false, onOpenLibrary, style = BtnStyle.TEXT)
    }
}

@Composable
private fun JobCard(j: GenerationJobEntity, onOpen: (Long) -> Unit) {
    val app = LocalApp.current
    var confirm by remember { mutableStateOf(false) }
    SpaceCard(padding = 12.dp) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            when (j.status) {
                "succeeded" -> Pill("Ready", SpaceColors.Success)
                "failed" -> Pill("Failed", SpaceColors.Error)
                else -> Row(verticalAlignment = Alignment.CenterVertically) {
                    CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp, color = SpaceColors.Cyan)
                    Spacer(Modifier.width(6.dp)); Pill("Generating", SpaceColors.Cyan)
                }
            }
            Spacer(Modifier.width(8.dp))
            Muted("Started ${relativeTime(j.createdAt)}", Modifier.weight(1f))
            IconButton(onClick = { confirm = true }) { Icon(Icons.Filled.Delete, "Remove", tint = SpaceColors.TextMuted) }
        }
        Text(j.prompt, style = MaterialTheme.typography.bodySmall, maxLines = 3, overflow = TextOverflow.Ellipsis)
        j.error?.let { Muted(it) }
        j.assetId?.let { id -> BusyButton("Play video", false, { onOpen(id) }, icon = Icons.Filled.PlayArrow, style = BtnStyle.TONAL) }
    }
    if (confirm) ConfirmDialog("Remove this job?", if (j.status == "running") "The video keeps generating on Google's side (and is still billed), but this app will stop checking for it." else "Removes it from this list. A finished video stays in your library.", "Remove",
        onConfirm = { app.work.launch("job-del-${j.id}") { app.media.deleteJob(j) } }, onDismiss = { confirm = false })
}

// ---------------------------------------------------------------------------
// Library

@Composable
private fun LibraryTab(assets: List<MediaAssetEntity>) {
    val app = LocalApp.current
    val context = LocalContext.current
    var filter by rememberSaveable { mutableStateOf<MediaType?>(null) }
    val importer = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            val mime = context.contentResolver.getType(uri) ?: ""
            val type = when {
                mime.startsWith("audio/") -> MediaType.AUDIO
                mime.startsWith("image/") -> MediaType.IMAGE
                mime.startsWith("video/") -> MediaType.VIDEO
                else -> null
            }
            if (type == null) app.work.message("Choose an audio, image or video file.")
            else {
                val name = context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c -> if (c.moveToFirst()) c.getString(0) else null } ?: "Imported ${type.label.lowercase()}"
                app.work.launch("import", "Importing", success = "Added to your library") { app.media.import(uri, type, name.substringBeforeLast('.')) }
            }
        }
    }
    Row(verticalAlignment = Alignment.CenterVertically) {
        ChoiceChips(listOf<MediaType?>(null) + MediaType.entries, filter, { it?.label ?: "All" }, { filter = it }, Modifier.weight(1f))
    }
    BusyButton("Import a file", false, { importer.launch(arrayOf("audio/*", "image/*", "video/*")) }, icon = Icons.Outlined.UploadFile, style = BtnStyle.TONAL)
    Muted("Files are kept privately inside the app. Use Save or Share to copy them out to your editing app.")
    val shown = assets.filter { filter == null || it.type == filter }
    if (shown.isEmpty()) EmptyState(Icons.Outlined.Collections, "Nothing here yet", "Narration, music, images and videos you make or import appear here.")
    shown.forEach { AssetRow(it) }
}

@Composable
internal fun AssetRow(a: MediaAssetEntity) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val context = LocalContext.current
    val player by app.player.state.collectAsStateWithLifecycle()
    var menu by remember { mutableStateOf(false) }
    var renaming by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    val file = File(a.filePath)
    val missing = !file.exists()
    val ext = a.filePath.substringAfterLast('.', "bin")
    val saveAs = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument(a.mimeType)) { uri ->
        if (uri != null) app.work.launch("save-${a.id}", success = "Saved") { app.exporter.writeTo(uri, file) }
    }
    SpaceCard(padding = 10.dp) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            when (a.type) {
                MediaType.IMAGE -> RemoteImage(a.filePath, a.title, Modifier.width(72.dp).aspectRatio(16f / 9f).clip(RoundedCornerShape(6.dp)))
                MediaType.AUDIO -> {
                    val playing = player.path == a.filePath && (player.playing || player.loading)
                    IconButton(onClick = { app.player.toggle(a.filePath) }, enabled = !missing) { Icon(if (playing) Icons.Filled.Pause else Icons.Filled.PlayArrow, if (playing) "Pause" else "Play", tint = SpaceColors.Cyan) }
                }
                MediaType.VIDEO -> IconButton(onClick = { openExternally(context, app.exporter.uriFor(file), a.mimeType) }, enabled = !missing) { Icon(Icons.Outlined.Movie, "Play video", tint = SpaceColors.Cyan) }
            }
            Spacer(Modifier.width(8.dp))
            Column(Modifier.weight(1f)) {
                Text(a.title, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Muted(listOfNotNull(a.source, a.durationMs?.let { clock(it.toInt()) }, "%.1f MB".format(Locale.UK, file.length() / 1_048_576.0).takeIf { !missing }, relativeTime(a.createdAt)).joinToString(" · "))
                if (missing) Muted("File missing — it may have been removed.")
            }
            Box {
                IconButton(onClick = { menu = true }) { Icon(Icons.Filled.MoreVert, "More") }
                DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                    if (a.type == MediaType.AUDIO && !missing) DropdownMenuItem(text = { Text("Edit, trim or add music") }, onClick = { menu = false; nav.to(AudioEditRoute(a.id)) })
                    if (a.type == MediaType.IMAGE && !missing) DropdownMenuItem(text = { Text("Use as thumbnail background") }, onClick = {
                        menu = false
                        app.work.launch("thumb-from-img", onSuccess = { id: Long -> nav.to(ThumbnailEditorRoute(id)) }) {
                            val path = withContext(Dispatchers.IO) { app.thumbnails.importFile(file) }
                            app.thumbnails.create(a.title.take(40), ThumbDoc(background = ThumbBackground(kind = BackgroundKind.IMAGE, imagePath = path)), a.projectId)
                        }
                    })
                    if (!missing && app.exporter.canSaveToCollections) DropdownMenuItem(text = { Text("Save to phone") }, onClick = {
                        menu = false
                        app.work.launch("save-${a.id}", onSuccess = { where: String -> app.work.message("Saved to $where") }) {
                            app.exporter.saveToCollection("${a.title.replace(Regex("[^A-Za-z0-9 _-]"), "").trim().ifBlank { "media" }}.$ext", a.mimeType, file = file)
                        }
                    })
                    if (!missing) DropdownMenuItem(text = { Text("Save as…") }, onClick = { menu = false; saveAs.launch("${a.title.replace(Regex("[^A-Za-z0-9 _-]"), "").trim().ifBlank { "media" }}.$ext") })
                    if (!missing) DropdownMenuItem(text = { Text("Share") }, onClick = { menu = false; context.startActivity(app.exporter.shareIntent(file, a.mimeType, a.title)) })
                    DropdownMenuItem(text = { Text("Rename") }, onClick = { menu = false; renaming = true })
                    if (a.prompt.isNotBlank()) DropdownMenuItem(text = { Text("Copy prompt / text") }, onClick = {
                        menu = false; com.spacetoscale.creatorteam.ui.components.copyToClipboard(context, a.prompt); app.work.message("Copied")
                    })
                    DropdownMenuItem(text = { Text("Delete", color = SpaceColors.Error) }, onClick = { menu = false; deleting = true })
                }
            }
        }
    }
    if (renaming) TextInputDialog("Rename", "Title", initial = a.title, onConfirm = { t -> app.work.launch("rename-${a.id}") { app.media.rename(a, t.trim().ifBlank { a.title }) } }, onDismiss = { renaming = false })
    if (deleting) ConfirmDialog("Delete “${a.title}”?", "The file is removed from the app. Copies you saved or shared are not affected.", "Delete", destructive = true, onConfirm = {
        if (player.path == a.filePath) app.player.release()
        app.work.launch("del-${a.id}") { app.media.delete(a) }
    }, onDismiss = { deleting = false })
}

internal fun openExternally(context: android.content.Context, uri: android.net.Uri, mime: String) {
    val intent = Intent(Intent.ACTION_VIEW).setDataAndType(uri, mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    runCatching { context.startActivity(Intent.createChooser(intent, "Open with")) }
}

@Composable
internal fun LabeledSlider(label: String, value: Float, range: ClosedFloatingPointRange<Float>, format: (Float) -> String, onChange: (Float) -> Unit) {
    Column {
        Row {
            Text(label, style = MaterialTheme.typography.labelLarge, color = SpaceColors.TextMuted, modifier = Modifier.weight(1f))
            Text(format(value), style = MaterialTheme.typography.labelLarge)
        }
        Slider(value.coerceIn(range), onChange, valueRange = range, colors = SliderDefaults.colors(thumbColor = SpaceColors.Cyan, activeTrackColor = SpaceColors.Blue))
    }
}
