package com.spacetoscale.creatorteam.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.OpenInNew
import androidx.compose.material.icons.outlined.Backup
import androidx.compose.material.icons.outlined.Cloud
import androidx.compose.material.icons.outlined.DeleteForever
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Key
import androidx.compose.material.icons.outlined.Logout
import androidx.compose.material.icons.outlined.MenuBook
import androidx.compose.material.icons.outlined.Policy
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.RocketLaunch
import androidx.compose.material.icons.outlined.SmartDisplay
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.spacetoscale.creatorteam.BuildConfig
import com.spacetoscale.creatorteam.data.BackupFile
import com.spacetoscale.creatorteam.data.remote.ModelsResponse
import com.spacetoscale.creatorteam.data.remote.SessionDto
import com.spacetoscale.creatorteam.data.remote.UsageResponse
import com.spacetoscale.creatorteam.data.remote.userMessage
import com.spacetoscale.creatorteam.data.settings.AppSettings
import com.spacetoscale.creatorteam.ui.HomeRoute
import com.spacetoscale.creatorteam.ui.LocalApp
import com.spacetoscale.creatorteam.ui.LocalNav
import com.spacetoscale.creatorteam.ui.OnboardingRoute
import com.spacetoscale.creatorteam.ui.PrivacyRoute
import com.spacetoscale.creatorteam.ui.SetupGuideRoute
import com.spacetoscale.creatorteam.ui.components.BtnStyle
import com.spacetoscale.creatorteam.ui.components.BusyButton
import com.spacetoscale.creatorteam.ui.components.ChoiceChips
import com.spacetoscale.creatorteam.ui.components.ConfirmDialog
import com.spacetoscale.creatorteam.ui.components.Dropdown
import com.spacetoscale.creatorteam.ui.components.ErrorNote
import com.spacetoscale.creatorteam.ui.components.Field
import com.spacetoscale.creatorteam.ui.components.InfoNote
import com.spacetoscale.creatorteam.ui.components.LabelValue
import com.spacetoscale.creatorteam.ui.components.MarkdownText
import com.spacetoscale.creatorteam.ui.components.Muted
import com.spacetoscale.creatorteam.ui.components.Pill
import com.spacetoscale.creatorteam.ui.components.ScreenScaffold
import com.spacetoscale.creatorteam.ui.components.SectionTitle
import com.spacetoscale.creatorteam.ui.components.ServiceStatus
import com.spacetoscale.creatorteam.ui.components.SpaceCard
import com.spacetoscale.creatorteam.ui.components.formatDate
import com.spacetoscale.creatorteam.ui.components.formatDateTime
import com.spacetoscale.creatorteam.ui.components.contentWidth
import com.spacetoscale.creatorteam.ui.components.openUrl
import com.spacetoscale.creatorteam.ui.components.relativeTime
import com.spacetoscale.creatorteam.ui.connectYouTube
import com.spacetoscale.creatorteam.ui.theme.SpaceColors
import com.spacetoscale.creatorteam.ui.theme.SpaceBackground
import kotlinx.coroutines.launch
import java.time.LocalDate

// ---------------------------------------------------------------------------
// Settings

@Composable
fun SettingsScreen() {
    val nav = LocalNav.current
    ScreenScaffold(title = "Settings", onBack = { nav.back() }) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                BackendSection()
                ServicesSection()
                YouTubeSection()
                ModelsSection()
                ChannelProfileSection()
                UsageSection()
                BackupSection()
                AboutSection()
            }
        }
    }
}

@Composable
private fun Section(title: String, icon: ImageVector, content: @Composable ColumnScope.() -> Unit) {
    SpaceCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(icon, null, tint = SpaceColors.Cyan, modifier = Modifier.size(22.dp))
            Spacer(Modifier.width(10.dp))
            Text(title, style = MaterialTheme.typography.titleMedium)
        }
        Spacer(Modifier.height(10.dp))
        Column(verticalArrangement = Arrangement.spacedBy(10.dp), content = content)
    }
}

