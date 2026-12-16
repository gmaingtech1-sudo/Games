package com.spacetoscale.creatorteam.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.outlined.Lightbulb
import androidx.compose.material.icons.outlined.TaskAlt
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.spacetoscale.creatorteam.data.db.TaskEntity
import com.spacetoscale.creatorteam.data.settings.AppSettings
import com.spacetoscale.creatorteam.domain.Agent
import com.spacetoscale.creatorteam.domain.compact
import com.spacetoscale.creatorteam.domain.grouped
import com.spacetoscale.creatorteam.ui.ChannelRoute
import com.spacetoscale.creatorteam.ui.IdeasRoute
import com.spacetoscale.creatorteam.ui.LocalApp
import com.spacetoscale.creatorteam.ui.LocalNav
import com.spacetoscale.creatorteam.ui.ProjectRoute
import com.spacetoscale.creatorteam.ui.ProjectsRoute
import com.spacetoscale.creatorteam.ui.SettingsRoute
import com.spacetoscale.creatorteam.ui.SetupGuideRoute
import com.spacetoscale.creatorteam.ui.TeamRoute
import com.spacetoscale.creatorteam.ui.ThreadRoute
import com.spacetoscale.creatorteam.ui.VideoRoute
import com.spacetoscale.creatorteam.ui.components.AgentAvatar
import com.spacetoscale.creatorteam.ui.components.AgentButtons
import com.spacetoscale.creatorteam.ui.components.BtnStyle
import com.spacetoscale.creatorteam.ui.components.BusyButton
import com.spacetoscale.creatorteam.ui.components.ChoiceChips
import com.spacetoscale.creatorteam.ui.components.Field
import com.spacetoscale.creatorteam.ui.components.Meter
import com.spacetoscale.creatorteam.ui.components.Muted
import com.spacetoscale.creatorteam.ui.components.NeedsSetupCard
import com.spacetoscale.creatorteam.ui.components.Pill
import com.spacetoscale.creatorteam.ui.components.RemoteImage
import com.spacetoscale.creatorteam.ui.components.ScreenScaffold
import com.spacetoscale.creatorteam.ui.components.SectionTitle
import com.spacetoscale.creatorteam.ui.components.ServiceStatus
import com.spacetoscale.creatorteam.ui.components.SpaceCard
import com.spacetoscale.creatorteam.ui.components.StatTile
import com.spacetoscale.creatorteam.ui.components.contentWidth
import com.spacetoscale.creatorteam.ui.components.formatDate
import com.spacetoscale.creatorteam.ui.components.isBusy
import com.spacetoscale.creatorteam.ui.components.clickableNoRipple
import com.spacetoscale.creatorteam.ui.components.relativeTime
import com.spacetoscale.creatorteam.ui.connectYouTube
import com.spacetoscale.creatorteam.ui.theme.SpaceColors
import java.time.LocalTime