@Composable
internal fun BackendSignIn(onSignedIn: () -> Unit = {}) {
    val app = LocalApp.current
    val settings by app.settings.settings.collectAsStateWithLifecycle(AppSettings())
    val running by app.work.running.collectAsStateWithLifecycle()
    var url by rememberSaveable(settings.backendUrl) { mutableStateOf(settings.backendUrl) }
    var code by rememberSaveable { mutableStateOf("") }
    var tested by remember { mutableStateOf<String?>(null) }
    Field(url, { url = it.trim(); tested = null }, "Backend address", placeholder = "https://your-backend.onrender.com", url = true,
        supporting = "For example https://creatorteam-ai-backend.onrender.com. Plain http:// only works for a computer on your home Wi-Fi, such as http://192.168.1.20:8787.")
    tested?.let { Pill("Found: $it", SpaceColors.Success) }
    Field(code, { code = it }, "Access code", secret = true, supporting = "The APP_ACCESS_CODE you set on your backend (or the one printed in its log the first time it started).")
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        BusyButton("Test address", running.containsKey("backend-test"), {
            app.work.launch("backend-test", "Checking address", onSuccess = { v: String -> tested = v }) { app.connection.testUrl(url) }
        }, enabled = url.isNotBlank(), style = BtnStyle.TONAL)
        BusyButton("Sign in", running.containsKey("backend-signin"), {
            app.work.launch("backend-signin", "Signing in", success = "Signed in to your backend", onSuccess = { _: Unit ->
                onSignedIn()
                app.work.launch("refresh-after-signin") { runCatching { app.channel.refreshChannel() } }
            }) { app.connection.signIn(url, code.trim()) }
        }, enabled = url.isNotBlank() && code.isNotBlank(), icon = Icons.Outlined.Key)
    }
}

@Composable
private fun BackendSection() {
    val app = LocalApp.current
    val nav = LocalNav.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val settings by app.settings.settings.collectAsStateWithLifecycle(AppSettings())
    val running by app.work.running.collectAsStateWithLifecycle()
    var sessions by remember { mutableStateOf<List<SessionDto>?>(null) }
    var confirmSignOut by remember { mutableStateOf(false) }
    Section("Your backend", Icons.Outlined.Cloud) {
        Muted("Your API keys live only on your backend server. The app signs in with an access code and never stores provider keys on this phone.")
        if (!conn.signedIn) {
            conn.error?.let { ErrorNote(it) }
            BackendSignIn()
            TextButton(onClick = { nav.to(SetupGuideRoute) }) { Text("I don't have a backend yet — show me how") }
        } else {
            LabelValue("Address", conn.backendUrl)
            LabelValue("This phone", settings.signedInDevice.ifBlank { "Signed in" })
            conn.status?.let { LabelValue("Backend version", it.version) }
            if (conn.checking) Muted("Checking connection…")
            conn.error?.let { ErrorNote(it) }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                BusyButton("Refresh", running.containsKey("conn-refresh"), { app.work.launch("conn-refresh") { app.connection.refresh() } }, icon = Icons.Outlined.Refresh, style = BtnStyle.TONAL)
                BusyButton("Signed-in devices", running.containsKey("sessions"), {
                    app.work.launch("sessions", onSuccess = { s: List<SessionDto> -> sessions = s }) { app.connection.sessions().sessions }
                }, style = BtnStyle.TONAL)
                BusyButton("Sign out", false, { confirmSignOut = true }, icon = Icons.Outlined.Logout, style = BtnStyle.TEXT, color = SpaceColors.Error)
            }
            sessions?.let { list ->
                list.forEach { s ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(s.deviceName + if (s.current) " (this phone)" else "", style = MaterialTheme.typography.bodyMedium)
                            Muted("Signed in ${formatDate(s.createdAt)} · last used ${relativeTime(s.lastUsedAt)}")
                        }
                        if (!s.current) TextButton(onClick = {
                            app.work.launch("revoke-${s.id}", success = "Signed out ${s.deviceName}", onSuccess = { _: Any -> sessions = list - s }) { app.connection.revoke(s.id) }
                        }) { Text("Sign out", color = SpaceColors.Error) }
                    }
                }
            }
        }
    }
    if (confirmSignOut) ConfirmDialog("Sign out of the backend?", "Your projects stay on this phone. AI, YouTube and media services stop working until you sign in again.", "Sign out",
        onConfirm = { app.work.launch("signout", success = "Signed out") { app.connection.signOut() } }, onDismiss = { confirmSignOut = false })
}

private data class ServiceInfo(val name: String, val ready: Boolean, val powers: String, val account: String, val url: String)

@Composable
private fun ServicesSection() {
    val app = LocalApp.current
    val context = LocalContext.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val signed = conn.signedIn && conn.reachable
    val services = listOf(
        ServiceInfo("ChatGPT (OpenAI API)", signed && conn.chatGptReady, "Team chat, scripts, ideas, image generation, OpenAI voices",
            "Needs an OpenAI API key with pay-as-you-go billing. Separate from ChatGPT Plus.", "https://platform.openai.com/api-keys"),
        ServiceInfo("Claude (Anthropic API)", signed && conn.claudeReady, "Team chat, reviews, scripts, analysis",
            "Needs an Anthropic API key with billing. Separate from a Claude.ai subscription.", "https://console.anthropic.com/"),
        ServiceInfo("ElevenLabs", signed && conn.elevenLabsReady, "Natural British voices, AI music, sound effects",
            "Optional. Needs an ElevenLabs account and API key; usage counts against your plan.", "https://elevenlabs.io/app/settings/api-keys"),
        ServiceInfo("Google Veo (Gemini API)", signed && conn.veoReady, "AI video clips",
            "Optional. Needs a Gemini API key from a Google Cloud project with billing turned on. Charged per second of video.", "https://aistudio.google.com/apikey"),
        ServiceInfo("YouTube sign-in (Google OAuth)", signed && conn.youtubeOauthReady, "Channel stats, analytics, editing titles, descriptions, tags and thumbnails",
            "Free. Needs a Google Cloud OAuth client set on your backend.", "https://console.cloud.google.com/apis/credentials"),
    )
    Section("Services", Icons.Outlined.Tune) {
        if (!signed) Muted("Sign in to your backend to see which services are ready.")
        services.forEachIndexed { i, s ->
            if (i > 0) HorizontalDivider(color = SpaceColors.Outline.copy(alpha = 0.5f))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(s.name, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium, modifier = Modifier.weight(1f))
                ServiceStatus("", s.ready, readyText = "Ready", missingText = "Awaiting setup")
            }
            Muted("For: ${s.powers}")
            Muted(s.account)
            TextButton(onClick = { openUrl(context, s.url) }) {
                Text("Open provider site"); Spacer(Modifier.width(4.dp)); Icon(Icons.AutoMirrored.Outlined.OpenInNew, null, Modifier.size(16.dp))
            }
        }
        InfoNote("Free without any account: projects, tasks, notes, the performance analyser, CSV import, upload checklists, the thumbnail editor with space templates, phone voices, on-device ambience and the audio editor.")
    }
}

@Composable
private fun YouTubeSection() {
    val app = LocalApp.current
    val nav = LocalNav.current
    val context = LocalContext.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val yt = conn.status?.services?.youtube
    var confirm by remember { mutableStateOf(false) }
    Section("YouTube channel", Icons.Outlined.SmartDisplay) {
        when {
            !conn.signedIn || !conn.reachable -> Muted("Sign in to your backend first.")
            !conn.youtubeOauthReady -> {
                Muted("YouTube sign-in isn't set up on your backend yet. You need a Google Cloud OAuth client (free); the setup guide walks through it.")
                BusyButton("Open the setup guide", false, { nav.to(SetupGuideRoute) }, style = BtnStyle.TONAL)
            }
            !conn.youtubeConnected -> {
                Muted("Connect read-only access to see your stats and analytics. Nothing on your channel can be changed with read-only access.")
                BusyButton("Connect YouTube (read-only)", false, { connectYouTube(app, context, write = false) })
            }
            else -> {
                LabelValue("Channel", yt?.channelTitle ?: "Connected")
                yt?.connectedAt?.let { LabelValue("Connected", formatDateTime(it)) }
                LabelValue("Access", if (conn.youtubeWrite) "View analytics and edit videos" else "View only")
                if (!conn.youtubeWrite) {
                    Muted("Allow editing to apply AI titles, descriptions, tags and thumbnails straight to your videos. You'll confirm on Google's page, and the app always asks before changing a video.")
                    BusyButton("Allow editing", false, { connectYouTube(app, context, write = true) }, style = BtnStyle.TONAL)
                }
                BusyButton("Disconnect YouTube", false, { confirm = true }, style = BtnStyle.TEXT, color = SpaceColors.Error)
            }
        }
    }
    if (confirm) ConfirmDialog("Disconnect YouTube?", "Your backend revokes its access and forgets the token. Cached stats on this phone are cleared. You can reconnect at any time.", "Disconnect", destructive = true,
        onConfirm = { app.work.launch("yt-disconnect", success = "YouTube disconnected") { app.channel.disconnect(); app.connection.refresh() } }, onDismiss = { confirm = false })
}