@Composable
fun HomeScreen() {
    val app = LocalApp.current
    val nav = LocalNav.current
    val context = LocalContext.current
    val settings by app.settings.settings.collectAsStateWithLifecycle(AppSettings())
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val channel by remember { app.channel.observeChannel() }.collectAsStateWithLifecycle(null)
    val daily by remember(28) { app.channel.observeDaily(28) }.collectAsStateWithLifecycle(null)
    val videos by remember { app.channel.observeVideos() }.collectAsStateWithLifecycle(null)
    val projects by remember { app.projects.observeProjectsWithProgress() }.collectAsStateWithLifecycle(emptyList())
    val tasks by remember { app.projects.observeOpenTasks() }.collectAsStateWithLifecycle(emptyList())
    val threads by remember { app.collab.observeThreads() }.collectAsStateWithLifecycle(emptyList())
    val pending by remember { app.collab.observePendingCount() }.collectAsStateWithLifecycle(0)
    val ideas by remember { app.projects.observeIdeas() }.collectAsStateWithLifecycle(emptyList())
    val running by app.work.running.collectAsStateWithLifecycle()
    val refreshing = running.containsKey("home-refresh")

    fun refresh() = app.work.launch("home-refresh", "Refreshing") {
        app.connection.refresh()
        val c = app.connection.state.value
        if (c.youtubeConnected) {
            app.channel.refreshChannel()
            app.channel.refreshDaily(28)
            runCatching { app.channel.refreshVideos() }
        }
    }

    LaunchedEffect(conn.youtubeConnected) {
        val stale = (channel?.fetchedAt ?: 0L) < System.currentTimeMillis() - 60 * 60_000
        if (conn.youtubeConnected && stale) refresh()
    }

    val hour = LocalTime.now().hour
    val greeting = when (hour) { in 5..11 -> "Good morning"; in 12..17 -> "Good afternoon"; else -> "Good evening" }

    ScreenScaffold(
        title = settings.channelName.ifBlank { "Space To Scale TV" },
        subtitle = "$greeting, director",
        actions = {
            IconButton(onClick = { refresh() }, enabled = !refreshing) { Icon(Icons.Filled.Refresh, "Refresh") }
            IconButton(onClick = { nav.to(SettingsRoute) }) { Icon(Icons.Filled.Settings, "Settings") }
        },
    ) { padding ->
        LazyColumn(
            Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            // Connection status
            item {
                Column(Modifier.contentWidth()) {
                    if (!conn.signedIn || conn.backendUrl.isBlank()) {
                        NeedsSetupCard(
                            "Connect your CreatorTeam backend",
                            "The AI team, YouTube analytics, voices and video generation all run through your own secure backend, which keeps your API keys off this phone. " +
                                "Projects, tasks, notes, the studio, thumbnails and the analyser work offline without it.",
                            button = "Connect in Settings",
                            onClick = { nav.to(SettingsRoute) },
                        )
                    } else {
                        SpaceCard {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text("Team status", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                                if (conn.checking) Muted("Checking…") else if (conn.error != null) Muted("Offline") else Muted("Connected")
                            }
                            Spacer(Modifier.height(8.dp))
                            if (conn.error != null && conn.status == null) {
                                Muted(conn.error!!)
                            } else {
                                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    ServiceStatus("ChatGPT", conn.chatGptReady)
                                    ServiceStatus("Claude", conn.claudeReady)
                                    ServiceStatus("YouTube", conn.youtubeConnected, missingText = if (conn.youtubeOauthReady) "Not connected" else "Needs setup")
                                    ServiceStatus("ElevenLabs", conn.elevenLabsReady)
                                    ServiceStatus("Veo video", conn.veoReady)
                                }
                            }
                        }
                    }
                }
            }

            // Channel overview
            item {
                Column(Modifier.contentWidth()) {
                    SectionTitle("Channel overview") {
                        TextButton(onClick = { nav.tab(ChannelRoute()) }) { Text("Growth centre") }
                    }
                    val ch = channel?.value
                    if (ch == null) {
                        if (conn.youtubeConnected) {
                            SpaceCard { Muted(if (refreshing) "Loading your channel…" else "Tap refresh to load your channel.") }
                        } else if (conn.signedIn && conn.youtubeOauthReady) {
                            NeedsSetupCard(
                                "Connect YouTube",
                                "Allow read-only access so the app can show your real subscribers, views, watch time, retention and click-through rate. Nothing is estimated or invented.",
                                button = "Connect YouTube",
                                onClick = { connectYouTube(app, context, write = false) },
                            )
                        } else {
                            NeedsSetupCard(
                                "YouTube analytics awaiting setup",
                                "Needs a Google Cloud OAuth client on your backend (free) and your permission. Until then you can enter or import numbers in the Performance Analyser.",
                                onClick = { nav.to(SetupGuideRoute) },
                            )
                        }
                    } else {
                        val rows = daily?.value?.rows.orEmpty()
                        val views28 = rows.sumOf { it.views ?: 0.0 }
                        val watchHours28 = rows.sumOf { it.watchMinutes ?: 0.0 } / 60
                        val subs28 = rows.sumOf { (it.subscribersGained ?: 0.0) - (it.subscribersLost ?: 0.0) }
                        TileGrid(
                            listOf(
                                Triple("Subscribers", ch.subscriberCount?.let { compact(it) } ?: "Hidden", if (ch.subscriberCount == null) "Your count is hidden on YouTube" else null),
                                Triple("Total views", compact(ch.viewCount), null),
                                Triple("Videos", grouped(ch.videoCount), null),
                                Triple("Views, last 28 days", if (daily == null) "—" else compact(views28.toLong()), null),
                                Triple("Watch hours, 28 days", if (daily == null) "—" else compact(watchHours28.toLong()), null),
                                Triple("Net subscribers, 28 days", if (daily == null) "—" else (if (subs28 >= 0) "+" else "") + grouped(subs28.toLong()), null),
                            ),
                        )
                        Spacer(Modifier.height(4.dp))
                        Muted("From YouTube · updated ${relativeTime(channel!!.fetchedAt)}. Analytics run to ${daily?.value?.endDate ?: "—"} (YouTube reports with a 2–3 day delay).")
                    }
                }
            }

            // Growth progress
            item {
                Column(Modifier.contentWidth()) {
                    SectionTitle("Growth progress")
                    val subs = channel?.value?.subscriberCount
                    SpaceCard {
                        if (settings.subscriberGoal > 0 && subs != null) {
                            val p = subs.toFloat() / settings.subscriberGoal
                            Row(verticalAlignment = Alignment.Bottom) {
                                Text(grouped(subs), style = MaterialTheme.typography.headlineSmall)
                                Spacer(Modifier.width(6.dp))
                                Muted("of ${grouped(settings.subscriberGoal)} subscriber goal", Modifier.padding(bottom = 4.dp))
                            }
                            Spacer(Modifier.height(8.dp))
                            Meter(p)
                            Spacer(Modifier.height(6.dp))
                            Muted(if (p >= 1f) "Goal reached — set a new one in Settings." else "${grouped(settings.subscriberGoal - subs)} to go (${(p * 100).toInt()}%).")
                        } else {
                            Muted(
                                if (subs == null) "Connect YouTube and set a subscriber goal in Settings to track progress here."
                                else "Set a subscriber goal in Settings to track progress here.",
                            )
                            TextButton(onClick = { nav.to(SettingsRoute) }) { Text("Set a goal") }
                        }
                    }
                }
            }

            // Up next
            item {
                Column(Modifier.contentWidth()) {
                    SectionTitle("What's next") { TextButton(onClick = { nav.tab(ProjectsRoute) }) { Text("All projects") } }
                    if (tasks.isEmpty()) {
                        SpaceCard {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Outlined.TaskAlt, null, tint = SpaceColors.Cyan)
                                Spacer(Modifier.width(8.dp))
                                Muted("No open tasks. Create a project and add tasks for you, ChatGPT or Claude.")
                            }
                        }
                    } else {
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            tasks.take(4).forEach { t -> TaskRow(t, projects.firstOrNull { it.id == t.projectId }?.title) { t.projectId?.let { nav.to(ProjectRoute(it)) } ?: nav.tab(ProjectsRoute) } }
                        }
                    }
                }
            }

            // Active projects
            val active = projects.filter { it.status.isActive }
            if (active.isNotEmpty()) item {
                Column(Modifier.contentWidth()) {
                    SectionTitle("Active projects")
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        active.take(3).forEach { p ->
                            SpaceCard(onClick = { nav.to(ProjectRoute(p.id)) }) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text(p.title, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Pill(p.status.label, SpaceColors.Purple)
                                }
                                Spacer(Modifier.height(8.dp))
                                Meter(if (p.totalTasks == 0) 0f else p.doneTasks.toFloat() / p.totalTasks)
                                Spacer(Modifier.height(4.dp))
                                Muted("${p.doneTasks} of ${p.totalTasks} tasks done" + (p.targetDate?.let { " · due ${formatDate(it)}" } ?: ""))
                            }
                        }
                    }
                }
            }

            // AI workspace
            item {
                Column(Modifier.contentWidth()) {
                    SectionTitle("AI workspace") { TextButton(onClick = { nav.tab(TeamRoute) }) { Text("Open team") } }
                    QuickAsk(enabled = conn.signedIn)
                    if (pending > 0) {
                        Spacer(Modifier.height(8.dp))
                        SpaceCard(onClick = { nav.tab(TeamRoute) }, accent = SpaceColors.Claude) {
                            Text("$pending suggestion${if (pending == 1) "" else "s"} waiting for your decision", style = MaterialTheme.typography.titleSmall)
                            Muted("Approve or reject what ChatGPT and Claude suggested.")
                        }
                    }
                    if (threads.isNotEmpty()) {
                        Spacer(Modifier.height(8.dp))
                        SpaceCard {
                            threads.take(3).forEachIndexed { i, t ->
                                if (i > 0) Spacer(Modifier.height(6.dp))
                                Row(
                                    Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)).clickableNoRipple { nav.to(ThreadRoute(t.id)) }.padding(vertical = 4.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(t.title, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Muted(relativeTime(t.updatedAt))
                                }
                            }
                        }
                    }
                }
            }

            // Ideas
            item {
                Column(Modifier.contentWidth()) {
                    SectionTitle("Suggested next ideas") { TextButton(onClick = { nav.to(IdeasRoute) }) { Text("All ideas") } }
                    val top = ideas.take(3)
                    SpaceCard {
                        if (top.isEmpty()) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Outlined.Lightbulb, null, tint = SpaceColors.Warning)
                                Spacer(Modifier.width(8.dp))
                                Muted("No ideas yet. Ask the team for video ideas based on your channel.")
                            }
                        } else {
                            top.forEachIndexed { i, idea ->
                                if (i > 0) Spacer(Modifier.height(10.dp))
                                Row(verticalAlignment = Alignment.Top) {
                                    AgentAvatar(idea.source, 22.dp)
                                    Spacer(Modifier.width(8.dp))
                                    Column(Modifier.weight(1f)) {
                                        Text(idea.title, style = MaterialTheme.typography.bodyMedium)
                                        if (idea.hook.isNotBlank()) Muted(idea.hook, maxLines = 2)
                                    }
                                }
                            }
                        }
                        Spacer(Modifier.height(10.dp))
                        AgentButtons(
                            "Ideas from",
                            busy = { a -> running.containsKey("ideas-${a.name}") },
                            onClick = { a ->
                                app.work.launch("ideas-${a.name}", "Generating ideas", onSuccess = { n: Int -> app.work.message("${a.label} added $n ideas.") }) {
                                    app.projects.generateIdeas(a, "")
                                }
                            },
                            enabled = { conn.signedIn },
                        )
                    }
                }
            }

            // Recent videos
            val vids = videos?.value?.videos.orEmpty()
            if (vids.isNotEmpty()) item {
                Column(Modifier.contentWidth()) {
                    SectionTitle("Recent videos") { TextButton(onClick = { nav.tab(ChannelRoute(1)) }) { Text("All videos") } }
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        vids.take(3).forEach { v ->
                            SpaceCard(onClick = { nav.to(VideoRoute(v.id, v.title)) }, padding = 10.dp) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    RemoteImage(v.thumbnailUrl, null, Modifier.width(112.dp).aspectRatio(16f / 9f).clip(RoundedCornerShape(10.dp)))
                                    Spacer(Modifier.width(10.dp))
                                    Column(Modifier.weight(1f)) {
                                        Text(v.title, style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                                        Muted("${compact(v.views)} views" + (v.likes?.let { " · ${compact(it)} likes" } ?: ""))
                                    }
                                }
                            }
                        }
                    }
                }
            }
            item { Spacer(Modifier.height(24.dp)) }
        }
    }
}