@Composable
private fun ModelsSection() {
    val app = LocalApp.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val settings by app.settings.settings.collectAsStateWithLifecycle(AppSettings())
    val running by app.work.running.collectAsStateWithLifecycle()
    var models by remember { mutableStateOf<ModelsResponse?>(null) }
    var openAi by rememberSaveable(settings.openAiModel) { mutableStateOf(settings.openAiModel) }
    var claude by rememberSaveable(settings.claudeModel) { mutableStateOf(settings.claudeModel) }
    var effort by rememberSaveable(settings.claudeEffort) { mutableStateOf(settings.claudeEffort) }
    var length by rememberSaveable(settings.replyLength) { mutableStateOf(settings.replyLength) }
    Section("AI models", Icons.Outlined.RocketLaunch) {
        if (conn.signedIn && conn.reachable) {
            BusyButton(if (models == null) "Load available models" else "Refresh list", running.containsKey("models"), {
                app.work.launch("models", "Loading models", onSuccess = { m: ModelsResponse -> models = m }) { app.connection.models(models != null) }
            }, icon = Icons.Outlined.Refresh, style = BtnStyle.TONAL)
            models?.let { m ->
                m.errors.forEach { (k, v) -> ErrorNote("$k: $v") }
                if (m.openai.isNotEmpty()) Dropdown("ChatGPT model", listOf("") + m.openai.map { it.id }, openAi, { if (it.isBlank()) "Backend default (${m.defaults.openai})" else m.openai.firstOrNull { o -> o.id == it }?.name ?: it }, { openAi = it })
                if (m.anthropic.isNotEmpty()) Dropdown("Claude model", listOf("") + m.anthropic.map { it.id }, claude, { if (it.isBlank()) "Backend default (${m.defaults.anthropic})" else m.anthropic.firstOrNull { o -> o.id == it }?.name ?: it }, { claude = it })
            }
            if (models == null) {
                LabelValue("ChatGPT model", openAi.ifBlank { "Backend default" })
                LabelValue("Claude model", claude.ifBlank { "Backend default" })
            }
        } else Muted("Sign in to your backend to choose models.")
        Text("Claude effort", style = MaterialTheme.typography.labelLarge)
        ChoiceChips(listOf("low", "medium", "high", "xhigh", "max"), effort, { it.replaceFirstChar { c -> c.uppercase() } }, { effort = it })
        Muted("Higher effort thinks longer: better reviews and scripts, slower and more tokens. High suits most work.")
        Text("Reply length", style = MaterialTheme.typography.labelLarge)
        ChoiceChips(listOf("short", "standard", "long"), length, { it.replaceFirstChar { c -> c.uppercase() } }, { length = it })
        Muted("Full scripts always allow long replies.")
        InfoNote("If Claude declines a request on safety grounds, your backend automatically retries it on a fallback Claude model (Anthropic's server-side fallback), so you still get an answer. The reply says which model wrote it.")
        BusyButton("Save model settings", false, {
            app.work.launch("models-save", success = "Saved") { app.settings.setModels(openAi, claude, effort, length) }
        }, enabled = openAi != settings.openAiModel || claude != settings.claudeModel || effort != settings.claudeEffort || length != settings.replyLength)
    }
}

@Composable
private fun ChannelProfileSection() {
    val app = LocalApp.current
    val settings by app.settings.settings.collectAsStateWithLifecycle(AppSettings())
    var name by rememberSaveable(settings.channelName) { mutableStateOf(settings.channelName) }
    var niche by rememberSaveable(settings.niche) { mutableStateOf(settings.niche) }
    var audience by rememberSaveable(settings.audience) { mutableStateOf(settings.audience) }
    var tone by rememberSaveable(settings.tone) { mutableStateOf(settings.tone) }
    var schedule by rememberSaveable(settings.uploadSchedule) { mutableStateOf(settings.uploadSchedule) }
    var goal by rememberSaveable(settings.subscriberGoal) { mutableStateOf(if (settings.subscriberGoal > 0) settings.subscriberGoal.toString() else "") }
    Section("Channel profile", Icons.Outlined.Info) {
        Muted("ChatGPT and Claude read this with every request, so their ideas and scripts fit your channel.")
        Field(name, { name = it }, "Channel name")
        Field(niche, { niche = it }, "What the channel is about", singleLine = false)
        Field(audience, { audience = it }, "Audience", singleLine = false)
        Field(tone, { tone = it }, "Tone and style", singleLine = false)
        Field(schedule, { schedule = it }, "Upload schedule")
        Field(goal, { goal = it.filter(Char::isDigit) }, "Subscriber goal", number = true, supporting = "Shown as a progress bar on the dashboard. Leave empty for none.")
        BusyButton("Save profile", false, {
            app.work.launch("profile-save", success = "Profile saved") {
                app.settings.setChannelProfile(name.trim().ifBlank { "Space To Scale TV" }, niche.trim(), audience.trim(), tone.trim(), schedule.trim(), goal.toLongOrNull() ?: 0)
            }
        })
    }
}

@Composable
private fun UsageSection() {
    val app = LocalApp.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val running by app.work.running.collectAsStateWithLifecycle()
    var usage by remember { mutableStateOf<UsageResponse?>(null) }
    var days by rememberSaveable { mutableIntStateOf(30) }
    if (!conn.signedIn || !conn.reachable) return
    Section("Usage", Icons.Outlined.Tune) {
        ChoiceChips(listOf(7, 30, 90), days, { "$it days" }, { days = it; usage = null })
        BusyButton(if (usage == null) "Show usage" else "Refresh", running.containsKey("usage"), {
            app.work.launch("usage", onSuccess = { u: UsageResponse -> usage = u }) { app.connection.usage(days) }
        }, style = BtnStyle.TONAL)
        usage?.let { u ->
            if (u.items.isEmpty()) Muted("No requests in the last ${u.days} days.")
            u.items.forEach { i ->
                val detail = buildList {
                    add("${i.requests} request${if (i.requests == 1) "" else "s"}")
                    if (i.requests != i.succeeded) add("${i.requests - i.succeeded} failed")
                    if (i.inputTokens + i.outputTokens > 0) add("%,d tokens in · %,d out".format(i.inputTokens, i.outputTokens))
                    if (i.units > 0) add(when (i.kind) { "tts" -> "%,d characters"; "video" -> "%,d seconds"; "music" -> "%,d seconds"; else -> "%,d units" }.format(i.units))
                }.joinToString(" · ")
                LabelValue("${providerName(i.provider)} · ${i.kind}", detail)
            }
            Muted("Counted by your backend. For exact charges, check each provider's billing page.")
        }
    }
}

private fun providerName(p: String) = when (p) { "openai" -> "OpenAI"; "anthropic" -> "Anthropic"; "elevenlabs" -> "ElevenLabs"; "gemini" -> "Google"; else -> p }

@Composable
private fun BackupSection() {
    val app = LocalApp.current
    val nav = LocalNav.current
    val scope = rememberCoroutineScope()
    var pending by remember { mutableStateOf<BackupFile?>(null) }
    var confirmErase by remember { mutableStateOf(false) }
    val exporter = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        if (uri != null) app.work.launch("backup-export", "Exporting backup", success = "Backup saved") { app.exporter.writeTo(uri, app.backup.export().encodeToByteArray()) }
    }
    val importer = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) app.work.launch("backup-read", "Reading backup", onSuccess = { b: BackupFile -> pending = b }) { app.backup.parse(app.exporter.readText(uri)) }
    }
    Section("Backup and data", Icons.Outlined.Backup) {
        Muted("Everything you write is stored on this phone. Export a backup to keep a copy or move to a new phone. Backups include projects, tasks, notes, documents, productions, conversations, ideas, thumbnail designs and analyser data. Audio, image and video files aren't included; save those from the media library.")
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            BusyButton("Export backup", false, { exporter.launch("creatorteam-backup-${LocalDate.now()}.json") }, style = BtnStyle.TONAL)
            BusyButton("Restore backup", false, { importer.launch(arrayOf("application/json", "text/plain", "*/*")) }, style = BtnStyle.TONAL)
            BusyButton("Erase all data", false, { confirmErase = true }, icon = Icons.Outlined.DeleteForever, style = BtnStyle.TEXT, color = SpaceColors.Error)
        }
    }
    pending?.let { b ->
        ConfirmDialog("Restore this backup?", "Made ${formatDateTime(b.createdAt)} with ${b.itemCount} items. It replaces everything currently in the app on this phone.", "Restore", destructive = true,
            onConfirm = { app.work.launch("backup-restore", "Restoring", success = "Backup restored") { app.backup.restore(b) } }, onDismiss = { pending = null })
    }
    if (confirmErase) ConfirmDialog("Erase all data on this phone?", "Deletes every project, conversation, document, thumbnail and media file in the app. Your backend, API keys and YouTube channel are not affected. This can't be undone, so export a backup first if you might need it.", "Erase everything", destructive = true,
        onConfirm = {
            app.work.launch("erase", "Erasing", success = "All app data erased") { app.player.release(); app.backup.eraseAll() }
            scope.launch { nav.replace(HomeRoute) }
        }, onDismiss = { confirmErase = false })
}