@Composable
fun TileGrid(tiles: List<Triple<String, String, String?>>) {
    BoxWithConstraints(Modifier.fillMaxWidth()) {
        val cols = when { maxWidth >= 720.dp -> 3; maxWidth >= 300.dp -> 2; else -> 1 }
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            tiles.chunked(cols).forEach { row ->
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    row.forEach { (label, value, note) -> StatTile(label, value, Modifier.weight(1f), note = note) }
                    repeat(cols - row.size) { Box(Modifier.weight(1f)) }
                }
            }
        }
    }
}

@Composable
fun TaskRow(t: TaskEntity, projectTitle: String?, onClick: () -> Unit) {
    SpaceCard(onClick = onClick, padding = 12.dp) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            AgentAvatar(t.assignee.agent, 26.dp)
            Spacer(Modifier.width(10.dp))
            Column(Modifier.weight(1f)) {
                Text(t.title, style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Muted(
                    listOfNotNull(
                        "For ${t.assignee.label}",
                        projectTitle,
                        t.dueDate?.let { d -> if (d < System.currentTimeMillis() - 86_400_000) "overdue (${formatDate(d)})" else "due ${formatDate(d)}" },
                    ).joinToString(" · "),
                    maxLines = 1,
                )
            }
            if (t.aiReview == com.spacetoscale.creatorteam.domain.ReviewState.PENDING) Pill("Review", SpaceColors.Claude)
        }
    }
}