@Composable
private fun AboutSection() {
    val app = LocalApp.current
    val nav = LocalNav.current
    Section("Help, privacy and about", Icons.Outlined.Policy) {
        TextButton(onClick = { nav.to(SetupGuideRoute) }) { Icon(Icons.Outlined.MenuBook, null); Spacer(Modifier.width(8.dp)); Text("Setup guide: backend, API keys and YouTube") }
        TextButton(onClick = { nav.to(PrivacyRoute) }) { Icon(Icons.Outlined.Policy, null); Spacer(Modifier.width(8.dp)); Text("Privacy and permissions") }
        TextButton(onClick = { app.work.launch("onboard-again") { app.settings.setOnboardingDone(false) }; nav.to(OnboardingRoute) }) { Text("Show the welcome tour again") }
        LabelValue("App version", BuildConfig.VERSION_NAME)
        Muted("CreatorTeam AI for Space To Scale TV. Not affiliated with OpenAI, Anthropic, Google, YouTube or ElevenLabs.")
    }
}

// ---------------------------------------------------------------------------
// Setup guide

private val setupGuide = """
## How the pieces fit
The app on your phone talks only to **your own backend** (a small server you run). The backend holds your API keys and talks to OpenAI, Anthropic, ElevenLabs, Google and YouTube. Keys never touch the phone, so a lost phone can't leak them: just sign it out from Settings → Signed-in devices on another device, or change the access code.

## 1. Run the backend
Pick one:

- **Render (easiest, online):** create an account at render.com (sign up with GitHub) → New → Blueprint → connect the GitHub repository that contains `creatorteam-ai/backend`. Set the Blueprint path to `creatorteam-ai/backend/render-free.yaml` for the **free** plan, or `creatorteam-ai/backend/render.yaml` for the **Starter** plan (roughly $7 a month, needs a card). Render builds it and gives you an address like `https://creatorteam-ai-backend.onrender.com`. The free plan sleeps after 15 minutes without use, so the first request after that takes about a minute, and it forgets the YouTube connection when it restarts. The AI features work fine on it.
- **Any Docker host:** `docker build -t creatorteam creatorteam-ai/backend` then run it with a volume on `/data` and the environment variables below.
- **Your own computer on home Wi-Fi (free, for testing):** install Node.js 22 or newer, then in `creatorteam-ai/backend` run `npm install` and `npm start`. Use your computer's local address in the app, e.g. `http://192.168.1.20:8787`. YouTube sign-in needs an https address, so use an online host for that.

**Access code:** this is the password the app signs in with. On Render, type your own (at least 12 characters) when the Blueprint asks for **APP_ACCESS_CODE**; Render makes the **TOKEN_ENCRYPTION_KEY** for you. On other hosts, `npm run access-code` prints both for you to put into the host's environment settings. If you skip it, the backend makes them on first start and prints the access code in its log.

## 2. Add the AI keys you want
Set these as environment variables on the backend, then restart it. Each is optional; the app labels anything that's missing as *Awaiting setup*.

- **ChatGPT:** `OPENAI_API_KEY` from platform.openai.com → API keys. Add a payment method under Billing. *A ChatGPT Plus or Pro subscription does not include API access; API use is billed separately per request.* Also powers image generation and OpenAI voices.
- **Claude:** `ANTHROPIC_API_KEY` from console.anthropic.com → API keys, with credit added under Billing. *A Claude.ai Pro or Max subscription does not include API access.*
- **ElevenLabs (optional):** `ELEVENLABS_API_KEY` from elevenlabs.io → Settings → API keys. Voices use your plan's character quota; music may need a paid plan.
- **Google Veo video (optional):** `GEMINI_API_KEY` from aistudio.google.com/apikey. Video generation needs billing enabled on the Google Cloud project behind the key and is charged per second of video.

## 3. Connect YouTube (free)
1. Go to console.cloud.google.com and create a project (e.g. "CreatorTeam AI").
2. APIs & Services → Library: enable **YouTube Data API v3** and **YouTube Analytics API**.
3. OAuth consent screen (Google Auth Platform): choose **External**, fill in the app name and your email, and add your own Google account as a **test user**.
4. Credentials → Create credentials → **OAuth client ID** → type **Web application**. Under *Authorised redirect URIs* add `https://YOUR-BACKEND/oauth/google/callback` (your backend's address followed by `/oauth/google/callback`).
5. Copy the client ID and secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the backend and restart it.
6. In the app: Channel → Connect YouTube. Google shows a consent page; because the app is yours and unverified, click *Advanced → Go to CreatorTeam AI*.

**Important:** while the consent screen is in *Testing*, Google expires the sign-in after **7 days** and you'd have to reconnect weekly. To avoid that, go to the OAuth consent screen and click **Publish app** (moving it to *In production*). For your own use you don't need Google's verification; you'll just keep seeing the "unverified app" warning when you connect.

Read-only access shows stats and analytics. **Allow editing** (asked separately) lets the app update titles, descriptions, tags and thumbnails, and only when you press Apply and confirm. Custom thumbnails also need a verified YouTube channel (youtube.com/verify).

## 4. Sign in from the app
Settings → Your backend: enter the address and access code, tap **Test address**, then **Sign in**. The Services card then shows what's ready.

## Costs at a glance
- **Free:** the app itself, the backend software, YouTube Data and Analytics APIs (within Google's daily quota), phone voices, on-device ambience, thumbnail templates, the analyser.
- **Pay per use:** OpenAI API, Anthropic API, Google Veo.
- **Subscription plans:** ElevenLabs.
- **Hosting:** Render or another host, unless you run the backend on your own computer.
""".trimIndent()

@Composable
fun SetupGuideScreen() {
    val app = LocalApp.current
    val nav = LocalNav.current
    val context = LocalContext.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    ScreenScaffold(title = "Setup guide", onBack = { nav.back() }) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                SpaceCard {
                    Text("Where you are now", style = MaterialTheme.typography.titleSmall)
                    Spacer(Modifier.height(6.dp))
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        ServiceStatus("Backend", conn.signedIn && conn.reachable, readyText = "Signed in", missingText = "Not connected")
                        ServiceStatus("ChatGPT", conn.chatGptReady)
                        ServiceStatus("Claude", conn.claudeReady)
                        ServiceStatus("ElevenLabs", conn.elevenLabsReady)
                        ServiceStatus("Veo", conn.veoReady)
                        ServiceStatus("YouTube", conn.youtubeConnected, readyText = "Connected", missingText = if (conn.youtubeOauthReady) "Not connected" else "Needs setup")
                    }
                }
                MarkdownText(setupGuide)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    BusyButton("OpenAI keys", false, { openUrl(context, "https://platform.openai.com/api-keys") }, style = BtnStyle.TONAL)
                    BusyButton("Anthropic console", false, { openUrl(context, "https://console.anthropic.com/") }, style = BtnStyle.TONAL)
                    BusyButton("ElevenLabs", false, { openUrl(context, "https://elevenlabs.io/app/settings/api-keys") }, style = BtnStyle.TONAL)
                    BusyButton("Gemini keys", false, { openUrl(context, "https://aistudio.google.com/apikey") }, style = BtnStyle.TONAL)
                    BusyButton("Google Cloud", false, { openUrl(context, "https://console.cloud.google.com/apis/credentials") }, style = BtnStyle.TONAL)
                    BusyButton("Render", false, { openUrl(context, "https://render.com/") }, style = BtnStyle.TONAL)
                }
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Privacy