/** A message box that starts a new conversation with ChatGPT, Claude or both. */
@Composable
fun QuickAsk(enabled: Boolean) {
    val app = LocalApp.current
    val nav = LocalNav.current
    var text by rememberSaveable { mutableStateOf("") }
    var target by rememberSaveable { mutableStateOf("Both") }
    val busy = isBusy("quick-ask")
    SpaceCard {
        Text("Ask the team", style = MaterialTheme.typography.titleSmall)
        Spacer(Modifier.height(6.dp))
        ChoiceChips(listOf("ChatGPT", "Claude", "Both"), target, { it }, { target = it })
        Field(text, { text = it }, "Your question or brief", singleLine = false, minLines = 2, maxLines = 6,
            placeholder = "e.g. Give me a hook for a video about the size of VY Canis Majoris")
        Spacer(Modifier.height(8.dp))
        BusyButton(
            "Send", busy, enabled = enabled && text.isNotBlank(), icon = Icons.AutoMirrored.Filled.Send, style = BtnStyle.FILLED,
            onClick = {
                val agents = when (target) { "ChatGPT" -> setOf(Agent.CHATGPT); "Claude" -> setOf(Agent.CLAUDE); else -> setOf(Agent.CHATGPT, Agent.CLAUDE) }
                val prompt = text.trim()
                app.work.launch(
                    "quick-ask", "Starting a conversation",
                    onSuccess = { id: Long ->
                        nav.to(ThreadRoute(id))
                        app.work.launch("thread-$id-send", "Waiting for the team") { app.collab.send(id, prompt, agents) }
                    },
                ) { app.collab.createThread(prompt.lineSequence().first().take(60), null) }
                text = ""
            },
        )
        if (!enabled) Muted("Connect your backend in Settings to talk to ChatGPT and Claude.")
    }
}