private val privacyText = """
## Summary
CreatorTeam AI has no company server, no analytics and no ads. Your work stays on your phone and on the backend **you** run. Nothing is sold or shared.

## What's stored on this phone
Projects, tasks, notes, documents, studio productions, team conversations, ideas, thumbnail designs, analyser data, cached YouTube statistics and media files you create or import. They're kept in the app's private storage, which other apps can't read. If Android backup is turned on for your phone, Android may include the app's database and settings in your Google account backup, as it does for other apps. Media files and the backend sign-in token are always excluded, and the token is encrypted with a key held in the phone's secure hardware (Android Keystore).

## What's sent, and where
- **To your backend:** whatever you ask the team to work on (prompts, scripts, notes you attach), text for narration, image, music and video prompts, and the thumbnails you choose to upload to YouTube.
- **From your backend to the AI providers:** the same request content, sent to OpenAI, Anthropic, ElevenLabs or Google only when you use that feature. Each provider's own privacy policy and data-retention rules apply.
- **YouTube:** your backend reads your channel and analytics with the access you grant, and changes a video only after you press Apply and confirm.

The backend records each request's type, model, token counts and success (not its content) so it can show usage. YouTube access tokens are stored encrypted on the backend.

## Permissions
- **Internet and network state:** to reach your backend and know when you're offline.
- **Notifications:** not used.
- **Storage and photos:** no broad storage permission. When you add a photo, Android's photo picker gives the app only the picture you choose. Saving uses Android's "Save as" dialog or adds files to Pictures, Music or Movies (Android 10+) without extra permission.
- **Microphone, camera, location, contacts:** not used.

## Your controls
- Sign a device out, or every device, from Settings → Your backend.
- Disconnect YouTube from Settings; this revokes the backend's Google access.
- Export a backup, or erase all app data on this phone, from Settings → Backup and data.
- Delete the backend's data by deleting its data folder or disk.

## Children
The app isn't designed for children and doesn't knowingly collect children's data.
""".trimIndent()

@Composable
fun PrivacyScreen() {
    val nav = LocalNav.current
    ScreenScaffold(title = "Privacy and permissions", onBack = { nav.back() }) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Column(Modifier.contentWidth()) { MarkdownText(privacyText) }
        }
    }
}

// ---------------------------------------------------------------------------
// Onboarding

private data class Slide(val title: String, val body: String)

private val slides = listOf(
    Slide("Welcome to CreatorTeam AI", "Your workspace for growing Space To Scale TV. You direct; ChatGPT researches, plans and drafts; Claude reviews, improves and checks. Every suggestion waits for your approval."),
    Slide("What works straight away", "Projects and tasks, notes, the performance analyser with CSV import, upload checklists, the thumbnail editor with space templates, phone voices, ambient music and the audio editor all work without any account."),
    Slide("What needs connecting", "ChatGPT and Claude need API keys (separate from ChatGPT Plus or Claude.ai subscriptions). ElevenLabs voices and Google Veo video are optional paid services. YouTube needs a free Google sign-in setup. All keys live on your own backend, never on this phone."),
)

@Composable
fun OnboardingScreen() {
    val app = LocalApp.current
    val nav = LocalNav.current
    var page by rememberSaveable { mutableIntStateOf(0) }
    fun finish() {
        app.work.launch("onboard-done") { app.settings.setOnboardingDone(true) }
        nav.replace(HomeRoute)
    }
    SpaceBackground(Modifier.fillMaxSize(), animate = true) {
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
            Column(Modifier.contentWidth().padding(top = 48.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                Text("SPACE TO SCALE TV", style = MaterialTheme.typography.labelLarge, color = SpaceColors.Cyan)
                if (page < slides.size) {
                    val s = slides[page]
                    Text(s.title, style = MaterialTheme.typography.headlineMedium)
                    Text(s.body, style = MaterialTheme.typography.bodyLarge, color = SpaceColors.TextMuted)
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        (0..slides.size).forEach { i -> Pill(" ", if (i == page) SpaceColors.Cyan else SpaceColors.Outline) }
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        TextButton(onClick = { finish() }) { Text("Skip", color = SpaceColors.TextMuted) }
                        Spacer(Modifier.weight(1f))
                        BusyButton("Next", false, { page++ })
                    }
                } else {
                    Text("Connect your backend", style = MaterialTheme.typography.headlineMedium)
                    Text("Already running the backend? Sign in now. Otherwise skip this. The app works offline, and you can connect any time from Settings.", style = MaterialTheme.typography.bodyLarge, color = SpaceColors.TextMuted)
                    SpaceCard { Column(verticalArrangement = Arrangement.spacedBy(10.dp)) { BackendSignIn(onSignedIn = { finish() }) } }
                    TextButton(onClick = { nav.to(SetupGuideRoute) }) { Text("How do I set it up?") }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        TextButton(onClick = { page-- }) { Text("Back") }
                        Spacer(Modifier.weight(1f))
                        BusyButton("Skip for now", false, { finish() }, style = BtnStyle.TONAL)
                    }
                }
            }
        }
    }
}
